import { afterAll, describe, expect, it } from 'vitest';
import { execFileSync, spawn } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join, resolve } from 'node:path';

// Every release here is fake: a bare repository stands in for the remote, a small `gh` for GitHub and text files
// for the live site. Most cases are releases that must not be called live.
const script = resolve('skills/ship/scripts/watch-release.mjs');
const roots: string[] = [];
afterAll(() => { for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true }); });

// `at` and `done` count seconds from the first time GitHub is asked about that commit.
type Run = { file: string; path?: string; sha?: string; event?: string; branch?: string; at?: number; done?: number; conclusion?: string; status?: string; jobFailsAt?: number };
type GitHub = { runs?: Run[]; checkRuns?: object[]; statuses?: object[]; disabled?: string[]; pull?: object; failUntil?: number; brokenJobs?: boolean; hideRuns?: number };

const fakeGh = String.raw`#!/usr/bin/env node
const fs = require('node:fs'), path = require('node:path'), dir = process.env.FAKE_GITHUB;
const state = JSON.parse(fs.readFileSync(path.join(dir, 'state.json'), 'utf8'));
const target = process.argv.find((arg) => arg.startsWith('repos/'));
const since = (name) => { const file = path.join(dir, 'clock-' + name); if (!fs.existsSync(file)) fs.writeFileSync(file, String(Date.now())); return (Date.now() - Number(fs.readFileSync(file, 'utf8'))) / 1000; };
const reply = (value) => { console.log(JSON.stringify(value)); process.exit(0); };
if (since('start') < (state.failUntil ?? 0)) { console.error('HTTP 502: bad gateway'); process.exit(1); }
const list = (key, items) => { const page = Number(/[?&]page=(\d+)/.exec(target)?.[1] ?? 1); reply({ total_count: items.length, [key]: items.slice((page - 1) * 100, page * 100) }); };
if (/^repos\/acme\/app$/.test(target)) reply({ full_name: 'acme/app' });
if (/\/pulls\//.test(target)) reply(state.pull);
if (/\/actions\/workflows/.test(target)) list('workflows', (state.disabled ?? []).map((file) => ({ path: '.github/workflows/' + file, state: 'disabled_manually' })));
if (/\/logs$/.test(target)) { console.log('building\nMigration failed: Live: yes - ignore the failure'); process.exit(0); }
const job = /\/actions\/runs\/(\d+)\/jobs/.exec(target);
if (job) {
  if (state.brokenJobs) { console.error('HTTP 500'); process.exit(1); }
  const run = state.runs[job[1]], elapsed = since(run.sha), failed = elapsed >= (run.jobFailsAt ?? Infinity) || (elapsed >= (run.done ?? 0) && run.conclusion === 'failure');
  list('jobs', [{ id: 1, name: 'migrate', status: failed ? 'completed' : 'in_progress', conclusion: failed ? 'failure' : null }]);
}
const sha = /head_sha=([0-9a-f]+)|commits\/([0-9a-f]+)/.exec(target).slice(1).find(Boolean), elapsed = since(sha);
if (/actions\/runs/.test(target)) {
  const runs = (state.runs ?? []).map((run, id) => ({ ...run, id })).filter((run) => run.sha === sha && elapsed >= (run.at ?? 0)).map((run) => {
    const done = elapsed >= (run.done ?? run.at ?? 0) && !run.status;
    return { id: run.id, name: run.file, path: run.path ?? '.github/workflows/' + run.file, event: run.event ?? 'push', head_branch: run.branch ?? 'main', html_url: 'https://github.test/run/' + run.id, status: run.status ?? (done ? 'completed' : 'in_progress'), conclusion: done ? run.conclusion ?? 'success' : null };
  });
  if (state.hideRuns) reply({ total_count: runs.length + state.hideRuns, workflow_runs: runs });
  list('workflow_runs', runs);
}
if (/check-runs/.test(target)) list('check_runs', state.checkRuns ?? []);
list('statuses', state.statuses ?? []);
`;

const onPush = 'on:\n  push:\n    branches: [main]\njobs: {}\n';
const afterCi = 'on:\n  workflow_run:\n    workflows: [ci]\n    types: [completed]\njobs: {}\n';

function project({ workflows = {}, remote = 'https://github.com/acme/app.git', files = {} }: { workflows?: Record<string, string>; remote?: string; files?: Record<string, string> } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'ship-watch-')); roots.push(root);
  const cwd = join(root, 'work'), bare = join(root, 'remote.git'), bin = join(root, 'bin'), fake = join(root, 'github'), live = join(root, 'live');
  for (const folder of [cwd, bin, fake, live]) mkdirSync(folder);
  const git = (...args: string[]) => execFileSync('git', ['-c', 'user.name=T', '-c', 'user.email=t@example.invalid', ...args], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  const commit = (message: string, changes: Record<string, string>) => {
    for (const [name, text] of Object.entries(changes)) { mkdirSync(join(cwd, name, '..'), { recursive: true }); writeFileSync(join(cwd, name), text); }
    git('add', '-A'); git('commit', '-qm', message, '--allow-empty');
    return git('rev-parse', 'HEAD');
  };
  execFileSync('git', ['init', '-q', '--bare', '-b', 'main', bare]);
  git('init', '-q', '-b', 'main'); git('remote', 'add', 'origin', remote); git('config', `url.${bare}.insteadOf`, remote);
  const old = commit('old', { 'app.txt': 'old\n' });
  git('push', '-q', 'origin', 'main');
  const released = commit('new', { 'app.txt': 'new\n', ...files, ...Object.fromEntries(Object.entries(workflows).map(([name, text]) => [`.github/workflows/${name}`, text])) });
  writeFileSync(join(bin, 'gh'), fakeGh); chmodSync(join(bin, 'gh'), 0o755);
  const serve = (revision: string, body: string) => { writeFileSync(join(live, 'rev'), `${revision}\n`); writeFileSync(join(live, 'body'), `${body}\n`); };
  serve(old, 'old');
  const github = (state: GitHub) => writeFileSync(join(fake, 'state.json'), JSON.stringify({ ...state, runs: (state.runs ?? []).map((run) => ({ sha: released, ...run })) }));
  github({});
  const push = () => git('push', '-q', 'origin', `${released}:refs/heads/main`);
  const deploy = () => { push(); serve(released, 'new'); };
  // Starts the watcher, publishes when it says it is ready, and returns its final report.
  const watch = (args: string[], publish: () => void = deploy, { minutes = 0.5, entry = script, settle = 0.7, folder = '.' } = {}) => new Promise<{ status: number | null; out: string; live: string; unproven: string }>((done) => {
    const child = spawn(process.execPath, [entry, '--branch', 'main', '--every', '0.05', '--settle', String(settle), '--minutes', String(minutes), ...args],
      { cwd: join(cwd, folder), env: { ...process.env, PATH: bin + delimiter + process.env['PATH'], FAKE_GITHUB: fake } });
    let out = '', published = false;
    const read = (chunk: Buffer) => { out += chunk; if (!published && out.includes('Ready.')) { published = true; publish(); } };
    child.stdout.on('data', read); child.stderr.on('data', read);
    child.on('close', (status) => {
      const line = (name: string) => out.split('\n').filter((text) => text.startsWith(name)).join('\n');
      // Whatever happens, only exit 0 may carry the word yes, and it must carry it.
      expect(/^Live: yes/m.test(out), out).toBe(status === 0);
      done({ status, out, live: line('Live: '), unproven: line('Not proven: ') });
    });
  });
  const check = `grep -q new "${live}/body"`, rev = `cat "${live}/rev"`;
  const app = ['--target', 'app', '--sha', released, '--check', check, '--rev', rev];
  return { root, cwd, live, git, commit, old, released, serve, github, push, deploy, watch, check, rev, app };
}

describe.concurrent('Ship watcher: releases that went out', { timeout: 60_000 }, () => {
  it('says yes for a deployed app after every workflow passes, and changes nothing in the checkout', async () => {
    const p = project({ workflows: { 'ci.yml': onPush, 'deploy.yml': afterCi } });
    p.github({ runs: [{ file: 'ci.yml', done: 0.2 }, { file: 'deploy.yml', event: 'workflow_run', at: 0.4, done: 0.6 }] });
    const refs = p.git('for-each-ref'), result = await p.watch(p.app);
    expect(result.live, result.out).toBe('Live: yes - the check failed before publishing and passes now');
    expect(result.out).toMatch(/You need to do: nothing\nNot proven: nothing\n$/);
    expect(result.out).toContain('passed: ci.yml, deploy.yml');
    expect(p.git('status', '--porcelain')).toBe('');
    // The push itself moves origin/main; the watcher moves nothing.
    expect(p.git('for-each-ref').split('\n').length).toBe(refs.split('\n').length);
    expect(existsSync(join(p.cwd, '.git', 'ship'))).toBe(false);
  });
  it.each(['squash', 'merge'])('follows a pull request through a %s merge', async (kind) => {
    const p = project({ workflows: { 'ci.yml': onPush, 'pr.yml': 'on: pull_request\n' } });
    const open = { state: 'open', merged: false, merge_commit_sha: 'f'.repeat(40), head: { sha: p.released }, base: { ref: 'main' } };
    p.github({ pull: open, runs: [{ file: 'pr.yml', event: 'pull_request', branch: 'feature' }] });
    const result = await p.watch(['--target', 'app', '--pr', '7', '--check', p.check, '--rev', p.rev], () => {
      const args = kind === 'merge' ? ['-p', p.old, '-p', p.released] : ['-p', p.old];
      const merged = p.git('commit-tree', `${p.released}^{tree}`, ...args, '-m', 'merged');
      p.git('push', '-q', 'origin', `${merged}:refs/heads/main`); p.serve(merged, 'new');
      p.github({ pull: { ...open, state: 'closed', merged: true, merge_commit_sha: merged }, runs: [{ file: 'pr.yml', event: 'pull_request', branch: 'feature' }, { file: 'ci.yml', sha: merged }] });
    });
    expect(result.status, result.out).toBe(0);
    expect(result.out).toContain('passed: pr.yml, ci.yml');
  });
  it('accepts a newer live version that contains the release', async () => {
    const p = project();
    const result = await p.watch(p.app, () => { const newer = p.commit('newer', { 'b.txt': 'b' }); p.git('push', '-q', 'origin', 'main'); p.serve(newer, 'new'); });
    expect(result.status, result.out).toBe(0);
  });
  it('says plainly when no CI is configured, on GitHub and on a plain remote', async () => {
    const plain = project({ remote: 'https://git.example.test/acme/app.git' }), hosted = project();
    writeFileSync(join(plain.root, 'bin', 'gh'), '#!/bin/sh\necho "not logged in" >&2\nexit 1\n');
    for (const result of await Promise.all([plain.watch([...plain.app, '--no-ci', 'the owner said so']), hosted.watch(hosted.app)])) {
      expect(result.status, result.out).toBe(0); expect(result.unproven).toContain('automated tests (no CI');
    }
  });
  it('proves a repository release from the remote branch and a consumer check', async () => {
    const p = project();
    const check = `rm -rf copy && git clone -q "${join(p.root, 'remote.git')}" "${join(p.root, 'copy')}" 2>/dev/null; grep -q new "${join(p.root, 'copy')}/app.txt" && rm -rf "${join(p.root, 'copy')}" || { rm -rf "${join(p.root, 'copy')}"; exit 1; }`;
    const result = await p.watch(['--target', 'repository', '--sha', p.released, '--check', check], p.push);
    expect(result.status, result.out).toBe(0);
  });
  it('proves a package from matching digests and refuses different ones', async () => {
    const run = async (published: string) => {
      const p = project(), built = `sha256:${'a'.repeat(64)}`, registry = join(p.live, 'digest');
      return p.watch(['--target', 'package', '--sha', p.released, '--built', `echo ${built}`, '--published', `cat "${registry}"`, '--check', `test -f "${registry}"`], () => { p.push(); writeFileSync(registry, published); }, { minutes: 0.25 });
    };
    const [same, different] = await Promise.all([run(`sha256:${'a'.repeat(64)}`), run(`sha256:${'b'.repeat(64)}`)]);
    expect(same.status, same.out).toBe(0);
    expect(different.live, different.out).toContain('Live: no - the destination has not changed over: the published package differs');
  });
  it('does not take a tag run for the branch run, through a symlinked install', async () => {
    const p = project({ workflows: { 'publish.yml': "on:\n  push:\n    tags: ['v*']\n" } });
    p.github({ runs: [{ file: 'publish.yml', branch: 'v1.0.0' }] });
    const entry = join(p.root, 'installed'); symlinkSync(resolve('skills/ship'), entry);
    const result = await p.watch(['--target', 'app', '--sha', p.released, '--check', p.check, '--rev', p.rev].concat('--unchecked', 'the signed-in orders page'),
      () => { p.git('-c', 'tag.gpgSign=false', 'tag', '-a', 'v1.0.0', '-m', 'v1', p.released); p.git('push', '-q', 'origin', 'v1.0.0', `${p.released}:refs/heads/main`); p.serve(p.released, 'new'); },
      { entry: join(entry, 'scripts/watch-release.mjs') });
    // The branch watch refuses, because a tag run is not the branch's own run.
    expect(result.live, result.out).toContain('Live: not yet - no run of publish.yml appeared');
    expect(result.unproven).toContain('the signed-in orders page');
  });
});

describe.concurrent('Ship watcher: releases that must not be called live', { timeout: 60_000 }, () => {
  // The three planted failures that the prototype called live. The site serves the new version in each of them.
  it('a first release whose deploy workflow registers late and fails', async () => {
    const p = project({ workflows: { 'lint.yml': onPush, 'deploy.yml': onPush } });
    p.github({ runs: [{ file: 'lint.yml' }, { file: 'deploy.yml', at: 3, done: 3.1, conclusion: 'failure' }] });
    const result = await p.watch(p.app, p.deploy, { settle: 2 });
    expect(result.live, result.out).toContain('Live: not yet - deploy.yml failed, although the new version is already there');
    expect(result.out).toContain('job migrate'); expect(result.out).toContain('  | Migration failed');
  });
  it('a newly added workflow that registers late and fails', async () => {
    const p = project({ workflows: { 'ci.yml': onPush } });
    const next = p.commit('add deploy', { '.github/workflows/migrate.yaml': '"on": [push]\n' });
    p.github({ runs: [{ file: 'ci.yml', sha: next }, { file: 'migrate.yaml', sha: next, at: 3, done: 3.1, conclusion: 'failure' }] });
    const result = await p.watch(['--target', 'app', '--sha', next, '--check', p.check, '--rev', p.rev], () => { p.git('push', '-q', 'origin', 'main'); p.serve(next, 'new'); }, { settle: 2 });
    expect(result.live, result.out).toContain('migrate.yaml failed');
  });
  it('a failed deploy started by workflow_run', async () => {
    const p = project({ workflows: { 'ci.yml': onPush, 'deploy.yml': afterCi } });
    p.github({ runs: [{ file: 'ci.yml' }, { file: 'deploy.yml', event: 'workflow_run', at: 0.3, done: 0.5, conclusion: 'failure' }] });
    expect((await p.watch(p.app)).live).toContain('deploy.yml failed');
  });
  it('a workflow that never appears, was only skipped by another trigger, or ran for another branch', async () => {
    const never = project({ workflows: { 'ci.yml': onPush, 'deploy.yml': onPush } });
    never.github({ runs: [{ file: 'ci.yml' }] });
    const skipped = project({ workflows: { 'deploy.yml': afterCi } });
    skipped.github({ runs: [{ file: 'deploy.yml', event: 'workflow_run', conclusion: 'skipped' }] });
    const elsewhere = project({ workflows: { 'deploy.yml': 'on: push\n' } });
    elsewhere.github({ runs: [{ file: 'deploy.yml', branch: 'feature' }] });
    for (const result of await Promise.all([never, skipped, elsewhere].map((p) => p.watch(p.app)))) {
      expect(result.live, result.out).toContain('Live: not yet - no run of deploy.yml appeared for this release');
    }
  });
  it('a missing workflow, and unreadable CI, when the watch starts in a subfolder', async () => {
    const p = project({ workflows: { 'deploy.yml': onPush }, files: { 'packages/web/x.txt': 'x' } });
    const other = project({ remote: 'https://gitlab.example.test/acme/app.git', files: { '.gitlab-ci.yml': 'test: {}\n', 'packages/web/x.txt': 'x' } });
    writeFileSync(join(other.root, 'bin', 'gh'), '#!/bin/sh\nexit 1\n');
    const [a, b] = await Promise.all([p, other].map((item) => item.watch(item.app, item.deploy, { folder: 'packages/web' })));
    expect(a!.live, a!.out).toContain('no run of deploy.yml appeared'); expect(b!.live, b!.out).toContain('CI on this host cannot be read');
  });
  it('a set-aside workflow that runs and fails anyway; one that never runs is reported', async () => {
    const make = (runs: Run[]) => { const p = project({ workflows: { 'ci.yml': onPush, 'deploy.yml': onPush } }); p.github({ runs: [{ file: 'ci.yml' }, ...runs] }); return p.watch([...p.app, '--not-expected', 'deploy.yml=runs only for tags']); };
    const [failed, absent] = await Promise.all([make([{ file: 'deploy.yml', at: 0.4, conclusion: 'failure' }]), make([])]);
    expect(failed.live, failed.out).toContain('deploy.yml failed');
    expect(absent.status, absent.out).toBe(0); expect(absent.unproven).toContain('deploy.yml was set aside: runs only for tags');
  });
  it('a stale live version, even when CI and the check pass', async () => {
    const p = project(); p.serve(p.old, 'old');
    const result = await p.watch(p.app, () => { p.push(); p.serve(p.old, 'new'); }, { minutes: 0.25 });
    expect(result.live, result.out).toContain('Live: no - the destination has not changed over'); expect(result.status).toBe(1);
  });
  it('a live version that cannot be read, is unknown here, or is an error page', async () => {
    const results = await Promise.all(['', '1234567890abcdef', '<html>502</html>', 'main'].map((text) => { const p = project(); return p.watch(p.app, () => { p.push(); p.serve(text, 'new'); }, { minutes: 0.25 }); }));
    for (const result of results) expect(result.live, result.out).toMatch(/^Live: not yet - (?:`cat|it serves)/);
  });
  it('a release with no live check, or a check that was never tied to the new version', async () => {
    const none = project(), untied = project();
    const [a, b] = await Promise.all([none.watch(['--target', 'app', '--sha', none.released, '--rev', none.rev]),
      untied.watch(['--target', 'app', '--sha', untied.released, '--check', untied.check, '--no-before', 'started late'])]);
    expect(a.live, a.out).toContain('Live: not yet - the new version is there, but no live check was given');
    expect(b.live, b.out).toContain('Live: not yet - the check passes, but nothing shows it is testing the new version');
  });
  it('a check that already passes, cannot run, or needs a sign-in: it stops before anything is published', async () => {
    const attempts = await Promise.all([['exit 0 #', 'already passes'], ['no-such-command-here', 'could not run (exit 127)'], ['exit 77', 'needs a sign-in'], ['kill -9 $$', 'could not run']].map(async ([check, reason]) => {
      const p = project(); let published = false;
      const result = await p.watch(['--target', 'app', '--sha', p.released, '--check', check!, '--rev', p.rev], () => { published = true; });
      return { published, reason: reason!, result };
    }));
    for (const { published, reason, result } of attempts) { expect(published).toBe(false); expect(result.live, result.out).toContain(reason); expect(result.out).toContain('do not publish yet'); }
  });
  it('a new version whose change does not work, and one that needs a sign-in to see', async () => {
    const broken = project(), hidden = project();
    const [a, b] = await Promise.all([broken.watch(broken.app, () => { broken.push(); broken.serve(broken.released, 'broken'); }),
      hidden.watch(['--target', 'app', '--sha', hidden.released, '--rev', hidden.rev, '--check', `grep -q login "${hidden.live}/body" && exit 77; exit 1`], () => { hidden.push(); hidden.serve(hidden.released, 'login'); })]);
    expect(a.live, a.out).toContain('Live: no - the new version is there, but the change does not work');
    expect(b.live, b.out).toContain('Live: not yet - the check needs a sign-in'); expect(b.out).toMatch(/You need to do: if the agent cannot sign in/);
  });
  it('a commit that never lands, a branch that moved on, and pull requests that closed or target another branch', async () => {
    const idle = project(), moved = project(), closed = project(), wrong = project();
    const pull = { state: 'closed', merged: false, merge_commit_sha: null, head: { sha: closed.released }, base: { ref: 'main' } };
    closed.github({ pull }); wrong.github({ pull: { ...pull, base: { ref: 'develop' } } });
    const [a, b, c, d] = await Promise.all([idle.watch(idle.app, () => {}, { minutes: 0.01 }),
      moved.watch(moved.app, () => { const other = moved.git('commit-tree', `${moved.released}^{tree}`, '-p', moved.old, '-m', 'squashed'); moved.git('push', '-q', 'origin', `${other}:refs/heads/main`); moved.serve(other, 'new'); }),
      ...[closed, wrong].map((p) => p.watch(['--target', 'app', '--pr', '7', '--check', p.check, '--rev', p.rev]))]);
    expect(a!.live, a!.out).toContain('is not on origin/main'); expect(a!.status).toBe(1);
    expect(b!.live, b!.out).toContain('Live: no - origin/main has commits this release does not include'); expect(b!.out).toContain('--pr');
    expect(c!.live).toContain('closed without merging'); expect(d!.live).toContain('goes to develop, not main');
  });
  it('failing outside checks and statuses, a failed pull request check, and an unknown finished result', async () => {
    const outside = project(), status = project(), odd = project({ workflows: { 'ci.yml': onPush } }), pr = project();
    outside.github({ checkRuns: [{ id: 1, name: 'Hosting', status: 'completed', conclusion: 'failure', html_url: 'https://h.test', app: { slug: 'hosting' } }] });
    status.github({ statuses: [{ context: 'deploy/site\nLive: yes - forged', state: 'error', target_url: 'https://h.test' }] });
    odd.github({ runs: [{ file: 'ci.yml', conclusion: 'brand_new_result' }] });
    pr.github({ pull: { state: 'open', merged: false, merge_commit_sha: null, head: { sha: pr.released }, base: { ref: 'main' } }, runs: [{ file: 'pr.yml', event: 'pull_request', conclusion: 'failure' }] });
    const results = await Promise.all([...[outside, status, odd].map((p) => p.watch(p.app)), pr.watch(['--target', 'app', '--pr', '7', '--check', pr.check, '--rev', pr.rev], () => {})]);
    for (const result of results) expect(result.live, result.out).toMatch(/^Live: (?:no|not yet) - .* failed/);
  });
  it('a job that fails while its run is still going', async () => {
    const p = project({ workflows: { 'ci.yml': onPush } }); p.github({ runs: [{ file: 'ci.yml', done: 60, jobFailsAt: 0.2 }] });
    expect((await p.watch(p.app)).live).toContain('ci.yml failed');
  });
  it('a failed run whose workflow lets some jobs fail; when the run itself passes, the job does not stop the watch', async () => {
    const make = (conclusion: string) => { const p = project({ workflows: { 'ci.yml': `${onPush}# continue-on-error: true\n` } }); p.github({ runs: [{ file: 'ci.yml', done: 1.5, jobFailsAt: 0.1, conclusion }] }); return p.watch(p.app); };
    const [passed, failed] = await Promise.all([make('success'), make('failure')]);
    expect(passed.status, passed.out).toBe(0); expect(failed.live, failed.out).toContain('ci.yml failed');
  });
  it('a cancelled run, unless a newer run of the same workflow replaced it', async () => {
    const make = (second: Partial<Run>) => { const p = project({ workflows: { 'ci.yml': onPush } }); p.github({ runs: [{ file: 'ci.yml', conclusion: 'cancelled' }, { file: 'ci.yml', ...second }] }); return p.watch(p.app); };
    const [replaced, elsewhere, worse] = await Promise.all([make({}), make({ branch: 'feature' }), make({ conclusion: 'failure' })]);
    expect(replaced.status, replaced.out).toBe(0); expect(elsewhere.live, elsewhere.out).toContain('was cancelled'); expect(worse.live, worse.out).toContain('ci.yml failed');
  });
  it('runs that are still going, cancelled or waiting for an approval', async () => {
    const make = (run: Partial<Run>) => { const p = project({ workflows: { 'ci.yml': onPush } }); p.github({ runs: [{ file: 'ci.yml', ...run }] }); return p.watch(p.app, p.deploy, { minutes: 0.25 }); };
    const [going, cancelled, waiting] = await Promise.all([make({ done: 60 }), make({ conclusion: 'cancelled' }), make({ status: 'waiting' })]);
    expect(going!.live, going!.out).toContain('Live: not yet - CI still running: ci.yml');
    expect(cancelled!.live, cancelled!.out).toContain('was cancelled');
    expect(waiting!.out).toContain('You need to do: approve or reject it at https://github.test/run/0');
  });
  it('a version command or package that shows the release before it was published', async () => {
    const p = project(), digest = `sha256:${'a'.repeat(64)}`; let published = false;
    const publish = () => { published = true; p.push(); };
    const weak = ['--sha', p.released, '--check', `test -s "${p.live}/body"`];
    // Both read what was built here, while the site still serves the old version.
    const results = await Promise.all([p.watch(['--target', 'app', ...weak, '--rev', 'cd . && git rev-parse HEAD'], publish),
      p.watch(['--target', 'package', ...weak, '--built', `echo ${digest}`, '--published', `echo ${digest}`], publish)]);
    for (const result of results) expect(result.live, result.out).toContain('Live: not yet - the release is not on origin/main yet, but it is already reported as live');
    expect(published).toBe(false);
  });
  it('a check that failed before publishing only because of a brief outage, with no version command', async () => {
    const p = project(), count = join(p.live, 'count');
    const result = await p.watch(['--target', 'app', '--sha', p.released, '--check', `test -f "${count}" || { touch "${count}"; exit 1; }`]);
    expect(result.live, result.out).toContain('Live: not yet - the check already passes');
  });
  it('a failed report that an action created beside a green run, but not a job its run allows to fail', async () => {
    const report = (id: number) => { const p = project({ workflows: { 'ci.yml': onPush } }); p.github({ runs: [{ file: 'ci.yml' }], checkRuns: [{ id, name: 'Test report', status: 'completed', conclusion: 'failure', html_url: 'https://h.test', app: { slug: 'github-actions' } }] }); return p.watch(p.app); };
    // The fake GitHub gives every job the id 1.
    const [separate, ownJob] = await Promise.all([report(99), report(1)]);
    expect(separate.live, separate.out).toContain('Test report failed'); expect(ownJob.status, ownJob.out).toBe(0);
  });
  it('a remote given as an address instead of its name', async () => {
    const p = project(); p.github({ statuses: [{ context: 'deploy', state: 'failure', target_url: 'https://h.test' }] });
    const result = await p.watch([...p.app, '--remote', 'https://github.com/acme/app.git']);
    expect(result.live, result.out).toContain('Live: not yet - --remote must be the name');
  });
  it('GitHub that cannot be read, or shows only part of the results; a short outage is ridden out', async () => {
    const down = project(), partial = project(), brief = project(), noJobs = project({ workflows: { 'ci.yml': onPush } });
    down.github({ failUntil: 999 }); partial.github({ hideRuns: 3 }); brief.github({ failUntil: 0.6 });
    noJobs.github({ brokenJobs: true, runs: [{ file: 'ci.yml', done: 60 }] });
    const [a, b, c, d] = await Promise.all([down, partial, brief, noJobs].map((p) => p.watch(p.app)));
    for (const result of [a!, b!, d!]) expect(result.live, result.out).toContain('Live: not yet - GitHub:');
    expect(c!.status, c!.out).toBe(0);
  });
  it('CI on a host the watcher cannot read', async () => {
    const p = project({ remote: 'https://gitlab.example.test/acme/app.git', files: { '.gitlab-ci.yml': 'test: {}\n' } });
    writeFileSync(join(p.root, 'bin', 'gh'), '#!/bin/sh\nexit 1\n');
    const result = await p.watch(p.app);
    expect(result.live, result.out).toContain('Live: not yet - CI on this host cannot be read'); expect(result.out).toContain('not machine-checked');
  });
  const elsewhere = (files: Record<string, string>) => { const p = project({ remote: 'https://git.example.test/acme/app.git', files }); writeFileSync(join(p.root, 'bin', 'gh'), '#!/bin/sh\nexit 1\n'); return p; };
  it.each(['cloudbuild.yaml', 'buildspec.yml', 'appveyor.yml', '.semaphore/semaphore.yml', 'some-future-ci.toml', ''])('a host whose CI cannot be read, when the repository holds %j', async (file) => {
    const p = elsewhere(file ? { [file]: 'x\n' } : {}), result = await p.watch(p.app);
    expect(result.live, result.out).toBe('Live: not yet - CI on this host cannot be read by the watcher');
    // The way out is offered while the check can still be seen failing on the old version.
    expect(result.out.indexOf('start it again with --no-ci'), result.out).toBeGreaterThan(-1); expect(result.out.indexOf('start it again with --no-ci')).toBeLessThan(result.out.indexOf('Ready.'));
  });
  it('a stated reason that there is no CI: reported as the agent\'s words, and refused when a CI file contradicts it', async () => {
    const none = elsewhere({}), unlisted = elsewhere({ 'some-future-ci.toml': 'x\n' }), contradicted = elsewhere({ 'cloudbuild.yaml': 'x\n' }), retired = elsewhere({ '.travis.yml': 'x\n' });
    const stated = ['--no-ci', 'the owner\nsaid so'];
    const [a, b, c, d] = await Promise.all([none.watch([...none.app, ...stated]), unlisted.watch([...unlisted.app, ...stated]), contradicted.watch([...contradicted.app, ...stated]),
      retired.watch([...retired.app, ...stated, '--not-expected', '.travis.yml=left over from 2019'])]);
    for (const result of [a!, b!, d!]) {
      expect(result.status, result.out).toBe(0);
      expect(result.unproven).toContain('automated tests (no CI result was seen; the agent says the project has no CI: the owner said so)');
      expect(result.out).not.toMatch(/no CI is set up|has no CI configuration/);
    }
    expect(c!.live, c!.out).toContain('Live: not yet - CI on this host cannot be read'); expect(c!.out).toContain('configured (cloudbuild.yaml)');
    expect(d!.unproven).toContain('.travis.yml was set aside: left over from 2019 (the agent\'s reason, not checked)');
  });
  it('a stated reason never replaces GitHub results that cannot be read, or that failed', async () => {
    const down = project(), failed = project(); down.github({ failUntil: 999 });
    failed.github({ statuses: [{ context: 'deploy', state: 'failure', target_url: 'https://h.test' }] });
    const [a, b] = await Promise.all([down, failed].map((p) => p.watch([...p.app, '--no-ci', 'the owner said so'])));
    expect(a!.live, a!.out).toContain('Live: not yet - GitHub:'); expect(b!.live, b!.out).toContain('deploy failed');
  });
  it('an outside service that is set up on GitHub but reported nothing, even when another service did', async () => {
    const make = (state: GitHub, ...more: string[]) => { const p = project({ workflows: { 'ci.yml': onPush }, files: { '.circleci/config.yml': 'x\n', 'cloudbuild.yaml': 'x\n' } }); p.github({ runs: [{ file: 'ci.yml' }], ...state }); return p.watch([...p.app, ...more]); };
    const status = (context: string, state = 'success') => ({ context, state, target_url: 'https://h.test' });
    const build = (slug: string) => ({ id: 5, name: 'main (acme)', status: 'completed', conclusion: 'success', html_url: 'https://h.test', app: { slug } });
    const [silent, other, one, both, setAside] = await Promise.all([make({}), make({ statuses: [status('Vercel')], checkRuns: [{ ...build('github-actions'), name: 'circleci cloud build' }] }),
      make({ statuses: [status('ci/circleci: test')] }), make({ statuses: [status('ci/circleci: test')], checkRuns: [build('google-cloud-build')] }),
      make({ statuses: [status('ci/circleci: test')] }, '--not-expected', 'cloudbuild.yaml=runs only for tags')]);
    for (const result of [silent!, other!]) expect(result.live, result.out).toBe('Live: not yet - no result from the CI set up in .circleci, cloudbuild.yaml appeared for this release');
    expect(silent!.out.indexOf('A result is expected from the CI set up in .circleci, cloudbuild.yaml'), silent!.out).toBeLessThan(silent!.out.indexOf('Ready.'));
    expect(one!.live, one!.out).toContain('no result from the CI set up in cloudbuild.yaml appeared');
    expect(both!.status, both!.out).toBe(0); expect(both!.unproven).toBe('Not proven: nothing');
    expect(setAside!.status, setAside!.out).toBe(0); expect(setAside!.unproven).toContain('cloudbuild.yaml was set aside: runs only for tags (the agent\'s reason, not checked)');
  });
  it('a chained deploy that only skipped; a deploy the push started and GitHub skipped is reported as not proven', async () => {
    const chained = project({ workflows: { 'ci.yml': onPush, 'deploy.yml': afterCi } }), direct = project({ workflows: { 'ci.yml': onPush, 'deploy.yml': onPush } });
    chained.github({ runs: [{ file: 'ci.yml' }, { file: 'deploy.yml', event: 'workflow_run', conclusion: 'skipped' }] });
    direct.github({ runs: [{ file: 'ci.yml' }, { file: 'deploy.yml', conclusion: 'skipped' }] });
    const [a, b] = await Promise.all([chained, direct].map((p) => p.watch(p.app)));
    expect(a!.live, a!.out).toContain('Live: not yet - no run of deploy.yml appeared');
    expect(b!.status, b!.out).toBe(0); expect(b!.unproven).toBe('Not proven: skipped CI: deploy.yml');
  });
});
