import {afterEach, describe, expect, it} from 'vitest';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {spawnSync} from 'node:child_process';

const validator = resolve('skills/design-director/scripts/validate-proposal.mjs');
const temporary: string[] = [];
afterEach(() => { for (const path of temporary.splice(0)) rmSync(path, {recursive: true, force: true}); });

// Synthetic contract fixtures, not evidence that any product design was verified.
function proposal(resolution: 'create' | 'amend' = 'create') {
 const evidence = {
  schema_version: 'design_evidence.v1', evidence_id: 'direction', source_class: 'product_direction',
  strength: 'primary', claim: 'Keep recovery visible.', summary: 'Fixture product direction.',
  observed_at: '2026-09-19T00:00:00Z', surface_ids: ['editor'], clause_ids: ['recovery'],
  references: [{kind: 'file', ref_id: 'brief', path: 'brief.md', sha256: 'a'.repeat(64)}],
 };
 const verification = {method: 'visual_judgment', description: 'Inspect the recovery flow.', proof: []};
 return {
  schema_version: 'design_resolution.v1', resolution, rationale: 'Preserve recoverable work.',
  evidence: [structuredClone(evidence)],
  expected_base: resolution === 'amend' ? {revision_id: 'base', subject_sha256: 'b'.repeat(64)} : null,
  proposal: {
   work_kind: 'refinement', maturity: 'maturing',
   surfaces: [{surface_id: 'editor', user: 'Author', job: 'Edit a draft', context: 'Recover from errors',
    mode: 'operate', platform: 'web', frequency: 'frequent', risk: 'standard', density: 'balanced',
    content_ranges: ['short and long drafts'], important_states: ['error'], protected_behaviors: ['retain draft']}],
   clauses: [{clause_id: 'recovery', domain: 'protected_behavior', lifecycle: 'established',
    statement: 'Retain valid work after a recoverable error.', rationale: 'Respect the product brief.',
    surface_ids: ['editor'], confidence: 0.8, evidence: [structuredClone(evidence)],
    verification: structuredClone(verification), revisit_triggers: ['Changed recovery requirements']}],
   unknowns: ['Live implementation has not been assessed by this fixture.'],
   change_set: {
    operations: [{operation: resolution === 'amend' ? 'replace' : 'add', clause_id: 'recovery',
     replaces_clause_id: resolution === 'amend' ? 'recovery' : null}],
    reason: 'Apply the supplied direction.', affected_surface_ids: ['editor'],
    expected_consequence: 'Recovery preserves user work.', evidence: [structuredClone(evidence)],
    verification: structuredClone(verification), rollback_revision_id: resolution === 'amend' ? 'base' : null,
   },
  },
 };
}
function checkRaw(content: string, args = ['proposal.json']) {
 const cwd = mkdtempSync(join(tmpdir(), 'design-director-validator-')); temporary.push(cwd);
 writeFileSync(join(cwd, 'proposal.json'), content);
 // The installed helper must work from a consumer directory with no package.json.
 return spawnSync(process.execPath, [validator, ...args], {cwd, encoding: 'utf8'});
}
const check = (value: unknown) => checkRaw(JSON.stringify(value));

describe('portable Design Director validator', () => {
 it.each(['not_applicable', 'preserve'])('accepts advisory %s without a proposal', resolution => {
  const result = check({schema_version: 'design_resolution.v1', resolution, rationale: 'No change proposed.',
   evidence: [], expected_base: null, proposal: null});
  expect(result.status).toBe(0); expect(result.stdout).toContain('PASS');
 });
 it.each(['create', 'amend'] as const)('accepts a structurally supported %s', resolution => {
  const result = check(proposal(resolution)); expect(result.status, result.stderr).toBe(0);
 });
 it('rejects attempts to change the universal floor', () => {
  const value = proposal(); value.proposal.clauses[0]!.clause_id = 'floor.accessibility';
  const result = check(value); expect(result.status).toBe(1); expect(result.stderr).toContain('universal floor');
 });
 it('rejects heuristic promotion to established product authority', () => {
  const value = proposal(); value.proposal.clauses[0]!.evidence[0]!.source_class = 'heuristic';
  const result = check(value); expect(result.status).toBe(1); expect(result.stderr).toContain('strong primary evidence');
 });
 it('rejects an amendment whose rollback does not match the expected base', () => {
  const value = proposal('amend'); value.proposal.change_set.rollback_revision_id = 'different-base';
  const result = check(value); expect(result.status).toBe(1); expect(result.stderr).toContain('rollback revision');
 });
 it('rejects unrelated primary evidence for a replacement', () => {
  const value = proposal('amend'); value.proposal.change_set.evidence[0]!.clause_ids = ['unrelated'];
  const result = check(value); expect(result.status).toBe(1); expect(result.stderr).toContain('clause-specific');
 });
 it('rejects a reference to an absent surface', () => {
  const value = proposal(); value.proposal.clauses[0]!.surface_ids = ['absent'];
  const result = check(value); expect(result.status).toBe(1); expect(result.stderr).toContain('unknown surface');
 });
 it.each(['Floor.accessibility', ' floor.accessibility', 'FLOOR.accessibility'])('rejects the disguised floor id %j', id => {
  const value = proposal(); const clause = value.proposal.clauses[0]!;
  clause.clause_id = id; clause.evidence[0]!.clause_ids = [id];
  value.evidence[0]!.clause_ids = [id]; value.proposal.change_set.evidence[0]!.clause_ids = [id];
  value.proposal.change_set.operations[0]!.clause_id = id;
  const result = check(value); expect(result.status).toBe(1); expect(result.stderr).toContain('universal floor');
 });
 it('never presents a valid format as proof that a design was seen', () => {
  const value = proposal(); value.proposal.work_kind = 'visual_replacement';
  value.proposal.clauses[0]!.verification.description = 'Not rendered; nobody has looked.';
  const result = check(value); expect(result.status, result.stderr).toBe(0);
  expect(result.stdout).toContain('format only; not proof that the design was rendered, seen or approved');
 });
 it.each(['', '{"schema_version":', 'null', '[]', '{"__proto__":{}}'])('fails closed on malformed input %j', content => {
  const result = checkRaw(content); expect(result.status).toBe(1); expect(result.stdout).not.toContain('PASS');
 });
 it.each([[[]], [['proposal.json', 'unchecked.json']]])('refuses arguments it would not check: %j', args => {
  const result = checkRaw(JSON.stringify(proposal()), args); expect(result.status).toBe(2); expect(result.stdout).not.toContain('PASS');
 });
 it('fails when the record is missing', () => {
  const result = checkRaw('{}', ['absent.json']); expect(result.status).toBe(1); expect(result.stdout).not.toContain('PASS');
 });
});

// Text guards only. They do not show that an agent follows the instructions.
describe('Design Director instructions', () => {
 const read = (file: string) => readFileSync(resolve('skills/design-director', file), 'utf8').replace(/\s+/g, ' ');
 it('requires rendered options and a user reply before a new look is built', () => {
  const skill = read('SKILL.md');
  expect(skill).toContain("**today's screen and two or three options**");
  expect(skill).toContain('Do not build any option until the user replies.');
  expect(skill).toContain('Chosen by the agent, not by you');
  expect(skill).toContain('Let the user try it before you change any other screen.');
  expect(skill).toContain('not publishing, deploying or deleting anything');
 });
 it('accepts a look the user already approved, in its description, body and README', () => {
  const skill = read('SKILL.md'), description = /description: >- (.*?) ---/.exec(skill)![1]!, excluded = description.slice(description.indexOf('Do not use for'));
  expect(description).toContain('A supplied or approved look goes straight to that screen.');
  expect(excluded).toMatch(/^Do not use for/); expect(excluded).not.toMatch(/approved|supplied/);
  expect(skill).toMatch(/\*\*Look supplied\*\*: [^|]*already approved look \| That is the pick\. Go to step 5\./);
  expect(read('README.md')).toMatch(/A look you already drew, described or approved \| One real screen built to match/);
 });
 it('keeps the design record optional', () => {
  const skill = read('SKILL.md'), optional = skill.indexOf('## Optional: the JSON design record');
  expect(optional).toBeGreaterThan(0);
  for (const name of ['references/', 'validate-proposal.mjs', 'design_resolution.v1']) {
   expect(skill.indexOf(name), name).toBeGreaterThan(optional);
  }
 });
 it('has no guidance that lets the agent skip the pick', () => {
  for (const file of ['SKILL.md', 'references/contract.md', 'references/practices.md', 'references/verification.md']) {
   expect(read(file), file).not.toMatch(/without routine checkpoints|routine human taste checkpoint|Choose autonomously|Autonomy is the default/i);
  }
 });
});
