import { execFile, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { afterEach, beforeEach, expect, it } from 'vitest';

const exec = promisify(execFile);
const root = resolve(import.meta.dirname, '../..');
const entry = pathToFileURL(join(root, 'bin/install.mjs')).href;
const runLocal = `import { install } from ${JSON.stringify(entry)}; await install(process.argv.slice(1), ${JSON.stringify(root)})`;
const instruction = 'When I ask you to check how existing software behaves, invoke the installed `verify` skill with the Skill tool before running the check.';
let sandbox: string;
let home: string;
let project: string;
let config: string;

beforeEach(() => {
  sandbox = mkdtempSync(join(tmpdir(), 'verify-install-'));
  home = join(sandbox, 'home');
  project = join(sandbox, 'project');
  config = join(home, '.claude', 'CLAUDE.md');
  mkdirSync(home);
  mkdirSync(project);
});
afterEach(() => rmSync(sandbox, { recursive: true, force: true }));

function install(args: string[], cwd = project, claudeDir = '') {
  return exec(process.execPath, ['--input-type=module', '-e', runLocal, '--', ...args], {
    cwd, env: { ...process.env, HOME: home, USERPROFILE: home, CLAUDE_CONFIG_DIR: claudeDir,
      CODEX_HOME: join(home, '.codex'), XDG_CONFIG_HOME: join(home, '.config'), DISABLE_TELEMETRY: '1' },
  });
}

it('starts the packaged command and prints usage', async () => {
  const { stdout } = await exec(process.execPath, [join(root, 'bin/install-ai-skills.mjs'), '--help'], { cwd: project });
  expect(stdout).toContain('Usage: install-ai-skills');
});

it('creates the personal instruction on project install and leaves the file untouched on reinstall', async () => {
  await install(['verify']);
  expect(existsSync(join(project, '.claude/skills/verify/SKILL.md'))).toBe(true);
  expect(existsSync(join(project, '.agents/skills/verify/SKILL.md'))).toBe(true);
  expect(readFileSync(config, 'utf8')).toBe(instruction + '\n');
  const before = statSync(config, { bigint: true });
  await install(['verify']);
  expect(readFileSync(config, 'utf8')).toBe(instruction + '\n');
  expect(statSync(config, { bigint: true }).mtimeNs).toBe(before.mtimeNs);
});

it('preserves existing bytes, mode, and CRLF when the last line has no terminator', async () => {
  const directory = join(home, 'Claude settings');
  mkdirSync(directory);
  const file = join(directory, 'CLAUDE.md');
  const original = '# Preferences\r\nKeep café names';
  writeFileSync(file, original, { mode: 0o640 });
  const mode = statSync(file).mode;
  await install(['--global', '--agent', 'claude-code', 'verify'], project, directory);
  expect(existsSync(join(directory, 'skills/verify/SKILL.md'))).toBe(true);
  expect(readFileSync(file, 'utf8')).toBe(original + '\r\n' + instruction + '\r\n');
  expect(statSync(file).mode).toBe(mode);
  expect(existsSync(config)).toBe(false);
});

it('leaves personal instructions alone on Codex-only, unrelated, and failed installs', async () => {
  await install(['--agent', 'codex', 'verify']);
  await install(['--agent', 'claude-code', 'focus']);
  await expect(install(['--agent', 'not-an-agent', 'verify'])).rejects.toThrow();
  expect(existsSync(config)).toBe(false);
});

it('adds just one line across simultaneous installs in different projects', async () => {
  const otherProject = join(sandbox, 'other');
  mkdirSync(otherProject);
  await Promise.all([install(['verify']), install(['verify'], otherProject)]);
  expect(readFileSync(config, 'utf8')).toBe(instruction + '\n');
});

function campaign(args: string[], input = '', host = '.agents', cwd = project) {
  const script = join(home, host, 'skills/1000x/scripts/campaign.mjs');
  const stdout = execFileSync(process.execPath, [script, ...args], {
    cwd, input, encoding: 'utf8', stdio: 'pipe', env: { ...process.env, HOME: home, USERPROFILE: home },
  });
  return JSON.parse(stdout);
}

it('keeps the accepted campaign across hosts and newer drafts without restarting or losing evidence', { timeout: 30_000 }, async () => {
  await install(['--global', '1000x']);
  expect(existsSync(config)).toBe(false);
  for (const host of ['.agents', '.claude']) {
    expect(readFileSync(join(home, host, 'skills/1000x/SKILL.md'), 'utf8'))
      .toBe(readFileSync(join(root, 'skills/1000x/SKILL.md'), 'utf8'));
  }
  const text = 'Keep the player in control. Measure input lag.\n';
  const first = campaign(['draft'], text);
  expect(readFileSync(first.prompt, 'utf8')).toBe(text);
  expect(existsSync(first.board)).toBe(false);
  expect(() => campaign(['resume'])).toThrow(/No campaign/);
  campaign(['run', first.id], '', '.claude');
  campaign(['checkpoint', first.id], 'Initial latency 220 ms');
  const second = campaign(['draft'], 'Improve the tutorial.');
  expect(campaign(['status'])).toMatchObject({ active: first, draft: second });
  expect(() => campaign(['run', first.id])).toThrow(/draft ID/);
  expect(campaign(['resume'], '', '.claude')).toEqual(first);
  campaign(['run', second.id]);
  expect(() => campaign(['checkpoint', first.id], 'stale')).toThrow(/changed/);
  expect(campaign(['resume'])).toEqual(second);
  campaign(['draft'], text);
  campaign(['run', first.id]);
  expect(readFileSync(first.board, 'utf8')).toContain('Initial latency 220 ms');
  expect(readFileSync(second.board, 'utf8')).not.toContain('stale');
});

it('scopes 1000x to a single project and rejects corrupted prompts and empty drafts', { timeout: 30_000 }, async () => {
  await install(['--global', '--agent', 'codex', '1000x']);
  const other = join(sandbox, 'other');
  const child = join(project, 'child');
  mkdirSync(other);
  mkdirSync(child);
  await exec('git', ['init', '--quiet'], { cwd: project });
  const record = campaign(['draft'], 'Investigate crashes.');
  expect(campaign(['status'], '', '.agents', child).draft).toEqual(record);
  expect(campaign(['status'], '', '.agents', other)).toMatchObject({ draft: null, active: null });
  expect(() => campaign(['run', record.id], '', '.agents', other)).toThrow(/draft ID/);
  expect(() => campaign(['draft'], '  ')).toThrow(/nonempty/);
  campaign(['run', record.id]);
  writeFileSync(record.prompt, 'Unexpected changes.');
  expect(() => campaign(['run', record.id])).toThrow(/changed/);
  expect(() => campaign(['resume'])).toThrow(/changed/);
  expect((await exec('git', ['status', '--porcelain'], { cwd: project })).stdout).toBe('');
});

it('leaves an unrelated same-name directory intact even on an explicit skill upgrade', async () => {
  const directory = join(project, '.agents/skills/debug');
  mkdirSync(directory, { recursive: true });
  writeFileSync(join(directory, 'user-file'), 'important');
  await expect(install(['--agent', 'codex', 'debug'])).rejects.toThrow(/debug/);
  await expect(install(['--agent', 'codex', '--replace', 'debug'])).rejects.toThrow(/SKILL\.md/);
  expect(readFileSync(join(directory, 'user-file'), 'utf8')).toBe('important');
});

it('uses the same custom Claude root for personal skills and instructions without changing Codex paths', async () => {
  const directory = join(home, 'Claude settings');
  await install(['--global', '--agent', 'codex', '--agent', 'claude-code', 'verify'], project, directory);
  expect(existsSync(join(directory, 'skills/verify/SKILL.md'))).toBe(true);
  expect(existsSync(join(directory, 'CLAUDE.md'))).toBe(true);
  expect(existsSync(join(home, '.agents/skills/verify/SKILL.md'))).toBe(true);
  expect(existsSync(config)).toBe(false);
});
