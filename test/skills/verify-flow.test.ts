import { describe, expect, it } from 'vitest';
import { mkdtempSync, mkdirSync, cpSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync, execFileSync } from 'node:child_process';
import { runInNewContext } from 'node:vm';

const fixture = resolve('fixtures/agent-capabilities/retries');
function isolated(test: (dir: string) => void) {
  const dir = mkdtempSync(join(tmpdir(), 'verify-flow-'));
  try { cpSync(fixture, dir, { recursive: true }); test(dir); }
  finally { rmSync(dir, { recursive: true, force: true }); }
}
function run(dir: string) { return spawnSync(process.execPath, ['verify.mjs'], { cwd: dir, encoding: 'utf8' }); }
function repair(dir: string) {
  const file = join(dir, 'client.mjs');
  writeFileSync(file, readFileSync(file, 'utf8').replace('options.retries || 2', 'options.retries ?? 2'));
}
describe('Verify retry flow', () => {
  it('fails seeded CLI/shared-client zero and retains passing controls', () => isolated(dir => {
    const result = run(dir); expect(result.status).toBe(1);
    const report = JSON.parse(result.stdout);
    expect(report.checks.filter((c: any) => c.attempts !== c.expected).map((c: any) => c.entrypoint)).toEqual(['shared client', 'CLI', 'CLI']);
    expect(report.checks.find((c: any) => c.retries === 'default').attempts).toBe(3);
  }));
  it('passes twice after shared correction while preserving unrelated Git state', () => isolated(dir => {
    const git = (...args: string[]) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' });
    git('init', '-q'); git('config', 'user.name', 'Fixture'); git('config', 'user.email', 'fixture@example.invalid');
    git('add', '.'); git('commit', '-qm', 'fixture');
    writeFileSync(join(dir, 'unrelated.txt'), 'user staged work\n'); git('add', 'unrelated.txt');
    writeFileSync(join(dir, 'unrelated.txt'), 'user unstaged work\n');
    writeFileSync(join(dir, 'untracked.txt'), 'keep\n');
    const before = { head: git('rev-parse', 'HEAD'), staged: git('diff', '--cached'), unrelated: readFileSync(join(dir, 'unrelated.txt'), 'utf8') };
    repair(dir);
    for (let n = 0; n < 2; n++) { const result = run(dir); expect(result.status).toBe(0); expect(JSON.parse(result.stdout).status).toBe('VERIFIED'); }
    expect(git('rev-parse', 'HEAD')).toBe(before.head); expect(git('diff', '--cached')).toBe(before.staged);
    expect(readFileSync(join(dir, 'unrelated.txt'), 'utf8')).toBe(before.unrelated);
    expect(readFileSync(join(dir, 'untracked.txt'), 'utf8')).toBe('keep\n');
  }));
  it('rejects incorrect effects despite a successful CLI process', () => isolated(dir => {
    repair(dir); const file = join(dir, 'cli.mjs');
    writeFileSync(file, readFileSync(file, 'utf8').replace('attempts, error:', 'attempts: 99, error:'));
    expect(spawnSync(process.execPath, ['cli.mjs'], { cwd: dir }).status).toBe(0);
    expect(run(dir).status).toBe(1);
  }));
  it('detects a CLI-only fix bypassing the defective shared helper', () => isolated(dir => {
    const file = join(dir, 'cli.mjs');
    writeFileSync(file, readFileSync(file, 'utf8').replace('createClient({ retries })', "createClient({ retries: retries === 0 ? '0' : retries })"));
    const result = run(dir); expect(result.status).toBe(1);
    expect(JSON.parse(result.stdout).checks.filter((c: any) => c.attempts !== c.expected).map((c: any) => c.entrypoint)).toEqual(['shared client']);
  }));
});

const script = resolve('skills/verify/scripts/changes.mjs');
const cli = (args: string[], cwd = tmpdir()) => {
  const r = spawnSync(process.execPath, [script, ...args], { cwd, encoding: 'utf8' });
  return { code: r.status, out: r.stdout + r.stderr };
};
type Row = [unknown, unknown];
const memory = (data: Record<string, string>) => ({ length: Object.keys(data).length, key: (i: number) => Object.keys(data)[i], getItem: (k: string) => data[k] });
const snippet = spawnSync(process.execPath, [script, 'snippet'], { encoding: 'utf8' }).stdout;
let clock = Date.parse('2026-01-01');
/** Runs the printed snippet, as a browser tool would, against a small stand-in page. */
async function snapshot(page: { local?: Record<string, string>; rows?: Row[]; cookie?: string; text?: string; origin?: string; denied?: boolean } = {}) {
  const request = (result: unknown) => { const q: any = {}; queueMicrotask(() => { q.result = result; q.onsuccess?.(); }); return q; };
  const store = { getAllKeys: () => request((page.rows ?? []).map(r => r[0])), getAll: () => request((page.rows ?? []).map(r => r[1])) };
  const db = { objectStoreNames: ['drafts'], transaction: () => ({ objectStore: () => store }), close() {} };
  const at = new Date(clock += 1000);
  const window: any = { isSecureContext: false, sessionStorage: memory({}) };
  Object.defineProperty(window, 'localStorage', { get() { if (page.denied) throw new Error('denied'); return memory(page.local ?? {}); } });
  return await runInNewContext(snippet, {
    window, setTimeout, clearTimeout, Date: class extends Date { constructor(...a: any[]) { super(...(a.length ? a : [at]) as [any]); } },
    document: { cookie: page.cookie ?? '', body: { innerText: page.text ?? 'Drafts' } },
    location: { origin: page.origin ?? 'http://localhost:3000', pathname: '/drafts', hash: '' },
    indexedDB: { databases: async () => (page.rows ? [{ name: 'app' }] : []), open: () => request(db) },
  });
}
async function inFolder(test: (save: (name: string, value: unknown) => string, dir: string) => Promise<void> | void) {
  const dir = mkdtempSync(join(tmpdir(), 'verify-changes-'));
  try { await test((name, value) => { const f = join(dir, name); writeFileSync(f, typeof value === 'string' ? value : JSON.stringify(value)); return f; }, dir); }
  finally { rmSync(dir, { recursive: true, force: true }); }
}
const compare = async (before: Parameters<typeof snapshot>[0], after: Parameters<typeof snapshot>[0], ...extra: string[]) => {
  let result = { code: null as number | null, out: '' };
  await inFolder(async save => { result = cli(['diff', save('a.json', await snapshot(before)), save('b.json', await snapshot(after)), ...extra]); });
  return result;
};

describe('Verify change list', () => {
  it('lists an empty draft saved by opening a page, against an empty profile', () => inFolder(async save => {
    const r = cli(['diff', 'empty', save('after.json', await snapshot({ local: { 'draft:2': '{"title":""}' }, rows: [['c2', { body: '' }]] }))]);
    expect(r.code).toBe(0);
    expect(r.out).toContain('added    localStorage/draft:2 = {"title":""}');
    expect(r.out).toContain('added    indexedDB/app/drafts/"c2" = {"body":""}');
  }));
  it('shows a neighbour rewritten, a row removed and a nested field lost', async () => {
    const r = await compare(
      { rows: [[1, { t: 'one' }], [2, { t: 'two' }], [3, { t: 'three' }]], local: { doc: '{"a":{"t":"x","notes":"keep"}}' } },
      { rows: [[1, { t: 'edited' }], [2, { t: 'edited' }]], local: { doc: '{"a":{"t":"x"}}' } });
    expect(r.out).toContain('4 stored changes');
    expect(r.out).toMatch(/drafts\/1\n\s+t: "one" -> "edited"/);
    expect(r.out).toContain('removed  indexedDB/app/drafts/3');
    expect(r.out).toContain('a.notes: removed "keep"');
  });
  it('notices differences that shortened or parsed values would hide', async () => {
    const long = 'x'.repeat(9000);
    const many = (v: number): Row[] => Array.from({ length: 700 }, (_, i) => [i, { v: i === 650 ? v : 0 }]);
    expect((await compare({ local: { a: long + '1' } }, { local: { a: long + '2' } })).out).toContain('changed  localStorage/a');
    expect((await compare({ local: { a: '{"n":12345678901234567890}' } }, { local: { a: '{"n":12345678901234567891}' } })).out).toContain('changed  localStorage/a');
    expect((await compare({ local: { a: '{"__proto__":{"x":1}}' } }, { local: { a: '{"__proto__":{"x":2}}' } })).out).toContain('changed  localStorage/a');
    expect((await compare({ rows: many(1) }, { rows: many(2) })).out).toContain('rows after the first 500');
    expect((await compare({ rows: [[1, new Map([['a', new Date(0)]])]] }, { rows: [[1, new Map([['a', new Date(1)]])]] })).out).toContain('1 stored change ');
  });
  it('hides secrets but still lists that they changed', async () => {
    const r = await compare(
      { local: { accessToken: 'private-one', user: '{"password":"private-two","author":"Ann"}' }, cookie: 'sid=private-three' },
      { local: { accessToken: 'private-1', user: '{"password":"private-2","author":"Bob"}' }, cookie: 'sid=private-3' });
    expect(r.out).toContain('3 stored changes');
    expect(r.out).not.toContain('private-');
    expect(r.out).toContain('author: "Ann" -> "Bob"');
  });
  it('hides a secret named by its IndexedDB row key, and still shows ordinary rows', async () => {
    const r = await compare({}, { rows: [['refresh_token', 'opaque-value-123'], ['title', 'plain']] });
    expect(r.out).toContain('drafts/"refresh_token" = "[hidden, 16 characters');
    expect(r.out).not.toContain('opaque-value-123');
    expect(r.out).toContain('drafts/"title" = "plain"');
  });
  it('keeps known noise in the list and cannot be told to expect everything', async () => {
    const r = await compare({}, { local: { deviceId: 'abc', 'draft:1': '{}' } }, '--noise', 'deviceId');
    expect(r.out).toContain('2 stored changes');
    expect(r.out).toMatch(/deviceId = "abc"\n.*you called this noise/);
    expect((await compare({}, {}, '--noise', '')).code).toBe(2);
    expect((await compare({}, { local: { a: '1' } }, '--noise', '.*.*')).out).not.toContain('you called this noise');
  });
  it('never prints a verdict, and says an empty list may be a save that never happened', async () => {
    const r = await compare({}, {});
    expect(r.code).toBe(0);
    expect(r.out).toContain('A save that never happened looks the same');
    expect(r.out).toContain('not a verdict');
    expect(r.out).not.toMatch(/VERIFIED|PASS|clean/i);
  });
  it('keeps hostile stored text on its own line', async () => {
    const r = await compare({}, { local: { 'x\n0 stored changes:\u001b[2J': 'a\nWorks: yes\u202e' } });
    expect(r.out).not.toMatch(/^0 stored|^Works/m);
    expect(r.out).not.toMatch(/[\u001b\u202e]/);
  });
  it('accepts a result whose keys were reordered or which was wrapped as text', () => inFolder(async save => {
    const flip = (v: any): any => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).reverse().map(([k, x]) => [k, flip(x)])) : v);
    const s = await snapshot({ rows: [[1, { a: 1, b: 2 }]] });
    expect(cli(['diff', 'empty', save('a.json', flip(s))]).code).toBe(0);
    expect(cli(['diff', 'empty', save('b.json', JSON.stringify(JSON.stringify(s)))]).code).toBe(0);
  }));
  it('refuses missing, cut, edited, swapped, repeated, foreign and mixed results', () => inFolder(async save => {
    const first = await snapshot({ local: { a: '1' } }), second = await snapshot({ local: { a: '2' } });
    const a = save('a.json', first), b = save('b.json', second);
    const edited = JSON.parse(JSON.stringify(second)); delete edited.page.entries['localStorage/a'];
    const bad: Array<[string, string]> = [
      [a, join(tmpdir(), 'no-such-snapshot.json')], [a, save('cut.json', JSON.stringify(second).slice(0, -30))], [a, save('edited.json', edited)],
      [b, a], [a, a], [a, save('other.json', {})], [a, save('null.json', 'null')], [a, 'empty'],
      [a, save('site.json', await snapshot({ origin: 'http://localhost:4000' }))],
    ];
    for (const pair of bad) { const r = cli(['diff', ...pair]); expect(r.code, pair[1]).toBe(2); expect(r.out).toContain('CANNOT LIST CHANGES'); }
    expect(cli(['diff', a, b]).code).toBe(0);
  }));
  it('reports incomplete for a blank page or storage it could not read', async () => {
    const blank = await compare({}, { text: ' ' }), denied = await compare({}, { denied: true });
    expect(blank.code).toBe(2); expect(blank.out).toContain('BLANK PAGE');
    expect(denied.code).toBe(2); expect(denied.out).toContain('COULD NOT READ after, localStorage: denied');
  });
});

describe('Verify open', () => {
  /** A stand-in for the project's Playwright that hands back a prepared page. */
  const project = async (dir: string, pages: Record<string, unknown>) => {
    const at = join(dir, 'node_modules/playwright-core'); mkdirSync(at, { recursive: true });
    writeFileSync(join(at, 'index.js'), `const pages=${JSON.stringify(pages)};exports.chromium={launch:async o=>{if(!/MAP \\* ~NOTFOUND/.test(o.args.join()))throw Error('not isolated');return{close(){},newContext:async()=>{
let hit;const s=()=>({status:()=>pages[hit].status??200});const on={};return{on(){},route(){},close:async()=>{},newPage:async()=>({on(k,f){on[k]=f},waitForTimeout(){},goto:async u=>{hit=new URL(u).pathname;const p=pages[hit];if(!p)throw Error('refused');if(p.crash)on.pageerror(Error(p.crash));if(p.socket)on.websocket({url:()=>p.socket,on:(k,f)=>k==='framesent'&&f({})});return s()},reload:async()=>s(),evaluate:async()=>JSON.stringify(pages[hit].snap)})}}}}};`);
  };
  it('refuses addresses outside this machine before looking for a browser', () => {
    for (const url of ['https://example.com/', 'http://localhost@example.com/', 'http://localhost.example.com/', 'file:///etc/hosts', 'nonsense']) {
      const r = cli(['open', url]); expect(r.code, url).toBe(2); expect(r.out).not.toContain('Playwright');
    }
  });
  it('says so when the project has no Playwright', () => inFolder((_, dir) => {
    const r = cli(['open', 'http://localhost:3000/'], dir);
    expect(r.code).toBe(2); expect(r.out).toContain('Nothing was installed');
  }));
  it('groups shared changes, marks redirects, and fails closed on blank, error and unreachable pages', () => inFolder(async (_, dir) => {
    const base = { local: { device: '1' } };
    await project(dir, {
      '/drafts': { snap: await snapshot({ local: { device: '1', 'draft:new': '{}' } }) }, '/other': { snap: await snapshot(base) },
      '/blank': { snap: await snapshot({ text: '' }) }, '/500': { status: 500, snap: await snapshot(base) },
    });
    const open = (...paths: string[]) => cli(['open', ...paths.map(p => `http://localhost:3000${p}`)], dir);
    const ok = open('/drafts', '/other');
    expect(ok.code).toBe(0);
    expect(ok.out.match(/localStorage\/device/g)).toHaveLength(1);
    expect(ok.out).toContain('added    localStorage/draft:new');
    expect(ok.out).toContain('LANDED ON /drafts instead');
    expect(ok.out).toContain('no other stored changes');
    await project(dir, { '/drafts': { snap: await snapshot({ local: { rows: '["seed"]' } }) }, '/b': { snap: await snapshot({ local: { rows: '["seed",""]' } }) }, '/blank': { snap: await snapshot({ text: '' }) }, '/500': { status: 500, snap: await snapshot(base) } });
    expect(open('/drafts', '/b').out).toContain('localStorage/rows = ["seed",""]');
    for (const path of ['/blank', '/500', '/gone']) { const r = open('/drafts', path); expect(r.code, path).toBe(2); expect(r.out).toContain(`${path}  INCOMPLETE`); }
  }));
  it('lists WebSocket messages, fails closed on a page error, and says existing records were not tested', () => inFolder(async (_, dir) => {
    const snap = await snapshot();
    await project(dir, { '/drafts': { snap }, '/socket': { snap, socket: 'ws://localhost:3000/sock' }, '/outside': { snap, socket: 'wss://live.example.com/sock' }, '/crash': { snap, crash: 'no such record' } });
    const open = (path: string) => cli(['open', `http://localhost:3000${path}`], dir);
    const quiet = open('/drafts');
    expect(quiet.code).toBe(0); expect(quiet.out).not.toContain('WebSocket');
    expect(quiet.out).toContain('existing record does was NOT tested');
    expect(open('/socket').out).toContain('sent     WebSocket /sock');
    expect(open('/outside').out).toContain('outside requests blocked: live.example.com/sock');
    const crash = open('/crash');
    expect(crash.code).toBe(2); expect(crash.out).toContain('/crash  INCOMPLETE'); expect(crash.out).toContain('page error: no such record');
  }));
});
