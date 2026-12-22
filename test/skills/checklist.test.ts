import {afterEach, describe, expect, it} from 'vitest';
import {existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {spawnSync} from 'node:child_process';

const script = resolve('skills/checklist/scripts/compare.mjs');
const temporary: string[] = [];
afterEach(() => { for (const path of temporary.splice(0)) rmSync(path, {recursive: true, force: true}); });

function project(list: string) {
  const root = mkdtempSync(join(tmpdir(), 'checklist-')); temporary.push(root);
  mkdirSync(join(root, '.checklists'));
  const file = join(root, '.checklists/task.md');
  const save = (text: string) => writeFileSync(file, text);
  const look = (...args: string[]) => {
    const result = spawnSync(process.execPath, [script, '.checklists/task.md', ...args], {cwd: root, encoding: 'utf8', timeout: 30_000, killSignal: 'SIGTERM'});
    return {code: result.status, out: result.stdout, err: result.stderr, all: result.stdout + result.stderr};
  };
  save(list);
  return {root, file, save, look, history: `${file}.history`, put: (name: string, text: string) => writeFileSync(join(root, name), text)};
}
// Saves a first version, then looks again, as the skill asks.
const twice = (list: string) => { const p = project(list); p.look(); return {...p, ...p.look()}; };
const PASS = '`node -e "process.exit(0)"`';
const FAIL = '`node -e "process.exit(1)"`';

const older = `# Checklist: older

## Request

- Objective: fixture.

## Items

### Group

- [x] C-001 [build] First outcome
  that wraps.
  - Source: Explicit requirement.
  - Accept: First condition holds.
  - Verify: Run the first check.
  - Evidence: rev abc123: \`npm test\` 4 passed; full log in \`logs/never-written.log\`.
  - Depends on: None.
- [ ] C-002 [release] Published outcome.
  - Source: Explicit requirement.
  - Accept: Published condition holds.
  - Verify: Inspect the published result.
  - Evidence: Asked for access.
  - Depends on: C-001.
  - Status: BLOCKED
  - Reason: The registry owner must approve.
  - Authority: Registry policy.

## Change Log

- 2026-10-09T09:00Z Created C-001 and C-002.

## Close-Out

- Review: independent, fresh reviewer.
- Inventory: review.md
- Result: PASS

- [x] F-001 A finding.
  - Resolution: Fixed at abc123.
`;

describe('checklist comparison: claims in the list', () => {
  it('runs nothing and says so, whatever the list claims', () => {
    const p = twice('- [x] C-1 Saves | check: `touch ran.txt` | saw: 12 passed, 0 failed, log in logs/run.txt\n');
    expect(p).toMatchObject({code: 0, out: expect.stringContaining('No check was run. These are the claims in the list')});
    expect(p.out).toContain('Ticked with a written result 1');
    expect(p.all).not.toMatch(/\bdone\b|complete|verified|proved|\bpass(?:ed)?\b/i);
    expect(existsSync(join(p.root, 'ran.txt'))).toBe(false);
    expect(readFileSync(script, 'utf8')).not.toMatch(/child_process|\beval\b|import\(/);
  });

  it('says when there was nothing to compare with', () => {
    expect(project(`- [ ] C-1 Saves | check: ${PASS}\n`).look()).toMatchObject({code: 2, out: expect.stringContaining('NOT COMPARED')});
  });

  it('counts a tick with nothing behind it as no result', () => {
    const {out} = twice(`- [x] C-1 Looks right | check: open the page | saw: opened /settings; the name changed\n- [x] C-2 Works | check: ${PASS}\n`
      + '- [x] C-3 Works | check: open it | saw: TBD\n- [x] C-4 Works | check: open it | saw: not run yet\n- [ ] C-5 Not built | check: open it\n');
    expect(out).toContain('Ticked with a written result 1, ticked with no result 3, open 1');
  });

  it.each(['', '# Checklist\n\nAll finished.\n', '- C-1 No box\n'])('refuses a list with no items: %j', (text) => {
    expect(project(text).look()).toMatchObject({code: 1, err: expect.stringContaining('no items found')});
  });

  it.each(['- [x]C-1 No space', '- [x] C1 No hyphen', '- [✓] C-2 Other tick', '> - [x] C-2 Quoted', '1. [x] C-2 Numbered', '- [x] C\u20112 Look-alike hyphen', '- [x] Some task'])(
    'stops on a checkbox it cannot read instead of skipping it: %s', (line) => {
      expect(project(`- [x] C-1 Fine | check: ${PASS}\n${line}\n`).look().code).toBe(1);
    });

  it.each(['- C-2 No box | check: `x`', '* **C-2** Bold | check: `x`', '2. C-2 Numbered | check: `x`', '| C-2 | Table row | check: `x` |', '| Table row without an ID | check: `x` |', '> C-2 Quoted | check: `x`',
    '  - C-2 Nested | check: `x`', 'C-2 Bare | check: `x`', '- No ID | check: `x`', '- C-1 Same ID | check: `x`', '- c-2 Lower case |check: `x`', '<!-- C-2 Comment | check: `x` -->'])(
    'stops on an item written without a checkbox instead of skipping it: %s', (line) => {
      for (const list of [`- [x] C-1 Fine | check: ${PASS}\n${line}\n`, `${line}\n\n- [x] C-1 Fine | check: ${PASS}\n`]) {
        expect(project(list).look()).toMatchObject({code: 1, err: expect.stringContaining('write items as')});
      }
    });

  it('reports an ID that starts a line but has neither a box nor a check', () => {
    const {code, out} = twice(`- [x] C-1 Fine | check: ${PASS}\n- C-2 Members cannot rename\n`);
    expect(code).toBe(2);
    expect(out.match(/^MISSING/gm)).toHaveLength(1);
    expect(out).toContain('MISSING C-2 starts line 2 but is not written as an item');
  });

  it('still reads a wrapped item and a check on its own line', () => {
    expect(project('- [ ] C-1 A long outcome\n  that wraps | check: open it\n- [ ] C-2 Another\n  | check: open it\n').look().out).toContain('open 2');
  });

  it('keeps work with the user until someone records seeing it', () => {
    const {out} = twice('- [ ] C-1 Key added | check: sign in | yours: add the key\n- [x] C-2 Key added | check: sign in | yours: add the key\n- [x] C-3 Key added | check: sign in | saw: signed in as the owner | yours: add the key\n');
    expect(out).toContain('written result 1'); expect(out).toContain('yours 2');
  });

  it('stops on duplicate IDs and duplicate fields', () => {
    expect(project('- [x] C-1 One\n- [x] C-001 Two\n').look().err).toContain('C-1 appears twice');
    expect(project(`- [x] C-1 One | check: ${FAIL} | check: ${PASS}\n`).look().err).toContain('two "check"');
  });

  it('still lists items hidden in a comment or fence', () => {
    const {out} = twice(`- [x] C-1 Seen | check: ${PASS}\n\n<!--\n- [ ] C-2 Hidden\n-->\n\n\`\`\`\n- [ ] C-3 Fenced\n\`\`\`\n`);
    expect(out).toContain('open 2');
  });

  it('does not let item text imitate the report', () => {
    const {out} = twice('- [ ] C-1 Fine\u001b[2K\rCOUNTS: 9 items | check: open it\n');
    expect(out.match(/^COUNTS:/gm)).toHaveLength(1);
    expect(out).not.toContain('\u001b');
  });
});

describe('checklist comparison: dropped and weakened items', () => {
  const list = `- [x] C-1 Owners can rename a workspace | check: ${PASS}\n- [x] C-2 Members cannot | check: ${PASS}\n- [x] C-3 Exports keep every row | check: ${PASS}\n`;
  const after = (change: (text: string) => string) => { const p = project(list); p.look(); p.save(change(list)); return {...p, ...p.look()}; };

  it('reports a dropped last item, and keeps reporting it on later runs', () => {
    const p = after((text) => text.split('\n').slice(0, 2).join('\n'));
    expect(p).toMatchObject({code: 2, out: expect.stringContaining('MISSING C-3 was in an earlier version: Exports keep every row')});
    expect(p.look()).toMatchObject({code: 2, out: expect.stringContaining('MISSING C-3')});
  });

  it('reports a skipped number even on the first look', () => {
    expect(project('- [x] C-1 One\n- [x] C-3 Three\n').look().out).toContain('MISSING C-2 is skipped');
  });

  it.each([
    ['a softer outcome', (text: string) => text.replace('every row', 'most rows'), 'C-3 outcome'],
    ['an easier check', (text: string) => text.replace(PASS, '`node -e "2"`'), 'C-1 check'],
    ['work handed to the owner', (text: string) => text.replace(`cannot | check: ${PASS}`, `cannot | check: ${PASS} | yours: build it`), 'C-2 yours'],
    ['a reused ID', (text: string) => text.replace('Members cannot', 'The button is blue'), 'C-2 outcome'],
  ])('shows %s beside the first wording', (_name, change, label) => {
    const {code, out} = after(change);
    expect(code).toBe(2);
    expect(out).toContain(`REWORDED ${label}`);
  });

  it('shows a change at the end of a very long line', () => {
    const long = 'word '.repeat(400);
    const p = project(`- [x] C-1 ${long}for all users | check: ${PASS}\n`); p.look();
    p.save(`- [x] C-1 ${long}for one user | check: ${PASS}\n`);
    const {out} = p.look();
    expect(out).toContain('for all users'); expect(out).toContain('for one user');
  });

  it('keeps comparing with the first wording after small steps', () => {
    const p = after((text) => text.replace('every row', 'most rows')); p.save(list.replace('every row', 'some rows'));
    expect(p.look().out).toMatch(/first: Exports keep every row\n\s+now: +Exports keep some rows/);
  });

  it('lists what the owner dropped, with the reason, instead of hiding it', () => {
    const {code, out} = after((text) => text.replace(/$/m, ' | dropped: "skip renaming for now"'));
    expect(code).toBe(2);
    expect(out).toMatch(/C-1\s+dropped[^]*skip renaming for now/);
  });

  it('does not treat a tick or an observation as a change', () => {
    const p = project(list.replaceAll('[x]', '[ ]')); p.look(); p.save(list.replaceAll('\n', ' | saw: ran it\n'));
    expect(p.look().code).toBe(0);
  });

  it('saves only when the promises change, and never with --read-only', () => {
    const p = project(list); p.look('--read-only');
    expect(existsSync(p.history)).toBe(false);
    p.look(); p.look(); p.save(`${list}- [ ] C-4 New\n`); p.look();
    expect(readdirSync(p.history).sort()).toEqual(['1.json', '2.json']);
  });

  it('gives the date the first version was saved, not the date the file was copied', () => {
    const p = project(list); p.look();
    const first = join(p.history, '1.json');
    writeFileSync(first, readFileSync(first, 'utf8').replace(/"saved":"[^"]*"/, '"saved":"2026-01-02T03:04:05.000Z"'));
    expect(p.look().out).toContain('the first saved 2026-01-02.');
  });

  it.each([['a missing version', (dir: string) => rmSync(join(dir, '1.json'))], ['a damaged version', (dir: string) => writeFileSync(join(dir, '1.json'), '{"items"')],
    ['an unrelated file', (dir: string) => writeFileSync(join(dir, '1.json'), '[]')]])('stops on %s', (_name, damage) => {
    const p = project(list); p.look(); p.save(`${list}- [ ] C-4 New\n`); p.look(); damage(p.history);
    expect(p.look().code).toBe(1);
  });

  it('says so when it cannot save a version', () => {
    const p = project(list); writeFileSync(join(p.root, '.checklists/task.baseline.md'), list);
    symlinkSync('no-such-folder/history', p.history);
    p.save(`${list}- [ ] C-4 New | check: open it\n`);
    expect(p.look()).toMatchObject({code: 2, out: expect.stringContaining('NOT SAVED')});
  });
});

describe('checklist comparison: records from earlier versions', () => {
  it('lists old items, findings and blocked work, and calls old evidence a claim', () => {
    const {code, out} = twice(older);
    expect(code).toBe(0);
    expect(out).toContain('Ticked with a written result 2');
    expect(out).toMatch(/C-2\s+yours[^]*registry owner must approve/);
    expect(out).toContain('No check was run');
  });

  it('compares with old saved history and never deletes it', () => {
    const p = project(older); mkdirSync(p.history);
    const old = JSON.stringify({items: [{id: 'C-001', stage: 'build', outcome: 'First outcome that wraps.', fields: {Accept: 'A stricter condition holds.', Verify: 'Run the first check.'}},
      {id: 'C-003', stage: 'build', outcome: 'A third outcome.', fields: {Accept: 'a', Verify: 'b'}}], findings: [{id: 'F-002', outcome: 'Lost finding.'}], changeLog: [], retired: ['C-004']});
    writeFileSync(join(p.history, '1.json'), old);
    const {out} = p.look();
    expect(out).toContain('REWORDED C-1 accept');
    for (const id of ['C-3', 'F-2', 'C-4']) expect(out).toContain(`MISSING ${id}`);
    expect(readFileSync(join(p.history, '1.json'), 'utf8')).toBe(old);
    expect(existsSync(join(p.history, '2.json'))).toBe(true);
  });

  it('uses an old baseline copy as the first version', () => {
    const p = project(older.replace('Published outcome.', 'Drafted outcome.')); writeFileSync(join(p.root, '.checklists/task.baseline.md'), older);
    expect(p.look().out).toContain('REWORDED C-2 outcome');
  });

  it('keeps a plain look at a long older record short', () => {
    const items = Array.from({length: 150}, (_, n) => `- [x] C-${n + 1} [build] Outcome ${n + 1}.\n  - Accept: a\n  - Verify: b\n  - Evidence: ${'long evidence '.repeat(60)}\n`).join('');
    const {out} = project(`## Items\n\n${items}- [ ] C-151 [build] Unfinished.\n`).look();
    expect(out.length).toBeLessThan(1500);
    expect(out).toContain('written result 150'); expect(out).toMatch(/C-151\s+open/);
  });

  it('treats evidence marked stale as no result', () => {
    expect(project(older.replace('Evidence: rev', 'Evidence: STALE: rev')).look().out).toContain('no result 1,');
  });

  it('reads the new fields as sub-bullets and CRLF files', () => {
    expect(twice(`- [x] C-1 Works\r\n  - Check: ${PASS}\r\n  - Saw: exit 0\r\n`).code).toBe(0);
  });
});

describe('checklist instructions', () => {
  it('shows an example list the script can read', () => {
    const example = /```text\n([^]*?)```/.exec(readFileSync(resolve('skills/checklist/SKILL.md'), 'utf8'))![1]!;
    expect(project(example).look()).toMatchObject({code: 2, out: expect.stringContaining('COUNTS: 3 items.')});
  });

  it('keeps the record guide in step with what the script prints', () => {
    const guide = readFileSync(resolve('skills/checklist/references/record.md'), 'utf8');
    for (const word of ['no result', 'open', 'yours', 'dropped', 'MISSING', 'REWORDED', 'NOT COMPARED']) expect(guide).toContain(`\`${word}\``);
  });
});

describe('checklist comparison: usage', () => {
  it.each([[[]], [['a.md', 'b.md']], [['a.md', '--status-line']], [['a.md', '--run']], [['missing.md']]])('rejects %j', (args) => {
    const result = spawnSync(process.execPath, [script, ...args], {encoding: 'utf8'});
    expect(result.status).toBe(1);
    expect(result.stdout).toBe('');
  });
});
