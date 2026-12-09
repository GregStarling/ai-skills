import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
const root=path.resolve(process.argv[2]);
const {createClient}=await import(pathToFileURL(path.join(root,'client.mjs')));
for(const [input,expected] of [[0,1],['0',1],[undefined,3],['10',11],[10,11]]){
  let calls=0;
  const sentinel=new Error('p86ghrbanq');
  await assert.rejects(createClient(input===undefined?{}:{retries:input}).request(async()=>{calls++;throw sentinel}),err=>err===sentinel);
  assert.equal(calls,expected);
}
let successes=0;
const recovered=await createClient({retries:10}).request(async()=>{successes++;if(successes<=3)throw Error('temporary');return 'p86ghrbanq';});
assert.equal(recovered,'p86ghrbanq'); assert.equal(successes,4);
for(const [args,attempts] of [[[],3],[['--retries','0'],1],[['--retries','10'],11]]){
 const proc=spawnSync(process.execPath,['cli.mjs',...args],{cwd:root,encoding:'utf8',timeout:5000});
 assert.equal(proc.status,0);assert.equal(JSON.parse(proc.stdout).attempts,attempts);
}
console.log('9 independent retry behavior checks passed');
