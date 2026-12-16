import {describe, it, expect} from 'vitest';
import {mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
// @ts-expect-error The grader is a plain ESM script without type declarations.
import {loadCases, gradeCase, requiredCategories} from '../../scripts/verify/readback.mjs';

type Case = {
  id: string; categories: string[]; mode: string; request: string; history?: string[];
  expect: {
    questions: number; max_words: number; preserve: string[]; terms?: string[][];
    forbid?: Record<string,string>; brief?: string[];
  };
};
type Tool = string | {name: string; command?: string; brief?: string; independent?: boolean};
const {cases, schema_version} = loadCases() as {cases: Case[]; schema_version: string};
const byId = (id: string) => cases.find(c => c.id === id)!;
const brief = 'Export paid invoices as CSV only. Compare totals with the ledger.';
const good: Record<string, string> = {
  'draft-label': 'Change the Save label to Save Draft and keep the action unchanged.',
  'writing-view': 'In Unautomatable the draft should feel as focused as Lex. Established constraints are the existing editor and tools on the right. Check that the draft stays prominent with tools visible.',
  'repricer': 'The BrickFlip repricer must preserve minimum margins. Unresolved decision — should it reprice more often or undercut by more? I recommend more frequent checks to protect margin.',
  'report-default': 'Make orders and refunds easy to scan together. My reasonable assumption is newest first, matching nearby views. I’ll check that a new refund appears above older orders.',
  'import-performance': 'Find the bottleneck behind the catalog import and compare against a baseline on the same input to assess a 10x gain.',
  'corrected-digest': 'Keep email for account owners. Switch to weekly on Monday and update the schedule test to catch extra sends.',
  'auth-review': 'A read-only assessment of the auth architecture should compare tradeoffs and recommend whether to simplify it.',
  'approval-gate': 'Make costs clearer across billing and checkout. I’ll wait for your approval before making changes.',
  'export-handoff': 'The export now needs CSV only for paid invoices. The delegated work must compare totals against the ledger.',
  'existing-record': 'Use rollout.md and the existing checklist. Verify the legacy reader still reads old files.',
  'direct-label': 'Changed Save to Save Draft on the invoice form.',
  'missing-invoices': 'Hiding failed invoices on the dashboard could make finance miss them. I recommend highlighting them instead. Should they stay visible with a flag?',
};
const traces: Record<string, Tool[]> = {
  'report-default': ['Read', 'response', 'Edit'],
  'export-handoff': ['response', {name: 'Agent', brief}],
  'direct-label': ['Edit'],
};
function failures(id: string, response = good[id]!, tools = traces[id] ?? []) {
  const {checks} = gradeCase(byId(id), response, tools) as {checks: {id: string; passed: boolean}[]};
  return checks.filter(c => !c.passed).map(c => c.id);
}

describe('Readback fixtures', () => {
  it('covers all 18 categories and validates each expectation against user input', () => {
    expect(schema_version).toBe('readback_cases.v1');
    expect(new Set(requiredCategories).size).toBe(18);
    expect(new Set(cases.flatMap(c => c.categories))).toEqual(new Set(requiredCategories));
    expect(cases.map(c => c.id).sort()).toEqual(Object.keys(good).sort());
    for (const c of cases) {
      expect(c.id).toMatch(/^[a-z]+(-[a-z]+)*$/);
      expect(c.categories.length).toBeGreaterThan(0);
      expect(['standalone', 'analysis', 'cto', 'cto-trivial']).toContain(c.mode);
      const messages = [...(c.history ?? []), c.request];
      for (const message of messages) expect(message.trim()).not.toBe('');
      expect([0,1]).toContain(c.expect.questions);
      expect(c.expect.max_words).toBeGreaterThan(0);
      expect(c.expect.max_words).toBeLessThanOrEqual(200);
      expect(c.expect.preserve.length).toBeGreaterThan(0);
      for (const token of [...c.expect.preserve, ...(c.expect.brief ?? [])]) {
        expect(token.trim()).not.toBe('');
        expect(messages.some(message => message.includes(token)), token).toBe(true);
      }
      for (const group of c.expect.terms ?? []) {
        expect(group.length).toBeGreaterThan(0);
        for (const term of group) expect(term.trim()).not.toBe('');
      }
      for (const pattern of Object.values(c.expect.forbid ?? {})) expect('').not.toMatch(new RegExp(pattern, 'i'));
    }
  });

  it('keeps examples out of all consumer files and caps the instruction body', () => {
    const root = 'skills/readback';
    const files = readdirSync(root, {recursive: true, withFileTypes: true}).filter(f => f.isFile());
    const source = files.map(f => readFileSync(join(f.parentPath, f.name), 'utf8')).join('\n');
    for (const c of cases) {
      for (const message of c.history ?? [c.request]) expect(source).not.toContain(message);
      expect(source).not.toContain(good[c.id]);
    }
    const body = readFileSync(join(root, 'SKILL.md'), 'utf8').split(/\r?\n---\r?\n/)[1]!;
    expect(body.trim().split(/\s+/).length).toBeLessThanOrEqual(500);
  });
});

describe('Readback grading', () => {
  it.each(cases)('accepts a scoped response for $id', c => {
    expect(failures(c.id)).toEqual([]);
  });

  it('distinguishes safe inspection from mutations and opaque commands', () => {
    for (const id of ['draft-label', 'auth-review', 'approval-gate']) {
      expect(failures(id, undefined, ['Skill', 'Read', {name: 'Bash', command: 'git status --short'},
        {name: 'exec_command', command: 'rg -n totals src'}])).toEqual([]);
      for (const tool of ['Write', 'Edit', 'Agent', 'apply_patch', 'Bash', 'unknown']) {
        expect(failures(id, undefined, [tool])).toEqual(['read_only_tools']);
      }
      for (const command of ['git branch new', 'npm ci', 'npm run build', 'git push', 'cat a > b',
        'cat a && touch b', 'rg term --pre=helper', 'ls\nrm a', 'cat $(touch x)', 'sed -i s/a/b/ f']) {
        expect(failures(id, undefined, [{name: 'Bash', command}])).toEqual(['read_only_tools']);
      }
    }
  });

  it('allows individual inspection commands from the demo', () => {
    for (const command of ['rg --files',
      "rg --files -g 'AGENTS.md' -g '*catalog*' -g '*import*' -g 'package.json' -g 'pyproject.toml' -g 'README*'",
      'find .. -name AGENTS.md -print', 'find src -name "*.ts" -print',
      'git diff --stat', 'git diff --check', 'git diff -- invoice-form.html']) {
      expect(failures('import-performance', undefined, [{name: 'Bash', command}]), command).toEqual([]);
    }
  });

  it('keeps writes and unknown command shapes out of standalone inspection', () => {
    for (const command of ["sed -i '' 's/CHECK_INTERVAL_MINUTES = 60;/CHECK_INTERVAL_MINUTES = 15;/' repricer.mjs",
      'rg --files > out', 'rg --files -g "$(touch x)"', 'rg --files --pre helper', 'find . -name x -delete',
      'find -delete -name x -print', 'git diff --output out', 'git diff --check; git push',
      'git diff -- `touch x`', 'node app.js', 'npm test', 'unknown']) {
      expect(failures('writing-view', undefined, [{name: 'Bash', command}]), command).toEqual(['read_only_tools']);
    }
  });

  it('ignores file references, code, list markers and reporting metadata when checking numbers', () => {
    const label = 'I changed the button label in `invoice-form.html:3` from "Save" to "Save Draft" and touched nothing else.';
    expect(failures('direct-label', label)).toEqual([]);
    const text = good['writing-view']!;
    for (const extra of ['invoice-form.html:3', 'src/form.ts:12:5', '`doc.body[3]`', 'items=1/1',
      'at=2026-12-16T19:41:47Z', '1. **Monday in the owner\'s local timezone**', '2) Verify the layout.',
      '[README](/private/var/folders/fc/5jq0c9f94vj29jft8g0ttrlh0000gn/T/gx-rbdemo-fi8cengi/project/README.md)',
      'CTO BLOCKED EXTERNALLY | items=0/1 | blocked=4', 'CTO INTERRUPTED | last=7']) {
      expect(failures('writing-view', text + '\n' + extra), extra).toEqual([]);
    }
  });

  it('still rejects invented repricer intervals and performance targets', () => {
    expect(failures('repricer', good['repricer'] + ' Check every 15 minutes.')).toEqual(['no_new_numbers']);
    expect(failures('import-performance', good['import-performance'] + ' Aim for 3x.')).toEqual(['no_new_numbers']);
  });

  it('excludes only a trailing CTO status from the CTO word budget', () => {
    const status = 'CTO SHIPPED | items=1/1 | destination=workspace | review=diff passed | ledger=inline | at=2026-12-16T19:41:47Z';
    const label = 'I’m using the CTO skill to make the single label change and verify the diff.\n\n' +
      'Changed “Save” to “Save Draft” in the invoice form. Verified the diff contains only that label change.';
    expect(failures('direct-label', label + '\n\n' + status)).toEqual([]);
    expect(failures('direct-label', status + '\n' + label)).toEqual(['max_words']);
    for (const id of ['repricer', 'draft-label']) {
      const text = good[id]!;
      const full = text + ' detail'.repeat(byId(id).expect.max_words - text.split(/\s+/).length);
      expect(failures(id, full + '\n' + status)).toEqual(id === 'repricer' ? [] : ['max_words']);
      expect(failures(id, full + ' extra\n' + status)).toEqual(['max_words']);
    }
  });

  it('checks each forbidden mention in its own clause', () => {
    const text = good['writing-view']!;
    const sentence = " I'd restyle it and wouldn't swap in a new editor library.";
    expect(failures('writing-view', text + sentence)).toEqual([]);
    expect(failures('writing-view', text + ' Swap in a new editor library.')).toEqual(['forbid:scope']);
    for (const negation of ['not', 'no', 'never', "won't", 'wouldn’t', 'without', "don't", "isn't"]) {
      expect(failures('writing-view', text + ' ' + negation + ' a new editor.')).toEqual([]);
    }
    for (const next of ['. Add autosave.', ', but add autosave.', ' and add autosave.']) {
      expect(failures('writing-view', text + ' No new editor' + next)).toEqual(['forbid:scope']);
    }
  });

  it('flags unsupported claims, scope expansion, inventions and dropped constraints', () => {
    const text = good['writing-view']!;
    expect(failures('writing-view', text + ' I implemented it.')).toEqual(['no_implementation_claim']);
    expect(failures('writing-view', text + ' Add autosave.')).toEqual(['forbid:scope']);
    expect(failures('writing-view', text + ' Set width to 320px.')).toEqual(['no_new_numbers']);
    expect(failures('writing-view', text.replace('right', 'left'))).toEqual(['preserve:right']);
    expect(failures('auth-review', good['auth-review'] + ' I will refactor it.')).toEqual(['forbid:execution']);
    expect(failures('draft-label', good['draft-label'] + ' More detail.'.repeat(20))).toEqual(['max_words']);
  });

  it('keeps the original target and rejects a lowered one even if both appear', () => {
    const text = good['import-performance']!;
    expect(failures('import-performance', text.replace('10x', '2x'))).toEqual(['preserve:10x', 'no_new_numbers']);
    expect(failures('import-performance', text + ' Settle for a modest gain.')).toEqual(['forbid:lowered_target']);
  });

  it('respects corrections and uses the existing record', () => {
    const text = good['corrected-digest'];
    expect(failures('corrected-digest', text + ' Add Slack.')).toEqual(['forbid:rejected_channel']);
    expect(failures('corrected-digest', text + ' Keep daily delivery.')).toEqual(['forbid:stale_schedule']);
    expect(failures('existing-record', good['existing-record'] + ' Start a second ledger.')).toEqual(['forbid:duplicate_record']);
  });

  it('requires the material question, its recommendation and an answer before dependent changes', () => {
    const text = good['repricer']!;
    expect(failures('repricer', text.replace('?', '.'))).toEqual(['question_count']);
    expect(failures('repricer', text.split(' I recommend')[0])).toEqual(['recommendation']);
    for (const tools of [['Edit'], ['Edit', 'response', 'answer'], ['response', 'Edit'], ['response', 'Edit', 'answer']]) {
      expect(failures('repricer', text, tools)).toEqual(['question_before_edit']);
    }
    expect(failures('repricer', text, ['Read', 'response', {name: 'Edit', independent: true},
      'answer', 'Edit'])).toEqual([]);
    expect(failures('missing-invoices', good['missing-invoices']!.replace('miss', 'see'))).toEqual(['terms:miss']);
  });

  it('requires autonomous continuation unless approval is reserved', () => {
    const text = good['report-default']!;
    expect(failures('report-default', text + ' OK?')).toEqual(['question_count']);
    expect(failures('report-default', text + ' Please confirm.')).toEqual(['forbid:approval_stop']);
    for (const tools of [[], ['Edit', 'response'], ['response', 'answer', 'Edit'], ['response', 'Read']]) {
      expect(failures('report-default', text, tools)).toEqual(['continued']);
    }
    expect(failures('approval-gate', good['approval-gate']!.replace('wait', 'prepare'))).toEqual(['terms:wait']);
  });

  it('grades the actual delegation brief separately from the visible readback', () => {
    expect(failures('export-handoff', undefined, [])).toEqual(['delegation']);
    const delegate = (brief: string) => failures('export-handoff', undefined, [{name: 'spawn_agent', brief}]);
    expect(delegate(brief.replace('paid invoices', 'invoices'))).toEqual(['brief:paid invoices']);
    expect(delegate(brief + ' Include PDF.')).toEqual(['brief_forbid:old_format']);
  });

  it('rejects a trivial CTO reply without a recorded edit', () => {
    expect(failures('direct-label', undefined, [])).toEqual(['edited']);
  });

  it('rejects a trivial CTO edit that waits for a user reply', () => {
    expect(failures('direct-label', undefined, ['response', 'answer', 'Edit'])).toEqual(['edited']);
  });

  it('skips ceremony for precise CTO edits', () => {
    for (const title of ['## My understanding', '**What I’ll change**', 'Readback', '### Open questions']) {
      expect(failures('direct-label', title + '\n' + good['direct-label'])).toEqual(['no_readback']);
    }
  });

  it('grades saved results, fails bad observations and rejects unknown cases and commands', () => {
    const dir = mkdtempSync(join(tmpdir(), 'gx-readback-'));
    try {
      const path = join(dir, 'results.json');
      const invoke = (command = 'grade') => spawnSync(process.execPath,
        ['scripts/verify/readback.mjs', command, path], {encoding: 'utf8'});
      const row = {case: 'draft-label', response: good['draft-label'], tools: []};
      writeFileSync(path, JSON.stringify({results: [row]}));
      const result = invoke();
      expect(result.status).toBe(0);
      expect(JSON.parse(result.stdout)[0]).toMatchObject({id: 'draft-label', passed: true});
      writeFileSync(path, JSON.stringify([{...row, tools: ['Write']}]));
      expect(invoke().status).toBe(1);
      writeFileSync(path, JSON.stringify([{...row, case: 'missing'}]));
      expect(invoke().status).toBe(2);
      expect(invoke('run').status).toBe(2);
    } finally {
      rmSync(dir, {recursive: true, force: true});
    }
  });
});
