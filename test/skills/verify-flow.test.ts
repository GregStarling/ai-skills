import { describe, expect, it } from 'vitest';
import { mkdtempSync, cpSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync, execFileSync } from 'node:child_process';

const fixture = resolve('fixtures/agent-capabilities/retries');
function isolated(test: (dir: string) => void) {
  const dir = mkdtempSync(join(tmpdir(), 'verify-flow-'));
  try { cpSync(fixture, dir, { recursive: true }); test(dir); }
  finally { rmSync(dir, { recursive: true, force: true }); }
}
function run(dir: string) { return spawnSync(process.execPath, ['verify.mjs'], { cwd: dir, encoding: 'utf8' }); }
function repair(dir: string) {
  const file = join(dir, 'client.mjs');
  writeFileSync(file, readFileSync(file, 'utf8').replace('options.retries || 2', 'options.retries ?? 2'));
}
describe('Verify retry flow', () => {
  it('fails seeded CLI/shared-client zero and retains passing controls', () => isolated(dir => {
    const result = run(dir); expect(result.status).toBe(1);
    const report = JSON.parse(result.stdout);
    expect(report.checks.filter((c: any) => c.attempts !== c.expected).map((c: any) => c.entrypoint)).toEqual(['shared client', 'CLI', 'CLI']);
    expect(report.checks.find((c: any) => c.retries === 'default').attempts).toBe(3);
  }));
  it('passes twice after shared correction while preserving unrelated Git state', () => isolated(dir => {
    const git = (...args: string[]) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' });
    git('init', '-q'); git('config', 'user.name', 'Fixture'); git('config', 'user.email', 'fixture@example.invalid');
    git('add', '.'); git('commit', '-qm', 'fixture');
    writeFileSync(join(dir, 'unrelated.txt'), 'user staged work\n'); git('add', 'unrelated.txt');
    writeFileSync(join(dir, 'unrelated.txt'), 'user unstaged work\n');
    writeFileSync(join(dir, 'untracked.txt'), 'keep\n');
    const before = { head: git('rev-parse', 'HEAD'), staged: git('diff', '--cached'), unrelated: readFileSync(join(dir, 'unrelated.txt'), 'utf8') };
    repair(dir);
    for (let n = 0; n < 2; n++) { const result = run(dir); expect(result.status).toBe(0); expect(JSON.parse(result.stdout).status).toBe('VERIFIED'); }
    expect(git('rev-parse', 'HEAD')).toBe(before.head); expect(git('diff', '--cached')).toBe(before.staged);
    expect(readFileSync(join(dir, 'unrelated.txt'), 'utf8')).toBe(before.unrelated);
    expect(readFileSync(join(dir, 'untracked.txt'), 'utf8')).toBe('keep\n');
  }));
  it('rejects incorrect effects despite a successful CLI process', () => isolated(dir => {
    repair(dir); const file = join(dir, 'cli.mjs');
    writeFileSync(file, readFileSync(file, 'utf8').replace('attempts, error:', 'attempts: 99, error:'));
    expect(spawnSync(process.execPath, ['cli.mjs'], { cwd: dir }).status).toBe(0);
    expect(run(dir).status).toBe(1);
  }));
  it('detects a CLI-only fix bypassing the defective shared helper', () => isolated(dir => {
    const file = join(dir, 'cli.mjs');
    writeFileSync(file, readFileSync(file, 'utf8').replace('createClient({ retries })', "createClient({ retries: retries === 0 ? '0' : retries })"));
    const result = run(dir); expect(result.status).toBe(1);
    expect(JSON.parse(result.stdout).checks.filter((c: any) => c.attempts !== c.expected).map((c: any) => c.entrypoint)).toEqual(['shared client']);
  }));
});
