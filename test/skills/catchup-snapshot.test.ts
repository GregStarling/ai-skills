import {afterEach, describe, expect, it, vi} from 'vitest';
import {appendFileSync, chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, statSync, symlinkSync, utimesSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {delimiter, join, relative, resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync, spawnSync} from 'node:child_process';

vi.setConfig({testTimeout: 60_000});
const script = resolve('skills/catchup/scripts/ready.mjs');
const temporary: string[] = [];
afterEach(() => { for (const path of temporary.splice(0)) rmSync(path, {recursive: true, force: true}); });

// Ignore the developer's own Git settings, and never reach a real gh.
const base = {...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_SYSTEM: '/dev/null', GIT_AUTHOR_NAME: 'T', GIT_AUTHOR_EMAIL: 't@example.com', GIT_COMMITTER_NAME: 'T', GIT_COMMITTER_EMAIL: 't@example.com'};
const git = (cwd: string, ...args: string[]) => execFileSync('git', args, {cwd, encoding: 'utf8', env: base, stdio: ['ignore', 'pipe', 'pipe']}).trim();
const put = (cwd: string, file: string, body: string) => writeFileSync(join(cwd, file), body);
function commit(cwd: string, file: string, body: string, message = `change ${file}`) { put(cwd, file, body); git(cwd, 'add', '-Af', '--', file); git(cwd, 'commit', '-qm', message); }
const ready = (cwd: string, args: string[] = [], env: Record<string, string> = {}) => {
 const result = spawnSync(process.execPath, [script, cwd, ...args], {cwd: tmpdir(), encoding: 'utf8', env: {...base, ...env}});
 expect(result.status, result.stderr).toBe(0);
 return result.stdout;
};
function scratch() { const path = realpathSync(mkdtempSync(join(tmpdir(), 'catchup-test-'))); temporary.push(path); return path; }
/** A bare remote, the user's clone, and a teammate's clone. */
function project() {
 const root = scratch(), remote = join(root, 'remote.git'), mine = join(root, 'mine'), other = join(root, 'other');
 git(root, 'init', '-q', '--bare', '-b', 'main', remote);
 git(root, 'init', '-q', '-b', 'main', other);
 git(other, 'remote', 'add', 'origin', remote);
 put(other, '.gitignore', '.env\nnode_modules/\n');
 put(other, 'app.txt', 'one\ntwo\nthree\nfour\nfive\nsix\nseven\neight\n');
 git(other, 'add', '-A'); git(other, 'commit', '-qm', 'first'); git(other, 'push', '-qu', 'origin', 'main');
 git(root, 'clone', '-q', remote, mine);
 return {root, remote, mine, other, incoming: (file: string, body: string, message?: string) => { commit(other, file, body, message); git(other, 'push', '-q'); }};
}
/** Everything in the folder, Git internals included. */
function fingerprint(folder: string) {
 const hash = createHash('sha256');
 const walk = (dir: string) => { for (const entry of readdirSync(dir, {withFileTypes: true}).sort((a, b) => a.name < b.name ? -1 : 1)) {
  const path = join(dir, entry.name); hash.update(path);
  // Folder times too: they show a file that was created and removed again.
  if (entry.isDirectory()) { if (!relative(folder, path).startsWith('.git/objects')) hash.update(String(statSync(path).mtimeMs)); walk(path); continue; }
  if (!entry.isFile()) continue;
  hash.update(readFileSync(path));
  // Git refreshes the timestamp of an object it already stores when a test merge reproduces it.
  if (!relative(folder, path).startsWith('.git/objects/')) hash.update(String(statSync(path).mtimeMs));
 } };
 hash.update(String(statSync(folder).mtimeMs)); walk(folder); return hash.digest('hex');
}
const block = (text: string, title: string) => { const lines = text.split('\n'), at = lines.findIndex((l) => l.startsWith(title)); if (at < 0) return ''; const end = lines.findIndex((l, i) => i > at && !l.startsWith('  ')); return lines.slice(at + 1, end < 0 ? undefined : end).join('\n'); };
const tidy = (text: string) => block(text, 'SAFE TO TIDY'), forced = (text: string) => block(text, 'NEEDS ITS OWN YES');
const commands = (text: string) => text.split('\n').filter((l) => l.startsWith('    git '));
const age = (folder: string) => { const dir = git(folder, 'rev-parse', '--absolute-git-dir'), old = new Date(Date.now() - 5 * 864e5); for (const f of ['index', 'HEAD', 'logs/HEAD']) if (existsSync(join(dir, f))) utimesSync(join(dir, f), old, old); };

describe('catchup sync', () => {
 it('fast-forwards, keeps uncommitted edits, and runs no hook or autostash', () => {
  const {mine, incoming} = project();
  put(mine, 'app.txt', 'my edit\n'); put(mine, 'draft.txt', 'mine\n');
  git(mine, 'config', 'merge.autostash', 'true');
  put(mine, '.git/hooks/post-merge', '#!/bin/sh\ntouch HOOK_RAN\n'); chmodSync(join(mine, '.git/hooks/post-merge'), 0o755);
  incoming('new.txt', 'x\n', 'teammate work');
  const text = ready(mine);
  expect(text).toMatch(/SYNC: done\. 1 new commit from origin\/main.*Uncommitted edits kept\./);
  expect(text).toContain('teammate work');
  expect(git(mine, 'rev-parse', 'HEAD')).toBe(git(mine, 'rev-parse', 'origin/main'));
  expect(readFileSync(join(mine, 'app.txt'), 'utf8')).toBe('my edit\n');
  expect(existsSync(join(mine, 'draft.txt'))).toBe(true);
  expect(existsSync(join(mine, 'HOOK_RAN'))).toBe(false);
  expect(git(mine, 'stash', 'list')).toBe('');
  expect(ready(mine)).toContain('SYNC: up to date with origin/main.');
 });
 it.each([
  ['an edited file', 'app.txt', 'mine\n'],
  ['an untracked file', 'new.txt', 'mine\n'],
  ['an ignored file, which Git overwrites by default', '.env', 'SECRET=mine\n'],
 ])('holds when an incoming change would overwrite %s', (_, file, body) => {
  const {mine, incoming} = project();
  git(mine, 'config', 'merge.autostash', 'true');
  put(mine, file, body); incoming(file, 'theirs\n');
  const head = git(mine, 'rev-parse', 'HEAD'), text = ready(mine);
  expect(text).toMatch(/SYNC: HELD\. 1 new commit fetched but not applied/); expect(text).toContain(file); expect(text).toContain('Nothing moved.');
  expect(readFileSync(join(mine, file), 'utf8')).toBe(body);
  expect(git(mine, 'rev-parse', 'HEAD')).toBe(head); expect(git(mine, 'stash', 'list')).toBe('');
 });
 it('holds on divergence and says whether combining would conflict', () => {
  const {mine, incoming} = project();
  commit(mine, 'app.txt', 'mine\n'); incoming('app.txt', 'theirs\n');
  const head = git(mine, 'rev-parse', 'HEAD'), text = ready(mine);
  expect(text).toContain('SYNC: HELD. Both sides have commits (1 here, 1 incoming)'); expect(text).toContain('would conflict in app.txt');
  expect(git(mine, 'rev-parse', 'HEAD')).toBe(head); expect(git(mine, 'status', '--porcelain')).toBe('');
 });
 it('moves nothing on a detached HEAD, an unfinished merge, a branch with no upstream, or no remote', () => {
  const {mine, incoming} = project();
  commit(mine, 'app.txt', 'mine\n'); git(mine, 'branch', 'clash', 'HEAD~1');
  incoming('new.txt', 'x\n');
  git(mine, 'checkout', '-q', '--detach');
  expect(ready(mine)).toContain('detached HEAD), so nothing moved');
  git(mine, 'checkout', '-q', 'clash');
  expect(ready(mine)).toContain('clash does not track a remote branch, so nothing moved');
  commit(mine, 'app.txt', 'clash\n'); spawnSync('git', ['merge', 'main'], {cwd: mine, env: base});
  expect(ready(mine)).toContain('SYNC: HELD. A merge is unfinished here');
  git(mine, 'merge', '--abort'); git(mine, 'remote', 'remove', 'origin');
  expect(ready(mine)).toContain('no remote is configured. This work exists only on this machine.');
 });
 it('reports an unreachable remote without claiming to be synced, and hides a password in its address', () => {
  const {mine, root} = project();
  git(mine, 'remote', 'set-url', 'origin', join(root, 'gone.git'));
  const text = ready(mine);
  expect(text).toMatch(/SYNC: NOT DONE\. Could not fetch from origin/); expect(text).not.toMatch(/up to date|SYNC: done/);
  git(mine, 'remote', 'set-url', 'origin', 'https://user:hunter2@127.0.0.1:9/x.git');
  const hidden = ready(mine); expect(hidden).toContain('SYNC: NOT DONE'); expect(hidden).not.toContain('hunter2');
 });
 it('refuses a fetch setting that would overwrite local branches', () => {
  const {mine, other} = project();
  git(other, 'push', '-q', 'origin', 'main:topic');
  git(mine, 'branch', 'topic'); git(mine, 'checkout', '-q', 'topic'); commit(mine, 'only.txt', 'mine\n'); git(mine, 'checkout', '-q', 'main');
  const tip = git(mine, 'rev-parse', 'topic');
  git(mine, 'config', 'remote.origin.fetch', '+refs/heads/*:refs/heads/*');
  expect(ready(mine)).toContain('SYNC: NOT DONE. The fetch setting for origin');
  expect(git(mine, 'rev-parse', 'topic')).toBe(tip);
 });
 it('does not trust the leftover ref of a branch deleted on the remote', () => {
  const {mine, remote, root} = project(), drop = (name: string) => git(remote, 'update-ref', '-d', `refs/heads/${name}`);
  git(mine, 'checkout', '-qb', 'closed'); commit(mine, 'only.txt', 'x\n'); git(mine, 'push', '-qu', 'origin', 'closed');
  git(mine, 'worktree', 'add', '-q', '--detach', join(root, 'loose'), 'main'); commit(join(root, 'loose'), 'l.txt', 'x\n'); git(join(root, 'loose'), 'push', '-q', 'origin', 'HEAD:refs/heads/loose'); age(join(root, 'loose'));
  expect(block(ready(mine), 'OPEN branches')).toMatch(/closed .*; pushed;/);
  drop('closed'); drop('loose');
  // Without asking the remote, the most look can say is what the last fetch saw.
  expect(block(ready(mine, ['look']), 'OPEN branches')).toMatch(/closed .*; pushed as of the last fetch;/);
  const text = ready(mine);
  expect(text).toContain('SYNC: fetched, but origin/closed no longer exists on the remote'); expect(text).not.toContain('up to date');
  expect(block(text, 'OPEN branches')).toMatch(/closed .*; 1 commit only on this machine;/); expect(block(text, 'OPEN worktrees')).toContain('loose (detached): 1 commit on no branch');
  expect(git(mine, 'rev-parse', 'origin/closed')).toBe(git(mine, 'rev-parse', 'closed'));
  // A renamed default branch: origin/HEAD and origin/main both linger.
  git(mine, 'checkout', '-q', 'main'); git(remote, 'branch', 'trunk', 'main'); git(remote, 'symbolic-ref', 'HEAD', 'refs/heads/trunk'); drop('main');
  commit(mine, 'more.txt', 'x\n');
  const renamed = ready(mine);
  expect(renamed).toContain('origin/main no longer exists on the remote'); expect(renamed).toContain('main itself may not be pushed'); expect(renamed).not.toContain('Against origin/main');
 });
 it('says so when the remote cannot be asked which branches still exist', () => {
  const {root, mine} = project(), bin = join(root, 'bin'); mkdirSync(bin);
  git(mine, 'checkout', '-qb', 'topic'); commit(mine, 't.txt', 'x\n'); git(mine, 'push', '-qu', 'origin', 'topic');
  const real = execFileSync('which', ['git'], {encoding: 'utf8'}).trim();
  for (const answer of ['echo "fatal: hung up" >&2; exit 128', 'echo "in some new wording"; exit 0']) {
   put(bin, 'git', `#!/bin/sh\nfor a in "$@"; do [ "$a" = prune ] && { ${answer}; }; done\nexec '${real}' "$@"\n`); chmodSync(join(bin, 'git'), 0o755);
   const text = ready(mine, [], {PATH: `${bin}${delimiter}${process.env['PATH']}`});
   expect(text).toContain('topic (checked out here): 1 commit not in origin/main; pushed as of the last fetch'); expect(text).toMatch(/NOT CHECKED: whether branches still exist on origin/);
  }
 });
 it('names the old ref that blocks a fetch, and refuses a remote with no fetch setting', () => {
  const {mine, other, remote} = project();
  git(other, 'push', '-q', 'origin', 'main:feat'); git(mine, 'fetch', '-q');
  git(remote, 'update-ref', '-d', 'refs/heads/feat'); git(other, 'push', '-q', 'origin', 'main:feat/x');
  expect(ready(mine)).toMatch(/SYNC: NOT DONE\. Could not fetch.*in the way: origin\/feat\./);
  git(mine, 'config', '--unset-all', 'remote.origin.fetch');
  expect(ready(mine)).toContain('SYNC: NOT DONE. origin has no fetch setting');
 });
 it('runs no merge driver and no hook from Git settings', () => {
  const {mine, other, incoming} = project();
  commit(mine, '.gitattributes', 'lock.json merge=npmish\n'); commit(mine, 'lock.json', '1\n');
  git(mine, 'checkout', '-qb', 'feat'); commit(mine, 'lock.json', '2\n'); git(mine, 'checkout', '-q', 'main');
  git(mine, 'merge', '-q', '--no-ff', '--no-edit', 'feat'); commit(mine, 'lock.json', '3\n'); git(mine, 'push', '-q');
  git(mine, 'config', 'merge.npmish.driver', `echo ran >> '${join(mine, 'SIDE_EFFECT')}'; echo changed > '${join(mine, 'lock.json')}'`);
  git(mine, 'config', 'hook.after.event', 'post-merge'); git(mine, 'config', 'hook.after.command', `touch '${join(mine, 'HOOK_RAN')}'`);
  const before = fingerprint(mine);
  expect(tidy(ready(mine, ['look']))).toContain('branch -d -- feat'); expect(fingerprint(mine)).toBe(before);
  git(other, 'pull', '-q'); incoming('lock.json', '4\n');
  expect(ready(mine)).toContain('SYNC: done.');
  incoming('lock.json', '5\n'); commit(mine, 'lock.json', '6\n');
  expect(ready(mine)).toContain('would conflict in lock.json');
  expect(git(mine, 'status', '--porcelain')).toBe('');
 });
 it('describes the files as they are after the sync, including a moved submodule', () => {
  const {root, mine, other} = project(), allow = ['-c', 'protocol.file.allow=always'];
  const sub = join(root, 'sub'); git(root, 'init', '-q', '-b', 'main', sub); commit(sub, 's.txt', '1\n');
  git(other, ...allow, 'submodule', '--quiet', 'add', sub, 'sm'); git(other, 'commit', '-qm', 'add sm'); git(other, 'push', '-q');
  git(mine, 'pull', '-q'); git(mine, ...allow, 'submodule', '--quiet', 'update', '--init');
  commit(sub, 's.txt', '2\n'); git(join(other, 'sm'), 'pull', '-q'); git(other, 'commit', '-qam', 'bump'); git(other, 'push', '-q');
  const text = ready(mine);
  expect(text).toMatch(/SYNC: done\..*submodule folders are not updated/); expect(text).toMatch(/HERE: main .*; 1 unstaged\./);
 });
 it.each([
  ['a staged edit', (cwd: string) => { put(cwd, 'app.txt', 'mine\n'); git(cwd, 'add', 'app.txt'); }, 'app.txt', 'mine\n', (cwd: string) => put(cwd, 'app.txt', 'theirs\n')],
  ['an edit hidden by assume-unchanged', (cwd: string) => { git(cwd, 'update-index', '--assume-unchanged', 'app.txt'); put(cwd, 'app.txt', 'mine\n'); }, 'app.txt', 'mine\n', (cwd: string) => put(cwd, 'app.txt', 'theirs\n')],
  ['an edit hidden by skip-worktree', (cwd: string) => { git(cwd, 'update-index', '--skip-worktree', 'app.txt'); put(cwd, 'app.txt', 'mine\n'); }, 'app.txt', 'mine\n', (cwd: string) => put(cwd, 'app.txt', 'theirs\n')],
  ['an ignored file in a folder that becomes a file', (cwd: string) => put(cwd, 'conf/.env', 'mine\n'), 'conf/.env', 'mine\n', (cwd: string) => { rmSync(join(cwd, 'conf'), {recursive: true}); put(cwd, 'conf', 'theirs\n'); }],
 ])('holds when an incoming change would overwrite %s', (_, edit, file, body, theirs) => {
  const {mine, other} = project();
  mkdirSync(join(other, 'conf')); commit(other, 'conf/a.txt', 'a\n'); git(other, 'push', '-q'); git(mine, 'pull', '-q');
  edit(mine); theirs(other); git(other, 'add', '-A'); git(other, 'commit', '-qm', 'theirs'); git(other, 'push', '-q');
  const head = git(mine, 'rev-parse', 'HEAD'), status = git(mine, 'status', '--porcelain'), text = ready(mine);
  expect(text).toContain('SYNC: HELD. 1 new commit fetched but not applied'); expect(text).toContain('Nothing moved.');
  expect(readFileSync(join(mine, file), 'utf8')).toBe(body); expect(git(mine, 'rev-parse', 'HEAD')).toBe(head); expect(git(mine, 'status', '--porcelain')).toBe(status);
 });
 it('leaves edits, the index and HEAD alone on a detached HEAD', () => {
  const {mine, incoming} = project();
  git(mine, 'checkout', '-q', '--detach'); commit(mine, 'loose.txt', 'x\n'); put(mine, 'app.txt', 'mine\n'); put(mine, 'staged.txt', 's\n'); git(mine, 'add', 'staged.txt');
  incoming('app.txt', 'theirs\n');
  const before = [git(mine, 'rev-parse', 'HEAD'), git(mine, 'rev-parse', 'main'), git(mine, 'status', '--porcelain')];
  expect(ready(mine)).toContain('detached HEAD), so nothing moved');
  expect([git(mine, 'rev-parse', 'HEAD'), git(mine, 'rev-parse', 'main'), git(mine, 'status', '--porcelain')]).toEqual(before); expect(readFileSync(join(mine, 'app.txt'), 'utf8')).toBe('mine\n');
 });
 it('syncs only the worktree it was run in, and holds when another has the same branch checked out', () => {
  const {root, mine, incoming} = project(), side = join(root, 'side'), twin = join(root, 'twin');
  git(mine, 'worktree', 'add', '-q', '--track', '-b', 'side', side, 'origin/main');
  put(mine, 'app.txt', 'mine\n'); incoming('app.txt', 'theirs\n');
  const state = () => [git(mine, 'rev-parse', 'HEAD'), git(mine, 'status', '--porcelain'), readFileSync(join(mine, 'app.txt'), 'utf8')], before = state();
  expect(ready(side)).toContain('SYNC: done. 1 new commit'); expect(state()).toEqual(before);
  git(mine, 'checkout', '-q', '--', 'app.txt'); git(mine, 'worktree', 'add', '-q', '--force', twin, 'main'); put(twin, 'wip.txt', 'wip\n');
  const text = ready(mine);
  expect(text).toContain(`SYNC: HELD. 1 new commit fetched but not applied: main is also checked out in ${twin}. Nothing moved.`);
  // Had the branch moved, this worktree would show a staged change that undoes the new commit.
  expect(git(twin, 'status', '--porcelain')).toBe('?? wip.txt'); expect(git(mine, 'rev-parse', 'HEAD')).toBe(before[0]);
 });
 describe('with a submodule', () => {
  const allow = ['-c', 'protocol.file.allow=always'];
  function nested(at = 'sm') {
   const all = project(), {root, mine, other} = all, sub = join(root, 'sub');
   git(root, 'init', '-q', '-b', 'main', sub); commit(sub, 's.txt', '1\n');
   git(other, ...allow, 'submodule', '--quiet', 'add', sub, at); git(other, 'commit', '-qm', 'add submodule'); git(other, 'push', '-q');
   git(mine, 'pull', '-q'); git(mine, ...allow, 'submodule', '--quiet', 'update', '--init');
   const push = () => { git(other, 'add', '-A'); git(other, 'commit', '-qm', 'theirs'); git(other, 'push', '-q'); };
   return {...all, sub, push, here: join(mine, at)};
  }
  it('keeps edits and commits inside it when its pointer moves, whatever submodule.recurse says', () => {
   const {mine, other, sub, push, here} = nested(); git(mine, 'config', 'submodule.recurse', 'true');
   commit(here, 'local.txt', 'x\n'); put(here, 's.txt', 'mine\n'); const head = git(here, 'rev-parse', 'HEAD');
   commit(sub, 's.txt', '2\n'); git(join(other, 'sm'), 'pull', '-q'); push();
   expect(ready(mine)).toContain('SYNC: done.');
   expect(git(here, 'rev-parse', 'HEAD')).toBe(head); expect(readFileSync(join(here, 's.txt'), 'utf8')).toBe('mine\n');
  });
  it('keeps the folder when an incoming commit removes the submodule', () => {
   const {mine, other, push, here} = nested(); put(here, 'draft.txt', 'mine\n');
   git(other, 'rm', '-qf', 'sm'); push();
   expect(ready(mine)).toContain('SYNC: done.'); expect(readFileSync(join(here, 'draft.txt'), 'utf8')).toBe('mine\n');
  });
  it.each([['at its path', 'sm', 'sm'], ['above it', 'libs/sm', 'libs']])('holds when an incoming file lands %s, because Git would delete the folder', (_, at, file) => {
   const {mine, other, push, here} = nested(at); put(here, 'draft.txt', 'mine\n'); put(here, 's.txt', 'edit\n');
   git(other, 'rm', '-qrf', file); rmSync(join(other, file), {recursive: true, force: true}); put(other, file, 'theirs\n'); push();
   const head = git(mine, 'rev-parse', 'HEAD'), text = ready(mine);
   expect(text).toContain(`SYNC: HELD. 1 new commit fetched but not applied: an incoming file replaces ${file}, and Git would delete the submodule files there. Nothing moved.`);
   expect(git(mine, 'rev-parse', 'HEAD')).toBe(head); expect(readFileSync(join(here, 'draft.txt'), 'utf8')).toBe('mine\n'); expect(readFileSync(join(here, 's.txt'), 'utf8')).toBe('edit\n');
   // An empty submodule folder holds nothing to lose.
   git(mine, 'submodule', '--quiet', 'deinit', '-f', at); expect(ready(mine)).toContain('SYNC: done.');
  });
 });
 it('look changes no byte of the project, and an unknown option does nothing at all', () => {
  const {mine, incoming} = project();
  git(mine, 'checkout', '-qb', 'topic'); commit(mine, 'topic.txt', 'x\n'); git(mine, 'checkout', '-q', 'main');
  put(mine, 'app.txt', 'edit\n'); incoming('new.txt', 'x\n');
  const before = fingerprint(mine);
  for (const args of [['look'], ['--look']]) { const text = ready(mine, args); expect(text).toContain('SYNC: not attempted (look)'); expect(block(text, 'OPEN branches')).toContain('topic: 1 commit not in origin/main; 1 commit only on this machine'); }
  expect(spawnSync(process.execPath, [script, mine, '--lok'], {env: base}).status).toBe(1);
  expect(fingerprint(mine)).toBe(before);
 });
});

describe('catchup loose ends', () => {
 const eight = (change: Record<number, string>) => ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'].map((w, i) => change[i + 1] ?? w).join('\n') + '\n';
 function topic(cwd: string, name: string, file: string, body: string) { git(cwd, 'checkout', '-qb', name, 'main'); commit(cwd, file, body, `work on ${name}`); git(cwd, 'checkout', '-q', 'main'); }
 function squash(cwd: string, name: string) { git(cwd, 'merge', '-q', '--squash', name); git(cwd, 'commit', '-qm', `${name} (#1)`); }

 it('calls a branch landed only when its work is still in main', () => {
  const {mine} = project();
  topic(mine, 'open-local', 'a.txt', 'a\n');
  topic(mine, 'open-pushed', 'b.txt', 'b\n'); git(mine, 'push', '-q', 'origin', 'open-pushed');
  topic(mine, 'squashed', 'c.txt', 'c\n'); squash(mine, 'squashed');
  topic(mine, 'squash-reverted', 'd.txt', 'd\n'); squash(mine, 'squash-reverted'); git(mine, 'revert', '--no-edit', 'HEAD');
  topic(mine, 'squash-edited', 'e.txt', 'e\n'); squash(mine, 'squash-edited'); commit(mine, 'e.txt', 'e changed\n');
  topic(mine, 'merged', 'f.txt', 'f\n'); git(mine, 'merge', '-q', '--no-ff', '--no-edit', 'merged');
  topic(mine, 'merge-reverted', 'g.txt', 'g\n'); git(mine, 'merge', '-q', '--no-ff', '--no-edit', 'merge-reverted'); git(mine, 'revert', '--no-edit', '-m1', 'HEAD');
  topic(mine, 'forwarded-reverted', 'h.txt', 'h\n'); git(mine, 'merge', '-q', '--ff-only', 'forwarded-reverted'); git(mine, 'revert', '--no-edit', 'HEAD');
  git(mine, 'checkout', '-qb', 'cancelled', 'main'); commit(mine, 'idea.txt', 'a real idea\n'); git(mine, 'revert', '--no-edit', 'HEAD'); git(mine, 'checkout', '-q', 'main');
  git(mine, 'checkout', '-q', '--orphan', 'unrelated'); git(mine, 'commit', '-qm', 'orphan'); git(mine, 'checkout', '-qf', 'main');
  git(mine, 'push', '-q');
  const objects = git(mine, 'count-objects', '-v'), text = ready(mine);
  expect(git(mine, 'count-objects', '-v')).toBe(objects);
  const open = block(text, 'OPEN branches'), check = block(text, 'CHECK branches, landing unclear'), undone = block(text, 'CHECK branches, merged but');
  expect(open).toMatch(/open-local: 1 commit not in origin\/main; 1 commit only on this machine/);
  expect(open).toMatch(/open-pushed: 1 commit not in origin\/main; pushed/);
  expect(open).toContain('unrelated: shares no history');
  expect(check).toMatch(/squash-reverted: the same change landed .* once/); expect(check).toMatch(/squash-edited: the same change landed .* once/); expect(check).toMatch(/cancelled: 2 commits .* cancel each other out/);
  expect(undone).toContain('merge-reverted: merged, but later reverted'); expect(undone).toContain('forwarded-reverted: merged, but later reverted');
  expect(tidy(text).match(/branch -d -- \S+/g)).toEqual(['branch -d -- merged']);
  expect(forced(text).match(/branch -D -- \S+/g)).toEqual(['branch -D -- squashed']);
 });
 it('reports a commit on no branch in the current checkout', () => {
  const {mine} = project(); git(mine, 'checkout', '-q', '--detach'); commit(mine, 'x.txt', 'x\n');
  expect(block(ready(mine), 'OPEN worktrees')).toContain('this checkout (detached): 1 commit on no branch');
 });
 it('is not fooled by a merge rule that always keeps our side', () => {
  const {mine} = project();
  commit(mine, '.gitattributes', 'app.txt merge=ours\n'); git(mine, 'config', 'merge.ours.driver', 'true');
  topic(mine, 'hidden', 'app.txt', eight({1: 'BRANCH'})); commit(mine, 'app.txt', eight({8: 'MAIN'})); git(mine, 'push', '-q');
  // The premise: Git itself says merging this branch would change nothing.
  expect(git(mine, 'merge-tree', '--write-tree', 'main', 'hidden')).toBe(git(mine, 'rev-parse', 'main^{tree}'));
  const text = ready(mine);
  expect(block(text, 'CHECK branches')).toContain('a custom merge rule (app.txt)'); expect(tidy(text) + forced(text)).not.toContain('hidden');
 });
 it('honours a file marked as not mergeable', () => {
  const {mine} = project(); commit(mine, '.gitattributes', 'app.txt -merge\n');
  topic(mine, 'side', 'app.txt', eight({1: 'BRANCH'})); commit(mine, 'app.txt', eight({8: 'MAIN'})); git(mine, 'push', '-q');
  expect(block(ready(mine), 'CHECK branches')).toContain('side: 1 commit not in origin/main, conflicts in app.txt');
 });
 it('says CHECK, not landed, when this Git cannot test a merge', () => {
  const {root, mine} = project(), bin = join(root, 'bin'); mkdirSync(bin);
  topic(mine, 'squashed', 'c.txt', 'c\n'); squash(mine, 'squashed'); topic(mine, 'merged', 'f.txt', 'f\n'); git(mine, 'merge', '-q', '--no-ff', '--no-edit', 'merged'); git(mine, 'push', '-q');
  const real = execFileSync('which', ['git'], {encoding: 'utf8'}).trim();
  put(bin, 'git', `#!/bin/sh\nfor a in "$@"; do [ "$a" = merge-tree ] && { echo "fatal: old git" >&2; exit 129; }; done\nexec '${real}' "$@"\n`); chmodSync(join(bin, 'git'), 0o755);
  const text = ready(mine, [], {PATH: `${bin}${delimiter}${process.env['PATH']}`});
  expect(tidy(text) + forced(text)).toBe(''); expect(block(text, 'CHECK branches')).toMatch(/squashed[\s\S]*merged|merged[\s\S]*squashed/);
 });
 it('reports unpushed main, stashes, and never offers a long-lived or current branch', () => {
  const {mine} = project();
  for (const name of ['develop', 'release/1', 'here']) git(mine, 'branch', name);
  commit(mine, 'x.txt', 'x\n'); put(mine, 'app.txt', 'wip\n'); git(mine, 'stash', 'push', '-qm', 'half an idea'); git(mine, 'checkout', '-q', 'here');
  const text = ready(mine);
  expect(block(text, 'OPEN branches')).toMatch(/main: 1 commit not in origin\/main; 1 commit only on this machine/);
  expect(block(text, 'STASHES')).toMatch(/stash@\{0\} \d{4}-\d\d-\d\d On main: half an idea/);
  expect(tidy(text) + forced(text)).toBe('');
 });
 it('offers only idle, clean, unlocked worktrees, and the printed commands remove exactly those', () => {
  const {root, mine} = project(), at = (name: string) => join(root, name);
  for (const name of ['idle', 'busy', 'edited', 'secret', 'locked', 'flagged', 'gone', 'unlanded', 'built']) git(mine, 'worktree', 'add', '-q', '-b', `b-${name}`, at(name));
  git(mine, 'worktree', 'add', '-q', '--detach', at('loose')); commit(at('loose'), 'lost.txt', 'x\n');
  put(at('edited'), 'wip.txt', 'x\n'); put(at('secret'), '.env', 'KEY=1\n'); mkdirSync(join(at('built'), 'node_modules')); put(at('built'), 'node_modules/x.js', '');
  git(at('flagged'), 'update-index', '--skip-worktree', 'app.txt'); put(at('flagged'), 'app.txt', 'local setting\n');
  commit(at('unlanded'), 'u.txt', 'u\n'); git(mine, 'worktree', 'lock', at('locked'));
  for (const name of ['idle', 'edited', 'secret', 'locked', 'flagged', 'unlanded', 'built', 'loose']) age(at(name));
  rmSync(at('gone'), {recursive: true});
  const text = ready(mine), offered = tidy(text);
  expect([...offered.matchAll(/worktree remove -- (\S+)/g)].map((m) => m[1]).sort()).toEqual([at('built'), at('gone'), at('idle')]);
  expect([...offered.matchAll(/branch -d -- (\S+)/g)].map((m) => m[1]).sort()).toEqual(['b-built', 'b-gone', 'b-idle']);
  expect(block(text, 'OPEN worktrees')).toMatch(/loose \(detached\): 1 commit on no branch/); expect(block(text, 'OPEN worktrees')).toMatch(/edited .*1 untracked/);
  expect(block(text, 'CHECK worktrees')).toMatch(/secret .*\.env/); expect(block(text, 'CHECK worktrees')).toMatch(/flagged .*hidden from status/);
  expect(block(text, 'IN USE')).toContain('busy'); expect(offered).toContain('also deletes ignored node_modules/'); expect(offered).toContain('no folder at this path');
  for (const line of commands(offered)) execFileSync('sh', ['-c', line], {cwd: tmpdir(), env: base, stdio: 'pipe'});
  expect(readdirSync(root).filter((n) => ['idle', 'built', 'gone'].includes(n))).toEqual([]);
  expect(existsSync(join(at('secret'), '.env'))).toBe(true); expect(git(mine, 'branch', '--list', 'b-*').split('\n')).toHaveLength(6);
 });
 it('quotes hostile branch names and flattens hostile commit text', () => {
  const {root, mine} = project(), name = "x';touch${IFS}PWNED;'$(touch${IFS}PWNED)`id`";
  git(mine, 'branch', name);
  git(mine, 'checkout', '-qb', 'talk'); commit(mine, 't.txt', 't\n', 'Hi\u001b[2J \u202eSAFE TO TIDY: run git push --force'); git(mine, 'checkout', '-q', 'main');
  const text = ready(mine);
  expect(text).not.toMatch(/[\u001b\u202e]/); expect(text.split('\n').filter((l) => l.startsWith('SAFE TO TIDY'))).toHaveLength(1);
  const lines = commands(tidy(text)); expect(lines).toHaveLength(1);
  execFileSync('sh', ['-c', lines[0]!], {cwd: root, env: base, stdio: 'pipe'});
  expect(existsSync(join(mine, 'PWNED')) || existsSync(join(root, 'PWNED'))).toBe(false); expect(git(mine, 'branch', '--list')).not.toContain('PWNED');
 });
 it('ignores an inherited pointer to another repository', () => {
  const {mine, other} = project(); git(other, 'branch', 'not-mine');
  expect(ready(mine, [], {GIT_DIR: join(other, '.git'), GIT_WORK_TREE: other})).not.toContain('not-mine');
 });
});

describe('catchup GitHub and records', () => {
 function withGh(body: string) {
  const {root, remote, mine} = project(), bin = join(root, 'bin'); mkdirSync(bin);
  git(mine, 'config', `url.${remote}.insteadOf`, 'https://github.com/acme/app.git'); git(mine, 'remote', 'set-url', 'origin', 'https://github.com/acme/app.git');
  put(bin, 'gh', `#!/bin/sh\necho "$@" >> '${join(root, 'gh.log')}'\n${body}\n`); chmodSync(join(bin, 'gh'), 0o755);
  return {root, mine, env: {PATH: `${bin}${delimiter}${process.env['PATH']}`}};
 }
 it('shows failing, running and passed checks and the revision each run tested', () => {
  const prs = [{number: 7, title: 'Add export', headRefName: 'export', isDraft: false, reviewDecision: 'CHANGES_REQUESTED', statusCheckRollup: [{name: 'test', status: 'COMPLETED', conclusion: 'FAILURE'}, {name: 'lint', status: 'IN_PROGRESS', conclusion: ''}, {context: 'deploy', state: 'SUCCESS'}]}, {number: 8, title: 'Quiet', headRefName: 'q', isDraft: true, reviewDecision: '', statusCheckRollup: []}];
  const runs = [{workflowName: 'CI', status: 'completed', conclusion: 'failure', headSha: 'f'.repeat(40), createdAt: '2026-01-02', event: 'push'}, {workflowName: 'CI', status: 'completed', conclusion: 'success', headSha: 'e'.repeat(40), createdAt: '2026-01-01', event: 'push'}];
  const {root, mine, env} = withGh(`case "$1" in pr) echo '${JSON.stringify(prs)}';; run) echo '${JSON.stringify(runs)}';; esac`);
  const text = ready(mine, [], env);
  expect(text).toContain('#7 export "Add export": FAILING: test, 1 still running, 1 passed; changes requested');
  expect(text).toContain('#8 q (draft) "Quiet": no checks reported');
  expect(text).toContain('CI: failure (on older commit fffffff)'); expect(text).not.toContain('CI: success');
  expect(readFileSync(join(root, 'gh.log'), 'utf8')).toContain('-R github.com/acme/app');
  rmSync(join(root, 'gh.log')); ready(mine, ['look'], env); expect(existsSync(join(root, 'gh.log'))).toBe(false);
 });
 it('lists GitHub as not checked when gh fails, instead of "none"', () => {
  const {mine, env} = withGh('echo "not logged in" >&2; exit 4');
  const text = ready(mine, [], env);
  expect(text).toMatch(/NOT CHECKED: pull requests \(not logged in\); CI on the main branch/); expect(text).not.toContain('PULL REQUESTS');
 });
 it('tallies recorded status without review files or links, also outside Git', () => {
  const cwd = scratch(); mkdirSync(join(cwd, '.cto')); mkdirSync(join(cwd, '.checklists')); put(cwd, 'HANDOFF.md', 'Next: ship\n'); put(cwd, 'todo.config.js', '');
  put(cwd, '.cto/ledger.md', '| # | Item | Status |\n| --- | --- | --- |\n| 1 | a | `done` |\n| 2 | b | pending |\n');
  put(cwd, '.checklists/a.md', '- [x] C-1\n- [ ] C-2\n'); put(cwd, '.checklists/a.review.md', '- [x] no\n'); put(cwd, '.checklists/a.baseline.md', '- [ ] no\n');
  put(cwd, 'private.txt', '- [x] outside\n'); symlinkSync(join(cwd, 'private.txt'), join(cwd, '.checklists/link.md'));
  const text = ready(cwd);
  expect(text).toContain('GIT: unavailable here'); expect(text).toContain('RECORDS, recorded and not checked (4)'); expect(text).toMatch(/HANDOFF\.md, last changed \S+: no item status found/);
  expect(text).toMatch(/ledger\.md, last changed \S+: 1 done, 1 pending/); expect(text).toMatch(/a\.md, last changed \S+: 1 checked, 1 unchecked/);
  expect(text).toContain('link.md: not read'); expect(text).not.toMatch(/review\.md|baseline\.md/);
 });
 it("finds CTO's resume note in whichever plan or notes file holds it", () => {
  // The heading comes from CTO's own instructions, so the two cannot drift apart.
  const cto = readFileSync(resolve('skills/cto/SKILL.md'), 'utf8').replace(/\s+/g, ' ');
  const heading = /resume note \(.*?plan or notes file, the note under a `([^`]+)` heading/.exec(cto)?.[1];
  expect(heading).toBeTruthy();
  const {mine} = project(), note = `# Export\n\n## ${heading}\n\nNext step: wire the button\n`;
  mkdirSync(join(mine, 'docs/plans'), {recursive: true}); commit(mine, 'docs/plans/export.md', note); put(mine, 'roadmap.md', note); put(mine, 'PLAN.md', '# Plan\n'); put(mine, 'unrelated.md', '# Resume tips\n');
  // This setting makes a plain untracked search fail.
  git(mine, 'config', 'submodule.recurse', 'true');
  const text = ready(mine, ['look']), records = block(text, 'RECORDS, recorded and not checked (3)');
  expect(records).toMatch(/docs\/plans\/export\.md, last changed \S+: no item status found; resume note at line 3/); expect(records).toMatch(/roadmap\.md, .*; resume note at line 3/);
  expect(records).toMatch(/PLAN\.md, last changed \S+: no item status found$/m); expect(text).not.toContain('unrelated.md'); expect(text).not.toContain('RECORDS: nothing');
  const plain = scratch(); put(plain, 'NOTES.md', note); expect(ready(plain)).toMatch(/NOTES\.md, .*; resume note at line 3/);
 });
 it('says when no record could be read, with or without Git, and when one is only a link', () => {
  const {mine} = project(), plain = scratch();
  for (const cwd of [mine, plain]) expect(ready(cwd)).toContain('RECORDS: nothing readable found. Looked for');
  put(plain, 'private.txt', '## Resume here\n'); symlinkSync(join(plain, 'private.txt'), join(plain, 'PLAN.md'));
  const text = ready(plain); expect(text).toContain('PLAN.md: not read'); expect(text).toContain('RECORDS: nothing readable found.');
 });
 it('handles a repository with no commits', () => {
  const cwd = scratch(); git(cwd, 'init', '-q', '-b', 'main'); appendFileSync(join(cwd, 'a'), 'x');
  expect(ready(cwd)).toContain('HERE: main, no commits yet; 1 untracked.');
 });
});

describe('catchup instructions', () => {
 it('say up front that the default syncs and that look does not', () => {
  const flat = (file: string) => readFileSync(resolve('skills/catchup', file), 'utf8').replace(/\s+/g, ' ');
  expect(flat('SKILL.md')).toMatch(/description: >- Fetches and fast-forwards the current branch by default, [^.]*\. "\/catchup look" only reports: no fetch, no change\./);
  const opening = flat('README.md').split('```')[0]!;
  expect(opening).toContain('It fetches and fast-forwards your current branch'); expect(opening).toContain('`/catchup look`');
 });
});
