import {execFileSync} from 'node:child_process';
import {mkdtempSync, rmSync, symlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {describe, expect, it} from 'vitest';

describe('portable outcome comparison contracts',()=>{
 it('retains failure denominators, rejects leakage/identity drift and never equates trigger hits with outcomes',()=>{
  execFileSync(process.execPath,['--test','skills/skill-audit/scripts/outcome-eval.test.mjs'],{encoding:'utf8'});
 });

 it('runs the installed helper through a directory alias', () => {
   const project = mkdtempSync(join(tmpdir(), 'skill-audit-cli-'));
   const skill = join(project, 'installed-skill');
   try {
     symlinkSync(resolve('skills/skill-audit'), skill, 'junction');
     const output = execFileSync(process.execPath, [
       join(skill, 'scripts/outcome-eval.mjs'),
       join(skill, 'references/outcome-example.json'),
       '--dry-run',
     ], {cwd: project, encoding: 'utf8'});
     expect(JSON.parse(output)).toEqual({sessions: 4, limits: {sessions: 4, timeoutSeconds: 120}});
   } finally {
     rmSync(project, {recursive: true, force: true});
   }
 });
});
