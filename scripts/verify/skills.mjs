import assert from 'node:assert/strict';
import {readFileSync,existsSync,mkdtempSync,cpSync,readdirSync,lstatSync,rmSync} from 'node:fs';
import {resolve,join,relative} from 'node:path';
import {tmpdir} from 'node:os';
import {parse} from 'yaml';
import {checkCatalog,checkDelegate} from './skill-index.mjs';
import {checkContent,checkImports,checkSyntax,markdownLinks} from './skill-files.mjs';
import {lintSkills} from '../../skills/skill-audit/scripts/lint-skills.mjs';
const root=resolve(process.env.SKILLS_ROOT||resolve(import.meta.dirname,'../..'));
const entries=readdirSync(resolve(root,'skills'),{withFileTypes:true});
for(const entry of entries)assert.ok(!entry.isSymbolicLink(),`Symlink in skills: ${entry.name}`);
assert.ok(!entries.some(entry=>entry.name==='SKILL.md'),'Unexpected skills/SKILL.md would shadow the skill collection');
const skillNames=entries.filter(entry=>entry.isDirectory()).map(entry=>entry.name).sort();
assert.ok(skillNames.includes('delegate') && skillNames.includes('refresh-models'),'Required Delegate or maintainer skill missing');
for(const name of skillNames){
 const path=resolve(root,'skills',name,'SKILL.md');
 assert.ok(lstatSync(path).isFile(),`Expected regular file: ${name}/SKILL.md`);
 const source=readFileSync(path,'utf8'),match=/^---\r?\n([\s\S]+?)\r?\n---\r?\n/.exec(source);
 assert.ok(match,`Missing frontmatter: ${name}`);
 checkContent(`${name}/SKILL.md`,source);
 const metadata=parse(match[1]);
 assert.deepEqual(Object.keys(metadata).filter(key=>key!=='disable-model-invocation').sort(),['description','name']);
 assert.equal(metadata.name,name);
 assert.match(name,/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
 const description=metadata.description;
 assert.ok(typeof description==='string' && description.trim().length>30 && description.length<=1024,`${name}: description must be 31–1024 characters`);
 if(Object.hasOwn(metadata,'disable-model-invocation'))assert.equal(typeof metadata['disable-model-invocation'],'boolean',`${name}: disable-model-invocation must be boolean`);
 assert.ok(source.slice(match[0].length).trim(),`${name}: empty skill body`);
 assert.ok(!/\[INSERT|\[TODO/.test(source));
}
for(const path of ['.claude/skills','.codex/skills','.agents/skills'])assert.equal(existsSync(resolve(root,path)),false,'Library source must stay inert in this checkout.');
// Copy only the consumer directory, so a link cannot accidentally depend on the maintainer checkout.
const consumers=skillNames.filter(name=>name!=='refresh-models'),packages={};
// refresh-models explicitly operates on the maintainer checkout; consumer skills must stand alone.
const status=readFileSync(resolve(root,'docs/validation-status.md'),'utf8');
const scripts=[];
for(const name of skillNames){
const temporary=mkdtempSync(join(tmpdir(),`${name}-package-`)),copy=join(temporary,name);
const files=[];
try{
 cpSync(resolve(root,'skills',name),copy,{recursive:true});
 const links=new Map();
 function inspect(directory){for(const entryName of readdirSync(directory)){
  assert.ok(!entryName.startsWith('.'),`Hidden file excluded from consumer digest: ${name}/${entryName}`);
  const path=join(directory,entryName),stat=lstatSync(path);assert.equal(stat.isSymbolicLink(),false,'Consumer pack cannot depend on external symlinks');
  if(stat.isDirectory()){inspect(path);continue;}assert.ok(stat.isFile());files.push(relative(copy,path));
  const source=readFileSync(path,'utf8'),file=relative(copy,path);
  if(file!=='SKILL.md')checkContent(`${name}/${file}`,source);
  const consumer=name!=='refresh-models';
  if(consumer && /\.([cm]?js|d\.mts)$/.test(path))checkImports(copy,path,source);
  if(/\.([cm]?js|sh|bash|py)$/.test(path))scripts.push(`${name}/${file}`);
  if(!path.endsWith('.md'))continue;
  if(consumer)links.set(path,markdownLinks(copy,path,source,name==='delegate'));
  else markdownLinks(root,resolve(root,'skills',name,file),source,false);
 }}inspect(copy);
 if(name==='refresh-models')continue;
 const reachable=new Set(), pending=[join(copy,'SKILL.md'),...(existsSync(join(copy,'README.md'))?[join(copy,'README.md')]:[])];
 while(pending.length){const path=pending.pop();if(reachable.has(path))continue;reachable.add(path);pending.push(...(links.get(path)??[]));}
 for(const path of links.keys())assert.ok(reachable.has(path),`Unreachable consumer guidance: ${relative(copy,path)}`);
 packages[name]=files.sort();
 if(name!=='delegate')continue;
 const skill=readFileSync(join(copy,'SKILL.md'),'utf8'),problems=[];
 for(const word of new Set([...skill.matchAll(/stratum|cohort|identity assurance|smoke extrapolation|retained incumbent|API-equivalent|Foreman|governor/gi)].map(match=>match[0])))problems.push(`banned vocabulary '${word}'`);
 // The route.scope sentence is quoted verbatim in the plan with backticks around route.scope; accept both spellings.
 for(const [sentence,pattern] of [['fit route.scope',/fit `?route\.scope`?/],['never relabel it eligible',/never relabel it eligible/]])if(!pattern.test(skill))problems.push(`missing safety sentence '${sentence}'`);
 assert.equal(problems.length,0,`SKILL.md guard failed: ${problems.join('; ')}`);
 const pack=JSON.parse(readFileSync(join(copy,'routing-pack.json'),'utf8'));assert.equal(pack.schema_version,'routing_pack.v3');assert.equal(pack.mode,'production');
 for(const route of pack.routes)for(const ref of [...route.workers,...route.reviewers])assert.ok(Object.hasOwn(pack.treatments,ref.candidate_identity),'Copied treatment reference must resolve');
 await checkDelegate(status,copy,files.length,pack);
}finally{rmSync(temporary,{recursive:true,force:true});}
}
// Structural lint (size, reference hygiene, name and description rules) runs after the closure checks so their errors surface first; warnings do not fail.
const lintFailures=lintSkills(resolve(root,'skills')).flatMap(({skill,findings})=>findings.filter(f=>f.level==='FAIL').map(f=>`${skill}: [${f.rule}] ${f.message}`));
assert.equal(lintFailures.length,0,`Skill lint failed:\n${lintFailures.join('\n')}`);
checkCatalog(readFileSync(resolve(root,'README.md'),'utf8'),status,consumers);
for(const file of scripts)checkSyntax(resolve(root,'skills',file),file);
console.log(JSON.stringify({schema_version:'portable_skills_check.v1',status:'passed',skills:skillNames,inert:true,copied_consumer_files:packages,scope:'source_structure_and_reference_closure_only',behavioral_validation_required:true}));
