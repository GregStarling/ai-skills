import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateComparison, summarizeComparison, decideComparison} from './outcome-eval.mjs';

const plan = {
  repeats: 2, arms: ['A', 'B'],
  hosts: {codex: {version: '1', model: 'fixed', effort: 'high', tools: ['node']}},
  inputDigest: 'i', graderDigest: 'g', instructionDigests: {A: 'a', B: 'b'},
  rubric: 'correctness first', decisionQuestion: 'command benefit?', graderVisible: false,
  limits: {sessions: 4, timeoutSeconds: 60},
};
const row = {
  host: 'codex', arm: 'A', repeat: 1, ...plan.hosts.codex,
  inputDigest: 'i', graderDigest: 'g', instructionDigest: 'a',
  status: 'completed', correct: false, artifactDigest: 'artifact', traceDigest: 'trace',
  firstTriggerCorrect: true,
};

test('correct first trigger never rescues wrong artifact; missing usage unknown', () => {
  const result = summarizeComparison(plan, [row]);
  assert.equal(result.passed, 0);
  assert.equal(result.nonSuccess, 4);
  assert.equal(result.money, null);
  assert.equal(result.groups[0].passed, 0);
  assert.deepEqual(result.groups[1].missingRepeats, [1, 2]);
});

test('reject mismatch and leakage', () => {
  for (const bad of [{version: '2'}, {inputDigest: 'other'}, {graderLeaked: true}, {artifactDigest: null}, {money: -1}]) {
    assert.throws(() => summarizeComparison(plan, [{...row, ...bad}]));
  }
  const dualHost = {...plan, hosts: {...plan.hosts, claude: {...plan.hosts.codex}}, limits: {...plan.limits, sessions: 8}};
  const result = summarizeComparison(dualHost, [row, {...row, host: 'claude', correct: true}]);
  assert.equal(result.groups.find(group => group.host === 'codex' && group.arm === 'A').passed, 0);
  assert.equal(result.groups.find(group => group.host === 'claude' && group.arm === 'A').passed, 1);
});

test('reserved interruption and failed trial retain denominator', () => {
  for (const status of ['reserved', 'interrupted', 'failed', 'timeout', 'unavailable']) {
    assert.equal(summarizeComparison(plan, [{...row, status}]).nonSuccess, 4);
  }
  assert.throws(() => summarizeComparison(plan, [row, row]));
});

test('reject unsafe plans and preserve repeat limits', () => {
  assert.equal(validateComparison(plan), 4);
  for (const bad of [{repeats: 1}, {graderVisible: true}, {rubric: {}}, {limits: {sessions: 400, timeoutSeconds: 60}}]) {
    assert.throws(() => validateComparison({...plan, ...bad}));
  }
});

test('ties/incomplete hold; regression reverts; adoption requires controlled benefit evidence', () => {
  const base = {complete: true, baselinePassed: 2, candidatePassed: 2};
  assert.equal(decideComparison(base), 'hold');
  assert.equal(decideComparison({...base, complete: false, candidatePassed: 3}), 'hold');
  assert.equal(decideComparison({...base, candidatePassed: 1}), 'hold');
  assert.equal(decideComparison({...base, candidatePassed: 1, regressionDemonstrated: true, noiseControlled: true}), 'revert');
  assert.equal(decideComparison({...base, complete: false, breach: true}), 'revert');
  // Actual Claude B-A pilot: 1/2 baseline vs 0/2 candidate, mixed Bash denials.
  assert.equal(decideComparison({complete: true, baselinePassed: 1, candidatePassed: 0, noiseControlled: false, regressionDemonstrated: false}), 'hold');
  assert.equal(decideComparison({...base, baselineEffort: 5, candidateEffort: 4}), 'hold');
  assert.equal(decideComparison({...base, benefitDemonstrated: true, noiseControlled: true}), 'adopt');
});
