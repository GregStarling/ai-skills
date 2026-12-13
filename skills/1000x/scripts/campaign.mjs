#!/usr/bin/env node
// Local records only. The host handles user intent, execution and independent review.
import { execFileSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import {
  appendFileSync, existsSync, mkdirSync, readFileSync, realpathSync, renameSync, writeFileSync,
} from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const hash = text => createHash('sha256').update(text).digest('hex');
const read = path => readFileSync(path, 'utf8');
function projectRoot() {
  // Share the campaign across linked worktrees, but never across independent clones.
  try {
    return realpathSync(execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trimEnd());
  } catch {
    return realpathSync('.');
  }
}
const project = projectRoot();
const root = join(homedir(), '.local', 'state', 'ai-skills', '1000x', hash(project));
const draft = join(root, 'draft');
const active = join(root, 'active');

function input() {
  const text = read(0);
  if (!text.trim()) throw new Error('Expected nonempty Markdown on stdin.');
  return text;
}

function point(file, id) {
  const temp = join(root, randomUUID());
  writeFileSync(temp, id, { flag: 'wx', mode: 0o600 });
  renameSync(temp, file);
}

function lookup(file) {
  if (!existsSync(file)) return null;
  const id = read(file);
  if (!/^[a-f0-9]{64}$/.test(id)) throw new Error('Invalid campaign ID.');
  const prompt = join(root, id, 'prompt.md');
  if (hash(read(prompt)) !== id) throw new Error('Saved prompt changed. Recover or regenerate it.');
  const board = join(root, id, 'scoreboard.md');
  if (file === active && !existsSync(board)) throw new Error('Missing campaign scoreboard. Recover it before resuming.');
  return { id, prompt, board };
}

function dispatch([command, id, ...extra]) {
  if (extra.length || (id !== undefined && !['run', 'checkpoint'].includes(command))) {
    throw new Error('Unexpected arguments.');
  }
  if (command === 'status') return { project, draft: lookup(draft), active: lookup(active) };
  if (command === 'draft') {
    const text = input();
    const digest = hash(text);
    const folder = join(root, digest);
    mkdirSync(folder, { recursive: true, mode: 0o700 });
    const prompt = join(folder, 'prompt.md');
    if (!existsSync(prompt)) writeFileSync(prompt, text, { flag: 'wx', mode: 0o600 });
    if (hash(read(prompt)) !== digest) throw new Error('Prompt integrity check failed.');
    point(draft, digest);
    return lookup(draft);
  }
  if (command === 'run') {
    const record = lookup(draft);
    if (!record || record.id !== id) throw new Error('Supply the exact current draft ID before starting.');
    if (!existsSync(record.board)) {
      writeFileSync(record.board, '# 1000x scoreboard\n\nStarted ' + new Date().toISOString() + '\n',
        { flag: 'wx', mode: 0o600 });
    }
    point(active, id);
    return record;
  }
  if (command === 'resume' || command === 'checkpoint') {
    const record = lookup(active);
    if (!record) throw new Error('No campaign has started in this project.');
    if (command === 'checkpoint') {
      if (record.id !== id) throw new Error('Active campaign changed. Check the project and campaign ID.');
      appendFileSync(record.board, '\n## ' + new Date().toISOString() + '\n\n' + input().trim() + '\n');
    }
    return record;
  }
  throw new Error('Use status, draft, run <id>, resume or checkpoint <id>.');
}

try {
  console.log(JSON.stringify(dispatch(process.argv.slice(2)), null, 2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
