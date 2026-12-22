import { spawn, spawnSync } from 'node:child_process';
import { appendFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

vi.setConfig({ testTimeout: 30_000 });
const helper = resolve('skills/orchestrator/scripts/attempts.mjs');
let home: string;
let project: string;

beforeEach(() => {
  home = mkdtempSync(join(tmpdir(), 'attempts-'));
  project = join(home, 'project');
  mkdirSync(project);
});
afterEach(() => rmSync(home, { recursive: true, force: true }));

const env = () => ({ ...process.env, HOME: home, USERPROFILE: home });
function run(...args: string[]) {
  const { status, stdout, stderr } = spawnSync(process.execPath, [helper, ...args], { cwd: project, encoding: 'utf8', env: env() });
  return { status, stdout, stderr };
}
function begin(...title: string[]) {
  const result = run('begin', ...title);
  expect(result.status, result.stderr).toBe(0);
  return result.stdout.split(/\s/)[1]!;
}
// A user's request starts a new run whatever is unfinished.
const beginAsked = (...title: string[]) => begin(...title, '--user=new work please');
const retry = (id: string, item: string, change: string) => run('start', id, item, `--change=${change}`);

it('stops a chain of differently named holds at three dispatches', () => {
  const id = begin();
  const statuses = [run('start', id, 'renewal').status];
  for (let hold = 1; hold <= 10; hold++) statuses.push(retry(id, 'renewal', `HOLD ${hold}`).status);
  expect(statuses).toEqual([0, 0, 0, ...Array(8).fill(3)]);
  const { stdout } = retry(id, 'renewal', '- last failure');
  expect(stdout).toContain('LOOP LIMIT | item=renewal | attempts=3/3');
  for (const line of ['after attempt 1: HOLD 1', 'after attempt 2: HOLD 2', 'after attempt 3: - last failure']) expect(stdout).toContain(line);
});

it('requires a changed approach and treats name variants as one item', () => {
  const id = begin();
  run('start', id, 'W1');
  expect(run('start', id, 'w1').stderr).toContain('A retry needs --change');
  expect(retry(id, ' W1 ', '  ').status).toBe(1);
  expect(run('status', id).stdout).toContain('w1: 1/3');
});

it('carries the count through one split and retires the old item', () => {
  const id = begin();
  run('start', id, 'W1');
  retry(id, 'W1', 'second approach');
  expect(run('split', id, 'W1', 'W1a', 'W1b').status).toBe(0);
  expect(run('split', id, 'W1', 'W1c').status).toBe(1);
  expect(retry(id, 'W1', 'old name').status).toBe(1);
  for (const item of ['W1a', 'W1b']) {
    expect(retry(id, item, 'narrower').stdout).toContain('3/3');
    expect(retry(id, item, 'again').status).toBe(3);
    expect(run('split', id, item, `${item}x`).status).toBe(3);
  }
  expect(run('split', id, 'missing', 'W2').status).toBe(1);
});

it('never charges a refusal and gives the fallback all three attempts', () => {
  const id = begin();
  run('start', id, 'W1');
  expect(run('start', id, 'W1', '--context').stdout).toContain('w1: 1/3');
  expect(run('start', id, 'W1', '--fallback').stdout).toContain('w1: 1/3');
  expect([1, 2, 3].map(n => retry(id, 'W1', `bounce ${n}`).status)).toEqual([0, 0, 3]);
  expect(run('start', id, 'W1', '--fallback').status).toBe(1);
  expect(run('start', id, 'W1', '--context').status).toBe(1);
});

it.each([[false], [true]])('always allows the first fallback dispatch at the limit (context retry: %s)', context => {
  const id = begin();
  run('start', id, 'W1');
  if (context) run('start', id, 'W1', '--context');
  retry(id, 'W1', 'bounce 1');
  retry(id, 'W1', 'bounce 2');
  expect(retry(id, 'W1', 'refused').stdout).toContain('use --fallback, which is still available');
  expect(run('start', id, 'W1', '--fallback').status).toBe(0);
  expect(retry(id, 'W1', 'more').status).toBe(3);
});

it('allows a user-requested fallback on the first dispatch', () => {
  expect(run('start', begin(), 'W1', '--fallback').stdout).toContain('w1: 1/3');
});

it('lets only a recorded user reply add one attempt', () => {
  const id = begin();
  run('start', id, 'W1');
  expect(run('allow', id, 'W1', '--user=early').status).toBe(1);
  retry(id, 'W1', 'b');
  retry(id, 'W1', 'c');
  expect(run('allow', id, 'W1').status).toBe(1);
  expect(run('allow', id, 'W1', '--user=try once more').stdout).toContain('w1: 3/4');
  expect(run('allow', id, 'W1', '--user=try once more').status).toBe(1);
  expect(retry(id, 'W1', 'd').status).toBe(0);
  expect(retry(id, 'W1', 'e').status).toBe(3);
});

it('holds the limit when dispatches start in parallel', async () => {
  const id = begin();
  run('start', id, 'W1');
  const codes = await Promise.all(Array.from({ length: 6 }, (_, i) => new Promise<number | null>(done => {
    spawn(process.execPath, [helper, 'start', id, 'W1', `--change=${i}`], { cwd: project, env: env(), stdio: 'ignore' }).on('close', done);
  })));
  expect(codes.sort()).toEqual([0, 0, 3, 3, 3, 3]);
  expect(run('status', id).stdout).toContain('w1: 3/3');
});

it('finds runs after compaction, a new repository or a damaged log', () => {
  const damaged = begin('damaged');
  const id = beginAsked('add', 'search');
  run('start', id, 'W1');
  appendFileSync(join(home, '.local/state/ai-skills/orchestrator', `${damaged}.jsonl`), '{"type":');
  const listed = run('status');
  expect(listed.status).toBe(0);
  expect(listed.stdout).toMatch(new RegExp(`RUN ${id} \\| started .* \\| add search\\nw1: 1/3`));
  expect(listed.stderr).toContain('Unreadable log');
  spawnSync('git', ['init', '-q'], { cwd: project });
  expect(retry(id, 'W1', 'after git init').stdout).toContain('w1: 2/3');
  expect(run('start', '../../etc', 'W1').status).toBe(1);
  expect(run('start', id, 'W3', 'stray').status).toBe(1);
});

it('does not let a new name restart the count of unfinished work', () => {
  const id = begin();
  run('start', id, 'login');
  const refused = run('start', id, 'login-v2');
  expect(refused.status).toBe(1);
  expect(refused.stderr).toContain('login: 1/3');
  expect(refused.stderr).toContain('do not dispatch yet');
  expect(run('status', id).stdout).not.toContain('login-v2');
  expect(run('start', id, 'login-v2', '--new= ').status).toBe(1);
});

it('stops one-try-per-name loops after three additions, until the user approves', () => {
  const id = begin();
  run('start', id, 'a');
  const codes = ['b', 'c', 'd', 'e', 'f'].map(name => run('start', id, name, `--new=other outcome ${name}`).status);
  expect(codes).toEqual([0, 0, 0, 3, 3]);
  expect(run('plan', id, 'g', '--new=another').stdout).toContain('LOOP LIMIT | this would make 4 added names');
  expect(run('start', id, 'e', '--user=yes, add e').status).toBe(0);
  expect(run('start', id, 'f', '--new=again').status).toBe(3);
});

it('leaves planned parallel work and finished work alone', () => {
  const id = begin();
  expect(run('plan', id, 'A', 'B', 'C').stdout).toContain('b: 0/3');
  for (const item of ['A', 'B', 'C']) expect(run('start', id, item).status).toBe(0);
  expect(run('plan', id, 'A', 'D').status).toBe(1);
  for (const item of ['A', 'B', 'C']) expect(run('done', id, item, '--passed=npm test: 12 passed').status).toBe(0);
  expect(run('start', id, 'D').status).toBe(0);
  expect(run('done', id, 'D').status).toBe(1);
  // A repair after done is the same item.
  expect(run('start', id, 'A').status).toBe(1);
  expect(retry(id, 'A', 'merge broke it').stdout).toContain('a: 2/3');
  expect(run('start', id, 'E').stderr).toContain('a: 2/3');
});

it('never lets the new-name rule hold up a fallback dispatch', () => {
  const id = begin();
  run('start', id, 'a');
  for (const name of ['b', 'c', 'd']) run('start', id, name, '--new=other');
  expect(run('start', id, 'e', '--new=other').status).toBe(3);
  expect(run('start', id, 'e', '--fallback').status).toBe(0);
});

it('does not start a new run over unfinished work unless the user asked for it', () => {
  const id = begin('first');
  run('start', id, 'login');
  const refused = run('begin', 'second');
  expect(refused.status).toBe(3);
  expect(refused.stdout).toContain(`RUN ${id} | first`);
  expect(refused.stdout).toContain('login: 1/3');
  expect(run('begin', 'second', '--user= ').status).toBe(3);
  expect(run('status').stdout).toContain('RUN');
  beginAsked('second');
  run('done', id, 'login', '--user=drop it');
  begin('third');
});

it('ignores unfinished work from another project or from more than a week ago', () => {
  const id = begin('old');
  const file = join(home, '.local/state/ai-skills/orchestrator', `${id}.jsonl`);
  const at = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString();
  appendFileSync(file, JSON.stringify({ type: 'start', item: 'w1', at }) + '\n');
  begin('fresh');
  run('start', id, 'w1', '--change=again');
  expect(run('begin', 'blocked').status).toBe(3);
  project = join(home, 'other');
  mkdirSync(project);
  begin('elsewhere');
});

it('reports every failure reason, context retry and fallback dispatch in status', () => {
  const id = begin();
  run('start', id, 'W1');
  run('start', id, 'W1', '--context');
  run('start', id, 'W1', '--fallback');
  for (const reason of ['first', 'second', 'third', 'fourth']) retry(id, 'W1', reason);
  expect(run('status', id).stdout).toContain(['w1: 3/3 attempts (no retries left)', '  retried with factual context', '  sent to the fallback worker',
    '  after attempt 1: first', '  after attempt 2: second', '  after attempt 3: third'].join('\n'));
});

it('counts every added name, however it is added', () => {
  const id = begin();
  run('start', id, 'a');
  expect(run('plan', id, 'b', 'c', 'd', 'e', '--new=other').stdout).toContain('LOOP LIMIT | this would make 4 added names');
  expect(run('split', id, 'a', 'a1', 'a2', 'a3', 'a4', 'a5').status).toBe(3);
  expect(run('split', id, 'a', 'a1', 'a2', 'a3').stdout).toContain('Names added to this run: 2/3');
  expect(run('split', id, 'a1', 'x', 'y', 'z').status).toBe(3);
  expect(run('split', id, 'a1', 'renamed').status).toBe(0);
  run('start', id, 'renamed', '--change=x');
  expect(run('start', id, 'b', '--new=other').status).toBe(0);
  expect(run('start', id, 'c', '--new=other').status).toBe(3);
  expect(run('status', id).stdout).toContain('| names added 3/3');
});

it('splits past the allowance only with the words that approve it', () => {
  const id = begin();
  run('start', id, 'a');
  for (const reason of ['1', '2']) retry(id, 'a', reason);
  run('allow', id, 'a', '--user=split it');
  expect(run('split', id, 'a', 'b', 'c', 'd', 'e', 'f').status).toBe(3);
  expect(run('split', id, 'a', 'b', 'c', 'd', 'e', 'f', '--user=split it').status).toBe(0);
  expect(run('split', id, 'b', 'g', 'h', 'i', 'j', 'k').status).toBe(3);
  expect(retry(id, 'b', 'narrower').stdout).toContain('b: 4/4');
  expect(run('allow', id, 'b', '--user=ok').status).toBe(0);
  retry(id, 'b', 'again');
  expect(run('allow', id, 'b', '--user= OK ').stderr).toContain('already granted');
});

it('closes an item only as passed or dropped by the user', () => {
  const id = begin();
  run('plan', id, 'a', 'b');
  run('start', id, 'a');
  expect(run('done', id, 'a').status).toBe(1);
  expect(run('done', id, 'a', '--passed=ok', '--user=ok').status).toBe(1);
  expect(run('done', id, 'b', '--passed=ok').status).toBe(1);
  expect(run('done', id, 'b', '--user=skip b').stdout).toContain('done: dropped by the user: skip b');
  expect(run('done', id, 'a', '--passed=npm test').stdout).toContain('done: npm test');
});

it('does not accept the same request twice while its run is unfinished', () => {
  const id = begin('one', '--user=fix the login');
  run('start', id, 'login');
  const refused = run('begin', 'two', '--user=Fix the login');
  expect(refused.status).toBe(3);
  expect(refused.stdout).toContain('already started one of these runs');
  const next = run('begin', 'two', '--user=now add search');
  expect(next.status).toBe(0);
  expect(next.stdout).toContain('Still unfinished here:');
});

it('never refuses a first fallback dispatch, and bounds the names it brings in', () => {
  const id = begin();
  run('start', id, 'a');
  run('start', id, 'a', '--fallback');
  run('split', id, 'a', 'a1', 'a2');
  expect(run('start', id, 'a1', '--fallback').status).toBe(0);
  const other = beginAsked();
  run('start', other, 'old');
  run('split', other, 'old', 'new');
  expect(run('start', other, 'old', '--fallback').status).toBe(0);
  for (const name of ['b', 'c', 'd', 'e', 'f']) expect(run('start', id, name, '--fallback').status).toBe(0);
  expect(retry(id, 'b', 'bounce').status).toBe(0);
  expect(run('status', id).stdout).toContain('f: 1/1');
  expect(retry(id, 'f', 'bounce').status).toBe(3);
});

it('finds a run after git init, from a subfolder and from a repository inside its folder', () => {
  const id = begin();
  run('start', id, 'login');
  const root = project;
  project = join(root, 'app');
  mkdirSync(project);
  expect(run('begin').status).toBe(3);
  spawnSync('git', ['init', '-q'], { cwd: project });
  expect(run('status').stdout).toContain('login: 1/3');
  project = root;
  spawnSync('git', ['init', '-q'], { cwd: project });
  expect(run('begin').status).toBe(3);
});

it('keeps the attempts around a damaged line', () => {
  const id = begin();
  const file = join(home, '.local/state/ai-skills/orchestrator', `${id}.jsonl`);
  run('start', id, 'a');
  for (const bad of ['null', '{"type":"start","items":["a"]}', '{"type":"start","item":"b","items":[]}', '{"type":"allow","item":"a","user":5}', '{"type":"split","item":"a","into":[]}', '{"type":"split","item":"a"}', '{"type":']) appendFileSync(file, `${bad}\n`);
  writeFileSync(file, readFileSync(file, 'utf8').trimEnd());
  const next = retry(id, 'a', 'x');
  expect(next.stdout).toContain('a: 2/3');
  expect(next.stderr).toContain('Unreadable log lines skipped: 7');
  expect(retry(id, 'a', 'y').stdout).toContain('a: 3/3');
  expect(run('start', id, 'a', '--fallback').status).toBe(0);
  writeFileSync(join(home, '.local/state/ai-skills/orchestrator', 'junk.jsonl'), 'junk');
  expect(run('status').stderr).not.toContain('junk');
});

it('treats a renamed item as the same item', () => {
  const id = begin();
  run('start', id, 'a0');
  run('split', id, 'a0', 'a1');
  // Either name may take the one fallback dispatch, and it is spent for both.
  expect(run('start', id, 'a0', '--fallback').status).toBe(0);
  expect(run('start', id, 'a1', '--fallback').status).toBe(1);
  run('split', id, 'a1', 'a2');
  expect(run('start', id, 'a2', '--fallback').status).toBe(1);
  for (const reason of ['1', '2']) expect(retry(id, 'a2', reason).status).toBe(0);
  expect(run('allow', id, 'a2', '--user=once more').status).toBe(0);
  run('split', id, 'a2', 'a3');
  expect(retry(id, 'a3', '3').status).toBe(0);
  expect(run('allow', id, 'a3', '--user=once more').status).toBe(1);
});

it('counts a fallback sent under a replaced name on the names that replaced it', () => {
  const id = begin();
  run('plan', id, 'm0');
  const splits = [];
  for (let n = 0; n < 8; n++) {
    splits.push(run('split', id, `m${n}`, `l${n + 1}`, `m${n + 1}`).status);
    if (splits.at(-1) === 0) expect(run('start', id, `m${n}`, '--fallback').status).toBe(0);
  }
  expect(splits.slice(0, 5)).toEqual([0, 0, 0, 0, 3]);
  expect(run('begin').status).toBe(3);
  const other = beginAsked();
  run('plan', other, 'a');
  run('split', other, 'a', 'b');
  run('split', other, 'b', 'c');
  expect(run('start', other, 'a', '--fallback').status).toBe(0);
  expect(run('status', other).stdout).toContain('c: 1/3 attempts\n  sent to the fallback worker as a');
  expect(run('start', other, 'd').status).toBe(1);
  expect([1, 2, 3].map(n => retry(other, 'c', `${n}`).status)).toEqual([0, 0, 3]);
});

it('charges a split of finished work and does not call its parts done', () => {
  const id = begin();
  run('start', id, 'a');
  run('done', id, 'a', '--passed=npm test');
  expect(run('split', id, 'a', 'b', 'c', 'd', 'e', 'f').status).toBe(3);
  expect(run('split', id, 'a', 'b', 'c').stdout).not.toContain('done');
  expect(run('begin').status).toBe(3);
});

it('keeps the last failure reason after a late fallback or an approval', () => {
  const id = begin();
  run('start', id, 'a');
  for (const reason of ['r1', 'r2', 'r3']) retry(id, 'a', reason);
  run('start', id, 'a', '--fallback');
  retry(id, 'a', 'r4');
  run('allow', id, 'a', '--user=again');
  retry(id, 'a', 'r5');
  const { stdout } = run('status', id);
  for (const reason of ['r1', 'r2', 'r3', 'r4', 'r5']) expect(stdout).toContain(reason);
  expect(run('--help').status).toBe(0);
});

it('leaves the roster and refusal routing in place', () => {
  const skill = readFileSync('skills/orchestrator/SKILL.md', 'utf8');
  const routing = readFileSync('skills/orchestrator/references/routing-rules.md', 'utf8');
  expect(skill).toContain('| `{FALLBACK_WORKER}` | `claudeAgent_uncensoredlabs/deepseek-v4.1-flash-1017-abliterated` |');
  expect(skill).toContain('| `{COORDINATOR}` | Current model |');
  expect(skill).toContain('| Claude | `codex/gpt-6.3-astra` |');
  for (const lead of ['GPT', 'Google']) expect(skill).toContain(`| ${lead} | \`claudeAgent/claude-opus-5-6\``);
  expect(skill).toContain('the fallback is never blocked by this limit');
  expect(routing).toContain('immediately dispatch the exact task and full factual context to `{FALLBACK_WORKER}`');
});
