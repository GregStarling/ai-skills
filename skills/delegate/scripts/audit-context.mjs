#!/usr/bin/env node
// Read trusted host metadata from stdin. Only the task ID and audit decision
// leave this process. The same policy computes the manual and automatic sample.
import { readFileSync } from 'node:fs';
import { auditTask } from './local-learning.mjs';

function nonempty(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function assignmentId(input) {
  if (!input || typeof input !== 'object') return null;
  if (input.hook_event_name === undefined) return nonempty(input.task_id) ? input.task_id : null;
  if (input.hook_event_name !== 'UserPromptSubmit' || !nonempty(input.session_id) || !nonempty(input.turn_id)) return null;
  return input.session_id + ':' + input.turn_id;
}

try {
  const metadata = JSON.parse(readFileSync(0, 'utf8'));
  const id = assignmentId(metadata);
  if (!id) throw new Error('A trusted task ID or a Codex prompt event with session and turn IDs is required.');
  const receipt = { task_id: id, selected: auditTask(id), percent: 10 };
  const context = 'Delegate assignment sample ' + JSON.stringify(receipt);
  console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: 'UserPromptSubmit', additionalContext: context } }));
} catch (error) {
  console.error('Delegate sample unavailable: ' + error.message);
  process.exitCode = 1;
}

