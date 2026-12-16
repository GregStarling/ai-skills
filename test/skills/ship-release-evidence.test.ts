import { afterEach, describe, expect, it } from 'vitest';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const script = resolve('skills/ship/scripts/validate-proof.mjs');
const roots: string[] = [];
const revision = 'abc1234'.padEnd(40, '0');
const other = 'def9876'.padEnd(40, '0');
const observedAt = '2001-05-02T04:11:23.002Z';
afterEach(() => { for (const dir of roots.splice(0)) rmSync(dir, { recursive: true, force: true }); });
function render(input: unknown, cwd = tmpdir()) {
  return spawnSync(process.execPath, [script, '--evidence', '-'], { cwd, input: JSON.stringify(input), encoding: 'utf8' });
}
function app() {
  const target = 'https://release.example.test';
  return {
    kind: 'application', target, revision, observedAt,
    checks: [{ name: 'npm test', exitCode: 0, revision, evidence: 'build.log' }],
    ci: { required: ['test'], runs: [{ headSha: revision, status: 'completed', conclusion: 'success', workflowName: 'test', url: 'https://ci.example.test/7' }] },
    publish: { target, revision, evidence: 'release.json' },
    deploy: { target, revision, status: 'success', evidence: 'serving.json' },
    live: { target, revision, evidence: 'smoke.json', assertions: [{ name: 'empty input returns zero', expected: 0, observed: 0 }] },
  };
}

describe('Ship evidence formatter', () => {
  it('renders repository proof from an actual published ref and consumed artifact', () => {
    const root = mkdtempSync(join(tmpdir(), 'ship-release-')); roots.push(root);
    const src = join(root, 'source'), remote = join(root, 'bare'), dest = join(root, 'published');
    mkdirSync(src);
    const git = (cwd: string, ...args: string[]) => execFileSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', ...args], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
    git(src, 'init', '-q', '-b', 'main');
    git(root, 'init', '--bare', '-q', '-b', 'main', remote);
    writeFileSync(join(src, 'cli.mjs'), 'console.log(2);\n');
    git(src, 'add', 'cli.mjs'); git(src, 'commit', '-qm', 'Report unread count');
    git(src, 'push', '-q', remote, 'HEAD:main');
    const checked = git(src, 'rev-parse', 'HEAD');
    const published = git(root, 'ls-remote', '--exit-code', remote, 'refs/heads/main').split(/\s+/)[0];
    git(root, 'clone', '-q', remote, dest);
    const localRun = spawnSync(process.execPath, ['--check', 'cli.mjs'], { cwd: src });
    const run = spawnSync(process.execPath, ['cli.mjs'], { cwd: dest, encoding: 'utf8' });
    const consumedAt = new Date().toISOString();
    const target = remote + '#refs/heads/main';
    const save = (name: string, json: unknown) => writeFileSync(join(root, name), JSON.stringify(json));
    save('checks.json', [{ name: 'node --check cli.mjs', revision: checked, exitCode: localRun.status }]);
    save('readback.json', { target, revision: published });
    save('live.json', { target, revision: git(dest, 'rev-parse', 'HEAD'), exitCode: run.status, assertions: [{ name: 'published CLI returns two', expected: '2\n', observed: run.stdout }] });
    save('release.json', { kind: 'repository', target, revision: checked, observedAt: consumedAt, checks: 'checks.json', publish: 'readback.json', live: 'live.json', ci: { notConfigured: 'local test remote has no CI', evidence: remote } });
    const result = spawnSync(process.execPath, [script, '--evidence', join(root, 'release.json')], { cwd: tmpdir(), encoding: 'utf8' });
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).toContain('SHIP PROOF | commit=' + checked);
    expect(result.stdout).toContain('live=VERIFIED published CLI returns two (live.json)');
    expect(result.stdout.trim().endsWith('at=' + consumedAt)).toBe(true);
    expect(result.stdout).toContain('ci=N/A local test remote has no CI');
    expect(spawnSync(process.execPath, [script, result.stdout.trim()], { encoding: 'utf8' }).stdout).toBe('PROOF VALID | SHIP PROOF\n');
  });
  it('renders one line from stdin for a repository tag without CI', () => {
    const target = 'origin/refs/tags/v1.4.1';
    const result = render({
      kind: 'repository', target, revision, observedAt,
      checks: [{ name: 'node --test', revision, exitCode: 0, evidence: 'test.log' }],
      ci: { notConfigured: 'bare origin has no CI', evidence: 'origin.git/config' },
      publish: { target, revision, evidence: 'ls-remote.log' },
      live: { target, revision, evidence: 'mirror.log', assertions: [{ name: 'package version', expected: '1.4.1', observed: '1.4.1' }] },
    });
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).toMatch(/^SHIP PROOF .*ci=N\/A bare origin has no CI \(origin.git\/config\).*\n$/);
  });
  it('renders one blocked line from stdin when approval is missing before commit', () => {
    const result = render({
      revision: null,
      blocked: { stage: 'approval', reason: 'missing release-manager approval for v1.4.2', evidence: 'approvals.json', next: 'obtain approval for v1.4.2' },
    });
    expect(result.status, result.stderr).toBe(2);
    expect(result.stdout).toBe('SHIP BLOCKED | stage=approval | revision=none | reason=missing release-manager approval for v1.4.2 | evidence=approvals.json | next=obtain approval for v1.4.2\n');
  });
  it('renders an application with required CI and an actual destination assertion', () => {
    const result = render(app()); expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).toContain('ci=GREEN test (https://ci.example.test/7)');
    expect(result.stdout).toContain('deploy=GREEN serving.json');
  });
  it('retains the original observation time when rendering historical evidence again', () => {
    const first = render(app());
    expect(first.status, first.stderr).toBe(0);
    expect(first.stdout.trim().endsWith('at=' + observedAt)).toBe(true);
    expect(render(app()).stdout).toBe(first.stdout);
  });
  it('uses the CI provider file as evidence for results embedded in that file', () => {
    const cwd = mkdtempSync(join(tmpdir(), 'ship-ci-')); roots.push(cwd);
    const receipt = app();
    Reflect.deleteProperty(receipt.ci.runs[0]!, 'url');
    writeFileSync(join(cwd, 'provider.json'), JSON.stringify(receipt.ci));
    const result = render({ ...receipt, ci: 'provider.json' }, cwd);
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).toContain('ci=GREEN test (provider.json)');
  });
  it('checks Git trees before reusing source-only checks or provider-bound merge-result CI', () => {
    const cwd = mkdtempSync(join(tmpdir(), 'ship-tree-')); roots.push(cwd);
    const git = (...args: string[]) => execFileSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', ...args], { cwd, encoding: 'utf8' }).trim();
    git('init', '-q', '-b', 'main'); git('commit', '--allow-empty', '-qm', 'Tested');
    const tested = git('rev-parse', 'HEAD');
    git('commit', '--allow-empty', '-qm', 'Merged');
    const merged = git('rev-parse', 'HEAD');
    const receipt = app();
    receipt.revision = receipt.publish.revision = receipt.deploy.revision = receipt.live.revision = merged;
    receipt.checks[0]!.revision = tested;
    receipt.ci.runs[0]!.headSha = tested;
    expect(render(receipt, cwd).stdout).toContain('SHIP BLOCKED | stage=checks');
    Object.assign(receipt.checks[0]!, { scope: 'git-tree' });
    expect(render(receipt, cwd).stdout).toContain('SHIP BLOCKED | stage=ci');
    const mapping = { releasedRevision: merged, checkedRevision: tested, evidence: 'merge-queue.json' };
    Object.assign(receipt.ci, { mergeResult: mapping });
    expect(render(receipt, cwd).status).toBe(0);
    writeFileSync(join(cwd, 'different'), 'different artifact');
    git('add', 'different'); git('commit', '-qm', 'Different tree');
    receipt.ci.runs[0]!.headSha = mapping.checkedRevision = git('rev-parse', 'HEAD');
    expect(render(receipt, cwd).stdout).toContain('SHIP BLOCKED | stage=ci');
  });
  it.each([
    ['wrong checked source', (r: ReturnType<typeof app>) => { r.checks[0]!.revision = other; }, 'checks'],
    ['failed local check', (r: ReturnType<typeof app>) => { r.checks[0]!.exitCode = 1; }, 'checks'],
    ['missing required CI', (r: ReturnType<typeof app>) => { r.ci.required.push('build'); }, 'ci'],
    ['stale CI', (r: ReturnType<typeof app>) => { r.ci.runs[0]!.headSha = other; }, 'ci'],
    ['failed CI', (r: ReturnType<typeof app>) => { r.ci.runs[0]!.conclusion = 'failure'; }, 'ci'],
    ['unfinished CI', (r: ReturnType<typeof app>) => { r.ci.runs[0]!.status = 'in_progress'; }, 'ci'],
    ['ambiguous CI', (r: ReturnType<typeof app>) => { r.ci.runs.push(r.ci.runs[0]!); }, 'ci'],
    ['unavailable readback', (r: ReturnType<typeof app>) => { Object.assign(r, { publish: 'absent-ship-result.json' }); }, 'publish'],
    ['failed publication', (r: ReturnType<typeof app>) => { Object.assign(r.publish, { status: 'failed' }); }, 'publish'],
    ['wrong publish target', (r: ReturnType<typeof app>) => { r.publish.target = 'staging'; }, 'publish'],
    ['wrong serving revision', (r: ReturnType<typeof app>) => { r.deploy.revision = other; }, 'deploy'],
    ['absent deployment', (r: ReturnType<typeof app>) => { Reflect.deleteProperty(r, 'deploy'); }, 'deploy'],
    ['absent required package deployment', (r: ReturnType<typeof app>) => { Object.assign(r, { kind: 'package', deploymentRequired: true }); Reflect.deleteProperty(r, 'deploy'); }, 'deploy'],
    ['wrong smoke revision', (r: ReturnType<typeof app>) => { r.live.revision = other; }, 'live'],
    ['wrong smoke environment', (r: ReturnType<typeof app>) => { r.live.target = 'localhost'; }, 'live'],
    ['missing observation time', (r: ReturnType<typeof app>) => { Reflect.deleteProperty(r, 'observedAt'); }, 'live'],
    ['invalid calendar date', (r: ReturnType<typeof app>) => { r.observedAt = '2001-02-29T04:00:00Z'; }, 'live'],
    ['future observation time', (r: ReturnType<typeof app>) => { r.observedAt = new Date(Date.now() + 86_400_000).toISOString(); }, 'live'],
    ['wrong behavior despite process success', (r: ReturnType<typeof app>) => { Object.assign(r.live, { exitCode: 0 }); r.live.assertions[0]!.observed = 1; }, 'live'],
    ['no assertion', (r: ReturnType<typeof app>) => { r.live.assertions = []; }, 'live'],
  ])('reports %s as blocked', (_name, change, stage) => {
    const receipt = app(); change(receipt);
    const result = render(receipt);
    expect(result.status, result.stderr).toBe(2);
    expect(result.stdout).toContain('SHIP BLOCKED | stage=' + stage);
  });
  it('accepts an isolated package check by matching published digest and rejects a different install', () => {
    const receipt = app(); receipt.kind = 'package';
    receipt.target = receipt.publish.target = receipt.live.target = 'registry.example.test/tool@1.0.0';
    Reflect.deleteProperty(receipt, 'deploy'); Reflect.deleteProperty(receipt.live, 'revision');
    const digest = 'sha256:' + 'a'.repeat(64);
    Object.assign(receipt.publish, { digest }); Object.assign(receipt.live, { digest });
    expect(render(receipt).status).toBe(0);
    Object.assign(receipt.live, { digest: 'sha256:' + 'b'.repeat(64) });
    expect(render(receipt).stdout).toContain('SHIP BLOCKED | stage=live');
  });
  it('accepts a release blocked before a commit and distinguishes corrupt input', () => {
    const result = render({ blocked: { stage: 'review', reason: 'approval pending', evidence: 'PR 7', next: 'request the required review' } });
    expect(result.status).toBe(2);
    expect(result.stdout).toContain('SHIP BLOCKED | stage=review | revision=none');
    expect(render({}).status).toBe(1);
  });
});
