import {spawnSync} from 'node:child_process';
import {appendFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {afterEach, beforeEach, expect, it} from 'vitest';

let root: string;
const path = (file: string) => join(root, file);
const status = 'docs/validation-status.md';
const skill = 'skills/orchestrator/SKILL.md';
const append = (file: string, text: string) => appendFileSync(path(file), '\n'+text+'\n');
function edit(file: string, pattern: RegExp, replacement: string) {
  const text = readFileSync(path(file), 'utf8');
  const changed = text.replace(pattern, replacement);
  expect(changed !== text, `fixture did not change ${file}`).toBe(true);
  writeFileSync(path(file), changed);
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'skills-check-'));
  for (const file of ['skills', status, 'README.md']) cpSync(file, path(file), {recursive:true});
});
afterEach(() => rmSync(root, {recursive:true, force:true}));

const cases: [string, () => unknown, string][] = [
  ['non-boolean invocation flag', () => edit(skill, /^name:/m, 'disable-model-invocation: "false"\nname:'), 'disable-model-invocation must be boolean'],
  ['padded description', () => edit(skill, /description: [\s\S]*?\n---/, `description: "Checks a diff now. Use when X${' '.repeat(40)}"\n---`), 'description must be'],
  ['oversize parsed description', () => edit(skill, /description: [\s\S]*?\n---/, `description: "Validates the current repository. Use when${' '.repeat(1024)}testing."\n---`), 'description must be'],
  ['empty guidance', () => edit('skills/prompt-improve/SKILL.md', /\n---\n[\s\S]*$/, '\n---\n'), 'empty skill body'],
  ['missing link definition', () => append(skill, '[Guide][missing]'), 'Missing link definition: missing'],
  ['missing quoted reference', () => append(skill, 'Read `references/missing.md`.'), 'Missing copied reference: references/missing.md'],
  ['missing link definition target', () => append(skill, '[Guide][guide]\n\n[guide]: missing.md'), 'Missing copied reference: missing.md'],
  ['missing documented helper', () => append(skill, 'Run `node <skill-folder>/scripts/missing.mjs`.'), 'Missing copied reference: scripts/missing.mjs'],
  ['retired consumer', () => mkdirSync(path('skills/delegate')), 'Retired skill must be absent: delegate'],
  ['retired maintainer', () => mkdirSync(path('skills/refresh-models')), 'Retired skill must be absent: refresh-models'],
  ['retired Impact', () => mkdirSync(path('skills/impact')), 'Retired skill must be absent: impact'],
  ['orphan cycle', () => append('skills/cto/orphan.md', '[Self](orphan.md)'), 'Unreachable consumer guidance: orphan.md'],
  ['removed link', () => edit(skill, /\]\(references\/worker-handoff.md\)/, ']'), 'Unreachable consumer guidance: references/worker-handoff.md'],
  ['nonexecutable direct command', () => {
    mkdirSync(path('skills/orchestrator/scripts'), {recursive:true});
    writeFileSync(path('skills/orchestrator/scripts/check.sh'), '#!/bin/sh\nexit 0\n', {mode:0o644});
    append(skill, 'Run `./scripts/check.sh`.');
  }, 'Direct invocation requires executable'],
  ['broken syntax', () => append('skills/skill-audit/scripts/inventory.mjs', 'const broken = ;'), 'Invalid syntax: skill-audit/scripts/inventory.mjs'],
  ['missing import', () => append('skills/skill-audit/scripts/inventory.mjs', "import './absent.mjs';"), 'Missing consumer import: ./absent.mjs'],
  ['escaping import', () => append('skills/skill-audit/scripts/inventory.mjs', "import '../../checklist/scripts/compare.mjs';"), 'External consumer import: ../../checklist'],
  ['fake builtin', () => append('skills/skill-audit/scripts/inventory.mjs', "import 'node:nonexistent';"), 'Unknown Node builtin'],
  ['symlinked skill', () => symlinkSync(path('skills/focus'), path('skills/alias'), 'dir'), 'Symlink in skills'],
  ['hidden file omitted from digest', () => append('skills/cto/.env', 'example'), 'Hidden file excluded'],
  ['shadowed lint', () => cpSync(path(skill), path('skills/SKILL.md')), 'Unexpected skills/SKILL.md'],
  ['machine path', () => append(skill, 'Read /Users/example/private.txt'), 'Machine-specific path'],
  ['secret', () => append(skill, 'ghp_' + 'Z'.repeat(36)), 'Possible secret'],
  ['forbidden role', () => append(skill, '| Fallback | `claude-fable-5-2` |'), 'Prohibited model'],
  ['unindexed skill', () => {
    mkdirSync(path('skills/example'));
    cpSync(path('skills/prompt-improve/SKILL.md'), path('skills/example/SKILL.md'));
    edit('skills/example/SKILL.md', /name: prompt-improve/, 'name: example');
  }, 'validation-status.md consumer skills'],
  ['omitted catalog entry', () => edit('README.md', /^\| .*\]\(skills\/orchestrator\/SKILL.md\).*$/m, ''), 'README.md catalog'],
  ['omitted install row', () => edit('README.md', /^\| Orchestrator \| `orchestrator`.*$/m, ''), 'README.md install table'],
  ['folder digest in history only', () => stale(/\| `cto` \|/), 'current consumer folder digest for cto'],
  ['ordinary folder edit', () => append('skills/debug/README.md', 'Changed'), 'current consumer folder digest for debug'],
  ['extra file', () => append('skills/focus/extra.txt', 'Changed'), 'current consumer folder digest for focus'],
];

function stale(label: RegExp) {
  const old = readFileSync(path(status), 'utf8').split('\n').find(line => label.test(line))!;
  edit(status, new RegExp(label.source + '.*'), old.replace(/sha256:\w+/, 'sha256:'+'0'.repeat(64)));
  append(status, 'Historical record '+old);
}

it.each(cases)('rejects %s', async (_, mutate, diagnostic) => {
  await mutate();
  const result = spawnSync(process.execPath, ['scripts/verify/skills.mjs'], {
    encoding:'utf8', env:{...process.env, SKILLS_ROOT:root, HOME:root, USERPROFILE:root},
  });
  expect(result.status, result.stderr).toBe(1);
  expect(result.stderr).toContain(diagnostic);
  expect(result.stderr).not.toContain('Z'.repeat(36));
});
