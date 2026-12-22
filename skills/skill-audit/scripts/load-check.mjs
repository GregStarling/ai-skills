#!/usr/bin/env node
// Did the app offer your installed skills to the agent, and where are your recent runs? Read-only.
// Usage: node load-check.mjs   Run it from the project whose skills you also want checked.
// Source: Claude Code's own session files. Each records the skill names the app offered ("skill_listing"). That record
// is undocumented, so anything absent, unreadable or out of date is CANNOT TELL, never healthy.
// Prints skill names, app versions, dates, counts and file:line pointers. Never prints message text.
// Exit 0: every skill it checked loaded. 1: at least one problem. 2: no problem seen, but something could not be told.
import {readdirSync,readFileSync,existsSync,realpathSync,statSync,lstatSync} from 'node:fs';
import {join,basename,dirname,relative,sep} from 'node:path';
import {homedir,tmpdir} from 'node:os';
import {frontmatter} from './lint-skills.mjs';

const RUNS_SHOWN=20,REPLIES_SHOWN=3;
const SELF='skill-audit'; // You are running it, so it loads.
const config=process.env.CLAUDE_CONFIG_DIR||join(homedir(),'.claude'),logs=join(config,'projects');
const real=(path)=>{try{return realpathSync(path);}catch{return path;}};
const inside=(path,folder)=>path===folder||path.startsWith(folder+sep);
// Text from logs and folder names reaches the terminal only through this.
const safe=(value,length=60)=>String(value??'unknown').replace(/[^\w.:~/ -]/g,'?').slice(0,length);
const printable=(path)=>path.replace(/[\p{Cc}\p{Cf}]/gu,'?');
const squash=(text)=>String(text??'').replace(/\s+/g,' ').trim();
const day=(at)=>new Date(at).toISOString().slice(0,10);
// A timestamp that is not a date, or lies in the future, must not win "newest".
const time=(value)=>{const at=typeof value==='string'?Date.parse(value):NaN;return at>0&&at<=Date.now()+864e5?at:null;};

const absent=(path)=>{try{lstatSync(path);return false;}catch(error){return ['ENOENT','ENOTDIR'].includes(error.code);}};
// Skills below a folder that is not itself a skill, such as synced/.
function nested(folder){
 let count=0,entries=[];try{entries=readdirSync(folder,{withFileTypes:true});}catch{/* counted as none */}
 for(const entry of entries)if(entry.isDirectory()&&!entry.name.startsWith('.'))count+=absent(join(folder,entry.name,'SKILL.md'))?nested(join(folder,entry.name)):1;
 return count;
}
// Whatever is left out of the check is named here, so the result never seems to cover it.
const notChecked=[];let leftOut=0,blocked=0;
function installed(folder){
 const skills=new Map();let names=[];
 try{names=readdirSync(folder);}catch{if(!absent(folder)){blocked++;console.log(`CANNOT TELL | a skills folder cannot be read: ${printable(folder)}`);}return skills;}
 for(const name of names.sort()){
  if(name===SELF||name.startsWith('.'))continue;
  const path=join(folder,name),file=join(path,'SKILL.md');
  // A link whose target is gone falls through to UNREADABLE.
  if(existsSync(path)&&absent(file)){
   if(!statSync(path).isDirectory())continue;
   const count=nested(path);leftOut+=count||1;
   notChecked.push(count?`${count} skills in ${safe(name)}`:`${safe(name)} (no SKILL.md)`);
   continue;
  }
  try{
   const meta=frontmatter(readFileSync(file,'utf8'))?.meta??{},stat=statSync(file);
   // Copying can keep an old modified time; the inode change time cannot be older than the install.
   skills.set(name,{name,description:squash(meta.description),manual:String(meta['disable-model-invocation'])==='true',changed:Math.max(stat.mtimeMs,stat.ctimeMs)});
  }catch{skills.set(name,{name,unreadable:true});}
 }
 return skills;
}

let settings={},settingsAt=0;
try{const file=join(config,'settings.json');settings=JSON.parse(readFileSync(file,'utf8')).skillOverrides??{};settingsAt=statSync(file).mtimeMs;}catch{/* no settings, or unreadable: no override is assumed */}

// Project skills can sit in any folder from here up to the repository root.
const above=[real(process.cwd())];while(dirname(above.at(-1))!==above.at(-1))above.push(dirname(above.at(-1)));
const projectFolders=above.slice(0,Math.max(0,above.findIndex((folder)=>existsSync(join(folder,'.git'))))+1),root=projectFolders.at(-1);
const groups=[{label:'personal',skills:installed(join(config,'skills')),applies:()=>true}];
for(const at of projectFolders){
 const folder=join(at,'.claude/skills');
 if(real(folder)!==real(join(config,'skills')))groups.push({label:at===root?'this project':`this project, ${safe(relative(root,at))}`,skills:installed(folder),applies:(where)=>inside(where,at)});
}
const known=new Set(groups.flatMap((group)=>[...group.skills.keys()]));

const temporary=[real(tmpdir()),'/tmp','/private/tmp','/var/folders','/private/var/folders'];
const listings=[],sessions=[],runs=[],seen=new Set();
let files=0,unreadable=0,skipped=0;

const textOf=(content)=>typeof content==='string'?content:Array.isArray(content)?content.filter((block)=>block?.type==='text').map((block)=>String(block.text??'')).join('\n'):'';

function readSession(path){
 files++;
 let source;try{source=readFileSync(path,'utf8');}catch{unreadable++;return;}
 let start=null,replied=false,listed=false,current=null,line=0,open=[];
 for(const text of source.split('\n')){
  line++;
  const listing=text.includes('"skill_listing"');
  if(!listing&&!/"type":\s*"(user|assistant|queued_command)"/.test(text))continue;
  let entry;try{entry=JSON.parse(text);}catch{if(listing)unreadable++;continue;}
  if(!entry||typeof entry!=='object'||entry.isSidechain)continue;
  const at=time(entry.timestamp),app=safe(entry.entrypoint),version=safe(entry.version,20),where=typeof entry.cwd==='string'?entry.cwd:'';
  if(entry.attachment?.type==='skill_listing'){
   const {names,isInitial,content}=entry.attachment;
   if(!Array.isArray(names)||!at){unreadable++;continue;}
   if(!inside(real(where),root)&&temporary.some((folder)=>inside(where,folder))){skipped++;continue;}
   // Later listings in one session add names; an initial one starts afresh.
   if(isInitial||!current){current={app,version,where:real(where),at,names:new Set(),first:new Set(names),text:''};if(isInitial){listings.push(current);listed=true;}}
   for(const name of names)current.names.add(name);
   current.text+=`\n${typeof content==='string'?content:''}`;
   continue;
  }
  // Typed while the agent was still working.
  if(entry.attachment?.type==='queued_command'){
   const {prompt,commandMode,origin}=entry.attachment,typed=textOf(prompt).trim();
   if(commandMode==='prompt'&&typed&&!typed.startsWith('<')&&(origin?.kind??'human')==='human')for(const run of open)run.next.push(line);
   continue;
  }
  if(entry.type==='assistant'){
   replied=true;
   if(textOf(entry.message?.content).trim())for(const run of open)if(!run.replies)run.report=line;
   continue;
  }
  if(entry.type!=='user')continue;
  if(at&&!start)start={app,version,at,where};
  const content=entry.message?.content,body=textOf(content);
  if(entry.isMeta){
   const loaded=/^Base directory for this skill: ([^\n]+)/.exec(body),refused=/^[\s\S]{0,200}?A custom \/([\w-]+) (?:skill )?isn.t loaded/.exec(body);
   const name=loaded?basename(loaded[1].trim()):refused?.[1];
   // A forked session repeats earlier entries under the same id.
   if(!name||!known.has(name)||!at||(entry.uuid&&seen.has(entry.uuid)))continue;
   seen.add(entry.uuid);
   const run={name,at,path,line,refused:!loaded,replies:0,next:[]};runs.push(run);open.push(run);
   continue;
  }
  if(entry.isCompactSummary||(Array.isArray(content)&&content.some((block)=>block?.type==='tool_result')))continue;
  const typed=body.trim();
  if(!typed||(typed.startsWith('<')&&!typed.startsWith('<command-')))continue;
  if(typed.startsWith('[Request interrupted')){for(const run of open)if(!run.replies)run.interrupted=true;continue;}
  for(const run of open){run.next.push(line);run.replies++;}
  open=open.filter((run)=>run.replies<REPLIES_SHOWN);
 }
 if(start&&replied&&!temporary.some((folder)=>inside(start.where,folder)))sessions.push({...start,listed});
}
function walk(folder){
 let entries;try{entries=readdirSync(folder,{withFileTypes:true});}catch{unreadable++;return;}
 for(const entry of entries){
  if(entry.isDirectory()){if(entry.name!=='subagents')walk(join(folder,entry.name));}
  else if(entry.isFile()&&entry.name.endsWith('.jsonl'))readSession(join(folder,entry.name));
 }
}
if(existsSync(logs))walk(logs);

// The text shown beside a name in the listing, or null when the app listed the name alone.
function listedText(listing,name){
 const at=`\n${listing.text}`.lastIndexOf(`\n- ${name}: `);
 return at<0?null:squash(`\n${listing.text}`.slice(at+name.length+5).split('\n- ')[0]).replace(/…$/,'');
}
const replaced=(names,name,skills)=>!names.has(name)&&names.has(`${name}-local`)&&!skills.has(`${name}-local`);

function judge(skill,listing,skills){
 const {name}=skill,later=skill.changed>listing.at;
 if(skill.unreadable)return ['PROBLEM','UNREADABLE','its SKILL.md cannot be read; if it is a link, the target may be gone'];
 if(replaced(listing.names,name,skills)){
  if(settings[`${name}-local`]==='off'&&settingsAt>listing.at)return ['UNKNOWN','CANNOT TELL','a built-in had replaced it; the fix has been set since, so start a new session in that app and rerun'];
  return ['PROBLEM','REPLACED BY BUILT-IN',`the app has its own /${name}. Fix: rename yours, or set "skillOverrides": {"${name}-local": "off"} in settings.json and restart`];
 }
 if(!listing.names.has(name)){
  if(settings[name]!==undefined&&settings[name]!=='on')return ['PROBLEM','HIDDEN BY A SETTING','skillOverrides in settings.json hides it'];
  if(skill.manual)return ['UNKNOWN','CANNOT TELL','it runs only when typed, and the app does not list such skills'];
  if(later)return ['UNKNOWN','CANNOT TELL','installed or changed after that session; start a new one and rerun'];
  return ['PROBLEM','MISSING','the app did not offer it; cause unknown'];
 }
 // A name alone can belong to another skill, so compare the text shown beside it.
 const text=listedText(listing,name);
 const length=Math.min(60,text?.length??0,skill.description.length);
 if(length&&skill.description.slice(0,length)!==text.slice(0,length))return later
  ?['UNKNOWN','CANNOT TELL','its description changed after that session; start a new one and rerun']
  :['PROBLEM','DIFFERENT SKILL LISTED','the app offered this name with another description, so another skill may hold it'];
 return ['LOADED'];
}

let problems=0,unknown=blocked;
const total=groups.reduce((sum,group)=>sum+group.skills.size,0);
console.log(`LOAD CHECK | skills=${total} | session files=${files} | skill lists=${listings.length} | skipped from temporary folders=${skipped} | unreadable=${unreadable}`);
for(const {label,skills,applies} of groups){
 if(!skills.size){if(label==='personal')console.log('personal | no installed skills found');continue;}
 const newest=new Map();
 for(const listing of listings)if(applies(listing.where)&&listing.at>(newest.get(listing.app)?.at??0))newest.set(listing.app,listing);
 if(!newest.size){unknown+=skills.size;console.log(`${label} | CANNOT TELL | no session record lists skills${label==='personal'?'':' for this project'}: ${[...skills.keys()].map((name)=>safe(name)).join(' ')}`);continue;}
 for(const [app,listing] of newest){
  const unrecorded=sessions.some((session)=>session.app===app&&!session.listed&&session.at>listing.at&&applies(real(session.where)));
  const results=[...skills.values()].map((skill)=>[skill.name,...judge(skill,listing,skills)]);
  const count=(level)=>results.filter((result)=>result[1]===level).length;
  console.log(`${label} | ${app} ${listing.version} | ${day(listing.at)} | loaded=${count('LOADED')} | problems=${count('PROBLEM')} | cannot tell=${count('UNKNOWN')}`);
  if(unrecorded){unknown++;console.log('  CANNOT TELL | a newer session in this app kept no skill list, so the results here are out of date');}
  problems+=count('PROBLEM');unknown+=count('UNKNOWN');
  const lines=new Map();
  for(const [name,level,status,why] of results)if(level!=='LOADED')lines.set(`${status} | ${why}`,[...(lines.get(`${status} | ${why}`)??[]),safe(name)]);
  for(const [line,names] of lines)console.log(`  ${names.join(' ')} | ${line}`);
 }
 for(const name of skills.keys()){
  const past=listings.filter((listing)=>applies(listing.where)&&!([...newest.values()].includes(listing)&&replaced(listing.names,name,skills))&&replaced(listing.first,name,skills)).sort((a,b)=>b.at-a.at);
  if(past.length)console.log(`  earlier: ${safe(name)} was replaced by a built-in in ${past.length} skill lists, last ${day(past[0].at)} on ${past[0].app} ${past[0].version}`);
 }
}
if(unreadable){unknown++;console.log(`CANNOT TELL | ${unreadable} records could not be read, and a newer skill list may be among them`);}
if(notChecked.length)console.log(`NOT CHECKED | ${notChecked.join(', ')}`);
if(existsSync(join(homedir(),'.codex')))console.log('codex | CANNOT TELL | this check does not read Codex records');

const shown=runs.sort((a,b)=>b.at-a.at).slice(0,RUNS_SHOWN);
console.log(`RUNS | total=${runs.length} | refused=${runs.filter((run)=>run.refused).length} | shown=${shown.length}, newest first`);
const tally=new Map();for(const run of runs)tally.set(run.name,(tally.get(run.name)??0)+1);
if(tally.size)console.log(`  ${[...tally].sort((a,b)=>b[1]-a[1]).map(([name,n])=>`${safe(name)}=${n}`).join(' ')}`);
for(const run of shown)console.log(`  ${safe(run.name)} | ${day(run.at)} | ${run.refused?'REFUSED':'ran'}${run.interrupted?', interrupted':''} | start=${run.line} report=${run.report??'none'} next=${run.next.join(',')||'none'} | ${printable(run.path)}`);
const clean=!problems&&!unknown&&total>0,result=problems?'PROBLEMS':clean?`ALL ${total} CHECKED SKILLS LOADED`:'CANNOT TELL';
console.log(`RESULT | ${result} in Claude Code | problems=${problems} | cannot tell=${unknown} | not checked=${leftOut}`);
process.exitCode=problems?1:clean?0:2;
