import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join, sep} from 'node:path';

const digest = bytes => 'sha256:' + createHash('sha256').update(bytes).digest('hex');

export function folderDigest(directory, files) {
  const paths = files.map(file => file.split(sep).join('/')).sort();
  const hashes = paths.map(file => [file, digest(readFileSync(join(directory, file)))]);
  return digest(JSON.stringify(Object.fromEntries(hashes)));
}

// Compare a whole table, including duplicates. Historical prose and other tables
// cannot supply a missing current row.
function table(document, heading) {
  const lines = document.split(/\r?\n/);
  const starts = lines.flatMap((line,i) => line.startsWith(heading) ? [i] : []);
  assert.equal(starts.length, 1, `Expected one table starting with ${heading}`);
  const rows = [];
  for (const line of lines.slice(starts[0]+2)) {
    if (!line.startsWith('|')) break;
    rows.push(line.split('|').slice(1,-1).map(cell => cell.trim()));
  }
  return rows;
}

export function checkCatalog(readme, status, consumers, digests) {
  const index = table(status, '| Skill folder |');
  assert.deepEqual(index.map(([name]) => name), consumers.map(name => `\`${name}\``),
    'docs/validation-status.md consumer skills must match skills/');
  for (const [i, name] of consumers.entries()) {
    assert.deepEqual(index[i].slice(1), [`\`${digests[name]}\``],
      `docs/validation-status.md must cite the current consumer folder digest for ${name}: ${digests[name]}`);
  }

  const catalog = table(readme, '| Skill | What you hand off |');
  const linked = catalog.map(([cell]) => cell.match(/^\[.+\]\(skills\/([^/]+)\/(?:SKILL\.md)?\)$/)?.[1]);
  assert.deepEqual(linked.sort(), consumers, 'README.md catalog must match consumer skills');
  const installs = table(readme, '| Skill | Install name |');
  const commands = consumers.map(name => [`\`${name}\``, `\`$${name}\``, `\`/${name}\``]);
  assert.deepEqual(installs.map(row => row.slice(1)).sort(), commands.sort(), 'README.md install table must match consumer commands');
}
