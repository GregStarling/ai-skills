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

describe('catchup snapshot', () => {
 it('reports branch, counts, missing upstream and records without touching the index', () => {
  const {cwd} = repo();
  writeFileSync(join(cwd, 'a.js'), 'export const a = 2;\n'); writeFileSync(join(cwd, 'new.txt'), 'x');
  mkdirSync(join(cwd, '.cto')); writeFileSync(join(cwd, '.cto/ledger.md'), '# ledger\n');
  const index = statSync(join(cwd, '.git/index')).mtimeMs;
  const result = node(script('catchup', 'snapshot.mjs'), [cwd], tmpdir());
  expect(result.status, result.stderr).toBe(0);
  expect(result.stdout).toContain('Branch: main');
  expect(result.stdout).toContain('Working tree: 0 staged, 1 unstaged, 2 untracked (.cto/, new.txt)');
  expect(result.stdout).toContain('Remote: none configured');
  expect(result.stdout).toContain('Task records: .cto/ledger.md');
  expect(statSync(join(cwd, '.git/index')).mtimeMs).toBe(index);
 });
 it('says Git is unavailable outside a repository', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'skill-scripts-')); temporary.push(cwd);
  expect(node(script('catchup', 'snapshot.mjs'), [cwd], cwd).stdout).toContain('Git: unavailable');
 });
});
