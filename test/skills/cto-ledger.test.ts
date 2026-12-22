import {describe, expect, it} from 'vitest';
import {readdirSync, readFileSync} from 'node:fs';
import {resolve} from 'node:path';

const folder = resolve('skills/cto');
const skill = readFileSync(resolve(folder, 'SKILL.md'), 'utf8').replace(/\s+/g, ' ');

// The headings and states that earlier versions wrote. Projects still hold these files.
const oldLedger = `# CTO Ledger
Delivery destination and authorization: local branch only; do not publish

## Definition of Shipped
- [ ] Orders export
## Work Items
| # | Item / original requirement | Depends on | Verify with | Status | Evidence |
|---|---|---|---|---|---|
| 1 | Export | - | npm test | done | 6 passed |
| 2 | Undo | 1 | npm test | doing | |
## Decisions
## Attempts and Escalations
## External Blockers
## Verification and Checkpoints
## Resume Here
`;

describe('cto', () => {
  it('tells the agent how to resume from a ledger an earlier version wrote', () => {
    const resume = /To resume from an old `\.cto\/ledger\.md`.*?Keep the file\./.exec(skill)?.[0] ?? '';
    expect(resume).toContain('follow any checklist it points to');
    const headings = [...oldLedger.matchAll(/^## (.+)$/gm)].map(match => match[1]!.toLowerCase());
    for (const named of ['Resume Here', 'decisions', 'attempts', 'blockers']) {
      expect(resume).toContain(named);
      expect(headings.some(heading => heading.includes(named.toLowerCase())), named).toBe(true);
    }
    // Every row can be done while a criterion is unmet or publishing is off limits.
    expect(resume).toContain('destination and authorization');
    expect(oldLedger).toMatch(/^Delivery destination and authorization: \S/m);
    expect(resume).toContain('unchecked criteria');
    expect(oldLedger).toMatch(/^- \[ \] /m);
    const state = /rows not marked `(\w+)`/.exec(resume)?.[1];
    const rows = oldLedger.split('\n').filter(line => /^\| \d/.test(line));
    expect(rows.filter(row => !row.includes(`| ${state} |`))).toEqual([expect.stringContaining('Undo')]);
  });

  it('leaves prices, unpicked options and readings that change the result to the user', () => {
    const decisions = /\*\*The user's decisions\*\*.*?depends on it\./.exec(skill)?.[0] ?? '';
    for (const theirs of ['prices', 'thresholds', 'options they named without picking', 'readings of the request that give different results', 'Never choose these yourself']) {
      expect(decisions).toContain(theirs);
    }
  });

  it('leaves the work open when a reviewer the user required is unavailable, as Checklist does', () => {
    const rule = 'An independent review the user required stays open.';
    // Self-review with disclosure is the fallback only when the user did not require one.
    expect(skill).toContain(`Without a fresh agent, do 1 and 2 yourself and say so under \`Not proven\`. ${rule}`);
    expect(readFileSync(resolve('skills/checklist/SKILL.md'), 'utf8').replace(/\s+/g, ' ')).toContain(rule);
  });

  it('ships instructions only, with no ledger script or status line left to call', () => {
    expect(readdirSync(folder, {recursive: true}).map(String).sort()).toEqual(['README.md', 'SKILL.md', 'agents', 'agents/openai.yaml']);
    expect(skill).not.toMatch(/validate-|CTO (SHIPPED|BLOCKED|INTERRUPTED)/);
    expect(skill).toContain('- `You need to do: <X, or nothing>` - `Not proven: <what, or nothing>`');
  });
});
