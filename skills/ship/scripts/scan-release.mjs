#!/usr/bin/env node
// Pre-release hygiene scan: lists what a release would carry and flags likely secrets, local
// settings, debug leftovers, conflict markers and large files. It reports; judging hits is yours.
// Usage: node scan-release.mjs [<remote>/<release-branch>]   (such as origin/main; default origin/HEAD, origin/main or
// origin/master)
// The base must already be published, or commits about to ship would be left out. The remote is asked where its branches are
// now, so a local branch, HEAD, a tag or a commit id is refused unless the remote's main branch contains it. When nothing has
// been published, every commit is scanned. "NOT COVERED" names commits the scan was told to leave out.
// Exit 0 when clean, 1 when anything is flagged, 2 when any part of the release could not be read. A failed or
// oversized Git read is never reported as clean.
import { execFileSync } from 'node:child_process';
import { lstatSync, readFileSync } from 'node:fs';

function unavailable(reason) {
  console.log(`SCAN UNAVAILABLE | reason=${reason}`);
  process.exit(2);
}
process.on('uncaughtException', (error) => unavailable(`unexpected failure: ${error.message.split('\n')[0]}`));

const gitOptions = { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 };
const runGit = (args, extra = {}) => execFileSync('git', ['--no-optional-locks', '-c', 'core.quotePath=false', '-c', 'log.showRoot=true', ...args], { ...gitOptions, ...extra }).trimEnd();
// For questions where "no" is an ordinary answer. Every read of release content uses git() instead.
const probe = (...args) => { try { return runGit(args); } catch { return null; } };
const git = (...args) => {
  try { return runGit(args); } catch (error) {
    const detail = error.code === 'ENOBUFS' ? 'its output is over 64 MB' : (error.stderr?.trim().split('\n')[0] || error.message.split('\n')[0]);
    return unavailable(`git ${args[0]} failed: ${detail}`);
  }
};

const root = probe('rev-parse', '--show-toplevel');
if (!root) unavailable('not a Git work tree');
// Git prints paths from the repository root, so read them from there whatever folder the scan started in.
process.chdir(root);

const plural = (n) => `${n} commit${n === 1 ? '' : 's'}`;
const commitOf = (ref) => probe('rev-parse', '--verify', '--quiet', '--end-of-options', `${ref}^{commit}`);
const count = (...revisions) => Number(git('rev-list', '--count', ...revisions));
const contains = (newer, older) => count(older, `^${newer}`) === 0;
const remotes = git('remote').split('\n').filter(Boolean).sort((a, b) => (b === 'origin') - (a === 'origin') || b.length - a.length);

// Where a remote's branches are now. The copies kept here can be old or moved by hand, so they are not taken on trust.
const asked = new Map();
function published(remote) {
  if (asked.has(remote)) return asked.get(remote);
  let reply;
  try {
    reply = runGit(['ls-remote', '--symref', remote, 'HEAD', 'refs/heads/*'], { timeout: 60_000, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } });
  } catch (error) {
    const detail = (error.stderr?.trim().split('\n')[0] || error.message.split('\n')[0]).replace(/:\/\/[^/@\s]+@/g, '://');
    return unavailable(`cannot ask ${remote} what is already published: ${detail}`);
  }
  const rows = reply.split('\n').map((row) => row.split('\t'));
  const branches = new Map(rows.filter(([, name]) => name?.startsWith('refs/heads/')).map(([id, name]) => [name.slice(11), id]));
  const head = rows.find(([id, name]) => name === 'HEAD' && id.startsWith('ref: refs/heads/'))?.[0].slice(16);
  const main = [head, 'main', 'master'].find((name) => branches.has(name)) ?? null;
  const result = { branches, main };
  asked.set(remote, result);
  return result;
}
const nothingPublished = () => remotes.every((remote) => published(remote).branches.size === 0);
const example = () => { const remote = remotes.find((name) => published(name).main); return remote ? `${remote}/${published(remote).main}` : 'origin/main'; };
const tellToFetch = (remote, branch) => unavailable(`${remote}/${branch} here does not match ${branch} on ${remote} now; run "git fetch ${remote} ${branch}" and scan again`);

// The base is the release branch, never the branch upstream: commits already pushed to a feature branch still ship.
// Returns the published commit to scan from (null for "scan everything") and what that leaves out.
function resolveBase(given) {
  if (!remotes.length) {
    if (given === undefined) return { name: 'none (no remote, so every commit is outgoing)', commit: null };
    const commit = commitOf(given) ?? unavailable(`base ${JSON.stringify(given)} is not a commit here; check the spelling`);
    if (contains(commit, 'HEAD')) unavailable(`base ${JSON.stringify(given)} already contains every commit, and with no remote nothing shows they are published; leave the base out to scan all of them`);
    return { name: given, commit, left: count(commit), why: `up to ${given}; there is no remote to show they are published` };
  }
  const name = given ?? ['origin/HEAD', 'origin/main', 'origin/master'].find(commitOf);
  const commit = name === undefined ? null : commitOf(name);
  if (!commit) {
    if ((given === undefined || remotes.some((remote) => given.startsWith(`${remote}/`))) && nothingPublished()) return { name: 'none (nothing is published yet, so every commit is outgoing)', commit: null };
    unavailable(name === undefined ? 'no origin/HEAD, origin/main or origin/master; pass the release target as <remote>/<branch>' : `base ${JSON.stringify(name)} is not a commit here; check the spelling or fetch it`);
  }
  // The full name tells a remote's branch from a local branch or tag that is spelled the same way.
  const full = probe('rev-parse', '--symbolic-full-name', '--verify', '--quiet', '--end-of-options', name) ?? '';
  const remote = remotes.filter((item) => full.startsWith(`refs/remotes/${item}/`)).sort((a, b) => b.length - a.length)[0];
  if (remote) {
    const branch = full.slice(`refs/remotes/${remote}/`.length), { branches, main } = published(remote), live = branches.get(branch);
    if (!live) unavailable(`${remote} has no branch ${branch} now; pass the release branch, such as ${example()}`);
    if (live !== commit && !(commitOf(live) && contains(live, commit))) tellToFetch(remote, branch);
    if (branch === main) return { name, commit };
    const mainNow = main && commitOf(branches.get(main));
    if (!mainNow) return { name, commit, left: count('HEAD') - count('HEAD', `^${commit}`), why: `already on ${name}; compare with the release branch if that is a different one` };
    return { name, commit, left: count('HEAD', `^${mainNow}`) - count('HEAD', `^${mainNow}`, `^${commit}`), why: `on ${name} but not on ${remote}/${main}; if ${remote}/${main} is the release branch, scan against it` };
  }
  const target = remotes.find((item) => published(item).main);
  if (!target) unavailable(`nothing shows that ${JSON.stringify(name)} is published; ${nothingPublished() ? 'leave the base out to scan every commit' : 'pass the release branch as <remote>/<branch>'}`);
  const { branches, main } = published(target), live = commitOf(branches.get(main));
  if (!live) tellToFetch(target, main);
  if (!contains(live, commit)) {
    const own = full.startsWith('refs/heads/') && name !== 'HEAD' && full !== probe('symbolic-ref', '--quiet', 'HEAD') ? remotes.find((item) => published(item).branches.has(full.slice(11))) : undefined;
    unavailable(`base ${JSON.stringify(name)} has commits that are not published; use ${own ? `${own}/${full.slice(11)}` : `${target}/${main}`}, or the <remote>/<branch> you release to`);
  }
  return { name, commit };
}
const hasCommits = commitOf('HEAD') !== null;
const { name: base, commit: baseCommit, left = 0, why } = resolveBase(process.argv[2]);

const lines = (text) => text.split('\n').filter(Boolean);
const paths = (...args) => git(...args).split('\0').filter(Boolean);
// With nothing published, the comparison starts from an empty tree and covers the whole history.
const range = baseCommit ? `${baseCommit}..HEAD` : 'HEAD';
const change = baseCommit ? [`${baseCommit}...HEAD`] : hasCommits ? [git('hash-object', '-t', 'tree', '--stdin'), 'HEAD'] : [];
const commits = hasCommits ? lines(git('log', '--no-color', '--no-show-signature', '--format=%h %s', range)) : [];
const untracked = paths('ls-files', '-z', '--others', '--exclude-standard');
const committed = new Set(hasCommits ? paths('diff', '-z', '--name-only', ...change) : []);
const pending = new Set([...paths('diff', '-z', '--name-only', '--cached'), ...paths('diff', '-z', '--name-only'), ...untracked]);
const files = new Set([...committed, ...pending]);
// What pushing publishes: the files in the final state, plus every file any outgoing commit adds or changes, even if a later
// commit removes it. -c also covers a file that appears only in a merge commit.
const present = new Set(hasCommits ? paths('diff', '-z', '--name-only', '--diff-filter=d', ...change) : []);
const carried = new Set(hasCommits ? paths('log', '-c', '-z', '--no-show-signature', '--format=', '--name-only', '--no-renames', '--diff-filter=d', range) : []);
const NOT_COMMITTED = ' (not committed)', IN_HISTORY = ' (carried by an outgoing commit, so pushing publishes it)';
const labelOf = (file) => (present.has(file) ? '' : carried.has(file) ? IN_HISTORY : NOT_COMMITTED);

const LOCAL = /(^|\/)(\.env(\.[\w.-]+)?|\.DS_Store|settings\.local\.json|\.npmrc|id_(rsa|ed25519|ecdsa)|[^/]+\.(pem|key|p12|pfx)|npm-debug\.log|[^/]+\.log)$/;
const SECRETS = [
  ['aws-key', /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/], ['private-key', /-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----/],
  ['github-token', /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{22,})/],
  ['api-key', /\b(?:sk|rk)[-_](?:(?:live|test|proj)[-_])?[A-Za-z0-9_-]{20,}/], ['slack-token', /\bxox[abprs]-[A-Za-z0-9-]{10,}/],
];
// A secret-named key (any case or separator: DB_PASSWORD, githubToken, "apiKey") assigned a literal. Quoted literals of
// 8+ characters count; unquoted ones must mix letters and digits, so `tokenCount = 12345678` and identifiers do not.
// The length limits keep one very long line, as in generated or binary files, from taking minutes.
const ASSIGNED = /([A-Za-z0-9_.-]{0,60}(?:secret|token|passw(?:or)?d|api[_-]?key|access[_-]?key|private[_-]?key)[A-Za-z0-9_.-]{0,60})["']?\s*[:=]\s*(?:(["'])([^"'\s]{8,})\2|([^\s"'`,;()]{8,})(?=[\s,;]|$))/i;
const INDIRECT = /^(?:process\.env|os\.environ|\$\{|\$\(|env\.|getenv|<)/i;
const DEBUG = /^\s*(?:debugger;?|breakpoint\(\)|binding\.pry|import pdb|console\.debug\()/;
const CONFLICT = /^(?:<{7}|={7}|>{7})(?:\s|$)/;
const redact = (text) => `${text.slice(0, 4)}…`;
const hits = [];

for (const file of [...new Set([...files, ...carried])].sort()) {
  // Deleting a file that was published earlier publishes nothing new.
  if (!present.has(file) && !carried.has(file) && !pending.has(file)) continue;
  if (LOCAL.test(file)) hits.push(`local-file ${file}${labelOf(file)}`);
  const entry = lstatSync(file, { throwIfNoEntry: false });
  if (entry?.isFile() && entry.size > 1024 * 1024) hits.push(`large-file ${file} ${(entry.size / 1048576).toFixed(1)} MB${labelOf(file)}`);
}
// Added lines only: every outgoing commit (a secret added then removed still ships in history), the combined change, staged
// and unstaged changes, plus whole untracked files. Merge commits are read separately below, since "git log -p" skips them.
// The fixed options stop a personal colour, prefix or external diff setting from hiding lines. --text also reads files Git
// calls binary, which it would otherwise leave out.
const plain = ['-U0', '--text', '--no-color', '--no-ext-diff', '--no-textconv', '--src-prefix=a/', '--dst-prefix=b/'];
const outgoing = hasCommits ? [git('log', '-p', '--no-show-signature', '--format=', ...plain, range), git('diff', ...plain, ...change)] : [];
const uncommitted = [git('diff', ...plain, '--cached'), git('diff', ...plain)];
const inspect = (file, n, text, label) => {
  for (const [kind, pattern] of SECRETS) { const m = pattern.exec(text); if (m) hits.push(`${kind} ${file}:${n} ${redact(m[0])}${label}`); }
  const assigned = ASSIGNED.exec(text), value = assigned && (assigned[3] ?? assigned[4]);
  if (value && !INDIRECT.test(value) && (assigned[3] || (/[A-Za-z]/.test(value) && /\d/.test(value)))) hits.push(`assigned-secret ${file}:${n} ${assigned[1]}=${redact(value)}${label}`);
  if (DEBUG.test(text)) hits.push(`debug ${file}:${n} ${text.trim().slice(0, 40)}${label}`);
  if (CONFLICT.test(text)) hits.push(`conflict-marker ${file}:${n}${label}`);
};
function inspectDiff(diff, label) {
  let current = null, lineNo = 0, header = false;
  for (const line of diff.split('\n')) {
    // "+++ b/path" is a file header only inside a header block; an added line reading "++ x" also starts with "+++ ".
    if (line.startsWith('diff --git ')) { header = true; current = null; continue; }
    if (header && line.startsWith('+++ ')) { current = line.slice(6); header = false; continue; }
    const hunk = /^@@ -\d+(?:,\d+)? \+(\d+)/.exec(line);
    if (hunk) { header = false; lineNo = Number(hunk[1]); continue; }
    if (!header && line.startsWith('+') && current) inspect(current, lineNo++, line.slice(1), label);
  }
}
inspectDiff(outgoing.join('\n'), '');
// Edits made while merging: files that match no parent, read whole because Git's own merge formats leave out binary files or
// merges of three or more branches. A line the same file already had in some parent is not the merge's own. A merge that also
// moves a file can therefore flag a line that is already published; it is reported rather than guessed at.
const merged = hasCommits ? paths('log', '--merges', '-c', '--raw', '--no-abbrev', '--no-renames', '-z', '--no-show-signature', '--format=', range) : [];
const blob = (id) => (/^0+$/.test(id) ? '' : git('cat-file', 'blob', id)).split('\n').map((text) => text.trimEnd());
for (let i = 0; i < merged.length; i += 2) {
  const [, colons, fields] = /^\s*(:{2,})(.+)$/.exec(merged[i]) ?? unavailable('could not read the merge commits');
  const parents = colons.length, columns = fields.split(' '), modes = columns.slice(0, parents + 1), ids = columns.slice(parents + 1, 2 * parents + 2);
  if (/^0+$/.test(ids[parents]) || modes[parents] === '160000') continue;
  let inherited;
  blob(ids[parents]).forEach((text, n) => {
    const before = hits.length;
    inspect(merged[i + 1], n + 1, text, '');
    if (hits.length === before) return;
    inherited ??= new Set(ids.slice(0, parents).flatMap((id, p) => (modes[p] === '160000' ? [] : blob(id))));
    if (inherited.has(text)) hits.length = before;
  });
}
inspectDiff(uncommitted.join('\n'), NOT_COMMITTED);
// Git shows a file with an unresolved merge conflict in another format, so read it whole, like an untracked file.
const unmerged = paths('diff', '-z', '--name-only', '--diff-filter=U');
for (const file of new Set([...untracked, ...unmerged])) {
  const entry = lstatSync(file, { throwIfNoEntry: false });
  if (entry?.isDirectory()) hits.push(`not-scanned ${file} is a nested repository`);
  if (!entry?.isFile() || entry.size > 1024 * 1024) continue;
  let content;
  try { content = readFileSync(file, 'utf8'); } catch (error) { unavailable(`cannot read ${file}: ${error.code}`); }
  content.split('\n').forEach((text, i) => inspect(file, i + 1, text, NOT_COMMITTED));
}

const unique = [...new Set(hits)];
console.log(`SCAN ${unique.length ? 'HITS' : 'CLEAN'} | base=${base} | commits=${commits.length} | files=${files.size} | hits=${unique.length}${left ? ` | not-covered=${left}` : ''}`);
if (left) console.log(`NOT COVERED: ${plural(left)} ${why}`);
for (const commit of commits) console.log(`commit ${commit}`);
for (const file of [...files].sort()) console.log(`file ${file}`);
for (const hit of unique) console.log(`HIT ${hit}`);
process.exitCode = unique.length ? 1 : 0;
