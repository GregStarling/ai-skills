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

describe('ship proof validator', () => {
 const proof = 'SHIP PROOF | commit=abc1234 | target=origin/main | checks=npm test 12 passed | ci=GREEN run 991 | publish=VERIFIED merged in PR 7 | deploy=N/A repository-only release | live=VERIFIED raw file on main shows change | at=2026-10-29T14:05:00Z';
 it('accepts a complete proof and a complete blocked line', () => {
  expect(node(script('ship', 'validate-proof.mjs'), [proof], tmpdir()).stdout).toBe('PROOF VALID | SHIP PROOF\n');
  expect(node(script('ship', 'validate-proof.mjs'), [proof.replace('npm test 12 passed', 'npm test 12 passed; git diff origin/main...HEAD reviewed')], tmpdir()).status).toBe(0);
  const blocked = 'SHIP BLOCKED | stage=push | revision=abc1234 | reason=no remote configured | evidence=git remote printed nothing | next=add a remote';
  expect(node(script('ship', 'validate-proof.mjs'), [blocked], tmpdir()).status).toBe(0);
 });
 it.each([
  [proof.replace('deploy=N/A repository-only release', 'deploy=N/A'), 'deploy='],
  [proof.replace('commit=abc1234', 'commit=latest'), 'released SHA'],
  [proof.replace('live=VERIFIED raw file on main shows change', 'live=<VERIFIED + destination>'), 'placeholder'],
  [proof.replace('2026-10-29T14:05:00Z', '2026-10-29 14:05'), 'UTC timestamp'],
  [proof.replace('checks=npm test 12 passed', 'checks=passed'), 'name the checks'],
  ['SHIP DONE | commit=abc1234', 'must start with'],
  [proof.replace('checks=npm test 12 passed', 'checks=...'), 'placeholder'],
 ])('rejects %s', (line, message) => {
  const result = node(script('ship', 'validate-proof.mjs'), [line], tmpdir());
  expect(result.status).toBe(1); expect(result.stderr).toContain(message);
 });
});
