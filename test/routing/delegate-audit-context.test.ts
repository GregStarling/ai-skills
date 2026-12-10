import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { checkWork } from '../../skills/delegate/scripts/local-learning.mjs';

function run(input: unknown) {
  return spawnSync(process.execPath, ['skills/delegate/scripts/audit-context.mjs'], {
    input: JSON.stringify(input),
    encoding: 'utf8',
  });
}

function readSample(input: unknown) {
  const result = run(input);
  expect(result.status, result.stderr).toBe(0);
  const hook = JSON.parse(result.stdout).hookSpecificOutput;
  expect(hook.hookEventName).toBe('UserPromptSubmit');
  expect(hook.additionalContext).toMatch(/^Delegate assignment sample /);
  return JSON.parse(hook.additionalContext.slice('Delegate assignment sample '.length));
}

describe('Codex assignment sampling', () => {
  it('matches full intake for both outcomes using the same task ID', () => {
    const ids = ['holleragain:50fe21e:release-info', 'control-6'];
    const selected = ids.map(task_id => {
      const sample = readSample({task_id});
      const intake = checkWork({task_id, assignment: 'summarize_sources', risk: 'low'});
      expect(sample).toEqual({task_id, ...intake.audit});
      return sample.selected;
    });
    expect(selected).toEqual([false, true]);
  });

  it('binds a native receipt to the session and turn independently of prompt text', () => {
    const event = {hook_event_name: 'UserPromptSubmit', session_id: 'session', turn_id: 'one'};
    const sample = readSample({...event, prompt: 'original text'});
    expect(sample.task_id).toBe('session:one');
    expect(readSample({...event, prompt: 'different text'})).toEqual(sample);
    expect(readSample({...event, turn_id: 'two'}).task_id).toBe('session:two');
  });

  it.each([
    {},
    {hook_event_name: 'UserPromptSubmit', session_id: 'session', prompt: 'repeated prompt'},
    {hook_event_name: 'PostToolUse', session_id: 'session', task_id: 'provided'},
    {hook_event_name: 'UserPromptSubmit', turn_id: 'one', task_id: 'provided'},
  ])('supplies no shortcut without a valid assignment or native event', input => {
    const result = run(input);
    expect(result.status).toBe(1);
    expect(result.stdout).toBe('');
  });
});
