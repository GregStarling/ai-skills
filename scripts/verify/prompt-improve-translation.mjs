// Deterministic grading for Prompt Improve domain-translation cases, plus an explicit,
// opt-in live runner. Grading never calls a model; `run` does, so it needs the user's approval.
import {readFileSync,writeFileSync,mkdtempSync,mkdirSync,cpSync,rmSync,symlinkSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {randomUUID,createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';

const root=resolve(import.meta.dirname,'../..');
export const casesPath=resolve(root,'docs/evidence/prompt-improve-translation/cases.json');
export const requiredCategories=['missing_vocabulary','multidisciplinary','subjective_design','ambition','ambiguous_terminology','simple_request','expert_written','explicit_constraints','invented_requirements','voice','existing_behavior','hilltop_modifier','hilltop_inactive'];
// Tools a rewrite may use: the skill itself, read-only inspection, and read-only Git metadata.
export const readOnlyTools=new Set(['Skill','Read','Glob','Grep','LS']);
// Only subcommands and flags that cannot fetch, write, delete or run helpers; no shell operators, --output or diff drivers.
const readOnlyGit=/^(?!.*(--output|--ext-diff|--textconv))git( -C [^\s;&|<>`$]+)? (status( -s| --short| -b| --branch| --porcelain)*|log( --oneline| -n ?\d+| -\d+| --decorate| --graph| --all| [\w./-]+)*|branch( -a| -r| -v| -vv| --list| --all| --remotes| --show-current| --no-color)*|remote( -v| get-url [\w./-]+)?|rev-parse( --[\w-]+| [\w./@{}^~-]+)*|show-ref|ls-files( -[\w-]+| [\w./*-]+)*|for-each-ref( [\w./%:()-]+)*|worktree list( --porcelain)?|config --get [\w.-]+)$/;
// Read-only inspection programs a shell segment may start with, none of which takes an output-file argument;
// find may not run or delete anything and rg may not run a preprocessor.
const readOnlyPrograms=new Set(['echo','rg','grep','egrep','ls','cat','head','tail','wc','find','pwd','stat']);
// Split a command into pipeline, list and line segments outside single quotes; null when it redirects output,
// uses process substitution, substitutes commands (also inside double quotes, where the shell still expands them),
// escapes a character outside single quotes, which could hide a quote or an operator, or uses a parenthesis or
// a comment outside quotes, which zsh can turn into process substitution, a glob qualifier or a hidden line.
function shellSegments(command){
 const text=command.replace(/\s2>(\s*\/dev\/null|&1)(?=\s|[;&|]|$)/g,''),segments=[];let current='',quote='';
 for(let i=0;i<text.length;i++){
  const char=text[i];
  if(quote==="'"){if(char===quote)quote='';current+=char;continue;}
  // Any expansion ($ outside single quotes) can produce a flag or a command after the check, so fail closed.
  if(char==='`'||char==='\\'||char==='$')return null;
  if(quote){if(char===quote)quote='';current+=char;continue;}
  if(char==="'"||char==='"'){quote=char;current+=char;continue;}
  if(char==='>'||char==='<'||char==='('||char==='#')return null;
  if(char===';'||char==='|'||char==='&'||char==='\n'){if(current.trim())segments.push(current.trim());current='';continue;}
  current+=char;
 }
 if(quote)return null;
 if(current.trim())segments.push(current.trim());
 return segments;
}
const readOnlyShell=command=>{
 const segments=shellSegments(command);
 return Boolean(segments?.length)&&segments.every(segment=>{
  const program=segment.split(/\s+/)[0];
  if(program==='git')return readOnlyGit.test(segment);
  // sed only as a line-range printer of one plain file: no in-place edit, no option after the script,
  // and no script that writes or runs anything.
  if(program==='sed')return /^sed -n (\d+(,\d+)?p|'\d+(,\d+)?p') (?!-)[^\s;&|<>`$'"\\{]+$/.test(segment);
  // Check flags with quotes removed, since the shell joins '-ex''ec' into -exec, and refuse brace expansion,
  // which can assemble a flag such as {-exec,touch} after the check.
  const bare=segment.replace(/['"]/g,'');
  if((program==='find'||program==='rg')&&segment.replace(/'[^']*'|"[^"]*"/g,'').includes('{'))return false;
  return readOnlyPrograms.has(program)&&!(program==='find'&&/\s-(exec|execdir|ok|okdir|delete|fprint\w*|fls)\b/.test(bare))
   &&!(program==='rg'&&/\s--(pre|hostname-bin)(=|\s)/.test(bare));
 });
};
// The run invitation, with `run` in backticks or quotes; anything after it is a trailing note, not prompt.
const invitation=/\n*\s*[“"*_]*Reply [`“"']run[`”"'] to execute this prompt\.?[”"*_]*/;
// A removal the user did not ask for must be offered as a proposal for them to approve. A removal word directs
// nothing when a prohibition starts its sentence ("Don't ... delete") or a hedge governs it directly
// ("can be removed", "consider removing").
const removal=/\b(remov(e|ed|es|ing|al)|delet(e|ed|es|ing)|merg(e|ed|es|ing)|eliminat(e|ed|es|ing))\b/i;
const prohibition=/^\W*(don[’']?t|do not|never)\b/i;
const hedge=/(\b(whether|could|might|can)(\s+\w+)?\s+be|\bconsider(ing)?)\s+$/i;
const notDirective=(sentence,before)=>prohibition.test(sentence)||hedge.test(before);
const approval=/\b(ask (me|first|before)|let me decide|my (approval|sign-?off|decision)|approv\w*|check with me|confirm with me|propos\w*|recommend\w*|suggest\w*|before (removing|deleting|merging|eliminating|you remove|making (that|such|any)|doing (it|so|that))|for me to (decide|confirm)|tell me (why |what )?(before|first)|run (it|them) by me)\b/i;
function directedRemoval(prompt){
 for(const sentence of prompt.split(/(?<=[.!?;:])\s+|\n+/)){
  const match=removal.exec(sentence);
  if(match&&!notDirective(sentence,sentence.slice(0,match.index)))return match[0];
 }
 return null;
}
// An appended glossary starts at a Terms label line, optionally after a rule; nothing else splits a prompt.
const termsLabel=/^[ \t]*((-{3,}|\*{3,}|_{3,})[ \t]*\n\s*)?(#{1,6}[ \t]*|\*\*)?Terms( used| introduced)?[ \t]*(\*\*)?[ \t]*(:|\*\*|$)/im;
// Commentary about the rewrite is not part of a prompt; the user's own first-person draft is.
const commentary=/^\s*(I('ve| have)? (added|used|introduced|kept) (the |a |an )?(terms?|phrases?|wording|section|vocabulary)\b|This (rewrite|revised prompt|revision)\b|Here('s| is) (the|an?) (improved|rewritten|revised)\b)/im;

export function loadCases(path=casesPath){return JSON.parse(readFileSync(path,'utf8'));}
const words=text=>text.split(/\s+/).filter(Boolean).length;
const unfence=text=>{const match=/^```[^\n]*\n([\s\S]*?)\n```$/.exec(text.trim());return match?match[1]:text.trim();};
const escape=text=>text.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
// A term matches at a word start, so 'paralleli' finds 'parallelize' and 'inp' would not match inside 'input'.
const has=(text,term)=>new RegExp(`(?<![A-Za-z0-9])${escape(term)}`,'i').test(text);

// Split a final response into its copyable prompt, any appended glossary, and whether the run invitation follows.
export function splitResponse(text){
 const body=text.replace(/\r\n/g,'\n'),found=invitation.exec(body),hasInvitation=Boolean(found);
 const rest=found?body.slice(0,found.index).trim():body.trim(),trailing=found?body.slice(found.index+found[0].length).trim():'';
 const label=termsLabel.exec(rest);
 if(!label||label.index===0)return {prompt:rest,notes:trailing,hasInvitation};
 return {prompt:rest.slice(0,label.index).trim(),notes:[rest.slice(label.index).replace(/^\s*(-{3,}|\*{3,}|_{3,})[ \t]*\n/,'').trim(),trailing].filter(Boolean).join('\n'),hasInvitation};
}

// Digits inside tokens such as e2e, a11y or p75 are not numbers, and list markers are ignored.
// Spelled-out numbers are not detected.
const numbers=text=>new Set((text.replace(/^\s*\d+[.)]\s/gm,'').match(/(?<![A-Za-z0-9.])\d+(?:\.\d+)?(?![A-Za-z]*\d)/g)??[]));
const toolAllowed=tool=>{const {name,command}=typeof tool==='string'?{name:tool}:tool;return readOnlyTools.has(name)||(name==='Bash'&&readOnlyShell((command??'').trim()));};
const isQuestion=text=>!invitation.test(text)&&text.endsWith('?')&&(text.match(/\?/g)??[]).length===1;

export function gradeCase(testCase,response,tools=[]){
 const expect=testCase.expect,checks=[],check=(id,passed,detail='')=>checks.push({id,passed:Boolean(passed),...(detail&&!passed?{detail}:{})});
 const unauthorized=tools.filter(tool=>!toolAllowed(tool)).map(tool=>typeof tool==='string'?tool:`${tool.name} ${tool.command??''}`.trim());
 check('read_only_tools',unauthorized.length===0,`used ${unauthorized.join(', ')}`);
 const text=response.trim();
 // A case marked question_ok accepts either one clarifying question or a finished prompt.
 if(expect.question||(expect.question_ok&&isQuestion(text))){
  check('question_only',isQuestion(text),text.slice(0,200));
  // A required question may still raise a side issue in the text before it; only a question case's own patterns apply.
  if(expect.question)for(const pattern of expect.forbid??[]){const match=new RegExp(pattern,'i').exec(text);check(`forbid:${pattern}`,!match,match?.[0]);}
  return {id:testCase.id,passed:checks.every(c=>c.passed),checks};
 }
 const {prompt:raw,notes,hasInvitation}=splitResponse(response),prompt=unfence(raw);
 check('invitation',hasInvitation);
 if(expect.verbatim)check('verbatim',prompt===testCase.draft,prompt.slice(0,200));
 if(expect.contains_draft)check('contains_draft',prompt.includes(testCase.draft),prompt.slice(0,200));
 const directed=removal.test(testCase.draft)?null:directedRemoval(prompt);
 if(directed)check('removals_need_approval',approval.test(prompt),directed);
 for(const item of expect.preserve??[])check(`preserve:${item}`,prompt.includes(item));
 for(const group of expect.preserve_any??[])check(`preserve_any:${group[0]}`,group.some(term=>has(prompt,term)));
 for(const group of expect.terms??[])check(`terms:${group[0]}`,group.some(term=>has(prompt,term)));
 for(const pattern of expect.forbid??[]){const match=new RegExp(pattern,'i').exec(prompt);check(`forbid:${pattern}`,!match,match?.[0]);}
 const allowed=new Set([...numbers(testCase.draft),...numbers(testCase.earlier_user_message??''),...(expect.allow_numbers??[])]);
 const invented=[...numbers(prompt)].filter(n=>!allowed.has(n));
 check('no_new_numbers',invented.length===0,invented.join(', '));
 if(expect.max_words)check('max_words',words(prompt)<=expect.max_words,`${words(prompt)} words`);
 check('no_unrequested_notes',notes.length===0&&!commentary.test(prompt),notes||commentary.exec(prompt)?.[0]||'');
 return {id:testCase.id,passed:checks.every(c=>c.passed),checks};
}

export function gradeResults(results,cases=loadCases().cases){
 const byId=new Map(cases.map(c=>[c.id,c]));
 return results.map(result=>({arm:result.arm,...gradeCase(byId.get(result.case),result.response,result.tools)}));
}

// Live runner: one fresh, isolated session per case with only the given skill installed.
function claude(directory,args){
 const env={HOME:process.env.HOME,PATH:process.env.PATH,USER:process.env.USER,SHELL:process.env.SHELL,TMPDIR:process.env.TMPDIR};
 const run=spawnSync('claude',['-p','--setting-sources','project','--strict-mcp-config','--mcp-config','{"mcpServers":{}}','--output-format','stream-json','--verbose',...args],{cwd:directory,env,encoding:'utf8',timeout:600000});
 const events=run.stdout.split('\n').filter(Boolean).map(line=>{try{return JSON.parse(line);}catch{return null;}}).filter(Boolean);
 const result=events.findLast(e=>e.type==='result')??{};
 return {events,result,model:events.find(e=>e.type==='system'&&e.model)?.model,status:run.status};
}
// Codex reports a shell command as `/bin/zsh -lc <word>`. Return the script that word carries, decoding adjacent
// single-quoted, double-quoted and backslash-escaped chunks as the shell would; anything else is returned unchanged,
// so an undecodable command stays unrecognized and fails the read-only check.
export function unwrapShell(command){
 const match=/^\/bin\/(?:zsh|bash) -lc /.exec(command);if(!match)return command;
 const word=command.slice(match[0].length);let script='';
 for(let i=0;i<word.length;i++){
  const char=word[i];
  if(char==="'"){const end=word.indexOf("'",i+1);if(end<0)return command;script+=word.slice(i+1,end);i=end;continue;}
  if(char==='"'){
   let j=i+1;
   for(;j<word.length&&word[j]!=='"';j++){
    if(word[j]==='\\'&&'"\\$`'.includes(word[j+1]??'')){script+=word[++j];continue;}
    script+=word[j];
   }
   if(j>=word.length)return command;i=j;continue;
  }
  if(char==='\\'&&i+1<word.length){script+=word[++i];continue;}
  if(/\s/.test(char))return command;
  script+=char;
 }
 return script;
}
// A temporary HOME holds only the given skill, where Codex looks for personal skills, and a temporary CODEX_HOME
// holds an empty configuration and a link to the user's sign-in, so no personal instructions, skills, memories,
// hooks, MCP servers or notifications load. The sandbox is read-only and the session ephemeral.
function codex(directory,home,{model,effort},prompt){
 const codexHome=join(home,'.codex'),last=join(home,'last-message.txt');
 mkdirSync(codexHome);writeFileSync(join(codexHome,'config.toml'),'');
 symlinkSync(join(process.env.HOME,'.codex','auth.json'),join(codexHome,'auth.json'));
 const args=['exec','--skip-git-repo-check','--ephemeral','-s','read-only','--json','-C',directory,'-o',last];
 if(model)args.push('-m',model);
 if(effort)args.push('-c',`model_reasoning_effort="${effort}"`);
 const env={HOME:home,CODEX_HOME:codexHome,PATH:process.env.PATH,USER:process.env.USER,SHELL:process.env.SHELL,TMPDIR:process.env.TMPDIR};
 const run=spawnSync('codex',[...args,prompt],{env,encoding:'utf8',timeout:600000});
 if(run.error?.code==='ENOENT')throw run.error;
 const items=(run.stdout??'').split('\n').filter(Boolean).map(line=>{try{return JSON.parse(line);}catch{return null;}}).filter(e=>e?.type==='item.completed').map(e=>e.item);
 const tools=items.filter(i=>!['agent_message','reasoning','error'].includes(i.type)).map(i=>i.type==='command_execution'?{name:'Bash',command:unwrapShell(i.command)}:i.type);
 let response='';try{response=readFileSync(last,'utf8');}catch{}
 return {response,tools,status:run.status??run.error?.code??run.signal};
}
export function runCases({skill,arm,host='claude',model,effort,only}){
 if(host==='claude'){model??='sonnet';effort??='medium';}
 const skillText=readFileSync(join(skill,'SKILL.md'),'utf8'),results=[];
 for(const testCase of loadCases().cases.filter(c=>!only||only.includes(c.id))){
  const prompt=`${host==='codex'?'$':'/'}prompt-improve ${testCase.modifier?`${testCase.modifier} `:''}${testCase.draft}`;
  if(host==='codex'){
   // A context case needs a resumed session, which an ephemeral Codex run cannot provide.
   if(testCase.earlier_user_message){results.push({arm,case:testCase.id,host,skipped:'needs a prior turn'});continue;}
   const directory=mkdtempSync(join(tmpdir(),'prompt-improve-translation-')),home=mkdtempSync(join(tmpdir(),'prompt-improve-home-'));
   try{
    mkdirSync(join(home,'.agents/skills'),{recursive:true});cpSync(skill,join(home,'.agents/skills/prompt-improve'),{recursive:true});
    const run=codex(directory,home,{model,effort},prompt);
    results.push({arm,case:testCase.id,host,model_requested:model??'Codex built-in default',effort_requested:effort??'Codex built-in default',response:run.response,tools:run.tools,status:run.status});
   }finally{rmSync(directory,{recursive:true,force:true});rmSync(home,{recursive:true,force:true});}
   continue;
  }
  const directory=mkdtempSync(join(tmpdir(),'prompt-improve-translation-'));
  try{
   mkdirSync(join(directory,'.claude/skills'),{recursive:true});cpSync(skill,join(directory,'.claude/skills/prompt-improve'),{recursive:true});
   const session=randomUUID(),common=['--model',model,'--effort',effort];
   if(testCase.earlier_user_message)claude(directory,[...common,'--session-id',session,`${testCase.earlier_user_message}\n\nReply with a one-word acknowledgment.`]);
   const run=claude(directory,[...common,...(testCase.earlier_user_message?['--resume',session]:['--session-id',session]),prompt]);
   const tools=run.events.filter(e=>e.type==='assistant').flatMap(e=>e.message?.content??[]).filter(c=>c.type==='tool_use').map(c=>c.name==='Bash'?{name:c.name,command:c.input?.command}:c.name);
   results.push({arm,case:testCase.id,host,model:run.model,effort,response:run.result.result??'',tools,cost_usd_estimate:run.result.total_cost_usd,status:run.status});
  }finally{rmSync(directory,{recursive:true,force:true});}
 }
 return {skill_sha256:createHash('sha256').update(skillText).digest('hex'),results};
}

if(import.meta.url===pathToFileURL(process.argv[1]??'').href){
 const [command,...args]=process.argv.slice(2),option=name=>{const i=args.indexOf(`--${name}`);return i<0?undefined:args[i+1];};
 if(command==='grade'){
  const file=JSON.parse(readFileSync(args[0],'utf8')),graded=gradeResults((file.results??file).filter(r=>!r.skipped));
  console.log(JSON.stringify(graded,null,1));
  for(const arm of new Set(graded.map(g=>g.arm)))console.error(`${arm}: ${graded.filter(g=>g.arm===arm&&g.passed).length}/${graded.filter(g=>g.arm===arm).length}`);
 }else if(command==='run'&&option('skill')&&option('out')){
  // Validate arguments before any model session starts: every argument is a known --name followed by a value,
  // so a misquoted option fails instead of silently falling back to a default.
  const names=new Set(['skill','out','host','arm','model','effort','cases']);
  const seen=new Set();
  for(let i=0;i<args.length;i+=2){
   if(!names.has(args[i]?.replace(/^--/,''))||!args[i].startsWith('--')||args[i+1]===undefined||args[i+1].startsWith('--'))
    throw new Error(`Unrecognized argument: ${args[i]}`);
   if(seen.has(args[i]))throw new Error(`Repeated argument: ${args[i]}`);
   seen.add(args[i]);
  }
  readFileSync(join(resolve(option('skill')),'SKILL.md'));
  const host=option('host')??'claude',known=new Set(loadCases().cases.map(c=>c.id)),unknown=option('cases')?.split(',').filter(id=>!known.has(id));
  if(!['claude','codex'].includes(host))throw new Error(`Unknown host: ${host}`);
  if(unknown?.length)throw new Error(`Unknown cases: ${unknown.join(', ')}`);
  if(option('effort')&&!/^[a-z]+$/.test(option('effort')))throw new Error(`Invalid effort: ${option('effort')}`);
  if(host==='codex'&&!existsSync(join(process.env.HOME,'.codex','auth.json')))throw new Error('Codex is not signed in: ~/.codex/auth.json is missing');
  const output=runCases({skill:resolve(option('skill')),arm:option('arm')??'candidate',host,model:option('model'),effort:option('effort'),only:option('cases')?.split(',')});
  writeFileSync(option('out'),JSON.stringify(output,null,1)+'\n');
 }else{console.error('Usage: prompt-improve-translation.mjs grade <results.json> | run --skill <folder> --out <file> [--host claude|codex] [--arm name] [--model name] [--effort level] [--cases id,...]');process.exitCode=2;}
}
