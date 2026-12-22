#!/usr/bin/env node
// Counts dispatches per work item outside the model's context, so a retry limit
// survives compaction, renamed problems and changes of worker.
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmdirSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join, relative } from 'node:path';
import { parseArgs } from 'node:util';

const LIMIT = 3;
const RECENT_MS = 7 * 24 * 60 * 60 * 1000;
const usage = `Usage (quote names of more than one word):
  attempts.mjs begin [title] [--user="<the user's words asking for this work>"]
  attempts.mjs plan <run> <item>...             list every item, one outcome each, before the first dispatch
  attempts.mjs start <run> <item> [--change="<why the last attempt failed; what differs now>"]
  attempts.mjs start <run> <item> --context     after a refusal, retry once with factual context
  attempts.mjs start <run> <item> --fallback    after a refusal, first dispatch to the fallback worker
  attempts.mjs done <run> <item> --passed="<gate command and its passing result>"
  attempts.mjs done <run> <item> --user="<the user's words dropping it>"
  attempts.mjs split <run> <item> <new-item>... rename, split or replan an item, keeping its count
  attempts.mjs allow <run> <item> --user="<the user's words>"
  attempts.mjs status [run]
While dispatched items are unfinished, a name that was not planned needs --new="<how its outcome differs from theirs>".
A run can add ${LIMIT} names this way, extra parts of a split included. More need --user="<the user's words approving them>".
start exits 0 when the dispatch is allowed. start, plan and split exit 3 at a limit. begin exits 3 while recent work here is unfinished.`;
const RUN = /^\d{8}-\d{6}-[a-f0-9]{4}$/;
const root = join(homedir(), '.local', 'state', 'ai-skills', 'orchestrator');

function project() {
  try {
    return realpathSync(execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trimEnd());
  } catch {
    return realpathSync('.');
  }
}

// A folder can become a repository, or be entered from a subfolder, while its run is open.
function belongsHere(stored, here) {
  if (!stored || stored === here || basename(stored) === '.git') return stored === here;
  const inside = (parent, child) => !/^\.\.($|[\\/])|^([a-z]:)?[\\/]/i.test(relative(parent, child));
  return inside(stored, realpathSync('.')) || inside(basename(here) === '.git' ? dirname(here) : here, stored);
}

function fileFor(run) {
  if (!RUN.test(run ?? '')) throw new Error(`Expected a run ID from begin.\n${usage}`);
  const file = join(root, `${run}.jsonl`);
  if (!existsSync(file)) throw new Error(`No run ${run}. Use status to list this project's runs.`);
  return file;
}

const valid = event => {
  const names = event?.type === 'plan' ? event.items : event?.type === 'split' ? [event.item, ...(Array.isArray(event.into) ? event.into : [null])] : [event?.item];
  return typeof event?.type === 'string' && ['string', 'undefined'].includes(typeof event.user) && (event.type === 'begin'
    || ((event.type === 'plan' || !('items' in event)) && Array.isArray(names) && names.length > (event.type === 'split' ? 1 : 0) && names.every(name => typeof name === 'string')));
};

// One damaged line must not throw away the attempts recorded around it.
function load(file, warn = true) {
  const events = [];
  let damaged = 0;
  for (const line of readFileSync(file, 'utf8').split('\n').filter(Boolean)) {
    try {
      const event = JSON.parse(line);
      if (!valid(event)) throw new Error();
      for (const key of ['items', 'into']) if (event[key]) event[key] = event[key].map(name => name.normalize('NFC'));
      if (event.item) event.item = event.item.normalize('NFC');
      events.push(event);
    } catch {
      damaged += 1;
    }
  }
  if (damaged && warn) console.error(`Unreadable log lines skipped: ${damaged} in ${file}. The count may be low by that many.`);
  return events;
}

function append(file, event) {
  const text = readFileSync(file, 'utf8');
  appendFileSync(file, `${text && !text.endsWith('\n') ? '\n' : ''}${JSON.stringify(event)}\n`);
}

// Parallel dispatches must not both read the same remaining attempt.
function locked(file, work) {
  const lock = `${file}.lock`;
  const deadline = Date.now() + 10_000;
  for (;;) {
    try {
      mkdirSync(lock);
      break;
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
      const held = statSync(lock, { throwIfNoEntry: false });
      if (Date.now() > deadline) {
        throw new Error(`Timed out waiting for ${lock}${held ? `, held since ${held.mtime.toISOString()}. Remove it if no helper is running` : ''}.`);
      }
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 20);
    }
  }
  try {
    return work();
  } finally {
    rmdirSync(lock);
  }
}

function replay(events) {
  const items = new Map();
  // A renamed item is still the same item, so both names share one record of its refusal steps and approvals.
  const fresh = () => ({ used: 0, limit: LIMIT, shared: { context: false, fallback: false, approvals: [] }, split: null, done: null, noted: false, history: [] });
  for (const event of events) {
    if (event.type === 'begin') continue;
    for (const name of event.items ?? [event.item]) if (!items.has(name)) items.set(name, fresh());
    if (event.type === 'plan') continue;
    const state = items.get(event.item);
    if (event.change && !(event.type === 'blocked' && state.noted)) state.history.push(`after attempt ${state.used}: ${event.change}`);
    state.noted = event.type === 'blocked';
    if (event.type === 'start') {
      state.done = null;
      if (event.via) {
        state.shared[event.via] = true;
        state.history.push(event.via === 'fallback' ? 'sent to the fallback worker' : 'retried with factual context');
      }
      // A refused dispatch was not an attempt, so its replacement reuses the slot.
      state.used = event.via ? Math.max(state.used, 1) : state.used + 1;
      if (event.once) state.limit = 1;
      // Only a first fallback can still go out under a replaced name. Its successors were sent out by it too.
      const credit = names => {
        for (const next of (names ?? []).map(name => items.get(name))) {
          next.used = Math.max(next.used, 1);
          next.done = null;
          next.history.push(`sent to the fallback worker as ${event.item}`);
          credit(next.split);
        }
      };
      credit(state.split);
    } else if (event.type === 'split') {
      state.split = event.into;
      // Parts are separate work that may each meet a refusal, so each gets its own first fallback dispatch.
      const part = () => ({ ...state.shared, fallback: false, approvals: [...state.shared.approvals] });
      for (const name of event.into) {
        items.set(name, { ...state, shared: event.into.length > 1 ? part() : state.shared, split: null, done: null, history: [...state.history] });
      }
    } else if (event.type === 'allow') {
      state.limit = state.used + 1;
      state.shared.approvals.push(event.user);
    } else if (event.type === 'done') {
      state.done = event.passed ?? `dropped by the user: ${event.user}`;
    }
  }
  return items;
}

const describe = (item, s) => `${item}: ${s.split ? `replaced by ${s.split.join(', ')}` : `${s.used}/${s.limit} attempts${s.done ? ` | done: ${s.done}` : s.used >= s.limit ? ' (no retries left)' : ''}`}`;
const print = (item, state) => console.log([describe(item, state), ...state.history.map(line => `  ${line}`)].join('\n'));

// Dispatched, and neither finished nor replaced.
const unfinished = items => [...items].filter(([, s]) => s.used && !s.done && !s.split).map(([item, s]) => describe(item, s));
const addedNames = events => events.reduce((sum, event) => sum + (event.user ? 0 : event.added ?? 0), 0);
const same = (a, b) => a?.trim().toLowerCase() === b?.trim().toLowerCase();
const refuse = message => new Error(`${message}\nNothing was recorded, so do not dispatch yet.`);

// This project's runs, newest first.
function runsHere() {
  if (!existsSync(root)) return [];
  const here = project();
  return readdirSync(root).filter(name => name.endsWith('.jsonl') && RUN.test(name.slice(0, -6))).map(name => name.slice(0, -6)).sort().reverse()
    .filter(id => belongsHere(load(fileFor(id), false)[0]?.project, here));
}

function status(run) {
  const runs = run ? [run] : runsHere();
  for (const id of runs.slice(0, 5)) {
    const events = load(fileFor(id));
    const added = addedNames(events);
    console.log(`RUN ${id} | started ${events[0]?.at} | ${events[0]?.title || 'untitled'}${added ? ` | names added ${added}/${LIMIT}` : ''}`);
    for (const [item, state] of replay(events)) print(item, state);
  }
  if (runs.length > 5) console.log('Older runs omitted.');
  if (!runs.length) console.log('No runs in this project.');
}

function begin(title, user, at) {
  const open = runsHere().flatMap(id => {
    const events = load(fileFor(id));
    const items = Date.now() - Date.parse(events.at(-1).at) < RECENT_MS ? unfinished(replay(events)) : [];
    return items.length ? [{ lines: [`  RUN ${id} | ${events[0].title || 'untitled'}`, ...items.map(line => `    ${line}`)], asked: events[0].user }] : [];
  });
  const repeated = user && open.some(run => same(run.asked, user));
  if (open.length && (!user || repeated)) {
    console.log(['UNFINISHED WORK | no new run was started', ...open.flatMap(run => run.lines),
      ...(repeated ? ['That request already started one of these runs.'] : []),
      'Continue that run, or close its items with done if they passed or the user dropped them.',
      'If the user has since asked for new work, quote that message with --user. Otherwise ask them.'].join('\n'));
    return 3;
  }
  mkdirSync(root, { recursive: true, mode: 0o700 });
  const id = `${at.slice(0, 10).replaceAll('-', '')}-${at.slice(11, 19).replaceAll(':', '')}-${randomBytes(2).toString('hex')}`;
  writeFileSync(join(root, `${id}.jsonl`), JSON.stringify({ type: 'begin', project: project(), title, at, ...(user && { user }) }) + '\n',
    { flag: 'wx', mode: 0o600 });
  console.log([`RUN ${id}`, ...(open.length ? ['Still unfinished here:', ...open.flatMap(run => run.lines)] : [])].join('\n'));
  return 0;
}

function main(argv) {
  const { values, positionals } = parseArgs({ args: argv, allowPositionals: true, options: {
    change: { type: 'string' }, user: { type: 'string' }, new: { type: 'string' }, passed: { type: 'string' },
    context: { type: 'boolean' }, fallback: { type: 'boolean' }, help: { type: 'boolean', short: 'h' },
  } });
  if (values.help) {
    console.log(usage);
    return 0;
  }
  const [command, ...rest] = positionals;
  const at = new Date().toISOString();
  const [user, difference, change, passed] = [values.user, values.new, values.change, values.passed].map(text => text?.trim());

  if (command === 'begin') return begin(rest.join(' '), user, at);
  if (command === 'status' && rest.length <= 1) {
    status(rest[0]);
    return 0;
  }
  const names = [...new Set(rest.slice(1).map(name => name.trim().toLowerCase().normalize('NFC')))];
  const [item, ...into] = names;
  if (!['start', 'split', 'allow', 'plan', 'done'].includes(command) || !names.length || names.includes('')
    || (command === 'split' ? !into.length : command !== 'plan' && rest.length !== 2)) throw new Error(usage);
  if (values.context && values.fallback) throw new Error('Use --context or --fallback, not both.');

  const file = fileFor(rest[0]);
  return locked(file, () => {
    const events = load(file);
    const items = replay(events);
    const state = items.get(item);
    const event = { type: command, ...(command === 'plan' ? { items: names } : { item }), at };
    const record = () => {
      append(file, event);
      const after = replay([...events, event]);
      for (const name of names) console.log(describe(name, after.get(name)));
      if (event.via) console.log(event.via === 'fallback' ? 'Recorded as the fallback dispatch.' : 'Recorded as the factual-context retry.');
      if (event.added && !event.user) console.log(`Names added to this run: ${addedNames(events) + event.added}/${LIMIT}`);
      return 0;
    };

    // The first fallback dispatch is never refused, whatever the limits say. A name it brings in counts as added,
    // and past the allowance it gets that one dispatch.
    if (command === 'start' && values.fallback && !state?.shared.fallback) {
      event.via = 'fallback';
      if (change) event.change = change;
      if (!state && unfinished(items).length) {
        event.added = 1;
        if (user) event.user = user;
        else if (addedNames(events) >= LIMIT) event.once = true;
      }
      return record();
    }

    if (command !== 'plan' && state?.split) throw refuse(`${item} was replaced by ${state.split.join(', ')}. Use those items.`);
    if (!['start', 'plan'].includes(command) && !state) throw new Error(`Unknown item: ${item}`);
    if (command === 'done') {
      if (!passed === !user) throw new Error('done needs either --passed with the gate command and its passing result, or --user with the words the user used to drop the item.');
      if (passed && !state.used) throw new Error(`${item} was never dispatched.`);
      Object.assign(event, passed ? { passed } : { user });
      return record();
    }
    if (command === 'allow') {
      if (!user) throw new Error("allow needs --user with the user's own words approving another attempt.");
      if (state.used < state.limit) throw new Error(`${item} still has an attempt left.`);
      if (state.shared.approvals.some(reply => same(reply, user))) {
        throw new Error('That reply already granted an attempt. Ask the user again. If they answer in the same words, add when they said it.');
      }
      event.user = user;
      return record();
    }

    if (command === 'start' && (values.context || values.fallback)) {
      if (!state?.used) throw refuse('Record the first dispatch before --context.');
      if (state.shared[values.fallback ? 'fallback' : 'context']) {
        throw refuse(`${item} already used --${values.fallback ? 'fallback' : 'context'}. Send it again with --change, which counts as an attempt.`);
      }
      event.via = 'context';
    } else if (command !== 'plan' && state && state.used >= state.limit) {
      console.log(`LOOP LIMIT | item=${item} | attempts=${state.used}/${state.limit} | next=stop this item and escalate to the user`);
      for (const line of state.history) console.log(`  ${line}`);
      if (change) {
        console.log(`  after attempt ${state.used}: ${change}`);
        append(file, { type: 'blocked', item, change, at });
      }
      console.log(`If the last dispatch was a policy refusal${state.shared.fallback ? ', the fallback has already run' : ', use --fallback, which is still available'}.`);
      return 3;
    } else if (command === 'start' && state?.used && !change) {
      throw refuse('A retry needs --change="why the last attempt failed and what differs this time".');
    }
    if (change) event.change = change;

    if (command === 'split') {
      const taken = into.find(name => items.has(name));
      if (taken) throw new Error(`${taken} already exists. Give each new item its own name.`);
      event.into = into;
    }
    // A new name must not hand a failing problem a fresh count.
    const fresh = names.filter(name => !items.has(name));
    if (command === 'plan' && !fresh.length) throw new Error('Every item is already in this run.');
    const open = unfinished(items);
    const added = command === 'split' ? into.length - 1 : fresh.length;
    if (added && (open.length || (command === 'split' && state.used))) {
      const list = open.map(line => `  ${line}`).join('\n');
      if (!user && command !== 'split' && !difference) {
        throw refuse(`${fresh.join(', ')} is new, and these are unfinished:\n${list}\nIf it aims at the same outcome as one of them, use that name with --change, or split that item.\nIf one has passed its gate, record done. If the outcome is different, add --new="how it differs".`);
      }
      const total = addedNames(events) + added;
      if (!user && total > LIMIT) {
        console.log(`LOOP LIMIT | this would make ${total} added names, and a run gets ${LIMIT} | next=stop adding items and ask the user`);
        if (list) console.log(list);
        console.log('If the user agrees, repeat the command with --user="<their words>".');
        return 3;
      }
      Object.assign(event, { added, ...(difference && { new: difference }), ...(user && { user }) });
    }
    return record();
  });
}

try {
  process.exitCode = main(process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
