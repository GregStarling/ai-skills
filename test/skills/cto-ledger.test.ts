import {afterEach, describe, expect, it} from 'vitest';
import {mkdtempSync, rmSync, writeFileSync, mkdirSync, statSync, symlinkSync, cpSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {execFileSync, spawnSync} from 'node:child_process';

const script = (skill: string, name: string) => resolve('skills', skill, 'scripts', name);
const temporary: string[] = [];
afterEach(() => { for (const path of temporary.splice(0)) rmSync(path, {recursive: true, force: true}); });
function repo() {
 const cwd = mkdtempSync(join(tmpdir(), 'skill-scripts-')); temporary.push(cwd);
 const git = (...args: string[]) => execFileSync('git', ['-c', 'user.name=T', '-c', 'user.email=t@example.com', ...args], {cwd, encoding: 'utf8'});
 git('init', '-q', '-b', 'main'); writeFileSync(join(cwd, 'a.js'), 'export const a = 1;\n'); git('add', '-A'); git('commit', '-qm', 'first');
 return {cwd, git};
}
const node = (path: string, args: string[], cwd: string) => spawnSync(process.execPath, [path, ...args], {cwd, encoding: 'utf8'});

describe('cto ledger validator', () => {
 const ledger = (rows: string, criteria = '- [x] npm test passes — run npm test') => `# CTO Ledger\n\nDelivery destination and authorization: branch feature/json\n\n## Definition of Shipped\n${criteria}\n\n## Work Items\n| # | Item | Status | Evidence |\n|---|---|---|---|\n${rows}\n\n## Decisions\n- none\n`;
 const run = (text: string) => { const cwd = mkdtempSync(join(tmpdir(), 'skill-scripts-')); temporary.push(cwd); writeFileSync(join(cwd, 'ledger.md'), text); return node(script('cto', 'validate-ledger.mjs'), ['ledger.md'], cwd); };
 it('allows SHIPPED only when every item is done with evidence and every criterion is met', () => {
  const shipped = run(ledger('| 1 | flag | done | npm test 6 passed @ abc |\n| 2 | docs | done | README diff |'));
  expect(shipped.status, shipped.stderr).toBe(0);
  expect(shipped.stdout).toMatch(/CTO SHIPPED \| items=2\/2 \| destination=branch feature\/json \| review=<fill: role; result> \| ledger=ledger\.md \| at=\d{4}-/);
  expect(run(ledger('| 1 | flag | done | npm test |', '- [ ] docs updated')).stdout).toContain('CTO INTERRUPTED');
 });
 it('reports external blocks and interruptions, and rejects bad states and evidence-free done items', () => {
  expect(run(ledger('| 1 | flag | done | test |\n| 2 | publish | blocked-external | needs token |')).stdout).toContain('CTO BLOCKED EXTERNALLY | items=1/2 | blocked=2');
  expect(run(ledger('| 1 | flag | done | test |\n| 2 | docs | blocked-technical | |')).stdout).toContain('CTO INTERRUPTED | items=1/2 | last=1 | resume=2');
  const bad = run(ledger('| 1 | flag | parked | |\n| 2 | docs | done | - |'));
  expect(bad.status).toBe(1); expect(bad.stderr).toContain('"parked" is not one of'); expect(bad.stderr).toContain('2: done without evidence');
 });
 it('reads other column orders, backticked states and escaped pipes, and requires checkbox criteria', () => {
  const reordered = ledger('').replace('| # | Item | Status | Evidence |\n|---|---|---|---|\n', '| Status | # | Item | Evidence |\n|---|---|---|---|\n| `done` | A1 | parse a \\| b | test 3 passed |\n| todo | A2 | docs | |');
  expect(run(reordered).stdout).toContain('CTO INTERRUPTED | items=1/2 | last=A1 | resume=A2');
  const plain = run(ledger('| 1 | flag | done | test |', '- npm test passes'));
  expect(plain.status).toBe(1); expect(plain.stderr).toContain('has no "- [ ]" or "- [x]" criteria');
 });
});
