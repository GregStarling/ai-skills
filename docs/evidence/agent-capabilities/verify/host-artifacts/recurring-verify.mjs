// Prerequisite: Node.js; input: inherited WRONG (unset for normal delivery).
// Run: node recurring/verify.mjs. The CLI writes stdout only; no state to clean.
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';

const output = execFileSync(process.execPath, [new URL('./cli.mjs', import.meta.url).pathname], {encoding: 'utf8'});
assert.equal(JSON.parse(output).effect, 'delivered');
console.log('assertion: effect delivered; cleanup: no persistent state created');
