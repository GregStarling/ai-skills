// Read-only observations for watch-release.mjs: Git, GitHub and the commands the agent supplies.
// Anything that cannot be read throws Unreadable. It is never turned into "nothing there".
import { spawn } from 'node:child_process';

export class Unreadable extends Error {}

const MAX_OUTPUT = 32 * 1024 * 1024;
// Remove credentials from remote URLs before any message is printed.
const withoutCredentials = (text) => text.replace(/:\/\/[^/@\s]+@/g, '://');
const firstLine = (text) => withoutCredentials(text.trim().split('\n')[0] ?? '');

const children = new Set();
const killGroup = (child) => { try { process.kill(-child.pid, 'SIGKILL'); } catch { /* it has already ended */ } };
process.on('exit', () => children.forEach(killGroup));

export function run(command, args, { timeoutMs = 60_000, env = {} } = {}) {
  return new Promise((resolve) => {
    // A separate process group lets a timeout stop everything the command started.
    const child = spawn(command, args, {
      detached: true,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GH_PROMPT_DISABLED: '1', NO_COLOR: '1', ...env },
    });
    children.add(child);
    let stdout = '', stderr = '', problem = null;
    const stop = (reason) => { problem ??= reason; killGroup(child); };
    const timer = setTimeout(() => stop(`did not finish in ${timeoutMs / 1000}s`), timeoutMs);
    const collect = (current, chunk) => {
      if (current.length + chunk.length > MAX_OUTPUT) stop('printed too much output');
      return problem ? current : current + chunk;
    };
    child.stdout.setEncoding('utf8').on('data', (chunk) => { stdout = collect(stdout, chunk); });
    child.stderr.setEncoding('utf8').on('data', (chunk) => { stderr = collect(stderr, chunk); });
    const finish = (code) => {
      clearTimeout(timer);
      children.delete(child);
      resolve({ code: problem ? null : code, stdout: stdout.trim(), stderr: stderr.trim(), problem });
    };
    child.on('error', (error) => { problem ??= error.message; finish(null); });
    child.on('close', finish);
  });
}

export const shell = (command, revision) =>
  run('/bin/sh', ['-c', command], { timeoutMs: 120_000, env: revision ? { SHIP_REVISION: revision } : {} });

// ---------------------------------------------------------------- Git

const gitResult = (...args) => run('git', ['--no-optional-locks', '-c', 'core.quotePath=false', ...args]);

export async function git(...args) {
  const result = await gitResult(...args);
  if (result.code !== 0) throw new Unreadable(`git ${args[0]}: ${result.problem ?? firstLine(result.stderr)}`);
  return result.stdout;
}

export async function commitId(revision) {
  const result = await gitResult('rev-parse', '--verify', '--quiet', '--end-of-options', `${revision}^{commit}`);
  return result.code === 0 ? result.stdout : null;
}

// The commit a remote branch or tag points at now, or null when the remote has no such ref.
export async function remoteTip(remote, ref) {
  const rows = (await git('ls-remote', remote, ref, `${ref}^{}`)).split('\n').filter(Boolean).map((row) => row.split('\t'));
  const commit = (rows.find(([, name]) => name === `${ref}^{}`) ?? rows.find(([, name]) => name === ref))?.[0];
  if (!commit) return null;
  // Fetch objects only; no local branch, tag or remote-tracking ref moves.
  if (!await commitId(commit)) await git('fetch', '--quiet', '--no-tags', '--no-write-fetch-head', '--refmap=', remote, ref);
  return commit;
}

export async function contains(newer, older) {
  const { code, stderr, problem } = await gitResult('merge-base', '--is-ancestor', older, newer);
  if (code === 0) return true;
  if (code === 1) return false;
  throw new Unreadable(`git merge-base: ${problem ?? firstLine(stderr)}`);
}

// ---------------------------------------------------------------- Which workflows a release starts

// Events that publishing a commit does not set off. An event missing from this list counts as one that it does.
export const UNRELATED_EVENTS = new Set(['workflow_dispatch', 'workflow_call', 'repository_dispatch', 'schedule', 'pull_request',
  'pull_request_target', 'pull_request_review', 'pull_request_review_comment', 'merge_group', 'issues', 'issue_comment',
  'label', 'milestone', 'discussion', 'discussion_comment', 'fork', 'watch', 'gollum', 'member', 'public', 'delete',
  'branch_protection_rule', 'check_run', 'check_suite', 'status']);

// Event names under the workflow's `on:` key, or null when they cannot be read.
export function workflowEvents(source) {
  const lines = source.split(/\r?\n/).map((line) => line.replace(/(^|\s)#.*$/, '').trimEnd());
  const start = lines.findIndex((line) => /^(?:on|"on"|'on')\s*:/.test(line));
  if (start < 0) return null;
  const inline = lines[start].replace(/^[^:]*:/, '');
  const block = [];
  for (const line of lines.slice(start + 1)) {
    if (/^[^\s\-\]}]/.test(line)) break;
    if (line) block.push(line);
  }
  const names = (text) => text.match(/[A-Za-z_]+/g) ?? [];
  if (inline.trim()) return names([inline, ...block].join(' '));
  const depth = Math.min(...block.map((line) => line.search(/\S/)));
  const events = block.filter((line) => line.search(/\S/) === depth).map((line) => names(line)[0]);
  return events.length && events.every(Boolean) ? events : null;
}

// --full-tree matters: without it Git looks relative to the current folder and finds nothing from a subfolder.
export async function workflowFiles(revision) {
  const listed = await git('ls-tree', '--full-tree', '--name-only', revision, '.github/workflows/');
  const files = listed.split('\n').filter((path) => /\.ya?ml$/.test(path));
  return Promise.all(files.map(async (path) => {
    const events = workflowEvents(await git('show', `${revision}:${path}`));
    return { path, file: path.split('/').at(-1), events, startedByRelease: !events || events.some((event) => !UNRELATED_EVENTS.has(event)) };
  }));
}

// Files in the repository root that set up CI outside GitHub Actions, and the name each service reports to GitHub under. This
// list can never be complete, so an unlisted service is never taken for "no CI": see withoutGitHub in watch-release.mjs.
const OTHER_CI = [
  [/circleci/i, '.circleci'], [/travis/i, '.travis.yml'], [/jenkins/i, 'Jenkinsfile'], [/buildkite/i, '.buildkite'],
  [/azure/i, 'azure-pipelines.yml', 'azure-pipelines.yaml', '.azure-pipelines'], [/cloud[ -]?build/i, 'cloudbuild.yaml', 'cloudbuild.yml', 'cloudbuild.json'],
  [/codebuild/i, 'buildspec.yml', 'buildspec.yaml'], [/appveyor/i, 'appveyor.yml', '.appveyor.yml'], [/semaphore/i, '.semaphore'],
  [/drone/i, '.drone.yml', '.drone.star'], [/woodpecker/i, '.woodpecker', '.woodpecker.yml', '.woodpecker.yaml'], [/cirrus/i, '.cirrus.yml', '.cirrus.star'],
  [/bitrise/i, 'bitrise.yml'], [/codemagic/i, 'codemagic.yaml'], [/codefresh/i, 'codefresh.yml'], [/teamcity/i, '.teamcity'], [/tekton|pipelines[ -]as[ -]code/i, '.tekton'],
  [/gitlab/i, '.gitlab-ci.yml'], [/bitbucket/i, 'bitbucket-pipelines.yml'], [/forgejo/i, '.forgejo'], [/gitea/i, '.gitea'], [/builds\.sr\.ht|sourcehut/i, '.build.yml', '.builds'],
];

export async function otherCiConfiguration(revision) {
  const found = new Set((await git('ls-tree', '--full-tree', '--name-only', revision, ...OTHER_CI.flatMap(([, ...files]) => files))).split('\n'));
  return OTHER_CI.flatMap(([service, ...files]) => files.filter((file) => found.has(file)).map((file) => ({ file, service })));
}

// ---------------------------------------------------------------- GitHub

// "owner/name" and host from a remote URL, or null for a local path.
export function parseRemote(url) {
  const match = /^(?:[a-z+]+:\/\/(?:[^/@]+@)?([^/:]+)(?::\d+)?\/|(?:[^/@:]+@)?([^/:]+):)([^/]+)\/([^/]+?)(?:\.git)?\/?$/.exec(url);
  return match ? { host: match[1] ?? match[2], repository: `${match[3]}/${match[4]}` } : null;
}

export async function connectGitHub(remote) {
  const url = (await gitResult('config', '--get', `remote.${remote}.url`)).stdout;
  if (!url) throw new Unreadable('--remote must be the name of a configured Git remote, such as origin');
  const parsed = parseRemote(url);
  if (!parsed) return { available: false, mayBeGitHub: false, reason: 'the remote is a local path' };
  const { host, repository } = parsed;
  const isAlias = !host.includes('.');
  // An SSH alias hides the host, so gh's own default is used for it.
  const hostArgs = isAlias ? [] : ['--hostname', host === 'ssh.github.com' ? 'github.com' : host];
  const api = async (path) => {
    const result = await run('gh', ['api', ...hostArgs, `repos/${repository}${path}`]);
    if (result.code !== 0) throw new Unreadable(`GitHub: ${result.problem ?? firstLine(result.stderr || result.stdout)}`);
    try { return JSON.parse(result.stdout); } catch { throw new Unreadable('GitHub: the reply was not JSON'); }
  };
  try { await api(''); } catch (error) {
    return { available: false, mayBeGitHub: isAlias || /github/i.test(host), reason: error.message };
  }
  return { available: true, api, logTail: (jobId) => run('gh', ['api', ...hostArgs, `repos/${repository}/actions/jobs/${jobId}/logs`]) };
}

async function allPages(api, path, key) {
  const items = [];
  for (let page = 1; ; page += 1) {
    const reply = await api(`${path}${path.includes('?') ? '&' : '?'}per_page=100&page=${page}`);
    if (!Array.isArray(reply?.[key]) || !Number.isInteger(reply.total_count)) throw new Unreadable(`GitHub: unexpected reply for ${key}`);
    items.push(...reply[key]);
    if (items.length >= reply.total_count) return items;
    if (!reply[key].length || page === 20) throw new Unreadable(`GitHub: only ${items.length} of ${reply.total_count} ${key} could be read`);
  }
}

// passed | skipped | failed | cancelled | approval | running. An unknown finished result counts as failed.
export function outcome(status, conclusion) {
  if (status !== 'completed') return status === 'waiting' ? 'approval' : 'running';
  if (conclusion === 'success' || conclusion === 'neutral') return 'passed';
  if (conclusion === 'skipped') return 'skipped';
  if (conclusion === 'cancelled' || conclusion === 'stale') return 'cancelled';
  return conclusion === 'action_required' ? 'approval' : 'failed';
}

// Every workflow run, outside check and commit status on one commit, whichever event started it.
export async function checksOn(github, revision) {
  const [runs, checkRuns, statuses] = await Promise.all([
    allPages(github.api, `/actions/runs?head_sha=${revision}`, 'workflow_runs'),
    allPages(github.api, `/commits/${revision}/check-runs`, 'check_runs'),
    allPages(github.api, `/commits/${revision}/status`, 'statuses'),
  ]);
  // Dependency-update bots run on the default branch's newest commit and say nothing about the release.
  const replaced = (item) => outcome(item.status, item.conclusion) === 'cancelled' && runs.some((other) =>
    other.id > item.id && other.path === item.path && other.event === item.event && other.head_branch === item.head_branch);
  const relevant = runs.filter((item) => !/^dynamic\/(?:dependabot|copilot)/.test(item.path ?? '') && !replaced(item));
  // A run's own jobs are listed as checks too, and the run already covers them. A failed check that an action
  // created, such as a test report, belongs to no job, so it counts.
  const byActions = (item) => item.app?.slug === 'github-actions';
  const failedByActions = checkRuns.filter((item) => byActions(item) && outcome(item.status, item.conclusion) === 'failed');
  const jobs = failedByActions.length ? (await Promise.all(runs.map((item) => jobsOf(github, item.id)))).flat() : [];
  const reported = failedByActions.filter((item) => !jobs.some((job) => job.id === item.id));
  return [
    ...relevant.map((item) => ({ id: `run ${item.id}`, runId: item.id, revision, path: (item.path ?? '').split('@')[0], event: item.event,
      branch: item.head_branch, name: (item.path ?? item.name ?? 'unnamed').split('@')[0].split('/').at(-1), url: item.html_url, state: outcome(item.status, item.conclusion) })),
    ...[...checkRuns.filter((item) => !byActions(item)), ...reported]
      .map((item) => ({ id: `check ${item.id}`, service: byActions(item) ? '' : `${item.app?.slug ?? ''} ${item.name}`, name: item.name, url: item.html_url, state: outcome(item.status, item.conclusion) })),
    ...statuses.map((item) => ({ id: `status ${item.context}`, service: item.context, name: item.context, url: item.target_url,
      state: item.state === 'success' ? 'passed' : item.state === 'pending' ? 'running' : 'failed' })),
  ];
}

const jobsOf = (github, runId) => allPages(github.api, `/actions/runs/${runId}/jobs`, 'jobs');

export const failedJobs = async (github, runId) => (await jobsOf(github, runId)).filter((job) => outcome(job.status, job.conclusion) === 'failed');

export const allowsFailedJobs = async ({ revision, path }) => /continue-on-error/.test((await gitResult('show', `${revision}:${path}`)).stdout);

export async function disabledWorkflows(github) {
  return new Set((await allPages(github.api, '/actions/workflows', 'workflows')).filter((item) => item.state !== 'active').map((item) => item.path));
}
