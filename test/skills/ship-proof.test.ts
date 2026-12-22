import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const { outcome, parseRemote, workflowEvents } = await import(pathToFileURL(resolve('skills/ship/scripts/release-sources.mjs')).href);

// What may count as proof, before any release is watched.
const script = resolve('skills/ship/scripts/watch-release.mjs');
const start = (...args: string[]) => spawnSync(process.execPath, [script, ...args], { cwd: tmpdir(), encoding: 'utf8' });
const good = ['--target', 'app', '--branch', 'main', '--sha', 'HEAD'];

describe('Ship watcher options', () => {
  it.each([
    [[], '--target must be'],
    [['--target', 'app', '--branch', 'main'], 'either --sha or --pr'],
    [[...good, '--pr', '7'], 'either --sha or --pr'],
    [[...good, '--check', 'true'], 'always passes'],
    [[...good, '--check', ' exit 0 '], 'always passes'],
    [[...good, '--check', 'echo ok'], 'always passes'],
    [[...good, '--check', 'curl -s https://x.test || true'], 'always passes'],
    [[...good, '--check', 'curl -s https://x.test; exit 0'], 'always passes'],
    [[...good, '--rev', 'git rev-parse HEAD'], 'must ask the destination'],
    [[...good, '--rev', 'echo $SHIP_REVISION'], 'must ask the destination'],
    [[...good, '--check'], '--check needs a value'],
    [[...good, '--check', '--rev', 'x'], '--check needs a value'],
    [[...good, '--sha', 'x'], 'given twice'],
    [[...good, '--rev', 'x', '--built', 'y', '--published', 'z'], 'not both'],
    [[...good, '--built', 'y'], 'go together'],
    [[...good, '--not-expected', 'deploy.yml'], 'FILE=REASON'],
    [[...good, '--settle', '0'], 'above zero'],
    [[...good, '--skip', 'x'], 'unknown option --skip'],
    [['--target', 'app', '--branch', '--upload-pack=x', '--sha', 'x'], '--branch needs a value'],
  ])('refuses %j', (args, message) => {
    const result = start(...args);
    expect(result.status, result.stdout).toBe(64); expect(result.stderr).toContain(message); expect(result.stdout).toBe('');
  });
  it('never exits 0 outside a Git repository', () => {
    const result = start(...good);
    expect(result.status).not.toBe(0); expect(result.stdout).not.toContain('Live: yes');
  });
});

describe('Ship watcher readings', () => {
  it.each([
    ['on: push', ['push']],
    ['on: [push, pull_request]', ['push', 'pull_request']],
    ['on: [pull_request,\n  push]', ['pull_request', 'push']],
    ['"on":\n  # push\n  pull_request:\n    branches: [push]\n', ['pull_request']],
    ["'on':\n- push\n- workflow_dispatch\njobs:\n  a: {}", ['push', 'workflow_dispatch']],
    ['on:\n  workflow_run:\n    workflows: [CI]\n  schedule:\n    - cron: "0 0 * * *"\n\nenv: {}', ['workflow_run', 'schedule']],
    ['name: x\r\non:\r\n  release:\r\n    types: [published]\r\njobs:\r\n', ['release']],
    ['name: no trigger', null],
    ['on:\njobs: {}', null],
  ])('reads the triggers in %j', (source, events) => { expect(workflowEvents(source)).toEqual(events); });
  it('counts an unknown finished result as failed and an unknown state as unfinished', () => {
    expect(outcome('completed', 'success')).toBe('passed');
    for (const conclusion of ['failure', 'timed_out', 'startup_failure', 'something_new', null]) expect(outcome('completed', conclusion)).toBe('failed');
    for (const status of ['queued', 'in_progress', 'pending', 'something_new']) expect(outcome(status, 'success')).toBe('running');
  });
  it.each([
    ['https://github.com/acme/app.git', 'github.com', 'acme/app'], ['git@github.com:acme/app.git', 'github.com', 'acme/app'],
    ['ssh://git@ssh.github.com:443/acme/app.git', 'ssh.github.com', 'acme/app'], ['work:acme/app', 'work', 'acme/app'],
    ['https://user@git.example.test/acme/my.app/', 'git.example.test', 'acme/my.app'],
  ])('reads the repository from %s', (url, host, repository) => { expect(parseRemote(url)).toEqual({ host, repository }); });
  it.each(['/srv/git/app.git', '../app.git', 'file:///srv/git/app.git', ''])('does not take the local path %j for a hosted repository', (url) => { expect(parseRemote(url)).toBeNull(); });
});

describe('Ship instructions', () => {
  const read = (file: string) => readFileSync(resolve('skills/ship', file), 'utf8');
  it('requires the three-line ending and reserves yes for the watcher', () => {
    const skill = read('SKILL.md'), ending = skill.slice(skill.indexOf('## Required final step on every invocation'));
    for (const line of ['Live: <yes, no or not yet>', 'You need to do: <', 'Not proven: <', 'Write `Live: yes` only if the watcher exited 0']) expect(ending).toContain(line);
    expect(skill).toContain('Ask first for destructive migrations, unexpected destinations, production rollbacks or bypassing a protection');
  });
  it('tells the agent and the reader about every script they can run, with nothing left to fill in', () => {
    for (const name of readdirSync(resolve('skills/ship/scripts')).filter((file) => file !== 'release-sources.mjs')) {
      expect(read('SKILL.md')).toContain(`scripts/${name}`); expect(read('README.md')).toContain(name);
    }
    expect(read('SKILL.md')).not.toContain('<!--');
  });
  it('names a published base, keeps a pull-request-only request out of the watcher and states one repair limit', () => {
    const skill = read('SKILL.md'), readme = read('README.md');
    expect(skill).toContain('scan-release.mjs" <remote>/<release-branch>'); expect(skill).toContain('such as `origin/main`, never a local one');
    expect(skill).toContain('For a PR-only request, do not start the watcher'); expect(skill).toContain('`Live: not yet - PR is open` with its CI state');
    for (const text of [skill, readme.replace(/\s+/g, ' ')]) { expect(text).toContain('three failed attempts at one problem'); expect(text).not.toMatch(/\bfour\b|infrastructure retry/); }
  });
  it('explains the reserved name and no longer ships the typed receipt', () => {
    expect(read('README.md')).toContain('"skillOverrides": { "ship-local": "off" }');
    for (const file of ['scripts/validate-proof.mjs', 'scripts/release-evidence.mjs', 'references/release-evidence.md']) expect(existsSync(resolve('skills/ship', file))).toBe(false);
  });
});
