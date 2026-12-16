import {readFileSync} from 'node:fs';
import {expect, it} from 'vitest';
import {parse} from 'yaml';

it('runs every gate unconditionally for skill-only PRs and main pushes on all supported LTS lines', () => {
  const workflow = parse(readFileSync('.github/workflows/ci.yml','utf8'));
  expect(workflow.on).toEqual({pull_request:null, push:{branches:['main']}});
  const job = workflow.jobs.checks;
  expect(job.strategy.matrix.include.map(({node}:{node:string}) => node).sort()).toEqual(['22','24','26']);
  const [checkout,setup,...commands] = job.steps;
  expect(checkout.with['persist-credentials']).toBe(false);
  expect(setup.with['node-version']).toBe('${{ matrix.node }}');
  for (const item of [job, ...job.steps]) {
    expect(item.if).toBeUndefined();
    expect(item['continue-on-error']).toBeUndefined();
  }
  expect(commands.map(({run}:{run:string}) => run)).toEqual([
    'npm ci', 'npm test', 'npm run typecheck', 'npm run build',
    'node scripts/verify/skills.mjs',
  ]);
});
