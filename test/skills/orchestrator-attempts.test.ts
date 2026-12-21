import { spawn, spawnSync } from 'node:child_process';
import { appendFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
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
  return result.stdout.trim().split(' ')[1]!;
}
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
  const id = begin('add', 'search');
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

it('leaves the roster and refusal routing in place', () => {
  const skill = readFileSync('skills/orchestrator/SKILL.md', 'utf8');
  const routing = readFileSync('skills/orchestrator/references/routing-rules.md', 'utf8');
  expect(skill).toContain('| `{FALLBACK_WORKER}` | `claudeAgent_uncensoredlabs/deepseek-v4.1-flash-1017-abliterated` |');
  expect(skill).toContain('the fallback is never blocked by this limit');
  expect(routing).toContain('immediately dispatch the exact task and full factual context to `{FALLBACK_WORKER}`');
});
