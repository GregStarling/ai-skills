import {afterEach, describe, expect, it} from 'vitest';
import {mkdtempSync, rmSync, writeFileSync, mkdirSync, statSync, symlinkSync, cpSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {execFileSync, spawnSync} from 'node:child_process';

const script = (skill: string, name: string) => resolve('skills', skill, 'scripts', name);
const temporary: string[] = [];
afterEach(() => { for (const path of temporary.splice(0)) rmSync(path, {recursive: true, force: true}); });
function repo() {
 const cwd = mkdtempSync(join(tmpdir(), 'skill-scripts-')); temporary.push(cwd);
 const git = (...args: string[]) => execFileSync('git', ['-c', 'user.name=T', '-c', 'user.email=t@example.com', ...args], {cwd, encoding: 'utf8'});
 git('init', '-q', '-b', 'main'); writeFileSync(join(cwd, 'a.js'), 'export const a = 1;\n'); git('add', '-A'); git('commit', '-qm', 'first');
 return {cwd, git};
}
const node = (path: string, args: string[], cwd: string) => spawnSync(process.execPath, [path, ...args], {cwd, encoding: 'utf8'});

describe('ship release scan', () => {
 it('is clean for an ordinary change and flags secrets, local files and conflict markers', () => {
  const {cwd, git} = repo();
  writeFileSync(join(cwd, 'b.js'), 'export const b = 2;\n'); git('add', 'b.js'); git('commit', '-qm', 'second');
  const clean = node(script('ship', 'scan-release.mjs'), ['HEAD~1'], cwd);
  expect(clean.status, clean.stdout).toBe(0); expect(clean.stdout).toContain('SCAN CLEAN | base=HEAD~1 | commits=1 | files=1 | hits=0');
  writeFileSync(join(cwd, 'b.js'), `export const token = "ghp_${'a'.repeat(36)}";\n<<<<<<< HEAD\n`);
  writeFileSync(join(cwd, '.env'), 'X=1\n');
  const dirty = node(script('ship', 'scan-release.mjs'), ['HEAD~1'], cwd);
  expect(dirty.status).toBe(1);
  expect(dirty.stdout).toContain('HIT github-token b.js:1 ghp_…');
  expect(dirty.stdout).toContain('HIT conflict-marker b.js:2');
  expect(dirty.stdout).toContain('HIT local-file .env');
  expect(dirty.stdout).not.toContain('a'.repeat(36));
 });
 it('catches common secret shapes, including one already removed from history, and ignores non-literals', () => {
  const {cwd, git} = repo();
  writeFileSync(join(cwd, 'gone.js'), 'const key = "AKIAABCDEFGHIJKLMNOP";\n'); git('add', '-A'); git('commit', '-qm', 'add key');
  writeFileSync(join(cwd, 'gone.js'), 'const key = process.env.KEY;\n'); git('commit', '-qam', 'remove key');
  writeFileSync(join(cwd, 'config.js'), [
   'DB_PASSWORD = "correct-horse-battery"', 'const githubToken = "abcdefghijklmnop";', '{"apiKey": "q1w2e3r4t5y6u7"}',
   `stripe = "sk_live_${'4'.repeat(24)}"`, `pat = "github_pat_${'B'.repeat(30)}"`, 'AWS_SECRET_ACCESS_KEY=wJalrXUtnFEMI7K7MDENGbPx',
   '++ note AKIAQRSTUVWXYZ234567',
   'tokenCount = 12345678', 'const token = getToken();', 'password = process.env.DB_PASSWORD',
  ].join('\n') + '\n');
  git('add', '-A'); git('commit', '-qm', 'config');
  const result = node(script('ship', 'scan-release.mjs'), ['HEAD~3'], cwd);
  expect(result.status).toBe(1);
  for (const hit of ['aws-key gone.js:1', 'assigned-secret config.js:1 DB_PASSWORD=', 'assigned-secret config.js:2 githubToken=', 'assigned-secret config.js:3 apiKey=',
   'api-key config.js:4 sk_l', 'github-token config.js:5 gith', 'assigned-secret config.js:6 AWS_SECRET_ACCESS_KEY=', 'aws-key config.js:7'])
   expect(result.stdout).toContain(`HIT ${hit}`);
  for (const line of [':8 ', ':9 ', ':10 ']) expect(result.stdout).not.toContain(`config.js${line}`);
 });
 it('defaults to the integration target, so commits already pushed to a feature branch are scanned', () => {
  const {cwd, git} = repo();
  const remote = mkdtempSync(join(tmpdir(), 'skill-scripts-remote-')); temporary.push(remote);
  execFileSync('git', ['init', '-q', '--bare', '-b', 'main', remote]);
  git('remote', 'add', 'origin', remote); git('push', '-q', '-u', 'origin', 'main'); git('remote', 'set-head', 'origin', 'main');
  git('switch', '-q', '-c', 'feature'); writeFileSync(join(cwd, 'k.js'), 'const k = "AKIAABCDEFGHIJKLMNOP";\n'); git('add', '-A'); git('commit', '-qm', 'k');
  git('push', '-q', '-u', 'origin', 'feature');
  const result = node(script('ship', 'scan-release.mjs'), [], cwd);
  expect(result.stdout).toContain('base=origin/HEAD | commits=1'); expect(result.stdout).toContain('HIT aws-key k.js:1');
  git('remote', 'set-head', 'origin', '--delete');
  expect(node(script('ship', 'scan-release.mjs'), [], cwd).stdout).toContain('base=origin/main | commits=1');
  git('update-ref', '-d', 'refs/remotes/origin/main');
  const none = node(script('ship', 'scan-release.mjs'), [], cwd);
  expect(none.status).toBe(2); expect(none.stdout).toContain('pass the release target');
 });
});
