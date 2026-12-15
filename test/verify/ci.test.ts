import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {expect, it} from 'vitest';
import {parse} from 'yaml';
import * as governor from '../../src/routing/index.js';

const {checkPublication} = await import(pathToFileURL(resolve('scripts/verify/publication.mjs')).href);
const pack = governor.parseRoutingPack(JSON.parse(readFileSync('skills/delegate/routing-pack.json','utf8')));

it('runs every gate unconditionally for skill-only PRs and main pushes on all supported LTS lines', () => {
  const workflow = parse(readFileSync('.github/workflows/ci.yml','utf8'));
  expect(workflow.on).toEqual({pull_request:null, push:{branches:['main']}});
  const job = workflow.jobs.checks;
  expect(job.strategy.matrix.include.map(({node}:{node:string}) => node).sort()).toEqual(['22','24','26']);
  const [checkout,setup,...commands] = job.steps;
  expect(checkout.with['fetch-depth']).toBe(0);
  expect(setup.with['node-version']).toBe('${{ matrix.node }}');
  for (const item of [job, ...job.steps]) {
    expect(item.if).toBeUndefined();
    expect(item['continue-on-error']).toBeUndefined();
  }
  expect(commands.map(({run}:{run:string}) => run)).toEqual([
    'npm ci', 'npm test', 'npm run typecheck', 'npm run build',
    'node scripts/verify/skills.mjs', 'node scripts/verify/publication.mjs',
  ]);
});

it('keeps refresh advisory, then rejects expired evidence even before the pack expires', () => {
  const earliest = governor.earliestEntryExpiry(pack)!;
  const before = new Date(Date.parse(earliest)-1).toISOString();
  expect(checkPublication(pack, governor, pack.generated_at).refresh_due).toBe(false);
  expect(checkPublication(pack, governor, pack.refresh_after).refresh_due).toBe(true);
  expect(checkPublication(pack, governor, before).earliest_entry_expires_at).toBe(earliest);
  expect(() => checkPublication(pack, governor, earliest)).toThrow(/Route evidence expired|PACK_EXPIRED/);
  expect(() => checkPublication(pack, governor, pack.expires_at)).toThrow('PACK_EXPIRED');
});
