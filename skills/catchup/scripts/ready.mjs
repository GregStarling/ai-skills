#!/usr/bin/env node
// Sync this checkout safely, then list loose ends across every local branch, worktree and stash.
// Usage: node ready.mjs [project-directory] [look]
//   default  fetch, then fast-forward the current branch only. Never stashes, rebases, switches, prunes or discards.
//   look     local reads only: no fetch, no network, no change to any file, ref or setting. (A test merge can
//            refresh the timestamp of an object Git already stores; it adds none.)
// It only ever prints tidy-up commands; it never runs them. When it cannot tell, it says CHECK, never LANDED.
import { spawnSync } from 'node:child_process';
import { existsSync, lstatSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, statSync, writeSync } from 'node:fs';
import { devNull, tmpdir } from 'node:os';
import { basename, delimiter, join, resolve } from 'node:path';

const argv = process.argv.slice(2);
const look = argv.some((a) => a === 'look' || a === '--look');
const rest = argv.filter((a) => a !== 'look' && a !== '--look');
if (rest.length > 1 || rest.some((a) => a.startsWith('-'))) stop('usage: ready.mjs [project-directory] [look]');
const start = resolve(rest[0] ?? '.');
if (!existsSync(start) || !statSync(start).isDirectory()) stop(`not a directory: ${start}`);
function stop(message) { console.error(message); process.exit(1); }

const DAY = 864e5;
const LONG_LIVED = /^(main|master|trunk|dev|develop|development|staging|stage|production|prod|gh-pages|release([/-].*)?)$/i;
const REBUILDABLE = /^(node_modules|dist|build|out|target|coverage|\.next|\.nuxt|\.turbo|\.cache|\.vite|\.parcel-cache|\.pytest_cache|\.mypy_cache|\.ruff_cache|__pycache__|\.venv|venv|\.gradle|\.DS_Store|.*\.(log|pyc|tsbuildinfo))$/;

// Text from the repository is data: drop control and invisible characters, URL passwords and excess length.
const clean = (text, max = 90) => {
  const line = String(text ?? '').replace(/\/\/[^/@\s]+@/g, '//').replace(/[\p{C}\p{Zl}\p{Zp}]+/gu, ' ').trim();
  return line.length > max ? `${line.slice(0, max - 1)}…` : line;
};
const quote = (text) => (/^[\w./@+-]+$/.test(text) ? text : `'${text.replaceAll("'", "'\\''")}'`);
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : word.endsWith('ch') ? 'es' : 's'}`;
const real = (path) => { try { return realpathSync(path); } catch { return path; } };
const day = (ms) => new Date(ms).toISOString().slice(0, 10);

const env = { ...process.env, LC_ALL: 'C', GIT_OPTIONAL_LOCKS: '0', GIT_TERMINAL_PROMPT: '0', GIT_NO_LAZY_FETCH: '1', GIT_LITERAL_PATHSPECS: '1', GH_PROMPT_DISABLED: '1', GH_NO_UPDATE_NOTIFIER: '1' };
// An inherited pointer to another repository, index or object folder would answer for the wrong project.
for (const key of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_COMMON_DIR', 'GIT_PREFIX', 'GIT_NAMESPACE', 'GIT_OBJECT_DIRECTORY', 'GIT_ALTERNATE_OBJECT_DIRECTORIES', 'GIT_GLOB_PATHSPECS', 'GIT_ICASE_PATHSPECS']) delete env[key];

let root = start;
function run(command, args, { cwd = root, extra = {}, input, timeout = 20_000 } = {}) {
  const r = spawnSync(command, args, { cwd, input, timeout, encoding: 'utf8', maxBuffer: 1 << 27, stdio: [input === undefined ? 'ignore' : 'pipe', 'pipe', 'pipe'], env: { ...env, ...extra } });
  const failure = r.error?.code === 'ETIMEDOUT' ? `no answer after ${timeout / 1000} seconds` : r.error?.code === 'ENOENT' ? `${command} is not installed` : r.error?.message;
  return { ok: !r.error && r.status === 0, code: r.error ? null : r.status, out: (r.stdout ?? '').replace(/\n$/, ''), err: failure ?? (r.stderr ?? '').trim() };
}
const list = (value, separator = '\n') => (value ?? '').split(separator).filter(Boolean);
// Hooks, merge drivers and the file monitor are off so that looking or syncing never runs project code; automatic clean-up
// is off so nothing is pruned. core.hooksPath covers hook files only; newer Git can also define hooks in its settings.
const off = (pattern, setting) => list(run('git', ['config', '--null', '--name-only', '--get-regexp', pattern]).out, '\0').flatMap((key) => ['-c', `${setting(key)}=false`]);
const SAFE = ['--no-optional-locks', '-c', `core.hooksPath=${devNull}`, '-c', 'core.fsmonitor=false', '-c', 'gc.auto=0', '-c', 'maintenance.auto=false', '-c', 'core.quotePath=false', ...off('^hook\\..*\\.command$', (key) => key.replace(/command$/, 'enabled'))];
// Both are filled on first use, by the landed check.
let objects, mainline;
const git = (args, options) => run('git', [...SAFE, ...args], options);
const text = (...args) => { const r = git(args); return r.ok ? r.out : null; };
const reason = (r) => clean((list(r.err).find((l) => /^(fatal|error)/.test(l)) ?? list(r.err)[0] ?? 'unknown error').replace(/^(fatal|error):\s*/, ''), 160);

const out = [], gaps = [];
const say = (line) => out.push(line);

function status(cwd, ignored = false) {
  const r = git(['status', '--porcelain=v1', '-z', '--untracked-files=normal', '--ignore-submodules=none', ...(ignored ? ['--ignored=traditional'] : [])], { cwd, timeout: 30_000 });
  if (!r.ok) return { error: reason(r) };
  const s = { staged: 0, unstaged: 0, untracked: 0, conflicts: 0, ignored: [], raw: r.out }, fields = list(r.out, '\0');
  for (let i = 0; i < fields.length; i++) {
    const [x, y] = fields[i];
    if (x === '!') { s.ignored.push(fields[i].slice(3)); continue; }
    if (x === '?') s.untracked++;
    else if (x === 'U' || y === 'U' || (x === y && 'AD'.includes(x))) s.conflicts++;
    else { if (x !== ' ') s.staged++; if (y !== ' ') s.unstaged++; }
    if (/[RC]/.test(x + y)) i++; // the old name follows a rename
  }
  s.count = s.staged + s.unstaged + s.untracked + s.conflicts;
  s.words = ['staged', 'unstaged', 'untracked', 'conflicts'].filter((k) => s[k]).map((k) => `${s[k]} ${k}`).join(', ') || 'no uncommitted edits';
  return s;
}
const UNFINISHED = { MERGE_HEAD: 'merge', 'rebase-merge': 'rebase', 'rebase-apply': 'rebase', CHERRY_PICK_HEAD: 'cherry-pick', REVERT_HEAD: 'revert', BISECT_LOG: 'bisect' };
const unfinished = (gitDir) => Object.keys(UNFINISHED).filter((name) => existsSync(join(gitDir, name))).map((name) => UNFINISHED[name])[0];

const probe = git(['rev-parse', '--show-toplevel']);
if (!probe.ok) {
  say(`GIT: unavailable here (${reason(probe)}). Use the project's own records.`);
  records();
  finish();
}
root = probe.out;
const gitDir = text('rev-parse', '--absolute-git-dir');
const branchRef = text('symbolic-ref', '-q', 'HEAD');
const branch = branchRef?.replace(/^refs\/heads\//, '');
const remotes = list(text('remote'));
let head = text('rev-parse', '-q', '--verify', 'HEAD');
const before = status(root);
const upstream = branchRef ? list(text('for-each-ref', '--format=%(upstream)%09%(upstream:remotename)', branchRef), '\t') : [];
const trunkRemote = remotes.includes('origin') ? 'origin' : remotes[0];

// Nothing is pruned, so a branch deleted on the remote leaves its old ref here. `gone` holds those refs, as remote/branch;
// `fresh` holds the remotes this run has asked. Everything else is only as true as the last fetch.
const gone = new Set(), fresh = [];
const exists = (ref) => (ref && !gone.has(ref.replace(/^refs\/remotes\//, '')) ? text('rev-parse', '-q', '--verify', `${ref}^{commit}`) : null);
const onRemotes = (names = ['']) => names.flatMap((name) => [...[...gone].map((ref) => `--exclude=${ref}`), `--remotes${name && `=${name}`}`]);
function deleted(remote, extra) {
  const r = git(['remote', 'prune', '--dry-run', '--', remote], { timeout: 40_000, extra });
  const refs = [...r.out.matchAll(/^ \* \[would prune\] (.+)$/gm)].map((m) => m[1]);
  return { refs, why: !r.ok ? reason(r) : r.out && !refs.length ? 'unreadable answer' : null };
}

// ---- Sync ----
let current = before;
const moved = sync();
function sync() {
  const fetchFile = [gitDir, text('rev-parse', '--git-common-dir')].map((d) => resolve(root, d ?? '.', 'FETCH_HEAD')).filter(existsSync).map((p) => statSync(p).mtimeMs);
  const known = `Remote facts are from ${fetchFile.length ? `the last fetch, ${day(Math.max(...fetchFile))}` : 'an earlier sync of unknown date'}`;
  if (!remotes.length) return void say('SYNC: nothing to sync, no remote is configured. This work exists only on this machine.');
  if (look) { say(`SYNC: not attempted (look). ${known}.`); return void compare(); }
  const wanted = [...new Set([upstream[1], trunkRemote])].filter((r) => remotes.includes(r));
  const oldUpstream = upstream[0] && text('rev-parse', '-q', '--verify', upstream[0]);
  for (const remote of wanted) {
    // A mirror-style setting would let a plain fetch overwrite local branches or tags.
    const settings = list(text('config', '--get-all', `remote.${remote}.fetch`)).filter((s) => !s.startsWith('^'));
    if (!settings.length) return void say(`SYNC: NOT DONE. ${clean(remote)} has no fetch setting, so a fetch would not update what is known about its branches. ${known}.`);
    const unsafe = settings.find((s) => !/^\+?[^:]+:refs\/remotes\//.test(s));
    if (unsafe) return void say(`SYNC: NOT DONE. The fetch setting for ${clean(remote)} (${clean(unsafe)}) writes outside refs/remotes, so fetching could overwrite local work. ${known}.`);
    const custom = env.GIT_SSH_COMMAND || env.GIT_SSH || text('config', 'core.sshCommand');
    const extra = custom ? {} : { GIT_SSH_COMMAND: 'ssh -oBatchMode=yes' };
    const r = git(['fetch', '--quiet', '--no-prune', '--no-recurse-submodules', '--', remote], { timeout: 40_000, extra });
    const blocked = !r.ok && /local refs could not be updated/.test(r.err) ? deleted(remote, extra).refs : [];
    if (!r.ok) return void say(`SYNC: NOT DONE. Could not fetch from ${clean(remote)}: ${reason(r)}.${blocked.length ? ` Deleted on the remote, and their old refs here may be in the way: ${names(blocked)}.` : ''} Nothing moved. ${known}.`);
    const { refs, why } = deleted(remote, extra);
    if (why) gaps.push(`whether branches still exist on ${clean(remote)} (${why})`); else fresh.push(remote);
    for (const ref of refs) gone.add(ref);
  }
  // A default-branch pointer such as origin/HEAD goes with the branch it names.
  for (const [ref, to] of list(text('for-each-ref', '--format=%(refname:lstrip=2)%09%(symref:lstrip=2)', 'refs/remotes')).map((l) => l.split('\t'))) if (gone.has(to)) gone.add(ref);
  if (!branch) return void say('SYNC: fetched, but no branch is checked out (detached HEAD), so nothing moved.');
  const busy = unfinished(gitDir);
  if (busy) return void say(`SYNC: HELD. A ${busy} is unfinished here, so nothing moved.`);
  if (!head) return void say(`SYNC: fetched, but ${clean(branch)} has no commits yet, so nothing moved.`);
  if (!upstream[0]?.startsWith('refs/remotes/')) {
    say(`SYNC: fetched, but ${clean(branch)} does not track a remote branch, so nothing moved.`);
    return void compare();
  }
  const target = exists(upstream[0]);
  const name = clean(upstream[0].slice(13));
  if (!target) return void say(`SYNC: fetched, but ${name} no longer exists on the remote, so nothing moved.`);
  const count = text('rev-list', '--left-right', '--count', `${target}...${head}`)?.split(/\s+/).map(Number);
  if (!count) return void say(`SYNC: NOT DONE. Could not compare ${clean(branch)} with ${name}.`);
  const [behind, ahead] = count;
  if (!behind) return void say(`SYNC: up to date with ${name}${ahead ? `; ${plural(ahead, 'local commit')} not pushed` : ''}.`);
  if (ahead) {
    const rewritten = oldUpstream && git(['merge-base', '--is-ancestor', oldUpstream, target]).code === 1 ? ' The remote branch was rewritten since the last fetch.' : '';
    const m = mergeTree(target, head);
    return void say(`SYNC: HELD. Both sides have commits (${ahead} here, ${behind} incoming), so nothing moved.${rewritten} Combining them ${m.code === 0 ? 'would not conflict' : m.code === 1 ? `would conflict in ${names(m.files)}` : 'could not be tested'}.`);
  }
  // Moving a branch that a second worktree also has checked out would make that worktree look as if it undid the new commits.
  const twin = readWorktrees().filter((w) => w.branch === branchRef && real(w.path) !== real(root) && existsSync(w.path));
  if (twin.length) return void say(`SYNC: HELD. ${plural(behind, 'new commit')} fetched but not applied: ${clean(branch)} is also checked out in ${clean(twin[0].path, 200)}. Nothing moved.`);
  const swept = sweptSubmodules(target);
  if (swept.length) return void say(`SYNC: HELD. ${plural(behind, 'new commit')} fetched but not applied: an incoming file replaces ${names(swept)}, and Git would delete the submodule files there. Nothing moved.`);
  // Without --no-overwrite-ignore, Git silently replaces ignored files such as .env.
  const m = git(['merge', '--ff-only', '--no-autostash', '--no-overwrite-ignore', '--no-squash', '--no-stat', '--quiet', target], { timeout: 0, extra: { GIT_NO_LAZY_FETCH: '0' } });
  const now = text('rev-parse', 'HEAD'), after = current = status(root);
  if (now !== target) {
    const files = list(m.err).filter((l) => l.startsWith('\t')).map((l) => l.trim());
    return void say(`SYNC: HELD. ${plural(behind, 'new commit')} fetched but not applied: ${reason(m).replace(/:$/, '')}${files.length ? `: ${names(files)}` : ''}.${after.raw === before.raw ? ' Nothing moved.' : ' WARNING: Git stopped part-way; compare the working files before doing anything else.'}`);
  }
  const from = head;
  head = now;
  say(`SYNC: done. ${plural(behind, 'new commit')} from ${name}, ${from.slice(0, 7)} to ${now.slice(0, 7)}.${after.raw !== before.raw ? ' The list of uncommitted files changed; compare it (submodule folders are not updated).' : before.count ? ' Uncommitted edits kept.' : ''}`);
  return { from, behind };
}
// Git protects untracked files in an ordinary folder, but deletes a submodule's folder, unsaved work included, when an
// incoming commit puts a file or link at its path or above it.
function sweptSubmodules(target) {
  const path = (line) => line.slice(line.indexOf('\t') + 1), index = git(['ls-files', '-s', '-z']);
  if (!index.ok) return ['paths that could not be read'];
  const filled = list(index.out, '\0').filter((l) => l.startsWith('160000 ')).map(path).filter((p) => { try { return readdirSync(join(root, p)).length > 0; } catch { return false; } });
  if (!filled.length) return [];
  const above = new Set(filled.flatMap((p) => p.split('/').map((_, i, parts) => parts.slice(0, i + 1).join('/'))));
  const there = git(['ls-tree', '-z', target, '--', ...above]);
  return there.ok ? list(there.out, '\0').filter((l) => /^1[02]0/.test(l)).map(path) : ['paths that could not be read'];
}
function compare() {
  const ref = upstream[0]?.startsWith('refs/remotes/') ? upstream[0] : branch && `refs/remotes/${trunkRemote}/${branch}`;
  const count = head && exists(ref) && text('rev-list', '--left-right', '--count', `${ref}...HEAD`)?.split(/\s+/);
  if (count) say(`  Compared with ${clean(ref.slice(13))}: ${count[1]} ahead, ${count[0]} behind.`);
}
function section(title, items) { if (items.length) { say(`${title} (${items.length}):`); items.forEach(say); } }
function names(files, most = 6) { return files.slice(0, most).map((f) => clean(f, 60)).join(', ') + (files.length > most ? ` and ${files.length - most} more` : ''); }

// ---- Where the user is ----
const trunk = findTrunk();
function findTrunk() {
  const remoteHead = trunkRemote && text('symbolic-ref', '-q', `refs/remotes/${trunkRemote}/HEAD`);
  for (const ref of [remoteHead, ...(trunkRemote ? [`refs/remotes/${trunkRemote}/main`, `refs/remotes/${trunkRemote}/master`] : []), 'refs/heads/main', 'refs/heads/master']) {
    const sha = exists(ref);
    if (sha) return { ref, sha, name: clean(ref.replace(/^refs\/(heads|remotes)\//, '')), short: ref.startsWith('refs/heads/') ? ref.slice(11) : ref.slice(14 + trunkRemote.length), tree: text('rev-parse', `${sha}^{tree}`) };
  }
}
const edits = current.error ? `edits unreadable (${current.error})` : current.words;
say(`HERE: ${branch ? clean(branch) : 'detached HEAD'}${head ? ` at ${clean(text('log', '-1', '--format=%h %ad "%s"', '--date=short'))}` : ', no commits yet'}; ${edits}${unfinished(gitDir) ? `; UNFINISHED ${unfinished(gitDir)}` : ''}.`);
if (trunk && head && branch !== trunk.short) {
  const [behind, ahead] = (text('rev-list', '--left-right', '--count', `${trunk.sha}...${head}`) ?? '? ?').split(/\s+/);
  say(`  Against ${trunk.name}: ${ahead} ahead, ${behind} behind.`);
}
if (head) {
  say(moved ? `NEW COMMITS (${moved.behind}):` : 'RECENT COMMITS (a sample, not "since your last visit"):');
  for (const line of list(text('log', '-n', moved ? '8' : '5', '--format=%h %ad %s', '--date=short', moved ? `${moved.from}..${head}` : head))) say(`  ${clean(line, 110)}`);
}

// ---- Has a branch landed? Test merges write to a temporary folder, never the repository. ----
function mergeTree(ours, theirs, base) {
  try {
    objects ??= mkdtempSync(join(tmpdir(), 'catchup-objects-'));
    const real = resolve(root, text('rev-parse', '--git-path', 'objects'));
    const alternate = real.includes(delimiter) || real.startsWith('"') ? `"${real.replace(/["\\]/g, '\\$&')}"` : real;
    // Git puts a driver's temporary files in the working folder, so that points at the temporary folder as well;
    // the project's merge attributes are then read from the commit.
    const extra = { GIT_DIR: gitDir, GIT_WORK_TREE: objects, GIT_ATTR_SOURCE: ours, GIT_OBJECT_DIRECTORY: objects, GIT_ALTERNATE_OBJECT_DIRECTORIES: alternate };
    // Settings that could make a real difference look like none are pinned. A custom merge driver is project code: with
    // it off, Git reports a conflict in that file.
    const r = git([...off('^merge\\..*\\.driver$', (key) => key), '-c', 'merge.default=text', '-c', 'merge.renormalize=false', 'merge-tree', '--write-tree', '-z', '--name-only', '--no-messages', ...(base ? [`--merge-base=${base}`] : []), ours, theirs], { cwd: objects, extra });
    const [tree, ...files] = list(r.out, '\0');
    return /^[0-9a-f]{40,64}$/.test(tree ?? '') && (r.code === 0 || r.code === 1) ? { code: r.code, tree, files, extra } : { code: null, why: reason(r) };
  } catch (error) { return { code: null, why: clean(error.message) }; }
}
const began = Date.now();
const ancestor = (a, b) => git(['merge-base', '--is-ancestor', a, b]).code;
// For a branch whose commits are all in trunk, find where its own work began, so a later revert can be noticed.
function ownStart(sha, ref) {
  mainline ??= new Set(list(text('rev-list', '--first-parent', trunk.sha)));
  if (!mainline.has(sha)) {
    const joined = list(text('rev-list', '--topo-order', '--ancestry-path', `${sha}..${trunk.sha}`)).filter((c) => mainline.has(c)).at(-1);
    return joined && text('merge-base', `${joined}^1`, sha);
  }
  const created = ref && list(text('log', '-g', '--format=%H', ref, '--')).at(-1);
  return created && created !== sha && ancestor(created, sha) === 0 ? created : text('rev-parse', '-q', '--verify', `${sha}^1`) ?? sha;
}
function customMerge(from, sha) {
  const paths = git(['diff', '--no-ext-diff', '--no-renames', '--name-only', '-z', from, sha]);
  if (!paths.ok) return 'unknown files';
  if (!paths.out) return null;
  const r = git(['check-attr', '--stdin', '-z', 'merge'], { input: paths.out });
  if (!r.ok) return 'unknown files';
  const fields = r.out.split('\0');
  for (let i = 0; i + 2 < fields.length; i += 3) if (!['unspecified', 'set', 'unset', 'text', 'binary'].includes(fields[i + 2])) return clean(fields[i], 60);
  return null;
}
function patches(args) {
  const log = git(args);
  const ids = log.ok ? git(['patch-id', '--stable'], { input: `${log.out}\n` }) : log;
  return ids.ok ? new Set(list(ids.out).map((l) => l.split(' ')[0])) : new Set();
}
// Only ever moves a branch from OPEN to CHECK, so a miss here is safe.
function landedOnce(from, sha) {
  const flags = ['--no-ext-diff', '--no-textconv', '--no-color'];
  const paths = list(text('diff', '--no-ext-diff', '--no-renames', '--name-only', '-z', from, sha), '\0');
  const scope = paths.length && paths.length <= 200 ? ['--', ...paths] : [];
  const there = patches(['log', '-p', '--first-parent', '-m', ...flags, '--format=commit %H', `${from}..${trunk.sha}`, ...scope]);
  if (!there.size) return false;
  const whole = [...patches(['diff', ...flags, from, sha])], each = [...patches(['log', '-p', '--no-merges', ...flags, '--format=commit %H', `${from}..${sha}`])];
  return (whole.length > 0 && whole.every((id) => there.has(id))) || (each.length > 0 && each.every((id) => there.has(id)));
}
function classify(sha, ref) {
  if (!trunk) return { state: 'OPEN', why: 'no main branch was found to compare it with' };
  if (Date.now() - began > 40_000) return { state: 'CHECK', why: 'not examined, time ran out' };
  const inside = ancestor(sha, trunk.sha);
  if (inside === 0) {
    const from = ownStart(sha, ref);
    if (!from) return { state: 'CHECK', why: `all commits are in ${trunk.name}, but whether they were reverted could not be checked` };
    if (from === sha) return { state: 'LANDED', why: `merged into ${trunk.name}` };
    const m = mergeTree(trunk.sha, sha, from);
    if (m.code === null) return { state: 'CHECK', why: `all commits are in ${trunk.name}, but whether they were reverted could not be checked (${m.why})` };
    if (m.code === 0 && m.tree === trunk.tree) return { state: 'LANDED', why: `merged into ${trunk.name}` };
    const changed = git(['diff', '--no-ext-diff', '--no-renames', '--name-only', '-z', trunk.tree, m.tree], { extra: m.extra });
    const missing = changed.ok ? list(changed.out, '\0').filter((f) => !m.files.includes(f)) : ['unknown files'];
    return missing.length ? { state: 'UNDONE', why: `merged, but later reverted or removed from ${trunk.name}: ${names(missing, 3)}` } : { state: 'LANDED', why: `merged into ${trunk.name}, which has changed those lines since` };
  }
  if (inside !== 1) return { state: 'CHECK', why: `could not be compared with ${trunk.name}` };
  const from = text('merge-base', trunk.sha, sha);
  if (!from) return { state: 'OPEN', why: `shares no history with ${trunk.name}` };
  const ahead = plural(Number(text('rev-list', '--count', `${trunk.sha}..${sha}`)), 'commit');
  if (text('rev-parse', `${sha}^{tree}`) === text('rev-parse', `${from}^{tree}`)) return { state: 'CHECK', why: `${ahead} not in ${trunk.name} that cancel each other out` };
  const custom = customMerge(from, sha);
  if (custom) return { state: 'CHECK', why: `${ahead} not in ${trunk.name}; a custom merge rule (${custom}) prevents a reliable test` };
  const m = mergeTree(trunk.sha, sha);
  if (m.code === null) return { state: 'CHECK', why: `${ahead} not in ${trunk.name}; could not test (${m.why})` };
  if (m.code === 0 && m.tree === trunk.tree) return { state: 'LANDED', squash: true, why: `same content is already in ${trunk.name}; ${ahead} kept only on the branch` };
  if (landedOnce(from, sha)) return { state: 'CHECK', why: `the same change landed in ${trunk.name} once and was later edited or reverted` };
  if (m.code === 1) return { state: 'CHECK', why: `${ahead} not in ${trunk.name}, conflicts in ${names(m.files, 3)}` };
  return { state: 'OPEN', why: `${ahead} not in ${trunk.name}` };
}

// ---- Branches and worktrees ----
const branchList = git(['for-each-ref', 'refs/heads', '--sort=-committerdate', '--format=%(refname)%00%(objectname)%00%(committerdate:short)%00%(symref)%00%(contents:subject)']);
if (!branchList.ok) gaps.push(`local branches (${reason(branchList)})`);
const branches = list(branchList.out).map((line) => {
  const [ref, sha, date, symref, subject] = line.split('\0');
  return { ref, sha, date, symref, subject, name: ref.slice(11) };
}).filter((b) => !b.symref);
for (const b of branches) {
  Object.assign(b, classify(b.sha, b.ref));
  if (b.state === 'LANDED' || b.state === 'UNDONE') continue;
  const missing = (names) => Number(text('rev-list', '--count', b.sha, '--not', ...onRemotes(names)) ?? NaN);
  const alone = remotes.length ? missing() : 0;
  b.pushed = !remotes.length ? '' : Number.isNaN(alone) ? '; push state unknown' : alone ? `; ${plural(alone, 'commit')} only on this machine` : fresh.length && missing(fresh) === 0 ? '; pushed' : '; pushed as of the last fetch';
}
function readWorktrees() {
  const z = git(['worktree', 'list', '--porcelain', '-z']);
  const fields = z.ok ? z.out.split('\0') : (text('worktree', 'list', '--porcelain') ?? '').split('\n');
  const all = [];
  for (const field of fields) {
    const [key] = field.split(' ', 1), value = field.slice(key.length + 1);
    if (key === 'worktree') all.push({ path: value });
    else if (key && all.length) all.at(-1)[key] = value || true;
  }
  return all;
}
const worktrees = readWorktrees(), tidyTrees = [];
if (!worktrees.length) gaps.push('worktrees could not be read');
worktrees.forEach((w, index) => {
  w.here = real(w.path) === real(root);
  const b = branches.find((x) => x.ref === w.branch);
  if (b) b.tree = w;
  if (w.bare || (w.here && w.branch)) return; // the main folder (index 0) is reported when it holds edits, never offered for removal
  w.label = `${w.here ? 'this checkout' : clean(w.path, 200)} (${b ? clean(b.name) : 'detached'})`;
  const lost = !b && w.HEAD ? Number(text('rev-list', '--count', w.HEAD, '--not', '--branches', ...onRemotes(), '--tags') ?? NaN) : 0;
  const notes = w.notes = [], checks = w.checks = [];
  if (Number.isNaN(lost)) checks.push('its commits could not be read');
  else if (lost) notes.push(`${plural(lost, 'commit')} on no branch`);
  if (w.here) return;
  if (!existsSync(w.path)) {
    if (/^\/(Volumes|mnt|media)\//.test(w.path)) checks.push('folder missing, possibly on an unplugged drive');
    w.gone = true;
  } else {
    const s = status(w.path, true), dir = git(['rev-parse', '--absolute-git-dir'], { cwd: w.path });
    if (s.error || !dir.ok) checks.push(`could not be read (${s.error ?? reason(dir)})`);
    else {
      if (s.count) notes.push(s.words);
      if (unfinished(dir.out)) notes.push(`UNFINISHED ${unfinished(dir.out)}`);
      w.used = Math.max(...['index', 'HEAD', 'logs/HEAD'].map((f) => join(dir.out, f)).filter(existsSync).map((f) => statSync(f).mtimeMs), 0);
      const only = !index ? [] : s.ignored.filter((f) => !REBUILDABLE.test(basename(f)));
      w.rebuilt = s.ignored.filter((f) => REBUILDABLE.test(basename(f)));
      if (only.length) checks.push(`holds ignored files that removal would delete: ${names(only)}`);
      // Edits to files marked assume-unchanged or skip-worktree never show up in status.
      const flags = git(['ls-files', '-v', '-z'], { cwd: w.path });
      if (index && (!flags.ok || list(flags.out, '\0').some((l) => /^[a-zS]/.test(l) && existsSync(join(w.path, l.slice(2)))))) checks.push('has files hidden from status');
    }
  }
  const landed = b ? b.state === 'LANDED' && !LONG_LIVED.test(b.name) && b.name !== trunk?.short : true;
  if (index && !w.locked && !notes.length && !checks.length && (landed || w.gone)) {
    if (w.gone || Date.now() - w.used > DAY) { w.tidy = true; tidyTrees.push(w); } else w.recent = true;
  }
});

const open = branches.filter((b) => b.state === 'OPEN'), check = branches.filter((b) => b.state === 'CHECK'), undone = branches.filter((b) => b.state === 'UNDONE');
const show = (b) => `  ${clean(b.name, 100)}${b.tree?.here ? ' (checked out here)' : b.tree ? ` (in ${clean(b.tree.path, 200)})` : ''}: ${b.why}${b.pushed ?? ''}; last commit ${b.date} "${clean(b.subject, 60)}"`;
section('OPEN branches', open.map(show));
section('CHECK branches, landing unclear', check.map(show));
section('CHECK branches, merged but later at least partly undone (their commits are safe in history)', undone.map(show));
section('OPEN worktrees', worktrees.filter((w) => w.notes?.length).map((w) => `  ${w.label}: ${[...w.notes, ...w.checks].join('; ')}`));
section('CHECK worktrees, not offered for tidying', worktrees.filter((w) => w.checks?.length && !w.notes.length).map((w) => `  ${w.label}: ${w.checks.join('; ')}`));
section('IN USE worktrees, touched within a day, left alone', worktrees.filter((w) => w.recent).map((w) => `  ${w.label}`));
const stashes = git(['stash', 'list', '--format=%gd %cs %gs']);
if (stashes.ok) section('STASHES', list(stashes.out).map((l) => `  ${clean(l, 110)}`)); else gaps.push('stashes could not be read');

github();
records();

// ---- What could be tidied, as exact commands. Printed, never run. ----
const usable = (text) => [text, root].every((t) => clean(t, 1e4) === t);
// Each command names the project, because the shell that runs it may be in another one.
const here = `git -C ${quote(root)}`;
const tidyBranches = branches.filter((b) => b.state === 'LANDED' && !LONG_LIVED.test(b.name) && b.name !== trunk?.short && usable(b.name) && (!b.tree || b.tree.tidy));
// The reason sits on its own line: in an interactive zsh a trailing # comment would become more branch names.
section('SAFE TO TIDY after a yes to this exact list', [
  ...tidyTrees.filter((w) => usable(w.path)).map((w) => `  worktree, ${w.gone ? 'no folder at this path, clears the record (if it was moved, use git worktree repair instead)' : `clean, last used ${day(w.used)}${w.rebuilt.length ? `, also deletes ignored ${names(w.rebuilt)}` : ''}`}:\n    ${here} worktree remove -- ${quote(w.path)}`),
  ...tidyBranches.filter((b) => !b.squash).map((b) => `  branch, ${b.why}; was ${b.sha.slice(0, 10)}:\n    ${here} branch -d -- ${quote(b.name)}`),
]);
section('NEEDS ITS OWN YES, forced delete of squash-landed branches', tidyBranches.filter((b) => b.squash).map((b) => `  branch, ${b.why}; was ${b.sha.slice(0, 10)}:\n    ${here} branch -D -- ${quote(b.name)}`));
if (remotes.length && trunk?.ref.startsWith('refs/heads/')) say(`BRANCHES: compared with the local ${trunk.name}; no main branch on the remote is known here, so ${trunk.name} itself may not be pushed.`);
else if (branchList.ok && !open.length && !check.length) say(`BRANCHES: ${plural(branches.length, 'local branch')} checked, none holds work missing from ${trunk?.name ?? 'main'}.`);
if (look) gaps.push('GitHub PRs and CI (look stays offline)');
finish();

// ---- GitHub, read-only ----
function github() {
  if (look || !trunkRemote) return;
  const url = text('config', '--get', `remote.${trunkRemote}.url`) ?? '';
  const match = /^(?:[a-z+]+:\/\/)?(?:[^@/]+@)?([^/:]*github[^/:]*)(?::\d+)?[:/]([\w.-]+\/[\w.-]+?)(?:\.git)?\/?$/i.exec(url);
  if (!match) return void gaps.push('pull requests and CI (the remote is not on GitHub)');
  const repo = `${match[1]}/${match[2]}`;
  const ask = (args) => {
    const r = run('gh', [...args, '-R', repo]);
    try { if (r.ok) return JSON.parse(r.out); } catch { /* reported below */ }
    return void gaps.push(`${args[0] === 'pr' ? 'pull requests' : 'CI on the main branch'} (${r.ok ? 'gh gave an unreadable answer' : reason(r)})`);
  };
  const others = remotes.filter((name) => name !== trunkRemote);
  if (others.length) gaps.push(`pull requests on other remotes (${names(others)})`);
  const prs = ask(['pr', 'list', '--state', 'open', '--limit', '50', '--json', 'number,title,headRefName,isDraft,reviewDecision,statusCheckRollup']);
  if (Array.isArray(prs)) {
    say(`PULL REQUESTS open on ${clean(match[2])}: ${prs.length || 'none'}${prs.length === 50 ? ' or more' : ''}`);
    for (const p of prs) {
      const checks = (p.statusCheckRollup ?? []).map((c) => ({ name: c.name ?? c.context, result: (c.state ?? (c.status === 'COMPLETED' ? c.conclusion : 'PENDING')) || 'PENDING' }));
      const good = checks.filter((c) => /^(SUCCESS|NEUTRAL|SKIPPED)$/.test(c.result)).length, waiting = checks.filter((c) => /^(PENDING|EXPECTED)$/.test(c.result)).length;
      const bad = checks.filter((c) => !/^(SUCCESS|NEUTRAL|SKIPPED|PENDING|EXPECTED)$/.test(c.result));
      const ci = !checks.length ? 'no checks reported' : [bad.length && `FAILING: ${names(bad.map((c) => c.name))}`, waiting && `${waiting} still running`, good && `${good} passed`].filter(Boolean).join(', ');
      say(`  #${Number(p.number)} ${clean(p.headRefName)}${p.isDraft ? ' (draft)' : ''} "${clean(p.title, 60)}": ${ci}${/CHANGES_REQUESTED/.test(p.reviewDecision) ? '; changes requested' : ''}`);
    }
  }
  if (!trunk?.ref.startsWith('refs/remotes/')) return;
  const runs = ask(['run', 'list', '--branch', trunk.short, '--limit', '40', '--json', 'workflowName,status,conclusion,headSha,createdAt,event']);
  if (!Array.isArray(runs)) return;
  const latest = new Map();
  for (const r of runs.filter((x) => x.event !== 'pull_request').sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))) if (!latest.has(r.workflowName)) latest.set(r.workflowName, r);
  const each = [...latest.values()].map((r) => `${clean(r.workflowName, 50)}: ${r.status === 'completed' ? clean(r.conclusion || 'no result', 20) : 'still running'}${r.headSha === trunk.sha ? '' : ` (on older commit ${clean(r.headSha, 8).slice(0, 7)})`}`);
  say(`CI on ${clean(trunk.short)}, latest run of each workflow: ${each.length ? each.join('; ') : 'no runs found'}`);
}

// ---- Task records: what they say, never whether it is true ----
function records() {
  const folder = join(root, '.checklists');
  // CTO keeps its resume note under this heading, in whatever plan or notes file the project has.
  const heading = /^#{1,6} +resume (here|note)\b/i;
  const search = probe.ok && git(['grep', '-lziE', '--untracked', '--no-recurse-submodules', heading.source.replace('\\b', ''), '--', '*.md', '*.txt'], { extra: { GIT_LITERAL_PATHSPECS: '0' } });
  if (search && search.code !== 0 && search.code !== 1) gaps.push(`resume notes outside the usual files (${reason(search)})`);
  const headed = search ? list(search.out, '\0') : [];
  const notes = readdirSync(root).filter((f) => /^(handoff|todo|next|status|plan|notes?)([-_ .].*)?$/i.test(f) && /^[^.]+$|\.(md|txt)$/i.test(f)).sort();
  const files = new Set([...notes, ...headed.sort(), '.cto/ledger.md', ...(existsSync(folder) && statSync(folder).isDirectory() ? readdirSync(folder).filter((f) => f.endsWith('.md') && !/\.(baseline|review)\.md$/.test(f)).sort().map((f) => `.checklists/${f}`) : [])]);
  const lines = [];
  let read = 0;
  for (const file of files) {
    const path = join(root, file);
    let info; try { info = lstatSync(path); } catch { continue; }
    if (!info.isFile() || info.size > 2e6) { lines.push(`  ${clean(file)}: not read (link, folder or very large)`); continue; }
    const body = readFileSync(path, 'utf8'), tally = new Map();
    const add = (key) => key && tally.set(key, (tally.get(key) ?? 0) + 1);
    let column = -1, at = 0, resume = 0;
    read++;
    for (const line of body.split('\n')) {
      at++;
      if (!resume && heading.test(line)) resume = at;
      const box = /^\s*[-*] \[([ xX])\]/.exec(line);
      if (box) add(box[1] === ' ' ? 'unchecked' : 'checked');
      if (!/^\s*\|/.test(line)) { column = -1; continue; }
      const cells = line.split('|').slice(1, -1).map((c) => c.replace(/[`*]/g, '').trim().toLowerCase());
      const found = cells.findIndex((c) => c === 'status' || c === 'state');
      if (found >= 0) column = found; else if (column >= 0 && !/^[-:\s]*$/.test(cells[column] ?? '')) add(clean(cells[column], 24));
    }
    lines.push(`  ${clean(file)}, last changed ${day(info.mtimeMs)}: ${[...tally].slice(0, 6).map(([k, n]) => `${n} ${k}`).join(', ') || 'no item status found'}${resume ? `; resume note at line ${resume}` : ''}`);
  }
  section('RECORDS, recorded and not checked', lines);
  if (!read) say('RECORDS: nothing readable found. Looked for handoff, todo, next, status, plan and notes files, "Resume here" headings, .cto/ledger.md and .checklists.');
}
function finish() {
  if (objects) rmSync(objects, { recursive: true, force: true });
  if (gaps.length) say(`NOT CHECKED: ${gaps.join('; ')}.`);
  let left = Buffer.from(`${out.join('\n')}\n`);
  while (left.length) try { left = left.subarray(writeSync(1, left)); } catch (error) { if (error.code !== 'EAGAIN') throw error; }
  process.exit(0);
}
