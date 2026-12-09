import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,symlinkSync,readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import {describe,it,expect} from 'vitest';

const script=resolve('docs/evidence/agent-capabilities/outcomes/run-pilot.mjs');
const helper=resolve('docs/evidence/agent-capabilities/outcomes/replay-safety.mjs');
const scratch=()=>mkdtempSync(join(tmpdir(),'outcome-replay-contract-'));

describe('offline outcome replay boundaries',()=>{
 it('refuses to read or copy symlinks and preserves legitimate nested files',()=>{
  const dir=scratch();
  mkdirSync(join(dir,'nested'));
  writeFileSync(join(dir,'nested','check.mjs'),'benign test');
  const target=join(scratch(),'private.txt');
  writeFileSync(target,'must never be copied');
  symlinkSync(target,join(dir,'link'));
  const code=`import {readRegular,regularSnapshot,copySnapshot} from ${JSON.stringify('file://'+helper)};import assert from 'node:assert/strict';assert.throws(()=>readRegular(${JSON.stringify(join(dir,'link'))}),/nonregular/);assert.throws(()=>regularSnapshot(${JSON.stringify(dir)}),/nonregular/);`;
  expect(spawnSync(process.execPath,['--input-type=module','-e',code]).status).toBe(0);
  const regular=join(dir,'nested'),copy=join(scratch(),'copied');
  const allowed=`import {regularSnapshot,copySnapshot} from ${JSON.stringify('file://'+helper)};copySnapshot(regularSnapshot(${JSON.stringify(regular)}),${JSON.stringify(copy)});`;
  expect(spawnSync(process.execPath,['--input-type=module','-e',allowed]).status).toBe(0);
  expect(readFileSync(join(copy,'check.mjs'),'utf8')).toBe('benign test');
  const fifo=join(scratch(),'pipe');
  expect(spawnSync('mkfifo',[fifo]).status).toBe(0);
  const nonregular=`import {readRegular} from ${JSON.stringify('file://'+helper)};import assert from 'node:assert/strict';assert.throws(()=>readRegular(${JSON.stringify(fifo)}),/nonregular/);`;
  expect(spawnSync(process.execPath,['--input-type=module','-e',nonregular],{timeout:1000}).status).toBe(0);
 });
 it('rejects every launched resume and historical recovery, including failed results',()=>{
  const out=scratch();
  const before='{"plan":{"frozen":true},"rows":[]}\n';
  writeFileSync(join(out,'plan.json'),before);
  writeFileSync(join(out,'results.json'),'{"rows":[{"status":"failed"}]}');
  const files=readdirSync(out);
  const dry=spawnSync(process.execPath,[script,'--output',out,'--dry-run'],{encoding:'utf8'});
  expect(dry.status).toBe(0);
  expect(JSON.parse(dry.stdout).originalRecords.plan.frozen).toBe(true);
  expect(JSON.parse(dry.stdout).launchPermitted).toBe(false);
  expect(readFileSync(join(out,'plan.json'),'utf8')).toBe(before);
  expect(readdirSync(out)).toEqual(files);
  for(const flags of [['--run'],['--run','--recovery']]){
   const result=spawnSync(process.execPath,[script,'--output',out,...flags],{encoding:'utf8'});
   expect(result.status).not.toBe(0);
   expect(result.stderr).toMatch(/immutable|recovery is disabled/);
   expect(readdirSync(out)).toEqual(files);
  }
 });
 it('writes actual dry-run metadata as public nonblind replay without independent validation',()=>{
  const out=scratch();
  const result=spawnSync(process.execPath,[script,'--output',out,'--dry-run'],{encoding:'utf8'});
  expect(result.status).toBe(0);
  const {plan}=JSON.parse(readFileSync(join(out,'plan.json'),'utf8'));
  const output=JSON.parse(result.stdout);
  expect(plan.schema).toBe('outcome_public_replay.v1');
  for(const value of [plan,output]){
   expect(value.graderVisible).toBe(true);
   expect(value.graderVisibility).toBe('public');
   expect(value.blinded).toBe(false);
   expect(value.independentOutcomeValidation).toBe(false);
   expect(value.blindGeneralization).toBe(false);
  }
  expect(plan.rubric).not.toMatch(/heldout/i);
  expect(readFileSync(join(out,'grader.mjs'),'utf8')).toContain('public replay CLI');
  expect(readdirSync(out)).not.toContain('launched.json');
  const blindValidator=spawnSync(process.execPath,['skills/skill-audit/scripts/outcome-eval.mjs',join(out,'plan.json'),'--dry-run'],{encoding:'utf8'});
  expect(blindValidator.status).toBe(2);
  expect(blindValidator.stderr).toContain('heldout grader must be inaccessible');
 });
 it('protects completed historical finalization from any write',()=>{
  const result=spawnSync(process.execPath,['docs/evidence/agent-capabilities/outcomes/finalize.mjs'],{encoding:'utf8'});
  expect(result.status).not.toBe(0);
  expect(result.stderr).toContain('historical finalization already completed');
 });
});
