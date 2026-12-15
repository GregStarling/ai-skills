import {readFileSync,realpathSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

// CI uses the built Governor and the real clock. Tests use the same API from
// source before dist exists, with times relative to the pack under test.
export function checkPublication(value, governor, now = new Date().toISOString()) {
  const pack = governor.validateRoutingPackPublication(value, now);
  const earliest = governor.earliestEntryExpiry(pack);
  if (!earliest) throw new Error('No published route entries');
  if (Date.parse(now) >= Date.parse(earliest)) {
    throw new Error(`Route evidence expired at ${earliest}. Renew the published pack.`);
  }
  return {
    status: 'VALID', content_digest: pack.content_digest,
    refresh_due: Date.parse(now) >= Date.parse(pack.refresh_after),
    refresh_after: pack.refresh_after, expires_at: pack.expires_at, earliest_entry_expires_at: earliest,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  const governor = await import('../../dist/routing/index.js');
  const result = checkPublication(JSON.parse(readFileSync('skills/delegate/routing-pack.json','utf8')), governor);
  if (result.refresh_due) console.warn(`::warning::Routing pack refresh due since ${result.refresh_after}. First entry expires ${result.earliest_entry_expires_at}.`);
  console.log(JSON.stringify(result));
}
