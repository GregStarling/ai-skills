import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { auditTask, checkWork } from './candidate/delegate/scripts/local-learning.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
const sample = (metadata) => spawnSync(process.execPath, [join(root, 'candidate/delegate/scripts/audit-context.mjs')], { input: JSON.stringify(metadata), encoding:'utf8' });
const receipt = (input) => {
  const proc=sample(input);
  assert.equal(proc.status, 0, proc.stderr);
  const hook=JSON.parse(proc.stdout).hookSpecificOutput;
  assert.equal(hook.hookEventName,'UserPromptSubmit');
  return JSON.parse(hook.additionalContext.slice('Delegate assignment sample '.length));
};
const ids=['holleragain:50fe21e:release-info','ai-skills:1184cc1:docs-install'];
for (const id of ids) {
  assert.deepEqual(receipt({task_id:id}),{task_id:id,selected:false,percent:10});
}
const sampled=Array.from({length:200},(_,index)=>'control-'+index).find(auditTask);
assert(sampled);
assert.equal(receipt({task_id:sampled}).selected,true);
const review=(id, assignment, extra={})=>checkWork({task_id:id,assignment,risk:'low',...extra}).review_requirement;
assert.equal(review(sampled,'summarize_sources').role,'economy');
assert.equal(review(sampled,'specified_edit').role,'frontier');
assert.equal(review(ids[0],'summarize_sources',{independent_review:true}).role,'economy');
assert.equal(review(ids[1],'specified_edit',{independent_review:true}).role,'frontier');
assert.equal(review(ids[1],'implement_plan',{work_type:'approved_execution',origin_work_type:'hard_bug'}).role,'frontier');
assert.equal(review(ids[1],'implement_plan',{work_type:'approved_execution'}).role,'frontier');
assert.equal(review(ids[1],'implement_feature',{work_type:'routine_implementation',risk:'medium'}).role,'frontier');
assert.equal(sample({}).status,1);
assert.equal(sample({hook_event_name:'PostToolUse',session_id:'x',prompt:'hello'}).status,1);
const native={hook_event_name:'UserPromptSubmit',session_id:'session-abc',prompt:'private prompt',turn_id:'t1'};
assert.equal(receipt(native).task_id, 'session-abc:t1');
delete native.turn_id;
assert.deepEqual(receipt(native),receipt(native));
assert(!sample(native).stdout.includes('private prompt'));
assert.notEqual(receipt(native).task_id,receipt({...native,session_id:'second'}).task_id);
console.log('PASS two frozen real IDs and ordinary, sampled, required-independence, inherited-origin, missing-origin, medium-risk, malformed and native-hook controls.');

