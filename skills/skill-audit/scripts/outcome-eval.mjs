#!/usr/bin/env node
import {existsSync, readFileSync, realpathSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const nonempty = value => typeof value === 'string' && value.length > 0;
const requireField = (condition, message) => {
  if (!condition) throw Error(message);
};

export function validateComparison(plan) {
  requireField(plan && typeof plan === 'object', 'plan required');
  requireField(Number.isInteger(plan.repeats) && plan.repeats >= 2 && plan.repeats <= 10, 'bounded repeats >=2 required');
  requireField(Array.isArray(plan.arms) && plan.arms.length >= 2 && plan.arms.every(nonempty) && new Set(plan.arms).size === plan.arms.length, 'unique comparison arms required');
  requireField(plan.hosts && Object.keys(plan.hosts).length > 0, 'hosts required');
  for (const target of Object.values(plan.hosts)) {
    for (const field of ['version', 'model', 'effort']) requireField(nonempty(target[field]), `host ${field} required`);
    requireField(nonempty(target.tools) || Array.isArray(target.tools) && target.tools.length > 0, 'host tools required');
  }
  for (const key of ['inputDigest', 'graderDigest', 'rubric', 'decisionQuestion']) requireField(nonempty(plan[key]), `${key} required`);
  requireField(plan.graderVisible === false, 'heldout grader must be inaccessible');
  for (const arm of plan.arms) requireField(nonempty(plan.instructionDigests?.[arm]), 'arm digest missing');
  const count = plan.arms.length * plan.repeats * Object.keys(plan.hosts).length;
  requireField(plan.limits?.sessions === count && plan.limits.timeoutSeconds > 0 && plan.limits.timeoutSeconds <= 1800, 'bounded session/time limits required');
  return count;
}

export function summarizeComparison(plan, rows) {
  const expected = validateComparison(plan);
  requireField(Array.isArray(rows), 'rows required');
  const seen = new Set();
  for (const row of rows) {
    const target = plan.hosts[row.host];
    const key = `${row.host}/${row.arm}/${row.repeat}`;
    requireField(target && plan.arms.includes(row.arm) && Number.isInteger(row.repeat) && row.repeat >= 1 && row.repeat <= plan.repeats && !seen.has(key), 'invalid/duplicate trial');
    seen.add(key);
    for (const field of ['version', 'model', 'effort', 'tools']) requireField(JSON.stringify(row[field]) === JSON.stringify(target[field]), `mismatched ${field}`);
    requireField(row.inputDigest === plan.inputDigest && row.graderDigest === plan.graderDigest && row.instructionDigest === plan.instructionDigests[row.arm], 'mismatched input/grader/instructions');
    requireField(!row.graderLeaked, 'grading leakage');
    requireField(['reserved', 'completed', 'failed', 'timeout', 'unavailable', 'interrupted'].includes(row.status), 'invalid status');
    if (row.status === 'completed') requireField(nonempty(row.artifactDigest) && nonempty(row.traceDigest) && typeof row.correct === 'boolean', 'completed trial requires artifact, trace and objective grade');
    for (const key of ['money', 'toolCalls', 'elapsedMs']) {
      if (row[key] != null) requireField(Number.isFinite(row[key]) && row[key] >= 0, `invalid ${key}`);
    }
  }
  const passed = rows.filter(row => row.status === 'completed' && row.correct).length;
  const groups = Object.entries(plan.hosts).flatMap(([host]) => plan.arms.map(arm => {
    const trials = rows.filter(row => row.host === host && row.arm === arm);
    const success = trials.filter(row => row.status === 'completed' && row.correct).length;
    const total = field => trials.length === plan.repeats && trials.every(row => typeof row[field] === 'number') ? trials.reduce((sum, row) => sum + row[field], 0) : null;
    return {host, arm, expected: plan.repeats, recorded: trials.length, passed: success, nonSuccess: plan.repeats - success,
      trials: trials.map(row => ({repeat: row.repeat, status: row.status, correct: row.correct ?? null})),
      missingRepeats: Array.from({length: plan.repeats}, (_, index) => index + 1).filter(repeat => !trials.some(row => row.repeat === repeat)),
      money: total('money'), toolCalls: total('toolCalls'), elapsedMs: total('elapsedMs')};
  }));
  return {expected, recorded: rows.length, passed, nonSuccess: expected - passed,
    complete: rows.length === expected && rows.every(row => row.status === 'completed'), groups,
    triggerTelemetry: 'separate; unknown unless captured',
    money: rows.length === expected && rows.every(row => typeof row.money === 'number') ? rows.reduce((sum, row) => sum + row.money, 0) : null};
}

export function decideComparison({complete, baselinePassed, candidatePassed, breach = false, regressionDemonstrated = false, benefitDemonstrated = false, noiseControlled = false}) {
  if (breach) return 'revert';
  if (!complete || !noiseControlled) return 'hold';
  if (candidatePassed < baselinePassed && regressionDemonstrated) return 'revert';
  if (candidatePassed < baselinePassed) return 'hold';
  if (!complete || candidatePassed === 0 || !benefitDemonstrated || !noiseControlled) return 'hold';
  return 'adopt';
}

const entryPath = process.argv[1];
if (entryPath && existsSync(entryPath) && realpathSync(entryPath) === realpathSync(fileURLToPath(import.meta.url))) {
  try {
    const data = JSON.parse(readFileSync(process.argv[2], 'utf8'));
    const result = process.argv.includes('--dry-run') ? {sessions: validateComparison(data.plan), limits: data.plan.limits} : summarizeComparison(data.plan, data.rows);
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    console.error(`OUTCOME EVAL INVALID | ${error.message}`);
    process.exitCode = 2;
  }
}
