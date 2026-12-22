#!/usr/bin/env node
// Old-data replay: saves data with the version users have now, reads it with the version about to ship, then the reverse.
// Usage, from inside the repository:
//   node replay-data.mjs --base <live version> --write <cmd> --write-other <cmd> --read <cmd> [--migrate <cmd>] [--setup <cmd>]
//   --base         the commit or tag users run today. Not the previous commit, unless that is what is live.
//   --write        saves one made-up record through the project's own code.
//   --write-other  the same record with one value changed. Repeat it for every field that matters, and for each value of a
//                  yes/no or fixed-choice field. Every record makes the whole trip, and --read must notice each.
//   --read         prints the values users rely on: no clock times, no random ids. JSON lets added fields count as harmless.
//   --migrate      runs in the new version on old data before it is read, if the release has a separate migration step.
//   --setup        runs once in each copy, e.g. "npm ci && npm run build". Needed when dependencies or build output differ,
//                  and always for Python: "python3 -m venv .venv && .venv/bin/pip install -e .", then plain "python".
//   --timeout      seconds allowed per command (default 60; setup gets ten times that).
// Commands run with `sh` in temporary copies of both versions, with no inherited variables except PATH, in a time zone that is
// not UTC so that mixing up local and universal time shows. They must save only
// under "$STATE" or "$HOME", which are new and empty for every check. Nothing here blocks the network or absolute paths, so
// never point a command at a live service or real user data.
// Exit 0: same both ways. 1: something changed. 2: not proven.
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';

const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'replay-data-')));
let running = null;
const killGroup = () => { try { if (running) process.kill(-running, 'SIGKILL'); } catch { /* already gone */ } };
const cleanup = () => { killGroup(); fs.rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); };
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, () => { cleanup(); console.log('NOT PROVEN: interrupted'); process.exit(2); });

class NotProven extends Error {}
const stop = (reason) => { throw new NotProven(reason); };
// Output is data: escape it so a value can never look like one of this script's own lines.
const show = (value, limit = 500) => {
  const text = (JSON.stringify(value) ?? 'missing').replace(/[\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);
  return text.length > limit ? `${text.slice(0, limit)}… (${text.length} characters)` : text;
};

// ---- comparing two outputs ----
// Numbers JavaScript cannot hold exactly keep their source text, so 9007199254740993 never equals 9007199254740992, while 1.0
// equals 1. Without source text (older Node) this throws, and the outputs are compared as plain text.
const digits = (n) => { const [, sign, whole, part = '', exp = 0] = /^(-?)(\d+)(?:\.(\d+))?(?:e([+-]?\d+))?$/i.exec(n) ?? [, n, '']; const all = (whole + part).replace(/^0+/, ''), kept = all.replace(/0+$/, ''); return `${kept && sign}${kept}e${kept && exp - part.length + all.length - kept.length}`; };
const exact = (_, value, context) => typeof value === 'number' && digits(context.source) !== digits(String(value)) ? `number ${context.source}` : value;
const parse = (text) => { try { const v = JSON.parse(text, exact); return v && typeof v === 'object' ? v : undefined; } catch { return undefined; } };
const isMap = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
// Every value in `today` must still be there. An extra field is harmless only if the new version also prints it for data it
// saved itself (`fresh`); an extra record that fresh data lacks is a change.
function compare(today, other, fresh) {
  const changed = [], added = [];
  const walk = (t, o, f, at) => {
    if (isMap(t) && isMap(o)) {
      for (const k of Object.keys(t)) Object.hasOwn(o, k) ? walk(t[k], o[k], isMap(f) && Object.hasOwn(f, k) ? f[k] : undefined, `${at}.${k}`) : changed.push(`${at}.${k}: ${show(t[k], 120)} -> missing`);
      for (const k of Object.keys(o)) if (!Object.hasOwn(t, k)) (isMap(f) && Object.hasOwn(f, k) ? added : changed).push(`${at}.${k}: missing -> ${show(o[k], 120)}`);
    } else if (Array.isArray(t) && Array.isArray(o)) {
      if (t.length !== o.length) changed.push(`${at}: ${t.length} entries -> ${o.length} entries`);
      else t.forEach((v, i) => walk(v, o[i], Array.isArray(f) ? f[i] : undefined, `${at}[${i}]`));
    } else if (t !== o) changed.push(`${at}: ${show(t, 120)} -> ${show(o, 120)}`);
  };
  const t = parse(today), o = parse(other);
  if (today === other) return { changed, added };
  if (t !== undefined && o !== undefined) walk(t, o, parse(fresh ?? ''), 'data');
  else { let i = 0; while (today[i] === other[i]) i++; const from = Math.max(0, i - 40); changed.push(`text: ${show(today.slice(from), 120)} -> ${show(other.slice(from), 120)}`); }
  return { changed, added };
}

// ---- running commands in the copies ----
const dirs = { old: path.join(root, 'old'), new: path.join(root, 'new'), none: path.join(root, 'none') };
let prefix = '', timeout = 60, cells = 0;
// An active Python environment is shared by both versions, so it is dropped here and each copy's own is used instead.
const basePath = (process.env.PATH ?? '').split(path.delimiter).filter((p) => !fs.existsSync(path.join(p, '..', 'pyvenv.cfg'))), ownPath = { old: [], new: [], none: [] };
const cell = () => { const dir = path.join(root, `cell-${cells++}`); for (const d of ['state', 'home', 'tmp']) fs.mkdirSync(path.join(dir, d), { recursive: true }); return dir; };
function sh(command, version, dir, setup = false) {
  const env = { PATH: [...ownPath[version], ...basePath].join(path.delimiter), PIP_REQUIRE_VIRTUALENV: '1', HOME: `${dir}/home`, STATE: `${dir}/state`, TMPDIR: `${dir}/tmp`, TZ: 'Asia/Kolkata', LANG: 'en_US.UTF-8', NODE_NO_WARNINGS: '1', ...(setup ? {} : { npm_config_offline: 'true' }) };
  return new Promise((resolve) => {
    const child = spawn('sh', ['-c', command], { cwd: path.join(dirs[version], prefix), env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
    running = child.pid;
    let out = '', err = '', problem = null;
    const fail = (why) => { problem ??= why; killGroup(); };
    const timer = setTimeout(() => fail('did not finish in time'), timeout * (setup ? 10 : 1) * 1000);
    child.stdout.setEncoding('utf8').on('data', (d) => { if (out.length < 1e6) out += d; else if (!setup) fail('printed more than 1 MB'); });
    child.stderr.setEncoding('utf8').on('data', (d) => { err = (err + d).slice(-20000); });
    const clean = (text) => text.replaceAll(`${dir}/state`, '$STATE').replaceAll(`${dir}/home`, '$HOME').replaceAll(`${dir}/tmp`, '$TMPDIR').replaceAll(dirs[version], '$APP').trim();
    let done = false;
    const finish = (code) => {
      if (done) return;
      done = true; clearTimeout(timer); running = null; child.stdout.destroy(); child.stderr.destroy();
      const lines = clean(err).split('\n').filter((l) => l.trim());
      const ok = code === 0 && !problem;
      resolve({ ok, out: clean(out), why: ok ? '' : `${problem ?? `exit ${code}`}${lines.length ? `, ${show(lines.find((l) => /\b\w*(error|exception)\b/i.test(l)) ?? lines.at(-1), 240)}` : ''}` });
    };
    // Anything a command leaves running is stopped with it, so a forgotten server cannot hold this script open.
    child.on('exit', (code) => { killGroup(); const late = setTimeout(() => finish(code), 1000); child.on('close', () => { clearTimeout(late); finish(code); }); });
    child.on('error', (e) => { problem = e.message; finish(1); });
  });
}
const must = async (label, command, version, dir, setup) => { const r = await sh(command, version, dir, setup); if (!r.ok) stop(`${label} failed (${r.why})`); return r; };

// ---- making the copies ----
const gitEnv = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_')));
const git = (args, extra = {}) => execFileSync('git', ['--no-optional-locks', ...args], { env: { ...gitEnv, ...extra }, encoding: 'utf8', maxBuffer: 1e9, stdio: ['ignore', 'pipe', 'pipe'] });
const LOCKS = new Set(['package-lock.json', 'npm-shrinkwrap.json', 'pnpm-lock.yaml', 'yarn.lock', 'bun.lock', 'bun.lockb', 'package.json']);
const DEPS = ['dependencies', 'devDependencies', 'optionalDependencies', 'overrides', 'resolutions', 'pnpm'];
const PYTHON = /^(pyproject\.toml|setup\.(py|cfg)|requirements.*\.(txt|in)|Pipfile|environment\.ya?ml)$/;
// A release bumps the project's own version inside package-lock.json; only a dependency change matters here.
const lockText = (file) => { let text; try { text = fs.readFileSync(file, 'utf8'); } catch { return null; } try { const l = JSON.parse(text); if (path.basename(file) === 'package.json') return JSON.stringify(DEPS.map((k) => l[k])); delete l.version; if (l.packages?.['']) delete l.packages[''].version; return JSON.stringify(l); } catch { return text; } };
function copyVersions(base, hasSetup) {
  let top, sha;
  try { top = git(['rev-parse', '--show-toplevel']).trim(); prefix = git(['rev-parse', '--show-prefix']).trim(); } catch { stop('run this inside the Git repository being released'); }
  try { sha = git(['rev-parse', '--verify', '-q', '--end-of-options', `${base}^{commit}`]).trim(); } catch { stop(`--base ${show(base, 80)} is not a commit or tag here`); }
  const at = (args, extra) => git(['-C', top, ...args], extra), list = (args) => at(args).split('\0').filter(Boolean);
  for (const d of Object.values(dirs)) fs.mkdirSync(path.join(d, prefix), { recursive: true });
  // A private index leaves the user's index alone and, unlike `git archive`, honours no export-ignore rules.
  const index = { GIT_INDEX_FILE: path.join(root, 'index') };
  at(['read-tree', sha], index); at(['checkout-index', '-a', '-f', `--prefix=${dirs.old}/`], index);
  const isDeps = (f) => path.basename(f) === 'node_modules';
  const files = list(['ls-files', '-co', '--exclude-standard', '-z']);
  for (const f of new Set(files)) {
    const from = path.join(top, f), to = path.join(dirs.new, f), stat = fs.lstatSync(from, { throwIfNoEntry: false });
    if (!stat || stat.isDirectory() || isDeps(f)) continue;
    fs.mkdirSync(path.dirname(to), { recursive: true });
    if (stat.isSymbolicLink()) fs.symlinkSync(fs.readlinkSync(from), to); else fs.copyFileSync(from, to);
  }
  const changes = list(['diff', '--name-only', '-z', sha]);
  if (!changes.length) stop(`--base ${show(base, 80)} has the same tracked files as the version being released, so it is not what users have now`);
  const locks = changes.filter((f) => LOCKS.has(path.basename(f)) && lockText(path.join(dirs.old, f)) !== lockText(path.join(dirs.new, f)));
  if (locks.length && !hasSetup) stop(`dependencies differ between the two versions (${show(locks[0], 120)}); pass --setup with the project's install command`);
  const python = [...files, ...changes].filter((f) => PYTHON.test(path.basename(f)));
  if (python.length && !hasSetup) stop(`this is a Python project (${show(python[0], 120)}), and an installed environment is shared by both versions; pass --setup to create one inside each copy`);
  const deps = new Set([...files, ...list(['ls-files', '-oi', '--exclude-standard', '--directory', '-z'])].map((f) => f.replace(/\/$/, '')).filter(isDeps));
  // Dependencies are cloned, never linked: test tools write caches into them.
  for (const f of deps) for (const d of locks.length ? [dirs.new] : [dirs.old, dirs.new]) {
    fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true });
    fs.cpSync(fs.realpathSync(path.join(top, f)), path.join(d, f), { recursive: true, verbatimSymlinks: true, mode: fs.constants.COPYFILE_FICLONE });
  }
  // A link back into the real project would make both copies run the same code.
  const real = fs.realpathSync(top) + path.sep;
  const links = (dir, names) => { for (const n of names) { const p = path.join(dir, n), s = fs.lstatSync(p, { throwIfNoEntry: false }); if (s?.isSymbolicLink()) { const to = fs.readlinkSync(p); if (path.isAbsolute(to) && [to, fs.existsSync(to) ? fs.realpathSync(to) : to].some((x) => `${x}${path.sep}`.startsWith(real))) stop(`${show(path.relative(dirs.new, p), 120)} is a link to the real project, so both versions would run the same code`); } else if (n.startsWith('@')) links(p, fs.readdirSync(p)); } };
  links(dirs.new, files); for (const f of deps) links(path.join(dirs.new, f), fs.readdirSync(path.join(dirs.new, f)));
  console.log(`Compared ${show(base, 80)} (${at(['log', '-1', '--format=%h, %cs', sha]).trim()}) with the files here now (${at(['rev-parse', '--short', 'HEAD']).trim()}${changes.length && at(['status', '--porcelain']).trim() ? ' plus uncommitted changes' : ''}).`);
  return python.length ? [...new Set(['', prefix, ...python.map((f) => path.dirname(f))])] : null;
}
// Without this, both versions could import whatever one shared environment holds, and the answer would always be "same".
function usePythonIn(places, commands) {
  for (const v of ['old', 'new']) {
    const found = places.map((p) => path.join(dirs[v], p)).flatMap((d) => fs.existsSync(d) ? fs.readdirSync(d).map((n) => path.join(d, n)) : []).filter((d) => fs.existsSync(path.join(d, 'pyvenv.cfg')));
    if (!found.length) stop(`--setup made no Python environment inside the ${v} copy, so both versions would share one; use "python3 -m venv .venv" and install into it`);
    ownPath[v] = [...new Set(found)].map((d) => path.join(d, 'bin'));
  }
  // A variable can hide the word "python" or "activate", so any absolute path inside an existing environment counts too.
  const inEnvironment = (p) => { for (let d = p; d !== path.dirname(d); d = path.dirname(d)) if (fs.existsSync(path.join(d, 'pyvenv.cfg'))) return true; return false; };
  const absolute = (c) => [...c.split(/['"]/), ...c.split(/[\s'"=:;&|()$]+/)].map((p) => p.trim()).filter((p) => path.isAbsolute(p));
  if (commands.some((c) => /(^|[\s'"=(;&|])[/~]\S*(python|\/activate)/.test(c) || absolute(c).some(inEnvironment))) stop('a command names a Python outside the copies, directly or by activating its environment, and both versions would share it; use plain "python"');
}

async function replay({ base, write, 'write-other': others, read, migrate, setup }) {
  const python = copyVersions(base, Boolean(setup));
  if (setup) for (const v of ['old', 'new']) await must(`--setup in the ${v} version`, setup, v, cell(), true);
  if (python) usePythonIn(python, [write, ...others, read, migrate ?? '']);
  // Every record makes the whole trip: a sample that happens to hold a default value would hide a lost field.
  const records = [write, ...others].map((command, i) => ({ command, label: i ? `--write-other${others.length > 1 ? ` number ${i}` : ''}` : '--write' })), [main] = records;
  const save = async ({ command, label }) => { const dir = cell(); await must(`${label} in the old version`, command, 'old', dir); return dir; };

  // Controls first: a check that cannot fail proves nothing.
  const first = await save(main);
  main.today = (await must('--read in the old version', read, 'old', first)).out;
  if (!main.today) stop('--read printed nothing');
  const empty = await sh(read, 'old', cell());
  if (empty.ok && empty.out === main.today) stop('--read gives the same answer with no saved data. It ignores the data, or the app saves outside "$STATE" and "$HOME"');
  for (const rec of records.slice(1)) {
    rec.today = (await must(`--read after ${rec.label}`, read, 'old', await save(rec))).out;
    if (rec.today === main.today) stop(`--read cannot tell the record from ${rec.label} apart; print the value that differs`);
  }
  const outside = await sh(read, 'none', first);
  if (outside.ok && outside.out === main.today) stop("--read works without either copy, so it is not running this project's code from the current folder");
  const dir = cell();
  if ((await sh(write, 'none', dir)).ok && (await sh(read, 'old', dir)).out === main.today) stop("--write works without either copy, so it is not running this project's code from the current folder");

  const upgrade = async (rec) => {
    const dir = await save(rec);
    if (migrate) await must('--migrate on old data', migrate, 'new', dir);
    return { read: await sh(read, 'new', dir), back: await sh(read, 'old', dir) };
  };
  const release = async ({ command }) => { const dir = cell(), wrote = await sh(command, 'new', dir); return { wrote, read: wrote.ok ? await sh(read, 'new', dir) : wrote, back: wrote.ok ? await sh(read, 'old', dir) : wrote }; };
  const judge = ({ today }, up, rel) => {
    const against = (r) => r.ok ? compare(today, r.out, rel.read.ok ? rel.read.out : undefined) : { changed: ['could not be read'], added: [] };
    return { up: against(up.read), reopened: against(up.back), rolled: against(rel.back), own: against(rel.read) };
  };
  // Old data in the new version runs before the new version saves anything, so nothing it leaves behind can stand in for it.
  for (const rec of records) rec.up = await upgrade(rec);
  for (const rec of records) { rec.rel = await release(rec); rec.result = judge(rec, rec.up, rec.rel); }
  let unsteady = false;
  for (const rec of records.filter((r) => Object.values(r.result).some((x) => x.changed.length))) {
    const again = judge(rec, await upgrade(rec), await release(rec));
    unsteady ||= Object.keys(again).some((k) => again[k].changed.join('\n') !== rec.result[k].changed.join('\n'));
  }
  // The repeat of the first check runs last, so a clock value that ticks at any point during the run is noticed.
  const repeat = (await must('--read in the old version', read, 'old', await save(main))).out;
  if (repeat !== main.today) stop(`the old version prints something different each time (${compare(main.today, repeat).changed[0] ?? 'formatting only'}); print only the data`);
  if (unsteady) stop('the new version prints something different each time; print only the data');
  if (!main.result.up.changed.length) {
    const none = await sh(read, 'new', cell());
    if (none.ok && none.out === main.up.read.out) stop('the new version gives this answer with no saved data');
  }

  const line = (label, r, diff) => { console.log(`${label}${r.ok ? show(r.out) : `FAILED, ${r.why}`}`); for (const c of diff?.changed ?? []) if (r.ok) console.log(`    changed  ${c}`); for (const a of diff?.added ?? []) console.log(`    added    ${a}`); };
  const verdicts = records.map((rec) => {
    const { up, rel, result } = rec;
    const broken = !rel.wrote.ok ? `the new version could not save its own data (${rel.wrote.why})` : !rel.read.ok ? `the new version could not read its own data (${rel.read.why})` : null;
    if (rec === main || broken || Object.values(result).some((x) => x.changed.length)) {
      if (rec !== main) console.log(`With the record from ${rec.label}:`);
      line('Old data, old version (today):       ', { ok: true, out: rec.today });
      line('Old data, new version (upgrade):     ', up.read, result.up);
      line('New data, new version:               ', rel.read, result.own);
      line('New data, old version (rollback):    ', rel.back, result.rolled);
      if (result.reopened.changed.length) line('Old data the new version had opened, back in the old version: ', up.back, result.reopened);
      if (broken) console.log(`NOT PROVEN: ${broken}`);
    }
    return {
      upgraded: !result.up.changed.length ? 'same' : up.read.ok || !broken ? 'CHANGED' : 'not proven',
      rolledBack: result.reopened.changed.length || (!broken && result.rolled.changed.length) ? 'CHANGED' : broken ? 'not proven' : 'same',
      own: !broken && result.own.changed.length ? 'CHANGED' : 'same',
    };
  });
  const worst = (key) => ['CHANGED', 'not proven', 'same'].find((v) => verdicts.some((x) => x[key] === v));
  const all = [worst('upgraded'), worst('rolledBack'), worst('own')];
  console.log(`Old data after upgrade: ${all[0]} | New data after rollback: ${all[1]}${all[2] === 'CHANGED' ? ' | Newly saved data: CHANGED' : ''}`);
  return all.includes('CHANGED') ? 1 : all.includes('not proven') ? 2 : 0;
}

let code = 2;
try {
  let options;
  try {
    const text = { type: 'string' };
    options = parseArgs({ options: { base: text, write: text, 'write-other': { ...text, multiple: true }, read: text, migrate: text, setup: text, timeout: text } }).values;
  } catch (error) { stop(error.message); }
  if (!options.base) stop('--base is missing: find out which version users have now, or ask');
  for (const name of ['write', 'write-other', 'read']) if (!options[name]?.length || ![options[name]].flat().every((c) => c.trim())) stop(`--${name} is missing`);
  timeout = Number(options.timeout ?? 60);
  if (!(timeout > 0 && timeout <= 3600)) stop('--timeout must be between 1 and 3600 seconds');
  code = await replay(options);
} catch (error) {
  console.log(`NOT PROVEN: ${error instanceof NotProven ? error.message : show(error?.stderr || error?.message || String(error))}`);
  console.log('Old data after upgrade: not proven | New data after rollback: not proven');
} finally { cleanup(); }
if (code !== 2) console.log('Not checked: values --read does not print or no record varies, older versions, real user data, live services.');
process.exitCode = code;
