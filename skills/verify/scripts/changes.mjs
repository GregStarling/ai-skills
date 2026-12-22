#!/usr/bin/env node
// Lists what a page stored, so changes nobody asked for are visible. It never says whether the flow works.
// Exit 0: the list is complete for what it covers. Exit 2: something could not be read, so the list proves nothing.
import { readFileSync, realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const USAGE = `node changes.mjs open <local-url> [more urls] [--wait <seconds>] [--noise <text>]
node changes.mjs snippet
node changes.mjs diff <before.json | empty> <after.json> [--noise <text>]`;
const LIMITS = 'Not looked at: server data, files, httpOnly cookies, other sites\' storage, how the page looks.';
const EMPTY = 'Every page started with nothing saved, so what opening an existing record does was NOT tested unless the server supplied that record.';

// Same value, same hash, whatever order a tool returns the keys in.
export function hash(value) {
  const sorted = (_, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(k => [k, v[k]])) : v);
  const text = typeof value === 'string' ? value : JSON.stringify(value, sorted);
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (b >>> 0).toString(16).padStart(8, '0') + (a >>> 0).toString(16).padStart(8, '0');
}

// Runs inside the page, so it may use nothing from this file except the hash passed in. It only reads.
export async function readPage(hash) {
  const SECRET = /passw|passcode|secret|token|jwt|credential|api.?key|session.?(id|key)|auth(?!or)/i;
  const TOKEN = /eyJ[\w-]{10,}\.[\w-]+|\b(sk|rk|pk|gh[pousr]|xox[abprs])[-_]\w{16,}/;
  const ROWS = 500, entries = {}, unread = [];
  const isObject = v => v !== null && typeof v === 'object';
  // Turn anything a browser can store into plain JSON without losing a difference.
  async function plain(v, state, above = []) {
    if (++state.nodes > 200000) throw Error('value too large to read');
    if (typeof v === 'bigint') return `[bigint ${v}]`;
    if (v === undefined || (typeof v === 'number' && !Number.isFinite(v))) return `[${v}]`;
    if (typeof v === 'string' && /^\s*[[{]/.test(v)) { try { return await plain(JSON.parse(v), state, above); } catch (e) { if (/too large/.test(e)) throw e; return v; } }
    if (!isObject(v)) return v;
    if (above.includes(v)) return '[circular]';
    const next = x => plain(x, state, [...above, v]);
    const kind = Object.prototype.toString.call(v).slice(8, -1);
    const bytes = b => { let s = ''; for (const x of b) s += String.fromCharCode(x); return `[${kind} ${b.length} bytes #${hash(s)}]`; };
    if (kind === 'Date') return Number.isNaN(+v) ? '[invalid date]' : v.toISOString();
    if (kind === 'Blob' || kind === 'File') return `${bytes(new Uint8Array(await v.arrayBuffer()))} ${v.type} ${v.name ?? ''}`;
    if (kind === 'ArrayBuffer') return bytes(new Uint8Array(v));
    if (ArrayBuffer.isView(v)) return bytes(new Uint8Array(v.buffer, v.byteOffset, v.byteLength));
    if (kind === 'Map' || kind === 'Set') return { [kind]: await next([...v]) };
    if (kind === 'Array') { const out = []; for (const x of v) out.push(await next(x)); return out; }
    if (kind !== 'Object') return `[${kind} ${String(v)}, contents not compared]`;
    const out = Object.create(null);
    for (const k of Object.keys(v)) out[k] = await next(v[k]);
    return out;
  }
  // Shorten and hide for display only. Detection uses the hash of the whole value.
  function show(v, key, hidden) {
    hidden ||= SECRET.test(key);
    if (Array.isArray(v)) return v.map(x => show(x, '', hidden));
    if (isObject(v)) { const out = Object.create(null); for (const k of Object.keys(v)) out[k] = show(v[k], k, hidden); return out; }
    const s = String(v);
    if (v !== null && (hidden || TOKEN.test(s))) return `[hidden, ${s.length} characters, #${hash(s).slice(0, 6)}]`;
    return s.length > 200 ? `${s.slice(0, 200)}…[${s.length} characters, #${hash(s).slice(0, 6)}]` : v;
  }
  async function put(name, raw, hidden) {
    const full = await plain(raw, { nodes: 0 });
    const h = hash(typeof raw === 'string' ? raw : { full });
    let v = show(full, name, hidden); const s = JSON.stringify(v);
    if (s.length > 3000) v = `${s.slice(0, 600)}…[${s.length} characters, #${h.slice(0, 6)}]`;
    while (Object.hasOwn(entries, name)) name += '′';
    entries[name] = { h, v };
  }
  async function attempt(what, read) {
    let timer;
    try { await Promise.race([read(), new Promise((_, no) => { timer = setTimeout(() => no(Error('timed out')), 8000); })]); }
    catch (e) { unread.push(`${what}: ${String(e?.message ?? e).slice(0, 160)}`); }
    finally { clearTimeout(timer); }
  }
  for (const area of ['localStorage', 'sessionStorage']) await attempt(area, async () => {
    const s = window[area], keys = [];
    for (let i = 0; i < s.length; i++) keys.push(s.key(i));
    for (const k of keys.sort()) await put(`${area}/${k}`, s.getItem(k));
  });
  await attempt('cookies', async () => {
    for (const c of document.cookie.split('; ').filter(Boolean)) { const at = c.indexOf('='); await put(`cookie/${at < 0 ? '' : c.slice(0, at)}`, c.slice(at + 1), true); }
  });
  await attempt('indexedDB', async () => {
    const wait = q => new Promise((yes, no) => { q.onsuccess = () => yes(q.result); q.onerror = () => no(q.error); });
    for (const { name } of await indexedDB.databases()) await attempt(`indexedDB/${name}`, async () => {
      const q = indexedDB.open(name);
      q.onupgradeneeded = () => q.transaction.abort(); // it was deleted meanwhile: do not create it
      const db = await wait(q); let total = 0;
      db.onversionchange = () => db.close();
      try {
        for (const store of [...db.objectStoreNames].sort()) {
          const s = db.transaction(store).objectStore(store);
          const [keys, rows] = await Promise.all([wait(s.getAllKeys()), wait(s.getAll())]);
          total += rows.length; let rest = '';
          for (let i = 0; i < rows.length; i++) {
            const key = JSON.stringify(await plain(keys[i], { nodes: 0 }));
            if (i < ROWS) await put(`indexedDB/${name}/${store}/${key}`, rows[i]);
            else rest = hash(rest + key + JSON.stringify(await plain(rows[i], { nodes: 0 })));
          }
          if (rest) await put(`indexedDB/${name}/${store}/(rows after the first ${ROWS})`, { count: rows.length - ROWS, fingerprint: rest });
        }
        if (!total) await put(`indexedDB/${name}`, 'database with no rows');
      } finally { db.close(); }
    });
  });
  await attempt('caches', async () => {
    if (!window.isSecureContext) return; // the browser offers no caches here
    for (const name of await caches.keys()) await put(`caches/${name}`, (await (await caches.open(name)).keys()).map(r => `${r.method} ${r.url.split('?')[0]}`).sort());
  });
  const text = (document.body?.innerText ?? '').replace(/\s+/g, ' ').trim();
  const page = { at: new Date().toISOString(), origin: location.origin, path: location.pathname + (/^#!?\//.test(location.hash) ? location.hash.split('?')[0] : ''),
    textLength: text.length, text: TOKEN.test(text) ? '[hidden]' : text.slice(0, 100), unread, entries };
  return { verifySnapshot: 1, sum: hash(page), page };
}

// Stored text is untrusted: keep it on one line and unable to steer the terminal.
const safe = v => (typeof v === 'string' ? JSON.stringify(v).slice(1, -1).replace(/\\"/g, '"') : JSON.stringify(v))
  .replace(/[\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, c => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);
const short = v => { const s = safe(typeof v === 'string' ? JSON.stringify(v) : v); return s.length > 300 ? `${s.slice(0, 300)}…` : s; };
const isObject = v => v !== null && typeof v === 'object';

function inner(a, b, path, out) {
  if (JSON.stringify(a) === JSON.stringify(b)) return out;
  if (!isObject(a) || !isObject(b) || Array.isArray(a) !== Array.isArray(b)) { out.push(`${path || 'value'}: ${short(a)} -> ${short(b)}`); return out; }
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const at = path ? `${path}.${safe(k)}` : safe(k);
    if (!Object.hasOwn(a, k)) out.push(`${at}: added ${short(b[k])}`);
    else if (!Object.hasOwn(b, k)) out.push(`${at}: removed ${short(a[k])}`);
    else inner(a[k], b[k], at, out);
  }
  return out;
}

// Two pages may share a device ID with different values, but not a list with an extra row.
const shape = v => JSON.stringify(v, (_, x) => (typeof x === 'string' && x ? 'text' : typeof x === 'number' ? 0 : x));

export function changes(before, after) {
  const list = [];
  for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
    const a = Object.hasOwn(before, key) && before[key], b = Object.hasOwn(after, key) && after[key];
    if (!a) list.push({ key, shape: shape(b.v), line: `added    ${safe(key)} = ${short(b.v)}` });
    else if (!b) list.push({ key, line: `removed  ${safe(key)} (was ${short(a.v)})` });
    else if (a.h !== b.h) {
      const parts = inner(a.v, b.v, '', []);
      if (!parts.length) parts.push('rewritten; the difference is not visible in the shortened value');
      if (parts.length > 12) parts.push(`and ${parts.splice(12).length} more differences in this value`);
      list.push({ key, line: [`changed  ${safe(key)}`, ...parts.map(p => `             ${p}`)].join('\n') });
    }
  }
  return list;
}

function format(list, noise, indent = '  ') {
  return list.map(({ key, line }) => {
    const known = noise.find(n => key.includes(n));
    return `${indent}${line}${known ? `\n${indent}             (you called this noise: "${safe(known)}")` : ''}`;
  });
}

export function readSnapshot(name, text) {
  let s;
  try { s = JSON.parse(text); if (typeof s === 'string') s = JSON.parse(s); }
  catch { throw Error(`${name} is not complete JSON. Save the snippet's whole result again.`); }
  if (s?.verifySnapshot !== 1 || !isObject(s.page) || !isObject(s.page.entries)) throw Error(`${name} is not a result of the snippet.`);
  if (hash(s.page) !== s.sum) throw Error(`${name} was cut short or edited after it was taken.`);
  return s.page;
}

function diff(before, after, noise) {
  const empty = before === 'empty';
  const b = readSnapshot('after', readFileSync(after, 'utf8'));
  const a = empty ? { entries: {}, unread: [] } : readSnapshot('before', readFileSync(before, 'utf8'));
  if (!empty && a.origin !== b.origin) throw Error(`different sites: ${safe(a.origin)} and ${safe(b.origin)}.`);
  if (!empty && Date.parse(a.at) >= Date.parse(b.at)) throw Error('"before" was not taken earlier than "after". Swapped, or the same file twice?');
  const list = changes(a.entries, b.entries), out = [`Page ${safe(b.path)} shows ${b.textLength} characters: "${safe(b.text)}"`];
  const problems = [...a.unread.map(u => `before, ${u}`), ...b.unread.map(u => `after, ${u}`)].map(u => `COULD NOT READ ${safe(u)}`);
  if (!b.textLength) problems.push('BLANK PAGE: no visible text in "after", so this list proves nothing.');
  out.push(...problems, `${list.length} stored change${list.length === 1 ? '' : 's'} since ${empty ? 'an empty profile' : '"before"'}:`, ...format(list, noise));
  if (!list.length) out.push('  none. A save that never happened looks the same.');
  return { out, incomplete: problems.length > 0 };
}

function localUrl(text) {
  let u; try { u = new URL(text); } catch { throw Error(`not a URL: ${safe(text)}`); }
  if (!/^https?:$/.test(u.protocol) || !isLocal(u.hostname)) throw Error(`open only visits this machine (localhost, 127.0.0.1), not ${safe(u.host || u.protocol)}.`);
  u.username = u.password = '';
  return u;
}
const isLocal = host => /^(localhost|127\.0\.0\.1|\[::1\]|[\w.-]+\.localhost)$/.test(host);

async function launch() {
  const need = createRequire(join(process.cwd(), 'package.json'));
  let chromium;
  for (const name of ['playwright', '@playwright/test', 'playwright-core']) { try { chromium = need(name).chromium; } catch { /* try the next name */ } if (chromium) break; }
  if (!chromium) throw Error('this project has no Playwright. Nothing was installed. Use snippet and diff in your own browser tool.');
  const args = ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE *.localhost, EXCLUDE 127.0.0.1, EXCLUDE [::1]'];
  let first;
  for (const channel of [undefined, 'chrome', 'msedge']) { try { return await chromium.launch({ args, channel }); } catch (e) { first ??= e; } }
  throw Error(`no browser could start: ${safe(String(first?.message ?? first).split('\n')[0])}`);
}

async function visit(browser, url, wait) {
  const context = await browser.newContext(), sent = new Map(), blocked = new Map(), failed = new Set(), problems = [];
  const count = (map, key) => map.set(key, (map.get(key) ?? 0) + 1);
  const where = u => { try { const x = new URL(u); return `${isLocal(x.hostname) ? '' : x.host}${x.pathname}`; } catch { return 'unknown'; } };
  try {
    context.on('request', r => {
      if (!/^https?:/.test(r.url())) return;
      const remote = !isLocal(new URL(r.url()).hostname);
      if (!/^(GET|HEAD|OPTIONS)$/.test(r.method())) count(sent, `${r.method()} ${where(r.url())}${remote ? ' (blocked: outside this machine)' : ''}`);
      else if (remote) count(blocked, where(r.url()));
    });
    await context.route(u => /^https?:$/.test(u.protocol) && !isLocal(u.hostname), r => r.abort());
    context.on('response', r => { if (r.status() >= 400 && /^(xhr|fetch)$/.test(r.request().resourceType())) failed.add(`HTTP ${r.status()} ${where(r.url())}`); });
    const page = await context.newPage();
    page.on('pageerror', e => problems.push(`page error: ${String(e?.message ?? e).slice(0, 200)}`));
    page.on('websocket', w => {
      if (!isLocal(new URL(w.url()).hostname)) count(blocked, where(w.url()));
      w.on('framesent', () => count(sent, `WebSocket ${where(w.url())}`));
    });
    const look = async go => {
      const response = await go();
      if (response && response.status() >= 400) problems.push(`HTTP ${response.status()}`);
      await page.waitForTimeout(wait * 1000);
      const s = readSnapshot('the page', await page.evaluate(`(${readPage})(${hash}).then(JSON.stringify)`));
      problems.push(...s.unread.map(u => `could not read ${u}`));
      if (!s.textLength) problems.push('blank page: no visible text');
      return s;
    };
    const first = await look(() => page.goto(url.href, { waitUntil: 'load', timeout: 30000 }));
    const again = await look(() => page.reload({ waitUntil: 'load', timeout: 30000 }));
    const list = [...sent].map(([k, n]) => ({ key: `sent ${k}`, shape: n, line: `sent     ${safe(k)}${n > 1 ? ` (${n} times over two loads)` : ''}` }));
    return { url, problems: [...new Set(problems)], failed, blocked, first, list: [...list, ...changes({}, first.entries)], reload: changes(first.entries, again.entries) };
  } catch (e) {
    return { url, problems: [...problems, String(e?.message ?? e).split('\n')[0]], failed, blocked };
  } finally { await context.close().catch(() => {}); }
}

async function open(args, wait, noise) {
  const urls = args.map(localUrl), browser = await launch(), seen = [];
  try { for (let i = 0; i < urls.length; i += 4) seen.push(...await Promise.all(urls.slice(i, i + 4).map(u => visit(browser, u, wait)))); }
  finally { await browser.close(); }
  const out = [`Opened ${urls.length} page${urls.length === 1 ? '' : 's'}, each in a fresh profile, touched nothing, then reloaded. Waited ${wait}s per load; a later save is not listed.`];
  const full = seen.filter(s => s.list), everywhere = seen.length > 1 && full.length === seen.length ? full[0].list.filter(c => full.every(s => s.list.some(x => x.key === c.key && x.shape === c.shape))) : [];
  if (everywhere.length) out.push('', `On every page (values shown are from ${safe(full[0].url.pathname)} and may differ elsewhere):`, ...format(everywhere, noise));
  for (const s of seen) {
    out.push('', `${safe(s.url.pathname + s.url.search + s.url.hash)}${s.problems.length ? '  INCOMPLETE' : ''}`, ...s.problems.map(p => `  ${safe(p)}`));
    if (s.first) {
      if (s.first.path !== s.url.pathname + (/^#!?\//.test(s.url.hash) ? s.url.hash.split('?')[0] : '')) out.push(`  LANDED ON ${safe(s.first.path)} instead. If that is a sign-in or error page, this page was not checked.`);
      out.push(`  shows ${s.first.textLength} characters: "${safe(s.first.text)}"`);
      const own = s.list.filter(c => !everywhere.some(e => e.key === c.key));
      out.push(...(own.length ? format(own, noise) : [`  no ${everywhere.length ? 'other ' : ''}stored changes or sent data ${s.problems.length ? 'seen, but see the problem above' : 'seen, starting with nothing saved'}`]));
      if (s.reload.length) out.push('  after a reload:', ...format(s.reload, noise, '    '));
    }
    for (const f of s.failed) out.push(`  request failed: ${safe(f)}`);
    if (s.blocked.size) out.push(`  outside requests blocked: ${[...s.blocked.keys()].slice(0, 8).map(safe).join(', ')}${s.blocked.size > 8 ? ` and ${s.blocked.size - 8} more` : ''}`);
  }
  out.push('', EMPTY);
  return { out, incomplete: seen.some(s => s.problems.length) };
}

async function main([command, ...rest]) {
  const args = [], noise = []; let wait = 5;
  while (rest.length) {
    const a = rest.shift();
    if (a === '--noise' && command !== 'snippet') { const n = rest.shift(); if (!n || n.trim().length < 4) throw Error('--noise needs at least 4 characters of the exact name.'); noise.push(n); }
    else if (a === '--wait' && command === 'open') { wait = Number(rest.shift()); if (!(wait >= 1 && wait <= 60)) throw Error('--wait takes 1 to 60 seconds.'); }
    else if (a.startsWith('--')) throw Error(`unknown option ${safe(a)}\n${USAGE}`);
    else args.push(a);
  }
  if (command === 'snippet' && !args.length) {
    console.log(`(${readPage})(${hash})`.replace(/^\s*\/\/.*\n/gm, '').replace(/^ +/gm, ''));
    return console.error('Run this in the page and save the whole result to a file. If your tool shows a promise, put "await" in front.');
  }
  let result;
  if (command === 'diff' && args.length === 2) result = diff(args[0], args[1], noise);
  else if (command === 'open' && args.length) result = await open(args, wait, noise);
  else throw Error(`usage:\n${USAGE}`);
  if (result.incomplete) { process.exitCode = 2; result.out.unshift('INCOMPLETE: part of this could not be checked. See below.'); }
  console.log([...result.out, '', LIMITS, 'This is a list, not a verdict. Explain every line you did not expect.'].join('\n'));
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch(e => { console.error(`CANNOT LIST CHANGES: ${e?.message ?? e}`); process.exitCode = 2; });
}
