import {describe, it, expect} from 'vitest';
import {readdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';

type Case = {id: string; mode: string; history?: string[]; request: string; look_for: string};
const root = 'skills/readback';
const {cases, schema_version} = JSON.parse(readFileSync('docs/evidence/readback/cases.json', 'utf8')) as
  {cases: Case[]; schema_version: string};
const files = readdirSync(root, {recursive: true, withFileTypes: true}).filter(f => f.isFile())
  .map(f => join(f.parentPath, f.name)).sort();

// These check the package only. Whether a reply is any good takes a person
// reading a live transcript: see docs/readback-evals.md.
describe('Readback package', () => {
  it('ships instructions only', () => {
    expect(files).toEqual(['README.md', 'SKILL.md', 'agents/openai.yaml'].map(f => join(root, f)));
  });

  it('keeps the instruction body short', () => {
    const body = readFileSync(join(root, 'SKILL.md'), 'utf8').split(/\r?\n---\r?\n/)[1]!;
    const words = body.trim().split(/\s+/).length;
    expect(words).toBeGreaterThan(150);
    expect(words).toBeLessThanOrEqual(290);
  });

  it('keeps the test prompts out of the files an agent reads', () => {
    const source = files.map(f => readFileSync(f, 'utf8')).join('\n').replace(/\s+/g, ' ');
    for (const c of cases) {
      for (const message of [...(c.history ?? []), c.request]) {
        const text = message.replace(/^[/$](?:readback|cto)\s*/, '');
        if (text) expect(source, c.id).not.toContain(text);
      }
      expect(source, c.id).not.toContain(c.look_for);
    }
  });
});

describe('Readback cases', () => {
  it('has unique, complete prompts', () => {
    expect(schema_version).toBe('readback_cases.v2');
    expect(cases.length).toBeGreaterThan(0);
    expect(new Set(cases.map(c => c.id)).size).toBe(cases.length);
    for (const c of cases) {
      expect(c.id).toMatch(/^[a-z]+(-[a-z]+)*$/);
      expect(['standalone', 'cto']).toContain(c.mode);
      for (const text of [...(c.history ?? []), c.request, c.look_for]) expect(text.trim(), c.id).not.toBe('');
      if (/^[/$]readback$/.test(c.request)) expect(c.history?.length, c.id).toBeGreaterThan(0);
    }
  });
});
