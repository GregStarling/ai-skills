import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { execFileSync } from 'node:child_process';

const fullRevision = value => typeof value === 'string' && /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/i.test(value);
const label = value => typeof value === 'string' && value.trim().length > 0 &&
  !/[\r\n]|\s\|\s|<[^>]*>|\bTBD\b/i.test(value);
const location = (receipt, fallback) => receipt?.evidence ?? receipt?.url ?? receipt?.html_url ?? fallback;
const contentDigest = value => typeof value === 'string' &&
  /^(?:sha256:[0-9a-f]{64}|sha512:[0-9a-f]{128}|sha256-[A-Za-z0-9+/]{43}=|sha512-[A-Za-z0-9+/]{86}==)$/i.test(value);

function observationTime(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(value)) return false;
  const ms = Date.parse(value);
  return Number.isFinite(ms) && ms <= Date.now() && new Date(ms).toISOString().slice(0, 19) === value.slice(0, 19);
}

function sameCommittedTree(left, right) {
  if (!fullRevision(left) || !fullRevision(right)) return false;
  const tree = id => execFileSync('git', ['--no-optional-locks', 'rev-parse', '--verify', id + '^{tree}'],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  try { return tree(left) === tree(right); } catch { return false; }
}

// The release job owns these observations. This renderer consumes them once,
// binds them to the requested release, and never contacts a provider.
export function renderRelease(receipt, directory, source) {
  const { kind, revision, target } = receipt;
  const blocked = (stage, reason, evidence, next) => {
    const fields = [stage, reason, evidence, next];
    if (!fields.every(label)) throw new Error('blocked observations need a stage, reason, evidence and next action');
    if (revision != null && !fullRevision(revision)) throw new Error('revision must be a full Git object ID');
    return { code: 2, line: `SHIP BLOCKED | stage=${stage} | revision=${revision ?? 'none'} | reason=${reason} | evidence=${evidence} | next=${next}` };
  };
  if (receipt.blocked) {
    const { stage, reason, evidence, next } = receipt.blocked;
    return blocked(stage, reason, evidence, next);
  }
  if (!['application', 'package', 'repository'].includes(kind) || !label(target) || !fullRevision(revision)) {
    throw new Error('release evidence needs a kind, target and full released revision');
  }

  let stage;
  let stageSource;
  const read = (key, value, container = source) => {
    stage = key;
    stageSource = container;
    if (typeof value !== 'string') return value;
    if (!label(value)) throw new Error('invalid receipt path');
    stageSource = value;
    return JSON.parse(readFileSync(resolve(directory, value), 'utf8'));
  };
  const incomplete = (reason, evidence = stageSource) =>
    blocked(stage, reason, evidence, `obtain the ${stage} result for the requested release`);
  const matchesRevision = value => fullRevision(value) && value.toLowerCase() === revision.toLowerCase();
  const evidenceAt = (item, input) => location(item, typeof input === 'string' ? stageSource : undefined);
  try {
    const checks = read('checks', receipt.checks);
    if (!Array.isArray(checks) || !checks.length) return incomplete('required local check results are missing');
    const checkResults = [];
    for (const check of checks) {
      const evidence = evidenceAt(check, receipt.checks);
      const sameInputs = matchesRevision(check?.revision) ||
        (check?.scope === 'git-tree' && sameCommittedTree(check.revision, revision));
      if (!label(check?.name) || !sameInputs || !label(evidence)) {
        return incomplete('a named local check with evidence for the released revision is missing');
      }
      if (check.exitCode !== 0) return incomplete(check.name + ' did not exit successfully', evidence);
      checkResults.push(`${check.name} exited 0 (${evidence})`);
    }

    const ci = read('ci', receipt.ci);
    let ciResult;
    if (ci && Object.hasOwn(ci, 'notConfigured') && !Object.hasOwn(ci, 'required') && !Object.hasOwn(ci, 'runs')) {
      const evidence = evidenceAt(ci, receipt.ci);
      if (!label(ci.notConfigured) || !label(evidence)) return incomplete('CI configuration evidence is missing');
      ciResult = `N/A ${ci.notConfigured} (${evidence})`;
    } else {
      if (!Array.isArray(ci?.required) || !ci.required.length || !ci.required.every(label)) {
        return incomplete('required CI checks or evidence that CI is unconfigured are missing');
      }
      let ciRevision = revision;
      let mappingSource;
      if (Object.hasOwn(ci, 'mergeResult')) {
        const mapping = ci.mergeResult;
        mappingSource = location(mapping);
        if (!matchesRevision(mapping?.releasedRevision) || !sameCommittedTree(mapping?.checkedRevision, revision) || !label(mappingSource)) {
          return incomplete('the provider merge-result mapping does not bind the checked tree to the released commit');
        }
        ciRevision = mapping.checkedRevision;
      }
      const runs = read('ci', ci.runs, stageSource);
      if (!Array.isArray(runs)) return incomplete('required CI runs are missing');
      const passed = [];
      for (const name of new Set(ci.required)) {
        const candidates = runs.filter(run => {
          const checked = run?.headSha ?? run?.head_sha;
          return (run?.workflowName ?? run?.name) === name && fullRevision(checked) &&
            checked.toLowerCase() === ciRevision.toLowerCase();
        });
        if (candidates.length !== 1) return incomplete('expected one final CI result for ' + name + ' at the released revision');
        const [run] = candidates;
        const evidence = location(run, typeof ci.runs === 'string' || typeof receipt.ci === 'string' ? stageSource : undefined);
        if (!label(evidence)) return incomplete('the CI result for ' + name + ' has no source');
        if (run.status !== 'completed' || run.conclusion !== 'success') return incomplete(name + ' has not completed successfully', evidence);
        passed.push(`${name} (${evidence})`);
      }
      ciResult = 'GREEN ' + passed.join(', ') + (mappingSource ? ' via ' + mappingSource : '');
    }

    const publication = read('publish', receipt.publish);
    const publishEvidence = evidenceAt(publication, receipt.publish);
    if (publication?.target !== target || !matchesRevision(publication.revision) || !label(publishEvidence) ||
        (Object.hasOwn(publication, 'status') && publication.status !== 'published')) {
      return incomplete('publication readback does not identify the requested destination and released revision');
    }

    let deployResult = 'N/A ' + kind + ' release has no separate deployment';
    if (kind === 'application' || receipt.deploymentRequired === true || Object.hasOwn(receipt, 'deploy')) {
      const deploy = read('deploy', receipt.deploy);
      const evidence = evidenceAt(deploy, receipt.deploy);
      if (deploy?.target !== target || !matchesRevision(deploy.revision) || !label(evidence) || deploy.status !== 'success') {
        return incomplete('a successful deployment to the requested destination at the released revision is missing');
      }
      deployResult = 'GREEN ' + evidence;
    }

    const live = read('live', receipt.live);
    const liveEvidence = evidenceAt(live, receipt.live);
    const sameArtifact = kind === 'package' && contentDigest(publication.digest) && live?.digest === publication.digest;
    if (live?.target !== target || !(matchesRevision(live.revision) || (live.revision == null && sameArtifact)) || !label(liveEvidence)) {
      return incomplete('behavior evidence for the published destination and release identity is missing');
    }
    if (kind === 'package' && (publication.digest || live.digest) && !sameArtifact) return incomplete('the installed package digest differs from the published package', liveEvidence);
    if (!observationTime(receipt.observedAt)) return incomplete('a valid UTC time for the completed destination observation is missing or in the future', liveEvidence);
    if (Object.hasOwn(live, 'exitCode') && live.exitCode !== 0) return incomplete('destination verification did not exit successfully', liveEvidence);
    if (!Array.isArray(live.assertions) || !live.assertions.length) return incomplete('destination assertions are missing', liveEvidence);
    for (const assertion of live.assertions) {
      if (!label(assertion?.name) || !Object.hasOwn(assertion, 'expected') || !Object.hasOwn(assertion, 'observed')) {
        return incomplete('a destination assertion has no comparison result', liveEvidence);
      }
      if (!isDeepStrictEqual(assertion.expected, assertion.observed)) return incomplete('assertion failed: ' + assertion.name, liveEvidence);
    }
    const observed = live.assertions.map(assertion => assertion.name).join(', ');
    const line = [`SHIP PROOF`, `commit=${revision}`, `target=${target}`, `checks=${checkResults.join(', ')}`,
      `ci=${ciResult}`, `publish=VERIFIED ${publishEvidence}`, `deploy=${deployResult}`,
      `live=VERIFIED ${observed} (${liveEvidence})`, `at=${receipt.observedAt}`].join(' | ');
    return { code: 0, line };
  } catch (error) {
    if (error instanceof SyntaxError || error.code === 'ENOENT' || error.code === 'EACCES') return incomplete('cannot read stage evidence');
    throw error;
  }
}
