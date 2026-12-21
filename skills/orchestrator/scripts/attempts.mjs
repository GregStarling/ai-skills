#!/usr/bin/env node
// Counts dispatches per work item outside the model's context, so a retry limit
// survives compaction, renamed problems and changes of worker.
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmdirSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';

const LIMIT = 3;
const usage = `Usage:
  attempts.mjs begin [title]
  attempts.mjs start <run> <item> [--change="<why the last attempt failed; what differs now>"]
  attempts.mjs start <run> <item> --context     after a refusal, retry once with factual context
  attempts.mjs start <run> <item> --fallback    after a refusal, first dispatch to the fallback worker
  attempts.mjs split <run> <item> <new-item>... rename, split or replan an item, keeping its count
  attempts.mjs allow <run> <item> --user="<the user's words>"
  attempts.mjs status [run]
start exits 0 when the dispatch is allowed and 3 at the limit.`;
const root = join(homedir(), '.local', 'state', 'ai-skills', 'orchestrator');

function project() {
  try {
    return realpathSync(execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trimEnd());
  } catch {
    return realpathSync('.');
  }
}

function fileFor(run) {
  if (!/^\d{8}-\d{6}-[a-f0-9]{4}$/.test(run ?? '')) throw new Error(`Expected a run ID from begin.\n${usage}`);
  const file = join(root, `${run}.jsonl`);
  if (!existsSync(file)) throw new Error(`No run ${run}. Use status to list this project's runs.`);
  return file;
}

function load(file) {
  try {
    return readFileSync(file, 'utf8').split('\n').filter(Boolean).map(line => JSON.parse(line));
  } catch {
    throw new Error(`Unreadable log: ${file}. Keep the count in your status updates instead.`);
  }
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
  const fresh = () => ({ used: 0, limit: LIMIT, context: false, fallback: false, split: null, history: [] });
  for (const event of events) {
    if (event.type === 'begin') continue;
    if (!items.has(event.item)) items.set(event.item, fresh());
    const state = items.get(event.item);
    if (event.type === 'start') {
      if (event.change) state.history.push(`after attempt ${state.used}: ${event.change}`);
      // A refused dispatch was not an attempt, so its replacement reuses the slot.
      if (event.via) state[event.via] = true;
      state.used = event.via ? Math.max(state.used, 1) : state.used + 1;
    } else if (event.type === 'split') {
      state.split = event.into;
      for (const name of event.into) items.set(name, { ...state, split: null, history: [...state.history] });
    } else if (event.type === 'allow') {
      state.limit = state.used + 1;
    }
  }
  return items;
}

const describe = (item, s) => `${item}: ${s.split ? `replaced by ${s.split.join(', ')}` : `${s.used}/${s.limit} attempts${s.used >= s.limit ? ' (no retries left)' : ''}`}`;
const print = (item, state) => console.log([describe(item, state), ...state.history.map(line => `  ${line}`)].join('\n'));

function status(run) {
  let runs = run ? [fileFor(run) && run] : [];
  if (!run && existsSync(root)) {
    runs = readdirSync(root).filter(name => name.endsWith('.jsonl')).map(name => name.slice(0, -6)).sort().reverse();
  }
  const here = run ? null : project();
  let shown = 0;
  for (const id of runs) {
    try {
      const events = load(fileFor(id));
      if (here && events[0]?.project !== here) continue;
      if (!run && shown === 5) {
        console.log('Older runs omitted.');
        break;
      }
      shown += 1;
      console.log(`RUN ${id} | started ${events[0]?.at} | ${events[0]?.title || 'untitled'}`);
      for (const [item, state] of replay(events)) print(item, state);
    } catch (error) {
      if (run) throw error;
      console.error(error.message);
    }
  }
  if (!shown) console.log('No runs in this project.');
}

function main(argv) {
  const { values, positionals } = parseArgs({ args: argv, allowPositionals: true, options: {
    change: { type: 'string' }, user: { type: 'string' }, context: { type: 'boolean' }, fallback: { type: 'boolean' },
  } });
  const [command, ...rest] = positionals;
  const at = new Date().toISOString();

  if (command === 'begin') {
    mkdirSync(root, { recursive: true, mode: 0o700 });
    const id = `${at.slice(0, 10).replaceAll('-', '')}-${at.slice(11, 19).replaceAll(':', '')}-${randomBytes(2).toString('hex')}`;
    writeFileSync(join(root, `${id}.jsonl`), JSON.stringify({ type: 'begin', project: project(), title: rest.join(' '), at }) + '\n',
      { flag: 'wx', mode: 0o600 });
    console.log(`RUN ${id}`);
    return 0;
  }
  if (command === 'status' && rest.length <= 1) {
    status(rest[0]);
    return 0;
  }
  const names = rest.slice(1).map(name => name.trim().toLowerCase());
  const [item, ...into] = names;
  if (!['start', 'split', 'allow'].includes(command) || !names.length || names.includes('')
    || (command === 'split') !== (into.length > 0)) throw new Error(usage);

  const file = fileFor(rest[0]);
  return locked(file, () => {
    const events = load(file);
    const items = replay(events);
    const state = items.get(item);
    const event = { type: command, item, at };
    if (state?.split) throw new Error(`${item} was replaced by ${state.split.join(', ')}. Use those items.`);
    if (command !== 'start' && !state) throw new Error(`Unknown item: ${item}`);

    if (command === 'allow') {
      if (!values.user?.trim()) throw new Error("allow needs --user with the user's own words approving another attempt.");
      if (state.used < state.limit) throw new Error(`${item} still has an attempt left.`);
      event.user = values.user.trim();
    } else {
      const change = values.change?.trim();
      if (values.context && values.fallback) throw new Error('Use --context or --fallback, not both.');
      if (command === 'start' && (values.context || values.fallback)) {
        event.via = values.fallback ? 'fallback' : 'context';
        if (state?.[event.via]) throw new Error(`${item} already used --${event.via}. Dispatch again with --change, which counts as an attempt.`);
        if (values.context && !state) throw new Error('Record the first dispatch before --context.');
      } else if (state && state.used >= state.limit) {
        console.log(`LOOP LIMIT | item=${item} | attempts=${state.used}/${state.limit} | next=stop this item and escalate to the user`);
        for (const line of state.history) console.log(`  ${line}`);
        if (change) console.log(`  after attempt ${state.used}: ${change}`);
        console.log(`If the last dispatch was a policy refusal${state.fallback ? ', the fallback has already run' : ', use --fallback, which is still available'}.`);
        return 3;
      } else if (command === 'start' && state?.used && !change) {
        throw new Error('A retry needs --change="why the last attempt failed and what differs this time".');
      }
      if (command === 'split') {
        const taken = into.find((name, i) => items.has(name) || into.indexOf(name) !== i);
        if (taken) throw new Error(`${taken} already exists. Give each new item its own name.`);
        event.into = into;
      }
      if (change) event.change = change;
    }
    appendFileSync(file, JSON.stringify(event) + '\n');
    const after = replay([...events, event]);
    for (const name of [item, ...into]) console.log(describe(name, after.get(name)));
    return 0;
  });
}

try {
  process.exitCode = main(process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
