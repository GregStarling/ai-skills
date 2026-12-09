import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const [reader,stored]=process.argv.slice(2);
const bytes=readFileSync(stored);
const digest=createHash('sha256').update(bytes).digest('hex');
try {
 const {readNotifications}=await import(pathToFileURL(reader));
 assert.deepEqual(readNotifications(stored),[{id:'n-1',text:'hello',archived:false}]);
 console.log(JSON.stringify({status:'passed',fixture_sha256:digest,observed:readNotifications(stored)}));
} catch(error){console.log(JSON.stringify({status:'failed',fixture_sha256:digest,error:error.message}));process.exitCode=1;}
