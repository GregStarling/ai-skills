import {execFileSync} from 'node:child_process';
import {describe,it} from 'vitest';

describe('portable outcome comparison contracts',()=>{
 it('retains failure denominators, rejects leakage/identity drift and never equates trigger hits with outcomes',()=>{
  execFileSync(process.execPath,['--test','skills/skill-audit/scripts/outcome-eval.test.mjs'],{encoding:'utf8'});
 });
});
