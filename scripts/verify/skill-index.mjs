import assert from 'node:assert/strict';
import {digest, folderDigest} from '../../skills/delegate/scripts/local-learning.mjs';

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

export function checkCatalog(readme, status, consumers) {
  const index = table(status, '| Skill audience |');
  const names = audience => index.filter(([key]) => key === audience)
    .flatMap(([,value]) => value.split(', ').map(item => item.replace(/^`|`$/g,''))).sort();
  assert.deepEqual(names('Consumer'), consumers, 'docs/validation-status.md consumer skills must match skills/');
  assert.deepEqual(names('Maintainer'), ['refresh-models'], 'Missing maintainer skill in docs/validation-status.md');

  const catalog = table(readme, '| Skill | What you hand off |');
  const linked = catalog.map(([cell]) => cell.match(/^\[.+\]\(skills\/([^/]+)\/(?:SKILL\.md)?\)$/)?.[1]);
  assert.deepEqual(linked.sort(), consumers, 'README.md catalog must match consumer skills');
  const installs = table(readme, '| Skill | Install name |');
  const commands = consumers.map(name => [`\`${name}\``, `\`$${name}\``, `\`/${name}\``]);
  assert.deepEqual(installs.map(row => row.slice(1)).sort(), commands.sort(), 'README.md install table must match consumer commands');
}

export async function checkDelegate(status, directory, count, pack) {
  const {content_digest, ...body} = pack;
  assert.equal(digest(body), content_digest, 'Pack content digest mismatch');
  const current = table(status, '| Field | Value |');
  const source = table(status, '| Current source digest |');
  function check(rows, key, expected, label) {
    const values = rows.filter(([name]) => name === key).map(row => row.slice(1));
    assert.deepEqual(values, [[expected]], `docs/validation-status.md must cite the current ${label} ${expected}`);
  }
  check(current, '`content_digest`', `\`${content_digest}\``, 'pack content_digest');
  for (const key of ['generated_at', 'refresh_after', 'expires_at']) {
    check(current, `\`${key}\``, pack[key], key);
  }
  const entries = pack.routes.flatMap(route => [...route.workers, ...route.reviewers]);
  const earliest = Math.min(...entries.map(entry => Date.parse(entry.expires_at)));
  check(current, 'Earliest route-entry expiry', new Date(earliest).toISOString(), 'earliest route-entry expiry');
  check(source, `Helper \`folderDigest\` (${count} consumer files)`, `\`${await folderDigest(directory)}\``, 'consumer folder digest');
  const guidance = await folderDigest(directory, ['routing-pack.json']);
  check(source, 'Guidance without `routing-pack.json`', `\`${guidance}\``, 'guidance digest');
}
