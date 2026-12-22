import {createHash} from 'node:crypto';
import {it,expect} from 'vitest';
import {mkdtemp,mkdir,writeFile,readFile,cp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
const example='---\nname: example\ndescription: Verifies collection discovery with a portable example skill. Use when testing the packaging check.\n---\n\nDo the requested example task.\n';
it.each([
 ['discovers new skills',example,''],
 ['rejects missing references',example+'\n[Missing](missing.md)\n','Missing copied reference: missing.md'],
 ['rejects escaped references',example+'\n[Outside](../../docs/validation-status.md)\n','External consumer dependency: ../../docs/validation-status.md'],
 ['runs lint on new skills',example.replace(' Use when testing the packaging check.',''),'Skill lint failed:\nexample: [description-when]'],
 ['still checks existing packages',example,'Missing copied reference: references/worker-handoff.md'],
])('packaging %s',async(label,entry,error)=>{
 const root=await mkdtemp(join(tmpdir(),'skill-collection-'));
 try{
  await cp(resolve('skills'),join(root,'skills'),{recursive:true});
  await mkdir(join(root,'docs'));
  await cp(resolve('docs/validation-status.md'),join(root,'docs/validation-status.md'));
  const index=join(root,'docs/validation-status.md');
  const hash = (text: string) => 'sha256:' + createHash('sha256').update(text).digest('hex');
  const digest = hash(JSON.stringify({'SKILL.md': hash(entry)}));
  await writeFile(index,(await readFile(index,'utf8')).replace('| `focus` |', '| `example` | `'+digest+'` |\n| `focus` |'));
  const readme=(await readFile('README.md','utf8'))
    .replace('| [**1000x**]', '| [Example](skills/example/) | Input | Output |\n| [**1000x**]')
    .replace('| 1000x | `1000x`', '| Example | `example` | `$example` | `/example` |\n| 1000x | `1000x`');
  await writeFile(join(root,'README.md'),readme);
  const added=join(root,'skills/example');await mkdir(added);
  await writeFile(join(added,'SKILL.md'),entry);
  if(label==='still checks existing packages')await rm(join(root,'skills/orchestrator/references/worker-handoff.md'));
  const result=spawnSync(process.execPath,['scripts/verify/skills.mjs'],{cwd:resolve('.'),encoding:'utf8',env:{...process.env,SKILLS_ROOT:root}});
  if(error){
   expect(result.status).toBe(1);
   expect(result.stderr).toContain(error);
  }else{
   expect(result.status,result.stderr).toBe(0);
   expect(JSON.parse(result.stdout).skills).toContain('example');
   expect(JSON.parse(result.stdout).copied_consumer_files.example).toEqual(['SKILL.md']);
  }
 }finally{await rm(root,{recursive:true,force:true});}
});
