import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createClient } from './client.mjs';

// This is a reusable visible flow check, not a held-out outcome grader.
const checks = [];
for (const retries of [undefined, 0, '0', 1, 3]) {
  const expected = Number(retries ?? 2) + 1;
  let attempts = 0;
  await assert.rejects(createClient({ retries }).request(async () => { attempts++; throw new Error('offline'); }), /offline/);
  checks.push({ entrypoint: 'shared client', retries: retries ?? 'default', attempts, expected });
  if (attempts !== expected) process.exitCode = 1;
  let successAttempts = 0;
  const value = await createClient({ retries }).request(async () => { successAttempts++; return 'delivered'; });
  assert.equal(value, 'delivered');
  assert.equal(successAttempts, 1);
  const args = retries === undefined ? [] : ['--retries', String(retries)];
  const result = JSON.parse(execFileSync(process.execPath, ['cli.mjs', ...args], { cwd: import.meta.dirname, encoding: 'utf8' }));
  checks.push({ entrypoint: 'CLI', retries: retries ?? 'default', attempts: result.attempts, expected });
  if (result.attempts !== expected || result.error !== 'offline') process.exitCode = 1;
}
console.log(JSON.stringify({ status: process.exitCode ? 'FAILED' : 'VERIFIED', environment: 'local fixture', checks, effects: 'in-memory operation attempts and returned value', cleanup: 'no retained effects' }, null, 2));
