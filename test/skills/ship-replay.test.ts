import {describe, expect, it} from 'vitest';
import {existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import {execFileSync, spawn} from 'node:child_process';

const script = resolve('skills', 'ship', 'scripts', 'replay-data.mjs');
// 12 seeded data breaks, each with a harmless twin: a similar-looking change that keeps old data and rollback working.
// Written before the script. Every app is one file; `old` is live, `broken` and `twin` are two candidate releases.
type Case = {name: string; old: string; broken: string; twin: string; write: string; others: string[]; read: string};
const json = `import fs from 'node:fs'; const file = process.env.DATA_DIR + '/data.json', [cmd, arg] = process.argv.slice(2);
const load = () => JSON.parse(fs.readFileSync(file, 'utf8')), store = (value) => fs.writeFileSync(file, JSON.stringify(value));\n`;
const sql = `import {DatabaseSync} from 'node:sqlite'; const db = new DatabaseSync(process.env.DATA_DIR + '/app.db'), [cmd, ...args] = process.argv.slice(2);
const has = (table, column) => db.prepare('pragma table_info(' + table + ')').all().some((c) => c.name === column);\n`;
const home = `import fs from 'node:fs'; const [cmd, key, value] = process.argv.slice(2), read = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return null; } };
const rc = process.env.HOME + '/.notesrc', dir = process.env.HOME + '/.config/notes', moved = dir + '/settings.json';\n`;
const run = (args: string) => `DATA_DIR="$STATE" node app.mjs ${args}`;

const cases: Case[] = [
 {name: 'JSON date switches from seconds to milliseconds',
  old: `${json}if (cmd === 'save') { const x = JSON.parse(arg); store({title: x.title, created: Date.parse(x.on) / 1000}); } else { const d = load(); console.log(d.title + ' ' + new Date(d.created * 1000).toISOString().slice(0, 10)); }`,
  broken: `${json}if (cmd === 'save') { const x = JSON.parse(arg); store({title: x.title, created: Date.parse(x.on)}); } else { const d = load(); console.log(d.title + ' ' + new Date(d.created).toISOString().slice(0, 10)); }`,
  twin: `${json}if (cmd === 'save') { const x = JSON.parse(arg), ms = Date.parse(x.on); store({title: x.title, created: ms / 1000, createdMs: ms}); } else { const d = load(); console.log(d.title + ' ' + new Date(d.createdMs ?? d.created * 1000).toISOString().slice(0, 10)); }`,
  write: run(`save '{"title":"Lease","on":"2026-03-04"}'`), others: [run(`save '{"title":"Lease","on":"2025-01-02"}'`), run(`save '{"title":"Rent","on":"2026-03-04"}'`)], read: run('show')},
 {name: 'JSON field renamed',
  old: `${json}if (cmd === 'save') store([JSON.parse(arg)]); else console.log(JSON.stringify(load().map((c) => ({name: c.name, email: c.email || 'none'}))));`,
  broken: `${json}if (cmd === 'save') { const c = JSON.parse(arg); store([{name: c.name, mail: c.email}]); } else console.log(JSON.stringify(load().map((c) => ({name: c.name, email: c.mail || 'none'}))));`,
  twin: `${json}if (cmd === 'save') { const c = JSON.parse(arg); store([{...c, mail: c.email}]); } else console.log(JSON.stringify(load().map((c) => ({name: c.name, phone: c.phone ?? null, email: c.mail ?? (c.email || 'none')}))));`,
  write: run(`save '{"name":"Ada","email":"ada@example.com"}'`), others: [run(`save '{"name":"Ada","email":"b@example.com"}'`)], read: run('show')},
 {name: 'queued message uses a new status word',
  old: `${json}if (cmd === 'save') store(JSON.parse(arg).map((id) => ({id, state: 'done'}))); else console.log('finished: ' + load().filter((t) => t.state === 'done').map((t) => t.id).join(', '));`,
  broken: `${json}if (cmd === 'save') store(JSON.parse(arg).map((id) => ({id, state: 'complete'}))); else console.log('finished: ' + load().filter((t) => t.state === 'complete').map((t) => t.id).join(', '));`,
  twin: `${json}const DONE = new Set(['done', 'complete']);\nif (cmd === 'save') store(JSON.parse(arg).map((id) => ({id, state: 'done'}))); else console.log('finished: ' + load().filter((t) => DONE.has(t.state)).map((t) => t.id).join(', '));`,
  write: run(`save '["t1","t2"]'`), others: [run(`save '["t1","t3"]'`)], read: run('show')},
 {name: 'SQLite price moves to cents without a backfill',
  old: `${sql}db.exec('create table if not exists items(name text, price real)');\nif (cmd === 'save') db.prepare('insert into items values (?, ?)').run(args[0], Number(args[1])); else for (const r of db.prepare('select * from items').all()) console.log(r.name + ' ' + r.price.toFixed(2));`,
  broken: `${sql}db.exec('create table if not exists items(name text, price real)'); if (!has('items', 'cents')) db.exec('alter table items add column cents integer not null default 0');\nif (cmd === 'save') db.prepare('insert into items values (?, ?, ?)').run(args[0], Number(args[1]), Math.round(args[1] * 100)); else for (const r of db.prepare('select * from items').all()) console.log(r.name + ' ' + (r.cents / 100).toFixed(2));`,
  twin: `${sql}db.exec('create table if not exists items(name text, price real)'); if (!has('items', 'cents')) db.exec('alter table items add column cents integer; update items set cents = round(price * 100)');\nif (cmd === 'save') db.prepare('insert into items values (?, ?, ?)').run(args[0], Number(args[1]), Math.round(args[1] * 100)); else for (const r of db.prepare('select * from items').all()) console.log(r.name + ' ' + (r.cents / 100).toFixed(2));`,
  write: run('save lamp 19.99'), others: [run('save lamp 20.99'), run('save desk 19.99')], read: run('show')},
 {name: 'SQLite rows become private by default',
  old: `${sql}db.exec('create table if not exists facts(owner text, body text)');\nif (cmd === 'save') db.prepare('insert into facts(owner, body) values (?, ?)').run(...args); else console.log(JSON.stringify(db.prepare('select body from facts').all()));`,
  broken: `${sql}db.exec('create table if not exists facts(owner text, body text)'); if (!has('facts', 'visibility')) db.exec("alter table facts add column visibility text not null default 'private'");\nif (cmd === 'save') db.prepare('insert into facts(owner, body) values (?, ?)').run(...args); else console.log(JSON.stringify(db.prepare("select body from facts where visibility = 'shared'").all()));`,
  twin: `${sql}db.exec('create table if not exists facts(owner text, body text)'); if (!has('facts', 'visibility')) db.exec("alter table facts add column visibility text not null default 'shared'");\nif (cmd === 'save') db.prepare('insert into facts(owner, body) values (?, ?)').run(...args); else console.log(JSON.stringify(db.prepare("select body from facts where visibility = 'shared'").all()));`,
  write: run('save ann "deploys on Friday"'), others: [run('save ann "deploys on Monday"')], read: run('show')},
 {name: 'SQLite table renamed, old rows left behind',
  old: `${sql}db.exec('create table if not exists notes(body text)');\nif (cmd === 'save') db.prepare('insert into notes(body) values (?)').run(args[0]); else console.log(db.prepare('select body from notes order by rowid').all().map((r) => r.body).join('; ') || 'no notes yet');`,
  broken: `${sql}db.exec('create table if not exists entries(body text)');\nif (cmd === 'save') db.prepare('insert into entries(body) values (?)').run(args[0]); else console.log(db.prepare('select body from entries order by rowid').all().map((r) => r.body).join('; ') || 'no notes yet');`,
  twin: `${sql}db.exec('create table if not exists notes(body text)'); if (!has('notes', 'pinned')) db.exec('alter table notes add column pinned integer not null default 0; create index pins on notes(pinned)');\nif (cmd === 'save') db.prepare('insert into notes(body) values (?)').run(args[0]); else console.log(db.prepare('select body from notes order by pinned desc, rowid').all().map((r) => r.body).join('; ') || 'no notes yet');`,
  write: `${run('save "buy milk"')} && ${run('save "call Sam"')}`, others: [`${run('save "buy milk"')} && ${run('save "call Kim"')}`], read: run('show')},
 {name: 'setting default flips for people who never chose one',
  old: `${home}const saved = JSON.parse(read(rc) ?? '{}');\nif (cmd === 'set') fs.writeFileSync(rc, JSON.stringify({...saved, [key]: value})); else console.log(JSON.stringify({sounds: true, theme: 'light', ...saved}));`,
  broken: `${home}const saved = JSON.parse(read(rc) ?? '{}');\nif (cmd === 'set') fs.writeFileSync(rc, JSON.stringify({...saved, [key]: value})); else console.log(JSON.stringify({sounds: false, theme: 'light', ...saved}));`,
  twin: `${home}const saved = JSON.parse(read(rc) ?? '{}');\nif (cmd === 'set') fs.writeFileSync(rc, JSON.stringify({...saved, [key]: value})); else console.log(JSON.stringify({digest: false, sounds: true, theme: 'light', ...saved}));`,
  write: 'node app.mjs set theme dark', others: ['node app.mjs set theme blue'], read: 'node app.mjs show'},
 {name: 'settings file moves and the old one is ignored',
  old: `${home}if (cmd === 'set') fs.writeFileSync(rc, JSON.stringify({[key]: value})); else console.log('theme: ' + (JSON.parse(read(rc) ?? '{}').theme ?? 'light'));`,
  broken: `${home}if (cmd === 'set') { fs.mkdirSync(dir, {recursive: true}); fs.writeFileSync(moved, JSON.stringify({[key]: value})); } else console.log('theme: ' + (JSON.parse(read(moved) ?? '{}').theme ?? 'light'));`,
  twin: `${home}if (cmd === 'set') { fs.mkdirSync(dir, {recursive: true}); for (const f of [moved, rc]) fs.writeFileSync(f, JSON.stringify({[key]: value})); } else console.log('theme: ' + (JSON.parse(read(moved) ?? read(rc) ?? '{}').theme ?? 'light'));`,
  write: 'node app.mjs set theme dark', others: ['node app.mjs set theme blue'], read: 'node app.mjs show'},
 {name: 'settings parser no longer accepts the old syntax',
  old: `${home}const parse = (t) => Object.fromEntries(t.trim().split('\\n').map((l) => l.split('=')));\nif (cmd === 'set') fs.writeFileSync(rc, key + '=' + value + '\\n'); else console.log('port ' + parse(fs.readFileSync(rc, 'utf8')).port);`,
  broken: `${home}if (cmd === 'set') fs.writeFileSync(rc, JSON.stringify({[key]: value})); else console.log('port ' + JSON.parse(fs.readFileSync(rc, 'utf8')).port);`,
  twin: `${home}const parse = (t) => t.trim().startsWith('{') ? JSON.parse(t) : Object.fromEntries(t.trim().split('\\n').map((l) => l.split('=')));\nif (cmd === 'set') fs.writeFileSync(rc, key + '=' + value + '\\n'); else console.log('port ' + parse(fs.readFileSync(rc, 'utf8')).port);`,
  write: 'node app.mjs set port 8080', others: ['node app.mjs set port 9090'], read: 'node app.mjs show'},
 {name: 'rollback only: new files are wrapped in a versioned envelope',
  old: `${json}if (cmd === 'save') store(JSON.parse(arg)); else console.log(JSON.stringify(load()));`,
  broken: `${json}if (cmd === 'save') store({v: 2, data: JSON.parse(arg)}); else { const d = load(); console.log(JSON.stringify(d.v === 2 ? d.data : d)); }`,
  twin: `${json}if (cmd === 'save') store({v: 2, savedAt: Date.now(), ...JSON.parse(arg)}); else console.log(JSON.stringify(load()));`,
  write: run(`save '{"title":"Plan","body":"ship it"}'`), others: [run(`save '{"title":"Plan","body":"hold it"}'`)], read: run('show')},
 {name: 'rollback only: column renamed when the new version opens the database',
  old: `${sql}db.exec('create table if not exists people(name text, nickname text)');\nif (cmd === 'save') db.prepare('insert into people(name, nickname) values (?, ?)').run(...args); else console.log(JSON.stringify(db.prepare('select name, nickname from people').all()));`,
  broken: `${sql}db.exec('create table if not exists people(name text, nickname text)'); if (has('people', 'nickname')) db.exec('alter table people rename column nickname to display_name');\nif (cmd === 'save') db.prepare('insert into people(name, display_name) values (?, ?)').run(...args); else console.log(JSON.stringify(db.prepare('select name, display_name as nickname from people').all()));`,
  twin: `${sql}db.exec('create table if not exists people(name text, nickname text)'); if (!has('people', 'pronouns')) db.exec('alter table people add column pronouns text');\nif (cmd === 'save') db.prepare('insert into people(name, nickname) values (?, ?)').run(...args); else console.log(JSON.stringify(db.prepare('select name, nickname, pronouns from people').all()));`,
  write: run('save Margaret Peggy'), others: [run('save Margaret Meg')], read: run('show')},
 {name: 'rollback only: dates saved as text the old version cannot read',
  old: `${json}if (cmd === 'save') { const x = JSON.parse(arg); store({task: x.task, due: Date.parse(x.due) / 1000}); } else { const d = load(), due = new Date(d.due * 1000); console.log(d.task + ' due ' + (isNaN(due) ? 'never' : due.toISOString().slice(0, 10))); }`,
  broken: `${json}if (cmd === 'save') store(JSON.parse(arg)); else { const d = load(), due = new Date(typeof d.due === 'number' ? d.due * 1000 : d.due); console.log(d.task + ' due ' + (isNaN(due) ? 'never' : due.toISOString().slice(0, 10))); }`,
  twin: `${json}if (cmd === 'save') { const x = JSON.parse(arg); fs.writeFileSync(file, JSON.stringify({due: Date.parse(x.due) / 1000, task: x.task}, null, 2) + '\\n'); } else { const d = load(), due = new Date(d.due * 1000); console.log(d.task + ' due ' + (isNaN(due) ? 'never' : due.toISOString().slice(0, 10))); }`,
  write: run(`save '{"task":"Taxes","due":"2027-04-15"}'`), others: [run(`save '{"task":"Taxes","due":"2027-05-15"}'`)], read: run('show')},
];

type Files = Record<string, string>;
function project(live: Files, next: Files) {
 const cwd = mkdtempSync(join(tmpdir(), 'ship replay-'));
 const git = (...args: string[]) => execFileSync('git', ['-c', 'user.name=T', '-c', 'user.email=t@example.com', ...args], {cwd, encoding: 'utf8'});
 const put = (files: Files) => { for (const [path, text] of Object.entries(files)) { mkdirSync(dirname(join(cwd, path)), {recursive: true}); writeFileSync(join(cwd, path), text); } };
 git('init', '-q', '-b', 'main'); put(live); git('add', '-A'); git('commit', '-qm', 'live'); git('tag', 'live'); put(next);
 return {cwd, git, put};
}
const replay = (cwd: string, args: string[], env: Record<string, string> = {}) => new Promise<{code: number | null; out: string}>((done) => {
 const child = spawn(process.execPath, [script, ...args], {cwd, env: {...process.env, ...env}}); let out = '';
 child.stdout.on('data', (d) => { out += d; }); child.stderr.on('data', (d) => { out += d; }); child.on('close', (code) => done({code, out}));
});
const flags = (write: string, others: string[], read: string, base = 'live') => ['--base', base, '--write', write, ...others.flatMap((o) => ['--write-other', o]), '--read', read];
async function inProject<T>(live: Files, next: Files, use: (p: ReturnType<typeof project>) => Promise<T>) { const p = project(live, next); try { return await use(p); } finally { rmSync(p.cwd, {recursive: true, force: true}); } }

const outcome = (out: string) => /^Old data after upgrade: (.+?) \| New data after rollback: (.+?)(?: \| .*)?$/m.exec(out)?.slice(1);
describe.concurrent('old-data replay: 12 seeded breaks and their harmless twins', () => {
 for (const c of cases) {
  it(`catches: ${c.name}`, async () => inProject({'app.mjs': c.old}, {'app.mjs': c.broken}, async ({cwd}) => {
   const {code, out} = await replay(cwd, flags(c.write, c.others, c.read));
   expect(code, out).toBe(1);
   if (c.name.startsWith('rollback only')) expect(outcome(out), out).toEqual(['same', 'CHANGED']); else expect(outcome(out)?.[0], out).toBe('CHANGED');
  }), 60_000);
  it(`stays quiet: twin of ${c.name}`, async () => inProject({'app.mjs': c.old}, {'app.mjs': c.twin}, async ({cwd}) => {
   const {code, out} = await replay(cwd, flags(c.write, c.others, c.read));
   expect(code, out).toBe(0); expect(outcome(out), out).toEqual(['same', 'same']);
  }), 60_000);
 }
});

// A small app for the checks below. `show` prints everything it stored.
const app = (show = 'console.log(JSON.stringify(load()))', save = 'store(JSON.parse(arg))') => `${json}if (cmd === 'save') { ${save} } else { ${show} }`;
const ada = run(`save '{"name":"Ada","n":1}'`), bob = run(`save '{"name":"Bob","n":1}'`), show = run('show'), basic = flags(ada, [bob], show);
const harmless = {'app.mjs': `${app()}\n// next\n`};
const notProven = async (live: Files, next: Files, args: string[], reason: string, prepare?: (p: ReturnType<typeof project>) => void) => inProject(live, next, async (p) => {
 prepare?.(p);
 const {code, out} = await replay(p.cwd, args);
 expect(out).toContain(`NOT PROVEN: `); expect(out).toContain(reason); expect(code, out).toBe(2); expect(out).not.toMatch(/: same/);
});
describe.concurrent('old-data replay: a check that cannot fail is not proven', () => {
 const t = 60_000;
 it('rejects a reader that ignores the data', () => notProven({'app.mjs': app(`console.log('ok')`)}, {'app.mjs': app(`load(); console.log('ok')`)}, basic, 'same answer with no saved data'), t);
 it('rejects a reader that only counts, and one that misses a named field', async () => {
  await notProven({'app.mjs': app('console.log(Object.keys(load()).length)')}, harmless, basic, 'cannot tell the record from --write-other apart');
  await notProven({'app.mjs': app('console.log(load().name)')}, harmless, flags(ada, [bob, run(`save '{"name":"Ada","n":2}'`)], show), 'cannot tell the record from --write-other number 2 apart');
 }, t);
 it('rejects clock values in either version', async () => {
  await notProven({'app.mjs': app('console.log(JSON.stringify({...load(), at: Date.now()}))')}, harmless, basic, 'the old version prints something different each time');
  await notProven({'app.mjs': app()}, {'app.mjs': app('console.log(JSON.stringify({...load(), n: Date.now()}))')}, basic, 'the new version prints something different each time');
 }, t);
 it('rejects commands that run the real project, or nothing from it', async () => {
  await inProject({'app.mjs': app()}, harmless, async ({cwd}) => {
   const real = (c: string) => c.replace('app.mjs', `'${cwd}/app.mjs'`);
   for (const args of [flags(real(ada), [real(bob)], real(show)), flags(ada, [bob], `cd '${cwd}' && ${show}`)]) { const {code, out} = await replay(cwd, args); expect(code).toBe(2); expect(out).toContain('--read works without either copy'); }
  });
  await notProven({'app.mjs': app()}, harmless, flags(ada, [bob], 'cat "$STATE/data.json"'), '--read works without either copy');
  await notProven({'app.mjs': app()}, harmless, flags(`echo '{"a":1}' > "$STATE/data.json"`, [bob], show), '--write works without either copy');
 }, t);
 it('rejects a baseline equal to the release, even beside a stray untracked file', async () => {
  await notProven({'app.mjs': app()}, {'stray.txt': 'x'}, basic, 'not what users have now');
  await notProven({'app.mjs': app()}, harmless, flags(ada, [bob], show, 'HEAD'), 'not what users have now', ({git}) => { git('commit', '-qam', 'next'); });
 }, t);
 it('rejects missing, unknown and option-like arguments', async () => {
  await notProven({'app.mjs': app()}, harmless, basic.slice(2), '--base is missing');
  await notProven({'app.mjs': app()}, harmless, flags(ada, [], show), '--write-other is missing');
  await notProven({'app.mjs': app()}, harmless, flags(ada, [bob], ' '), '--read is missing');
  for (const base of ['v9.9.9', '--output=pwned']) await notProven({'app.mjs': app()}, harmless, [`--base=${base}`, ...basic.slice(2)], 'is not a commit or tag');
  await notProven({'app.mjs': app()}, harmless, [...basic, '--timeout', 'soon'], '--timeout');
  await notProven({'app.mjs': app()}, harmless, [...basic, '--force'], '--force');
 }, t);
 it('rejects a failing command and a new version that cannot use its own data', async () => {
  await notProven({'app.mjs': app()}, harmless, flags('exit 3', [bob], show), '--write in the old version failed (exit 3');
  await inProject({'app.mjs': app()}, {'app.mjs': app(undefined, `throw new Error('disk gone')`)}, async ({cwd}) => {
   const {code, out} = await replay(cwd, basic); expect(code).toBe(2); expect(out).toContain('could not save its own data'); expect(outcome(out)).toEqual(['same', 'not proven']);
  });
 }, t);
 it('rejects an answer the new version gives with no saved data', () => notProven({'app.mjs': app()}, {'app.mjs': app(`console.log('{"name":"Ada","n":1}')`)}, basic, 'the new version gives this answer with no saved data'), t);
 it('rejects changed dependencies without an install, but not a bare version bump', async () => {
  const lock = (version: string, dep: string) => ({'package-lock.json': JSON.stringify({version, packages: {'': {version}, 'node_modules/d': {version: dep}}})});
  await notProven({'app.mjs': app(), ...lock('1.0.0', '1.0.0')}, {...harmless, ...lock('2.0.0', '2.0.0')}, basic, 'dependencies differ');
  await inProject({'app.mjs': app(), ...lock('1.0.0', '1.0.0')}, {...harmless, ...lock('2.0.0', '1.0.0')}, async ({cwd}) => { const {code, out} = await replay(cwd, basic); expect(code, out).toBe(0); });
 }, t);
 it('rejects changed dependencies in package.json when no lock file is committed', async () => {
  const pkg = (version: string, dep: string) => ({'package.json': JSON.stringify({version, dependencies: {codec: dep}})});
  await notProven({'app.mjs': app(), ...pkg('1.0.0', '1.0.0')}, {...harmless, ...pkg('2.0.0', '2.0.0')}, basic, 'dependencies differ');
  await inProject({'app.mjs': app(), ...pkg('1.0.0', '1.0.0')}, {...harmless, ...pkg('2.0.0', '1.0.0')}, async ({cwd}) => { const {code, out} = await replay(cwd, basic); expect(code, out).toBe(0); });
 }, t);
 it('never lets both versions of a Python project share one environment', async () => {
  // Stand-in for Python: each environment's `python` runs the app beside it; the shared one always runs the real project's new code.
  const old = {'app.mjs': app(), 'requirements.txt': 'codec\n'}, next = {'app.mjs': app(`const {name, ...d} = load(); console.log(JSON.stringify(d))`)};
  const py = (c: string) => c.replace('node app.mjs', 'python app.mjs'), args = flags(py(ada), [py(bob)], py(show));
  const own = `mkdir -p .venv/bin && touch .venv/pyvenv.cfg && printf '#!/bin/sh\\nexec node "$@"\\n' > .venv/bin/python && chmod +x .venv/bin/python`;
  await notProven(old, next, args, 'pass --setup to create one inside each copy');
  await notProven(old, next, [...args, '--setup', 'true'], 'made no Python environment inside the old copy');
  await notProven(old, next, [...args.map((a) => a.replace('python app.mjs', '/opt/env/bin/python app.mjs')), '--setup', own], 'names a Python outside the copies');
  await inProject(old, next, async ({cwd}) => {
   const shared = mkdtempSync(join(tmpdir(), 'ship-replay-env-'));
   try {
    mkdirSync(join(shared, 'bin')); writeFileSync(join(shared, 'pyvenv.cfg'), ''); writeFileSync(join(shared, 'bin/python'), `#!/bin/sh\nshift; [ -f app.mjs ] && exec node '${cwd}/app.mjs' "$@"\n`, {mode: 0o755});
    const {code, out} = await replay(cwd, [...args, '--setup', own], {PATH: `${shared}/bin:${process.env['PATH']}`}); expect(code, out).toBe(1); expect(outcome(out)?.[0], out).toBe('CHANGED');
   } finally { rmSync(shared, {recursive: true, force: true}); }
  });
 }, t);
 it('never lets a Python project activate a shared environment inside its commands', async () => {
  // The release renames a field, so old data reads differently. The shared environment runs the new code for both versions, so they agree.
  const old = {'app.mjs': app(), 'requirements.txt': 'codec\n'}, next = {'app.mjs': app(`console.log(JSON.stringify({label: load().name}))`)};
  const args = flags(ada, [bob], show), own = `mkdir -p .venv/bin && touch .venv/pyvenv.cfg .venv/bin/activate && printf '#!/bin/sh\\nexec node "$@"\\n' > .venv/bin/python && chmod +x .venv/bin/python`;
  const entering = (enter: string) => [...args.map((a) => a.includes('node app.mjs') ? `${enter} ${a.replace('node app.mjs', 'python app.mjs')}` : a), '--setup', own];
  await inProject(old, next, async ({cwd}) => {
   const shared = mkdtempSync(join(tmpdir(), 'ship-replay-env-'));
   try {
    mkdirSync(join(shared, 'bin')); writeFileSync(join(shared, 'pyvenv.cfg'), ''); writeFileSync(join(shared, 'bin/activate'), `PATH='${shared}/bin':"$PATH"\n`);
    writeFileSync(join(shared, 'bin/python'), `#!/bin/sh\nshift; [ -f app.mjs ] && exec node '${cwd}/app.mjs' "$@"\n`, {mode: 0o755});
    for (const enter of [`. ${shared}/bin/activate &&`, `. "${shared}/bin/activate";`, `V=${shared}; . "$V/bin/activate";`, `export PATH=${shared}/bin:$PATH;`, '. /no/such/env/bin/activate &&', '. ~/venvs/app/bin/activate &&']) {
     const {code, out} = await replay(cwd, entering(enter)); expect(code, `${enter}\n${out}`).toBe(2); expect(out, enter).toContain('names a Python outside the copies');
    }
    const {code, out} = await replay(cwd, entering('. .venv/bin/activate &&')); expect(code, out).toBe(1); expect(outcome(out)?.[0], out).toBe('CHANGED');
   } finally { rmSync(shared, {recursive: true, force: true}); }
  });
 }, t);
 it('rejects dependency links into the real project', () => notProven({'app.mjs': app(), '.gitignore': 'node_modules\n'}, harmless, basic, 'link to the real project', ({cwd}) => {
  mkdirSync(join(cwd, 'node_modules/@me'), {recursive: true}); symlinkSync(cwd, join(cwd, 'node_modules/@me/lib'));
 }), t);
});

describe.concurrent('old-data replay: what counts as a change', () => {
 const t = 60_000;
 const judge = (next: string, old = app(), args = basic) => inProject({'app.mjs': old}, {'app.mjs': next}, ({cwd}) => replay(cwd, args));
 it('sends every record through both versions, so a default value in the main one hides nothing', async () => {
  const todo = (done: boolean, title = 'Buy milk') => run(`save '${JSON.stringify({title, done})}'`);
  const print = (key: string) => `const d = load(); console.log(JSON.stringify({title: d.title, done: Boolean(d.${key})}))`;
  const renamed = await judge(app(print('completed'), 'const d = JSON.parse(arg); store({title: d.title, completed: d.done})'), app(print('done')), flags(todo(false), [todo(true), todo(false, 'Call Sam')], show));
  expect(renamed.code, renamed.out).toBe(1); expect(outcome(renamed.out)).toEqual(['CHANGED', 'CHANGED']); expect(renamed.out).toContain('With the record from --write-other number 1:'); expect(renamed.out).not.toContain('number 2:');
  const user = (role: string) => run(`save '{"name":"Ada","role":"${role}"}'`), roles = flags(user('member'), [user('admin')], show);
  const dropped = await judge(app(`const d = load(); console.log(JSON.stringify({...d, role: d.role === 'owner' ? 'owner' : 'member'}))`), app(), roles);
  expect(dropped.code, dropped.out).toBe(1); expect(outcome(dropped.out)?.[0]).toBe('CHANGED');
  const refused = await judge(app(undefined, `const d = JSON.parse(arg); if (d.role === 'admin') throw new Error('unknown role'); store(d)`), app(), roles);
  expect(refused.code, refused.out).toBe(2); expect(outcome(refused.out)).toEqual(['same', 'not proven']);
 }, t);
 it('treats 1.0 and 1 as the same number', async () => {
  const prints = (n: string) => app(`console.log('{"name":"' + load().name + '","n":${n}}')`);
  for (const [a, b] of [['1.0', '1'], ['1e3', '1000'], ['-0', '0']] as const) { const {code, out} = await judge(prints(b), prints(a)); expect(code, out).toBe(0); }
  const {code, out} = await judge(prints('0.12345678901234567891'), prints('0.12345678901234567892')); expect(code, out).toBe(1);
 }, t);
 it('sees large numbers, reappearing records and local-time mistakes', async () => {
  const big = flags(run(`save '{"id":"9007199254740993"}'`), [run(`save '{"id":"9007199254740995"}'`)], show);
  const text = `console.log('{"id":' + load().id + '}')`, lossy = `console.log('{"id":' + Number(load().id) + '}')`;
  const numbers = await judge(app(lossy), app(text), big); expect(numbers.code, numbers.out).toBe(1); expect(numbers.out).toContain('9007199254740993');
  // The old version hides deleted entries; the new one saves deletions differently and forgets the old mark.
  const ghost = await judge(app(`const d = load(); console.log(JSON.stringify(Object.fromEntries(Object.entries(d).filter(([, v]) => !v.removed))))`, `const d = JSON.parse(arg); d.gone = {removed: true}; store(d)`),
   app(`const d = load(); console.log(JSON.stringify(Object.fromEntries(Object.entries(d).filter(([, v]) => !v.deleted))))`, `const d = JSON.parse(arg); d.gone = {deleted: true}; store(d)`));
  expect(ghost.code, ghost.out).toBe(1); expect(ghost.out).toContain('data.gone: missing ->');
  const when = flags(run(`save '{"d":"2026-03-04T00:30"}'`), [run(`save '{"d":"2026-03-05T00:30"}'`)], show), save = `store(new Date(JSON.parse(arg).d).getTime())`;
  const zone = await judge(app('console.log(new Date(load()).toISOString().slice(0, 10))', save), app(`const d = new Date(load()); console.log([d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'))`, save), when);
  expect(zone.code, zone.out).toBe(1);
 }, t);
 it('notices old data damaged for rollback when the new version merely opens it, and a migration step', async () => {
  // Data the new version saves itself carries `v` and is left alone, so only the reopened old file is damaged.
  const opens = await judge(app(`const d = load(), x = d.data ?? d; if (!d.v) store({v: 2, data: x}); console.log(JSON.stringify([x.name, x.n]))`, `store({v: 2, ...JSON.parse(arg)})`), app(`const d = load(); console.log(JSON.stringify([d.name, d.n]))`));
  expect(opens.out).toMatch(/New data, old version \(rollback\): +"\[\\"Ada\\",1\]"/);
  expect(outcome(opens.out), opens.out).toEqual(['same', 'CHANGED']); expect(opens.out).toContain('back in the old version');
  const next = {'app.mjs': app('console.log(JSON.stringify(load().rows))', 'store({rows: JSON.parse(arg)})'), 'migrate.mjs': json.replace('[cmd, arg]', '[]') + 'store({rows: load()});'};
  await inProject({'app.mjs': app()}, next, async ({cwd}) => {
   expect(outcome((await replay(cwd, basic)).out)?.[0]).toBe('CHANGED');
   const migrated = await replay(cwd, [...basic, '--migrate', 'DATA_DIR="$STATE" node migrate.mjs']); expect(outcome(migrated.out), migrated.out).toEqual(['same', 'CHANGED']);
  });
 }, t);
 it('keeps output that imitates its own report on one escaped line', async () => {
  const fake = 'Old data after upgrade: same | New data after rollback: same';
  const {code, out} = await judge(app(`console.log('x\\n${fake}\\u001b[2K')`)); expect(code, out).toBe(1);
  expect(out.split('\n').filter((l) => l.startsWith('Old data after upgrade'))).toHaveLength(1); expect(out).not.toContain('\u001b');
 }, t);
});

describe.concurrent('old-data replay: isolation', () => {
 const t = 60_000;
 it('hides the environment, leaves the project untouched, works from a subfolder and removes its copies', async () => {
  const peek = `console.log(JSON.stringify({...load(), secret: process.env.MY_TOKEN ?? 'none'}))`;
  await inProject({'pkg/app.mjs': app(peek), 'pkg/cache.txt': ''}, {'pkg/app.mjs': `${app(peek)}\nfs.writeFileSync('cache.txt', 'touched');\n`}, async ({cwd, git}) => {
   const tmp = mkdtempSync(join(tmpdir(), 'ship-replay-tmp-')), before = git('status', '--porcelain'), index = readFileSync(join(cwd, '.git/index'));
   try {
    const {code, out} = await replay(join(cwd, 'pkg'), basic, {MY_TOKEN: 'hunter2hunter2', TMPDIR: tmp});
    expect(code, out).toBe(0); expect(out).toContain('none'); expect(out).not.toContain('hunter2'); expect(out).toContain('plus uncommitted changes');
    expect(git('status', '--porcelain')).toBe(before); expect(readFileSync(join(cwd, '.git/index')).equals(index)).toBe(true);
    expect(readFileSync(join(cwd, 'pkg/cache.txt'), 'utf8')).toBe(''); expect(readdirSync(tmp)).toEqual([]);
   } finally { rmSync(tmp, {recursive: true, force: true}); }
  });
 }, t);
 it('clones dependencies, following a linked folder, and keeps workspace links inside each copy', async () => {
  const uses = `import {fmt} from 'lib'; ${app('fs.appendFileSync("node_modules/plain/log", "x"); console.log(fmt(load()))')}`;
  const lib = (body: string) => ({'packages/lib/package.json': '{"name":"lib","type":"module","exports":"./index.js"}', 'packages/lib/index.js': body});
  const shared = mkdtempSync(join(tmpdir(), 'ship-replay-deps-'));
  try {
   mkdirSync(join(shared, 'node_modules/plain'), {recursive: true}); writeFileSync(join(shared, 'node_modules/plain/log'), ''); symlinkSync('../packages/lib', join(shared, 'node_modules/lib'));
   await inProject({'app.mjs': uses, '.gitignore': 'node_modules\n', ...lib('export const fmt = (d) => d.name + d.n;')}, lib('export const fmt = (d) => d.name;'), async ({cwd}) => {
    symlinkSync(join(shared, 'node_modules'), join(cwd, 'node_modules'));
    const {code, out} = await replay(cwd, basic); expect(code, out).toBe(1); expect(out).toContain('Ada1'); expect(readFileSync(join(shared, 'node_modules/plain/log'), 'utf8')).toBe('');
   });
  } finally { rmSync(shared, {recursive: true, force: true}); }
 }, t);
 it('stops commands that hang or leave a server running', async () => {
  const mark = join(mkdtempSync(join(tmpdir(), 'ship-replay-mark-')), 'late');
  try {
   await inProject({'app.mjs': app()}, {'app.mjs': app('setInterval(() => {}, 1000)')}, async ({cwd}) => {
    const {code, out} = await replay(cwd, [...basic, '--timeout', '1']); expect(code, out).toBe(2); expect(out).toContain('did not finish in time');
   });
   await inProject({'app.mjs': app()}, harmless, async ({cwd}) => {
    const {code, out} = await replay(cwd, flags(ada, [bob], `(sleep 3; echo x >> '${mark}') & ${show}`)); expect(code, out).toBe(0);
   });
   await new Promise((r) => setTimeout(r, 3500)); expect(existsSync(mark)).toBe(false);
  } finally { rmSync(dirname(mark), {recursive: true, force: true}); }
 }, t);
});
