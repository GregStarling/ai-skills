#!/usr/bin/env node
// Shows what was dropped or reworded since a checklist was first saved. It runs no checks and cannot tell whether an item works.
// Usage, from the project root: node compare.mjs <record.md> [--read-only]     (--read-only saves no version of the list)
// Exit 0: the list matches its earlier versions. It says nothing about the work: items may still be open or wrongly ticked.
// Exit 2: something is missing, dropped or reworded, or could not be compared or saved. Exit 1: the record or its history could not be read.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ITEM = /^\s*[-*+]\s+\[([ xX])\]\s+([CF]-\d+)[:.]?\s+(?:\[(?:build|release)\]\s+)?(\S.*)$/;
const BOX = /^[\s>]*(?:[-*+]|\d+[.)])\s*\[[^\]]?\](?!\()/;
// The last eight names are the fields of records written by earlier versions of this skill.
const FIELD = /^\s+[-*+]\s+(check|saw|yours|dropped|source|accept|verify|evidence|resolution|status|reason|authority)\s*:\s*(.*)$/i;
const INLINE = /\s*\|\s*(?=(?:check|saw|yours|dropped)\s*:)/i;
// A line that has an item's check or starts with an item's ID but is not written as an item, so it would be skipped unseen.
const STRAY = /^(?:\W*[CF]-?\d+\b|\s*(?:(?:[-*+]|\d+[.)])\s|\|[^|]*\w)).*\|\s*check\s*:/i;
const NAMED = /^\W*([CF]-\d+)\b/i;
const NOTHING_SEEN = /^\W*(?:$|(?:pending|tbd|todo|to do|n\/a|none|not (?:yet|run|tested|checked|verified)|will|awaiting|stale|failed:)(?!\w))/i;

const clean = (text, max = 300) => {
  const line = String(text ?? '').replace(/\p{C}+/gu, ' ').replace(/\s+/g, ' ').trim();
  return line.length > max ? `${line.slice(0, max)}… (${line.length - max} more characters)` : line;
};
const idOf = (text) => text.replace(/-0*(?=\d)/, '-');
const stop = (message) => { console.error(`CANNOT READ THE CHECKLIST: ${message}`); process.exit(1); };

function parse(text) {
  const items = [], problems = [], named = new Map();
  let item = null, last = null, joined = false;
  for (const [index, line] of text.replace(/^\uFEFF/, '').split(/\r\n|\r|\n/).entries()) {
    if (!line.trim()) { joined = false; continue; }
    const match = ITEM.exec(line), name = NAMED.exec(line);
    if (!match && name) named.set(idOf(name[1].toUpperCase()), index + 1);
    if (match) {
      item = { id: idOf(match[2]), ticked: match[1] !== ' ', outcome: match[3] };
      last = 'outcome'; joined = true;
      if (items.some(({ id }) => id === item.id)) problems.push(`line ${index + 1}: ${item.id} appears twice`);
      items.push(item);
    } else if (BOX.test(line) || STRAY.test(line)) {
      problems.push(`line ${index + 1}: write items as "- [ ] C-1 Outcome | check: ...", found "${clean(line, 80)}"`);
    } else if (item && /^\s/.test(line)) {
      const field = FIELD.exec(line);
      if (field) {
        last = field[1].toLowerCase();
        if (last in item) problems.push(`line ${index + 1}: ${item.id} has two "${last}" fields`);
        item[last] = field[2];
      } else if (/^\s+[-*+]\s/.test(line)) last = 'note';
      else item[last] = `${item[last] ?? ''} ${line.trim()}`;
    } else if (item && joined && !/^(?:[-*+]\s|\d+[.)]\s|[#|>]|```|~~~)/.test(line)) item[last] = `${item[last] ?? ''} ${line.trim()}`;
    else { item = null; joined = false; }
  }
  for (const entry of items) {
    const [outcome, ...parts] = entry.outcome.split(INLINE);
    entry.outcome = outcome;
    for (const part of parts) {
      const at = part.indexOf(':'), name = part.slice(0, at).trim().toLowerCase();
      if (name in entry) problems.push(`${entry.id} has two "${name}" fields`);
      entry[name] = part.slice(at + 1);
    }
    entry.check ??= entry.verify;
    entry.saw ??= entry.evidence ?? entry.resolution;
    const status = (entry.status ?? '').toLowerCase().replace(/[^a-z]/g, '');
    if (status === 'blocked') entry.yours ??= entry.reason ?? '';
    else if (status) entry.dropped ??= `${entry.reason ?? ''} ${entry.authority ?? ''}`;
  }
  return { items, problems, named };
}

// What an item promises. A tick or an observation may change freely; these may not change unseen.
const promise = (item) => ({ id: item.id, outcome: clean(item.outcome, Infinity), accept: clean(item.accept, Infinity), check: clean(item.check, Infinity), yours: clean(item.yours, Infinity) });

function versions(file) {
  const found = [], directory = `${file}.history`, baseline = file.replace(/(\.md)?$/i, '.baseline.md');
  if (existsSync(baseline)) found.push({ items: parse(readFileSync(baseline, 'utf8')).items.map(promise) });
  const numbers = existsSync(directory) ? readdirSync(directory).filter((name) => /^\d+\.json$/.test(name)).map((name) => parseInt(name, 10)).sort((a, b) => a - b) : [];
  numbers.forEach((number, index) => {
    if (number !== index + 1) stop(`version ${index + 1} is gone from ${directory}`);
    const path = join(directory, `${number}.json`);
    let saved;
    try { saved = JSON.parse(readFileSync(path, 'utf8')); } catch (error) { stop(`${path}: ${error.message}`); }
    if (!Array.isArray(saved?.items)) stop(`${path} is not a saved checklist`);
    // Earlier versions of this skill saved { items: [{ id, outcome, fields }], findings, retired }.
    const items = [...saved.items, ...(saved.findings ?? [])].map((old) => promise({ ...old, id: idOf(old.id), accept: old.accept ?? old.fields?.Accept, check: old.check ?? old.fields?.Verify }));
    found.push({ items, retired: (saved.retired ?? []).map(idOf), saved: saved.saved });
  });
  return { found, directory, next: numbers.length + 1 };
}

let file = null, readOnly = false;
for (const arg of process.argv.slice(2)) {
  if (arg === '--read-only') readOnly = true;
  else if (!arg.startsWith('-') && !file) file = arg;
  else { file = null; break; }
}
if (!file) { console.error('usage: node compare.mjs <record.md> [--read-only]'); process.exit(1); }
let text;
try { text = readFileSync(file, 'utf8'); } catch (error) { stop(error.message); }
const { items, problems, named } = parse(text);
if (!items.length) problems.push('no items found; write them as "- [ ] C-1 Outcome | check: ..."');
if (problems.length) stop(`${file}\n  ${problems.join('\n  ')}`);
const { found, directory, next } = versions(file);

console.log(`CHECKLIST ${clean(file)}`);
const counts = {};
for (const item of items) {
  let state, detail;
  if (item.dropped !== undefined) [state, detail] = ['dropped', clean(item.dropped) || 'no reason given'];
  else if (item.yours !== undefined && !(item.ticked && !NOTHING_SEEN.test(item.saw ?? ''))) [state, detail] = ['yours', clean(item.yours) || 'no action given'];
  else if (!item.ticked) [state, detail] = ['open', clean(item.check) || 'no check written'];
  else if (NOTHING_SEEN.test(item.saw ?? '')) [state, detail] = ['no result', 'ticked, but nothing says what was run or seen'];
  else state = 'reported';
  counts[state] = (counts[state] ?? 0) + 1;
  // Reported items are only counted: a long record would fill the screen with its own claims.
  if (detail) console.log(`  ${item.id.padEnd(6)}${state.padEnd(10)}${clean(item.outcome, 160)}\n${' '.repeat(18)}${detail}`);
}

const first = new Map(), now = new Map(items.map((item) => [item.id, promise(item)]));
for (const { items: old, retired } of found) {
  for (const entry of old) if (!first.has(entry.id)) first.set(entry.id, entry);
  for (const id of retired ?? []) if (!first.has(id)) first.set(id, { id, outcome: 'removed in an earlier version' });
}
const missing = [...first.values()].filter(({ id }) => !now.has(id)).map(({ id, outcome }) => `${id} was in an earlier version: ${clean(outcome)}`);
const top = Math.max(0, ...items.filter(({ id }) => id[0] === 'C').map(({ id }) => Number(id.slice(2))));
for (let n = 1; n <= Math.min(top, 9999); n++) if (!now.has(`C-${n}`) && !first.has(`C-${n}`) && !named.has(`C-${n}`)) missing.push(`C-${n} is skipped in the numbering`);
for (const [id, line] of named) if (!now.has(id) && !first.has(id)) missing.push(`${id} starts line ${line} but is not written as an item`);
// Show the text around the first difference, so a long line cannot hide a change at its end.
const around = (value, other) => {
  let at = 0;
  while (at < value.length && value[at] === other[at]) at++;
  return `${at > 80 ? '…' : ''}${clean(value.slice(Math.max(0, at - 80)), 240) || '(nothing)'}`;
};
const reworded = [];
for (const [id, old] of first) {
  for (const key of ['outcome', 'accept', 'check', 'yours']) {
    const is = now.get(id)?.[key];
    if (is !== undefined && old[key] !== undefined && is !== old[key]) reworded.push(`${id} ${key}\n      first: ${around(old[key], is)}\n      now:   ${around(is, old[key])}`);
  }
}
for (const line of missing) console.log(`MISSING ${line}`);
for (const line of reworded) console.log(`REWORDED ${line}`);

let saved = true;
const snapshot = [...now.values()];
if (!readOnly && JSON.stringify(found.at(-1)?.items) !== JSON.stringify(snapshot)) {
  try {
    mkdirSync(directory, { recursive: true });
    writeFileSync(join(directory, `${next}.json`), `${JSON.stringify({ saved: new Date().toISOString(), items: snapshot })}\n`, { flag: 'wx' });
  } catch (error) { saved = false; console.log(`NOT SAVED this version of the list: ${error.message}`); }
}
const date = clean(found[0]?.saved, 16).slice(0, 10);
console.log(found.length ? `COMPARED with ${found.length} earlier version${found.length === 1 ? '' : 's'}${date ? `, the first saved ${date}` : ''}.`
  : 'NOT COMPARED: there is no earlier version, so an item dropped before now would not show.');
const count = (state) => counts[state] ?? 0;
console.log(`COUNTS: ${items.length} items. Ticked with a written result ${count('reported')}, ticked with no result ${count('no result')}, open ${count('open')}, yours ${count('yours')}, dropped ${count('dropped')}. Missing ${missing.length}, reworded ${reworded.length}.`);
console.log('No check was run. These are the claims in the list, not evidence that anything works.');
process.exitCode = found.length && !missing.length && !reworded.length && !count('dropped') && saved ? 0 : 2;
