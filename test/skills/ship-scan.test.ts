import {afterEach, describe, expect, it} from 'vitest';
import {chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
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
 it('flags a local file that a later commit removed, because the push still publishes it', () => {
  const {cwd, git} = repo();
  const scan = () => node(script('ship', 'scan-release.mjs'), ['HEAD~2'], cwd);
  writeFileSync(join(cwd, '.env'), 'DATABASE_URL=postgres://app:correcthorse@db.example.invalid/prod\n'); git('add', '-A'); git('commit', '-qm', 'env');
  git('rm', '-q', '--cached', '.env'); writeFileSync(join(cwd, '.gitignore'), '.env\n'); git('add', '.gitignore'); git('commit', '-qm', 'untrack');
  const result = scan();
  expect(result.status, result.stdout).toBe(1);
  expect(result.stdout).toContain('HIT local-file .env (carried by an outgoing commit, so pushing publishes it)');
  // Deleting a file that was published earlier carries nothing new.
  git('rm', '-q', '.gitignore'); git('commit', '-qm', 'drop ignore'); writeFileSync(join(cwd, '.git/info/exclude'), '.env\n');
  const after = node(script('ship', 'scan-release.mjs'), ['HEAD~1'], cwd);
  expect(after.status, after.stdout).toBe(0);
 });
 it('never calls a file uncommitted when an outgoing commit carries it, even if it is still on disk or staged again', () => {
  const {cwd, git} = repo();
  const env = (base: string) => node(script('ship', 'scan-release.mjs'), [base], cwd).stdout.split('\n').filter(line => line.includes('.env') && line.startsWith('HIT'));
  const history = ['HIT local-file .env (carried by an outgoing commit, so pushing publishes it)'];
  writeFileSync(join(cwd, '.env'), 'A=1\n'); expect(env('HEAD')).toEqual([]);
  writeFileSync(join(cwd, 'b.js'), 'export const b = 1;\n'); git('add', 'b.js'); git('commit', '-qm', 'b');
  expect(env('HEAD~1')).toEqual(['HIT local-file .env (not committed)']);
  git('add', '.env'); git('commit', '-qm', 'env'); expect(env('HEAD~1')).toEqual(['HIT local-file .env']);
  git('rm', '-q', '--cached', '.env'); git('commit', '-qm', 'untrack'); expect(env('HEAD~2')).toEqual(history);
  git('add', '.env'); expect(env('HEAD~2')).toEqual(history);
 });
 it('does not flag the deletion of a local file that was already published', () => {
  const {cwd, git} = repo();
  writeFileSync(join(cwd, '.env'), 'A=1\n'); git('add', '-A'); git('commit', '-qm', 'env');
  git('rm', '-q', '.env'); git('commit', '-qm', 'drop');
  const result = node(script('ship', 'scan-release.mjs'), ['HEAD~1'], cwd);
  expect(result.status, result.stdout).toBe(0);
 });
 it('flags a local file that appears only in a merge commit and is removed later', () => {
  const {cwd, git} = repo();
  git('checkout', '-qb', 'side'); writeFileSync(join(cwd, 'side.js'), 'export const s = 1;\n'); git('add', '-A'); git('commit', '-qm', 'side');
  git('checkout', '-q', 'main'); git('merge', '-q', '--no-ff', '--no-commit', 'side'); writeFileSync(join(cwd, 'server.pem'), 'x\n'); git('add', '-A'); git('commit', '-qm', 'merge');
  git('rm', '-q', 'server.pem'); git('commit', '-qm', 'drop');
  const result = node(script('ship', 'scan-release.mjs'), ['HEAD~2'], cwd);
  expect(result.status, result.stdout).toBe(1); expect(result.stdout).toContain('HIT local-file server.pem (carried by an outgoing commit');
 });
 // The merge commit's own edit: made while merging, then removed by a later commit, so only the merge still holds it.
 const mergeEdit = (edit: string, {sides = 1, shared = 'base\n', after = 'base\n', name = 'c.js'} = {}) => {
  const {cwd, git} = repo(); writeFileSync(join(cwd, name), shared); git('add', '-A'); git('commit', '-qm', 'shared'); const base = git('rev-parse', 'HEAD').trim();
  const branches = Array.from({length: sides}, (_, i) => `side${i}`);
  for (const branch of branches) { git('switch', '-q', '-c', branch, 'main'); writeFileSync(join(cwd, `${branch}.js`), '1\n'); git('add', '-A'); git('commit', '-qm', branch); }
  git('switch', '-q', 'main'); writeFileSync(join(cwd, 'm.js'), '1\n'); git('add', '-A'); git('commit', '-qm', 'm');
  git('merge', '-q', '--no-ff', '--no-commit', ...branches); writeFileSync(join(cwd, name), edit); git('add', '-A'); git('commit', '-qm', 'merge');
  expect(git('rev-list', '--parents', '-1', 'HEAD').trim().split(' ')).toHaveLength(sides + 2);
  writeFileSync(join(cwd, name), after); git('commit', '-qam', 'later');
  return node(script('ship', 'scan-release.mjs'), [base], cwd);
 };
 it.each([['two branches', 1], ['three branches', 2]])('flags a key and a conflict marker added while merging %s and removed later', (_, sides) => {
  const result = mergeEdit('base\nconst k = "AKIAABCDEFGHIJKLMNOP";\n<<<<<<< HEAD\n', {sides});
  expect(result.status, result.stdout).toBe(1);
  expect(result.stdout).toContain('HIT aws-key c.js:2 AKIA'); expect(result.stdout).toContain('HIT conflict-marker c.js:3');
 });
 it('reads a file Git treats as binary when it was edited while merging', () => {
  const result = mergeEdit('a\0\nAKIAABCDEFGHIJKLMNOP\n', {shared: 'a\0\n', after: 'a\0\n', name: 'data.bin'});
  expect(result.status, result.stdout).toBe(1); expect(result.stdout).toContain('HIT aws-key data.bin:2 AKIA');
 });
 it('does not blame a merge for a line one of its parents already had', () => {
  const published = 'const k = "AKIAABCDEFGHIJKLMNOP";\n', result = mergeEdit(`${published}const b = 2;\n`, {shared: published, after: published});
  expect(result.status, result.stdout).toBe(0); expect(result.stdout).toContain('SCAN CLEAN');
 });
 const pem = (body: string) => `-----BEGIN RSA PRIVATE KEY-----\n${body}\n-----END RSA PRIVATE KEY-----\n`;
 it.each([
  ['a new private key beside a mention of its header', 'Never commit -----BEGIN RSA PRIVATE KEY----- files\n-----BEGIN RSA PRIVATE KEY-----\n', pem('bmV3'), 'private-key new.txt:1'],
  ['a new password that begins a longer published one', 'db_password = Summer2026-staging\n', 'db_password = Summer2026\n', 'assigned-secret new.txt:1'],
 ])('still flags %s in another file', (_, published, edit, hit) => {
  const {cwd, git} = repo(); writeFileSync(join(cwd, 'published.txt'), published); git('add', '-A'); git('commit', '-qm', 'p'); git('branch', 'published');
  git('switch', '-q', '-c', 'side'); writeFileSync(join(cwd, 's.js'), '1\n'); git('add', '-A'); git('commit', '-qm', 's');
  git('switch', '-q', 'main'); writeFileSync(join(cwd, 'm.js'), '1\n'); git('add', '-A'); git('commit', '-qm', 'm'); git('merge', '-q', '--no-ff', '--no-commit', 'side');
  writeFileSync(join(cwd, 'new.txt'), edit); git('add', '-A'); git('commit', '-qm', 'merge'); git('rm', '-q', 'new.txt'); git('commit', '-qm', 'later');
  const result = node(script('ship', 'scan-release.mjs'), ['published'], cwd);
  expect(result.status, result.stdout).toBe(1); expect(result.stdout).toContain(`HIT ${hit}`);
 });
 it('does not blame a merge for a published last line with Windows line endings', () => {
  const published = 'a\r\nconst k = "AKIAABCDEFGHIJKLMNOP";\r\n', result = mergeEdit(`${published}b\r\n`, {shared: published, after: published});
  expect(result.status, result.stdout).toBe(0);
 });
 it('reads a file whose merge conflict is not resolved yet', () => {
  const {cwd, git} = repo(); git('branch', 'published'); git('switch', '-q', '-c', 'side'); writeFileSync(join(cwd, 'a.js'), 'side\n'); git('commit', '-qam', 'side');
  git('switch', '-q', 'main'); writeFileSync(join(cwd, 'a.js'), 'main\n'); git('commit', '-qam', 'main'); expect(() => git('merge', '-q', 'side')).toThrow();
  const scan = () => node(script('ship', 'scan-release.mjs'), ['published'], cwd);
  expect(scan().stdout).toContain('HIT conflict-marker a.js:1 (not committed)');
  writeFileSync(join(cwd, 'a.js'), 'main\nconst k = "AKIAABCDEFGHIJKLMNOP";\n'); expect(git('status', '--porcelain')).toContain('UU a.js');
  const result = scan(); expect(result.status, result.stdout).toBe(1); expect(result.stdout).toContain('HIT aws-key a.js:2 AKIA… (not committed)');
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

 const planted = 'const k = "AKIAABCDEFGHIJKLMNOP";\n';
 const scan = (cwd: string, ...args: string[]) => node(script('ship', 'scan-release.mjs'), args, cwd);
 function withPlantedKey() {
  const {cwd, git} = repo();
  writeFileSync(join(cwd, 'k.js'), planted); git('add', '-A'); git('commit', '-qm', 'k');
  return {cwd, git};
 }
 function expectUnavailable(result: ReturnType<typeof scan>, reason: string) {
  expect(result.status, result.stdout).toBe(2);
  expect(result.stdout).toMatch(/^SCAN UNAVAILABLE \| reason=/); expect(result.stdout).toContain(reason);
  expect(result.stdout).not.toContain('CLEAN');
 }
 it.each(['origin/mian', 'deadbeef'.repeat(5), '', '--all', 'HEAD:k.js'])('never reports clean when the base %j is not a commit', (base) => {
  expectUnavailable(scan(withPlantedKey().cwd, base), 'is not a commit here');
 });
 it('never reports clean when a released object is missing', () => {
  const {cwd, git} = withPlantedKey();
  const id = git('rev-parse', 'HEAD:k.js').trim();
  rmSync(join(cwd, '.git', 'objects', id.slice(0, 2), id.slice(2)), {force: true});
  expectUnavailable(scan(cwd, 'HEAD~1'), 'git log failed');
 });
 it('never reports clean when the histories are unrelated or the diff is too large to read', () => {
  const {cwd, git} = withPlantedKey();
  git('switch', '-q', '--orphan', 'other'); git('commit', '-q', '--allow-empty', '-m', 'other'); git('switch', '-q', 'main');
  expectUnavailable(scan(cwd, 'other'), 'git diff failed');
  writeFileSync(join(cwd, 'big.txt'), 'plain text line\n'.repeat(4_400_000)); git('add', '-A'); git('commit', '-qm', 'big');
  expectUnavailable(scan(cwd, 'HEAD~1'), 'over 64 MB');
 });
 it('still sees the key under personal colour, prefix and external diff settings, and from a subfolder', () => {
  const {cwd, git} = repo();
  for (const [key, value] of [['color.ui', 'always'], ['diff.noprefix', 'true'], ['diff.external', 'true'], ['log.showSignature', 'true']]) git('config', key!, value!);
  mkdirSync(join(cwd, 'sub'));
  writeFileSync(join(cwd, 'a.js'), planted); expect(scan(join(cwd, 'sub')).stdout).toContain('HIT aws-key a.js:1');
  git('commit', '-qam', 'k'); expect(scan(join(cwd, 'sub'), 'HEAD~1').stdout).toContain('HIT aws-key a.js:1');
 });
 it('sees a key added only inside a merge commit, and reports what it cannot scan', () => {
  const {cwd, git} = repo();
  git('switch', '-q', '-c', 'side'); writeFileSync(join(cwd, 's.js'), '1\n'); git('add', '-A'); git('commit', '-qm', 's'); git('switch', '-q', 'main');
  writeFileSync(join(cwd, 'm.js'), '1\n'); git('add', '-A'); git('commit', '-qm', 'm'); git('merge', '-q', '--no-commit', 'side');
  writeFileSync(join(cwd, 'k.js'), planted); git('add', '-A'); git('commit', '-qm', 'merge');
  expect(scan(cwd, 'HEAD~2').stdout).toContain('HIT aws-key k.js:1');
  mkdirSync(join(cwd, 'nested')); execFileSync('git', ['init', '-q'], {cwd: join(cwd, 'nested')});
  expect(scan(cwd).stdout).toContain('HIT not-scanned nested/');
 });
 it('reads files Git treats as binary', () => {
  const {cwd, git} = repo();
  writeFileSync(join(cwd, '.gitattributes'), 'hidden.js -diff\n'); writeFileSync(join(cwd, 'hidden.js'), planted);
  // One very long line used to take minutes.
  writeFileSync(join(cwd, 'blob.bin'), `${planted}\0\0${'a'.repeat(300_000)}`);
  git('add', '-A'); git('commit', '-qm', 'binary');
  const result = scan(cwd, 'HEAD~1');
  expect(result.stdout).toContain('HIT aws-key hidden.js:1'); expect(result.stdout).toContain('HIT aws-key blob.bin:1');
 });
 it('says which hits are not committed, so they are not taken for part of the release', () => {
  const {cwd, git} = repo();
  writeFileSync(join(cwd, 'out.js'), planted); git('add', '-A'); git('commit', '-qm', 'out');
  writeFileSync(join(cwd, 'a.js'), planted); writeFileSync(join(cwd, '.env'), 'X=1\n');
  const result = scan(cwd, 'HEAD~1');
  expect(result.stdout).toMatch(/^HIT aws-key a\.js:1 AKIA… \(not committed\)$/m); expect(result.stdout).toMatch(/^HIT local-file \.env \(not committed\)$/m);
  expect(result.stdout).toMatch(/^HIT aws-key out\.js:1 AKIA…$/m);
 });
 it.skipIf(process.getuid?.() === 0)('never reports clean when an untracked file cannot be read', () => {
  const {cwd} = repo(); writeFileSync(join(cwd, 'u.txt'), 'x\n'); chmodSync(join(cwd, 'u.txt'), 0);
  expectUnavailable(scan(cwd), 'cannot read u.txt');
 });
 // A repository whose remote has `main`, with a key in a commit that is not pushed.
 function withRemote() {
  const {cwd, git} = repo();
  const remote = mkdtempSync(join(tmpdir(), 'skill-scripts-remote-')); temporary.push(remote);
  execFileSync('git', ['init', '-q', '--bare', '-b', 'main', remote]);
  git('remote', 'add', 'origin', remote); git('push', '-q', '-u', 'origin', 'main');
  writeFileSync(join(cwd, 'k.js'), planted); git('add', '-A'); git('commit', '-qm', 'k');
  return {cwd, git, remote};
 }
 const id = (git: ReturnType<typeof repo>['git'], ref = 'HEAD') => git('rev-parse', ref).trim();
 it.each(['HEAD', 'main', '@', 'refs/heads/main', 'light', 'signed', 'the commit id', 'a short id'])('refuses %s as the base while it holds an unpushed commit', (base) => {
  const {cwd, git} = withRemote();
  git('-c', 'tag.gpgSign=false', 'tag', 'light'); git('-c', 'tag.gpgSign=false', 'tag', '-a', 'signed', '-m', 'signed');
  const given = base === 'the commit id' ? id(git) : base === 'a short id' ? id(git).slice(0, 10) : base;
  expectUnavailable(scan(cwd, given), 'use origin/main');
  git('switch', '-q', '-c', 'feature'); expectUnavailable(scan(cwd, given), 'use origin/main');
  expect(scan(cwd, 'origin/main').stdout).toContain('HIT aws-key k.js:1');
 });
 it('names the remote copy of another local branch', () => {
  const {cwd, git} = withRemote();
  git('push', '-q', 'origin', 'origin/main:refs/heads/release'); git('branch', 'release'); git('fetch', '-q', 'origin');
  expectUnavailable(scan(cwd, 'release'), 'use origin/release');
 });
 it('is not fooled by a local branch or tag spelled like the remote branch', () => {
  const {cwd, git} = withRemote();
  git('branch', 'origin/main'); expectUnavailable(scan(cwd, 'origin/main'), 'has commits that are not published');
  git('branch', '-D', 'origin/main'); git('-c', 'tag.gpgSign=false', 'tag', 'origin/main'); expectUnavailable(scan(cwd, 'origin/main'), 'has commits that are not published');
 });
 it('accepts a local branch, tag or commit id once the release branch contains it', () => {
  const {cwd, git} = withRemote(), old = id(git, 'HEAD~1'); git('-c', 'tag.gpgSign=false', 'tag', 'v1', old); git('branch', 'before', old);
  for (const base of [old, 'v1', 'before']) expect(scan(cwd, base).stdout).toMatch(/commits=1 \| .*\n[^]*HIT aws-key k\.js:1/);
 });
 it('refuses a remote-tracking branch that the remote does not match', () => {
  const {cwd, git, remote} = withRemote(), old = id(git, 'HEAD~1');
  // Moved by hand, or left over after the remote was rewritten to take the key out.
  git('update-ref', 'refs/remotes/origin/main', 'HEAD'); expectUnavailable(scan(cwd, 'origin/main'), 'run "git fetch origin main"'); expectUnavailable(scan(cwd), 'run "git fetch origin main"');
  git('push', '-q', 'origin', 'main');
  expect(scan(cwd, 'origin/main').stdout).toContain('SCAN CLEAN | base=origin/main | commits=0');
  execFileSync('git', ['update-ref', 'refs/heads/main', old], {cwd: remote}); expectUnavailable(scan(cwd, 'origin/main'), 'run "git fetch origin main"');
  // A colleague pushed something this clone has never seen.
  const other = execFileSync('git', ['-c', 'user.name=T', '-c', 'user.email=t@example.com', 'commit-tree', `${old}^{tree}`, '-p', old, '-m', 'theirs'], {cwd: remote, encoding: 'utf8'}).trim();
  execFileSync('git', ['update-ref', 'refs/heads/main', other], {cwd: remote}); expectUnavailable(scan(cwd, 'origin/main'), 'run "git fetch origin main"');
  git('fetch', '-q', 'origin', 'main'); expect(scan(cwd, 'origin/main').stdout).toContain('HIT aws-key k.js:1');
 });
 it('uses a tracking branch that is only behind, because it hides nothing', () => {
  const {cwd, git} = withRemote(), old = id(git, 'HEAD~1');
  git('push', '-q', 'origin', 'main'); git('update-ref', 'refs/remotes/origin/main', old);
  expect(scan(cwd, 'origin/main').stdout).toContain('HIT aws-key k.js:1');
 });
 it('refuses a branch deleted from the remote, and a remote that does not answer', () => {
  const {cwd, git, remote} = withRemote();
  git('push', '-q', 'origin', 'main:gone'); execFileSync('git', ['update-ref', '-d', 'refs/heads/gone'], {cwd: remote});
  expectUnavailable(scan(cwd, 'origin/gone'), 'origin has no branch gone now; pass the release branch, such as origin/main');
  git('remote', 'set-url', 'origin', join(remote, 'missing')); expectUnavailable(scan(cwd, 'origin/main'), 'cannot ask origin what is already published');
 });
 it('says which commits another pushed branch leaves out', () => {
  const {cwd, git} = withRemote(); git('switch', '-q', '-c', 'feature'); git('push', '-q', '-u', 'origin', 'feature');
  for (const base of ['origin/feature', '@{upstream}']) {
   const {stdout} = scan(cwd, base);
   expect(stdout).toMatch(/^SCAN CLEAN .* \| not-covered=1$/m); expect(stdout).toContain(`NOT COVERED: 1 commit on ${base} but not on origin/main`);
  }
  expect(scan(cwd, 'origin/main').stdout).toContain('HIT aws-key k.js:1'); expect(scan(cwd, 'origin/main').stdout).not.toContain('NOT COVERED');
 });
 it('scans the whole history when nothing is published: no remote, or an empty one', () => {
  const {cwd, git} = repo(); writeFileSync(join(cwd, 'k.js'), planted); git('add', '-A'); git('commit', '-qm', 'k', '--amend');
  git('config', 'log.showRoot', 'false'); git('rm', '-q', 'k.js'); git('commit', '-qm', 'remove key');
  expect(scan(cwd).stdout).toMatch(/^SCAN HITS \| base=none \(no remote.* \| commits=2 [^]*HIT aws-key k\.js:1/);
  expectUnavailable(scan(cwd, 'main'), 'leave the base out');
  const left = scan(cwd, 'HEAD~1'); expect(left.stdout).toContain('NOT COVERED: 1 commit up to HEAD~1; there is no remote');
  const remote = mkdtempSync(join(tmpdir(), 'skill-scripts-remote-')); temporary.push(remote); execFileSync('git', ['init', '-q', '--bare', '-b', 'main', remote]); git('remote', 'add', 'origin', remote);
  for (const args of [[], ['origin/main']]) expect(scan(cwd, ...args).stdout).toMatch(/^SCAN HITS \| base=none \(nothing is published yet.* \| commits=2 [^]*HIT aws-key k\.js:1/);
  expectUnavailable(scan(cwd, 'main'), 'leave the base out');
 });
 it('scans a repository that has no commit yet', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'skill-scripts-')); temporary.push(cwd); execFileSync('git', ['init', '-q', '-b', 'main'], {cwd});
  writeFileSync(join(cwd, 'k.js'), planted); expect(scan(cwd).stdout).toMatch(/commits=0 [^]*HIT aws-key k\.js:1/);
 });
});
