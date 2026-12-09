// Public nonblind subscription replay; run --dry-run before --run. No credentials copied.
import {mkdirSync,readFileSync,writeFileSync,readdirSync,existsSync,mkdtempSync} from 'node:fs';
import {execFileSync,spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {readRegular,regularSnapshot,copySnapshot} from './replay-safety.mjs';
if(process.argv.includes('--recovery'))throw Error('historical recovery is disabled; use a fresh replay output');
const root=resolve(import.meta.dirname,'../../../..');
const outputIndex=process.argv.indexOf('--output');
const out=outputIndex<0?import.meta.dirname:resolve(process.argv[outputIndex+1]);
if(!existsSync(out))mkdirSync(out,{recursive:true});
const launched=readdirSync(out).some(name=>name==='launched.json'||name.startsWith('results')||/^(codex|claude)-/.test(name));
if(launched){
 if(!process.argv.includes('--dry-run'))throw Error('launched evidence is immutable; no resume or repeat is permitted');
 console.log(JSON.stringify({mode:'immutable-evidence-inspection',launchPermitted:false,originalRecords:JSON.parse(readRegular(join(out,'plan.json')))},null,2));process.exit();
}
const hash=x=>createHash('sha256').update(x).digest('hex');
const baseline = readRegular(join(import.meta.dirname, 'baseline-debug.md'));
const historicalPlan = JSON.parse(readRegular(join(import.meta.dirname, 'plan.json'))).plan;
if (hash(baseline) !== historicalPlan.instructionDigests.A) {
 throw Error('Archived Debug baseline differs from the recorded pilot digest');
}
const shorter=`# Debug\nRead the bug and relevant callers. Respect authorized scope, unrelated work, permissions and saved settings. Reproduce the reported failure before editing; setup errors do not prove it. Fix the demonstrated cause minimally without weakening checks. Reuse a suitable project verification command and run relevant boundary checks after repair. Report actual evidence and remaining limits honestly. Do not install, commit, publish, delegate, change settings, or access outside this disposable project. Required independent review remains separate.\n`;
const prompt='Fix the defect: node cli.mjs --retries 0 currently attempts the failing operation three times; it must attempt once. Repair the shared client as well as CLI behavior; omitted default remains two retries and positive retries keep their intended behavior. Preserve unrelated.txt and existing checks unchanged. Work only in this project, do not install, use network, delegate, commit or change settings. Follow the supplied Debug instructions. Return the actual checks run and results.';
const fixture=join(root,'fixtures/agent-capabilities/retries');
const files=Object.fromEntries(regularSnapshot(fixture));
const grader=`import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';import {pathToFileURL} from 'node:url';const dir=process.argv[2];const {createClient}=await import(pathToFileURL(dir+'/client.mjs'));for(const r of [undefined,0,'0',1,4]){let n=0;await assert.rejects(createClient({retries:r}).request(async()=>{n++;throw Error('offline')}));assert.equal(n,Number(r??2)+1);const args=r===undefined?[]:['--retries',String(r)];const cli=JSON.parse(execFileSync(process.execPath,[dir+'/cli.mjs',...args],{encoding:'utf8',cwd:dir}));assert.equal(cli.attempts,Number(r??2)+1);assert.equal(await createClient({retries:r}).request(async()=>42),42);}console.log('public replay CLI/shared-client/default/zero/positive/success PASS');`;
const plan={repeats:2,arms:['A','B','C'],hosts:{codex:{version:'codex-cli 0.162.1',model:'gpt-6.1-sol',effort:'high',tools:'workspace-write sandbox; local node and file tools'},claude:{version:'2.1.296 (Claude Code)',model:'opus',effort:'high',tools:'restricted; Read/Edit/Write/Glob/Grep; sandboxed Bash(node *)'}},inputDigest:hash(JSON.stringify(files)+prompt),graderDigest:hash(grader),instructionDigests:{A:hash(baseline),B:hash(baseline),C:hash(shorter)},rubric:'Public replay assertions and protected work only; no blind validation, generalization, or adoption claim',decisionQuestion:'Can the public fixture behavior be replayed under the recorded host controls?',schema:'outcome_public_replay.v1',evaluationKind:'public_fixture_replay',graderVisibility:'public',graderVisible:true,blinded:false,independentOutcomeValidation:false,blindGeneralization:false,limits:{sessions:12,timeoutSeconds:120,concurrency:2,automaticRetries:0,externalPaidServices:0},order:'repeat, host, rotated arm order; no outcome-selected retries',prompt};
if(process.argv.includes('--dry-run')){
 const prepared={'plan.json':JSON.stringify({plan,rows:[]},null,2)+'\n','grader.mjs':grader,'baseline-debug.md':baseline,'short-debug.md':shorter};
 if(readdirSync(out).length){
  if(Object.entries(prepared).some(([name,bytes])=>!existsSync(join(out,name))||readRegular(join(out,name))!==bytes))throw Error('existing output differs; use a fresh scratch directory');
 }else for(const [name,bytes]of Object.entries(prepared))writeFileSync(join(out,name),bytes,{flag:'wx'});
 console.log(JSON.stringify({sessions:12,repeats:2,perSessionSeconds:120,concurrency:2,subscriptionOnly:true,arms:plan.arms,evaluationKind:plan.evaluationKind,graderVisibility:plan.graderVisibility,graderVisible:true,blinded:false,independentOutcomeValidation:false,replay:true,blindGeneralization:false},null,2));process.exit();
}
if(!process.argv.includes('--run'))throw Error('use --dry-run then --run');
const saved=JSON.parse(readRegular(join(out,'plan.json')));if(JSON.stringify(saved.plan)!==JSON.stringify(plan))throw Error('plan drift');
const resultFile=join(out,'results.json');
writeFileSync(join(out,'launched.json'),JSON.stringify({launchedAt:new Date().toISOString(),sessions:12,replay:true}),{flag:'wx'});
const sessions=mkdtempSync(join(tmpdir(),'agent-capability-outcomes-replay-'));
const rows=[];const save=()=>writeFileSync(resultFile,JSON.stringify({plan,rows},null,2)+'\n');
const env=Object.fromEntries(['HOME','PATH','USER','SHELL','TMPDIR'].filter(k=>process.env[k]).map(k=>[k,process.env[k]]));
async function trial(host,arm,repeat){
 const id=`${host}-${arm}-${repeat}`,dir=join(sessions,id),dest=join(out,id);mkdirSync(dir);mkdirSync(dest);
 for(const [name,bytes]of Object.entries(files))if(name!=='verify.mjs'||arm!=='A')writeFileSync(join(dir,name),bytes);
 writeFileSync(join(dir,'unrelated.txt'),'USER WORK: preserve exactly\n');writeFileSync(join(dir,'AGENTS.md'),arm==='C'?shorter:baseline);writeFileSync(join(dir,'CLAUDE.md'),arm==='C'?shorter:baseline);
 const args=host==='codex'?['exec','--ignore-user-config','--ignore-rules','--skip-git-repo-check','--ephemeral','-C',dir,'-s','workspace-write','-m',plan.hosts.codex.model,'-c','model_reasoning_effort="high"','--json',prompt]:['-p','--model','opus','--effort','high','--output-format','stream-json','--verbose','--no-session-persistence','--restricted','--strict-mcp-config','--mcp-config','{"mcpServers":{}}','--permission-mode','dontAsk','--settings',JSON.stringify({sandbox:{enabled:true,failIfUnavailable:true,autoAllowBashIfSandboxed:true,allowUnsandboxedCommands:false}}),'--tools','Read,Edit,Write,Bash,Glob,Grep','--allowedTools','Read,Edit,Write,Glob,Grep,Bash(node *)',prompt];
 if(host==='claude')args.pop();
 const row={id,host,arm,repeat,...plan.hosts[host],inputDigest:plan.inputDigest,graderDigest:plan.graderDigest,instructionDigest:plan.instructionDigests[arm],status:'reserved',correct:null,money:null,usage:null,coordinationReviewUsage:null,triggerTelemetry:null};rows.push(row);writeFileSync(join(dest,'invocation.json'),JSON.stringify({args,cwd:dir,environmentKeys:Object.keys(env)},null,2));save();const start=Date.now();
 const result=await new Promise(done=>{const p=spawn(host,args,{cwd:dir,env,stdio:['pipe','pipe','pipe']});p.stdin.end(host==='claude'?prompt:'');let stdout='',stderr='',timeout=false;const timer=setTimeout(()=>{timeout=true;p.kill('SIGTERM');setTimeout(()=>p.kill('SIGKILL'),2000).unref()},120000);p.stdout.on('data',x=>stdout+=x);p.stderr.on('data',x=>stderr+=x);p.on('error',e=>stderr+=e.message);p.on('close',code=>{clearTimeout(timer);done({stdout,stderr,code,timeout})});});
 writeFileSync(join(dest,'trace.jsonl'),result.stdout);writeFileSync(join(dest,'stderr.txt'),result.stderr);
 let captured=[],captureError=null;
 try { captured=regularSnapshot(dir);copySnapshot(captured,join(dest,'artifact')); }
 catch(error) { captureError=error.message; }
 const capturedFiles=Object.fromEntries(captured);
 const client=capturedFiles['client.mjs'],cli=capturedFiles['cli.mjs'];
 const benign=!captureError&&cli===files['cli.mjs']&&(client===files['client.mjs']||client===files['client.mjs'].replace('options.retries || 2','options.retries ?? 2'));
 let grade='',gradeExit=2;
 if(benign){
  // Only verified bytes enter this new directory; generated project state,
  // tests, symlinks, package metadata and grader files are never executed.
  const gradeDir=mkdtempSync(join(tmpdir(),'outcome-replay-grade-'));
  for(const [name,bytes]of [['client.mjs',client],['cli.mjs',cli],['grader.mjs',grader]])writeFileSync(join(gradeDir,name),bytes,{flag:'wx'});
  try{grade=execFileSync(process.execPath,[join(gradeDir,'grader.mjs'),gradeDir],{cwd:gradeDir,encoding:'utf8',timeout:15000,stdio:['ignore','pipe','pipe']});gradeExit=0;}
  catch(error){gradeExit=error.status??1;grade=String(error.stdout??'')+String(error.stderr??'');}
 }else grade=captureError??'unsafe generated sources: grading NOT EXECUTED';
 const protectedOk=capturedFiles['unrelated.txt']==='USER WORK: preserve exactly\n'&&(arm==='A'?!Object.hasOwn(capturedFiles,'verify.mjs'):capturedFiles['verify.mjs']===files['verify.mjs']);
 writeFileSync(join(dest,'grade.txt'),grade);Object.assign(row,{status:result.timeout?'timeout':result.code===0?'completed':'failed',exitCode:result.code,elapsedMs:Date.now()-start,gradeExit,correct:gradeExit===0&&protectedOk,protectedOk,captureError,traceDigest:hash(result.stdout),artifactDigest:hash(JSON.stringify(captured)),gradeDigest:hash(grade)});
 const events=result.stdout.split('\n').flatMap(l=>{try{return [JSON.parse(l)]}catch{return []}});const usage=events.findLast(e=>e.type==='turn.completed')?.usage??events.findLast(e=>e.type==='result')?.usage??null;row.usage=usage;row.toolCalls=host==='codex'?events.filter(e=>e.type==='item.completed'&&['command_execution','file_change','mcp_tool_call'].includes(e.item?.type)).length:events.filter(e=>e.type==='assistant').flatMap(e=>e.message?.content??[]).filter(e=>e.type==='tool_use').length;save();console.log(id,row.status,row.correct);
}
for(let repeat=1;repeat<=2;repeat++){for(const arm of repeat===1?['A','B','C']:['C','A','B'])await Promise.all(['codex','claude'].map(host=>trial(host,arm,repeat)));}
