import { execFile } from 'node:child_process';
import { cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { afterEach, beforeEach, expect, it } from 'vitest';

const exec = promisify(execFile);
const root = resolve(import.meta.dirname, '../..');
const consumers = readdirSync(join(root, 'skills')).sort();
const hosts = { codex: '.agents', 'claude-code': '.claude' };
let sandbox: string;
let home: string;
let project: string;
let bundle: string;

beforeEach(() => {
  sandbox = realpathSync(mkdtempSync(join(tmpdir(), 'gx-c1-')));
  home = join(sandbox, 'home');
  project = join(sandbox, 'new project');
  bundle = join(sandbox, 'package');
  mkdirSync(home);
  mkdirSync(project);
  // A fresh npm install with optional dependencies omitted and no engine build.
  for (const dir of ['bin', 'skills']) cpSync(join(root, dir), join(bundle, dir), { recursive: true });
  mkdirSync(join(bundle, 'node_modules'));
  for (const dependency of ['proper-lockfile', 'yaml']) {
    symlinkSync(join(root, 'node_modules', dependency), join(bundle, 'node_modules', dependency), 'junction');
  }
});
afterEach(() => rmSync(sandbox, { recursive: true, force: true }));

function run(args: string[], cwd = project, config = join(home, 'Claude settings')) {
  return exec(process.execPath, [join(bundle, 'bin/install-ai-skills.mjs'), ...args], {
    cwd, env: { ...process.env, HOME: home, USERPROFILE: home, CODEX_HOME: join(home, 'Codex settings'),
      CLAUDE_CONFIG_DIR: config, XDG_CONFIG_HOME: join(home, '.config'), DISABLE_TELEMETRY: '1' },
  });
}

function compareTree(expected: string, actual: string) {
  expect(readdirSync(actual).sort()).toEqual(readdirSync(expected).sort());
  for (const name of readdirSync(expected)) {
    const source = join(expected, name);
    const copy = join(actual, name);
    expect(lstatSync(copy).isSymbolicLink()).toBe(false);
    if (lstatSync(source).isDirectory()) compareTree(source, copy);
    else expect(readFileSync(copy).equals(readFileSync(source)), copy).toBe(true);
  }
}

it.each(Object.entries(hosts))('installs each bundled consumer alone and together for %s', async (agent, dir) => {
  for (const names of [...consumers.map(name => [name]), []]) {
    const cwd = mkdtempSync(join(sandbox, 'project '));
    await run(['--agent', agent, ...names], cwd);
    const target = join(cwd, dir, 'skills');
    expect(readdirSync(cwd)).toEqual([dir]);
    const expected = names.length ? names : consumers;
    expect(readdirSync(target).sort()).toEqual(expected);
    for (const name of expected) compareTree(join(bundle, 'skills', name), join(target, name));
  }
  for (const name of ['delegate', 'refresh-models']) {
    await expect(run(['--agent', agent, name])).rejects.toThrow(/Unknown skill/);
  }
  expect(readdirSync(project)).toEqual([]);
}, 30_000);

it('updates an earlier installation in place by overwriting it, including obsolete files', async () => {
  const folder = join(project, '.claude/skills/verify');
  mkdirSync(folder, { recursive: true });
  writeFileSync(join(folder, 'SKILL.md'), 'previous version');
  writeFileSync(join(folder, 'obsolete'), 'removed by the update');
  const { stdout } = await run(['debug', 'verify']);
  expect(stdout).toMatch(/Updated verify for claude-code/);
  expect(stdout).toMatch(/Installed debug for claude-code/);
  compareTree(join(bundle, 'skills/verify'), folder);
  expect(existsSync(join(folder, 'obsolete'))).toBe(false);
  const again = await run(['verify']);
  expect(again.stdout).toMatch(/Already installed verify for claude-code/);
  compareTree(join(bundle, 'skills/verify'), folder);
});

it('refuses a non-skill folder before changing any host', async () => {
  const folder = join(project, '.claude/skills/verify');
  mkdirSync(folder, { recursive: true });
  writeFileSync(join(folder, 'notes'), 'mine');
  await expect(run(['debug', 'verify'])).rejects.toThrow(/verify.*SKILL\.md/);
  expect(readFileSync(join(folder, 'notes'), 'utf8')).toBe('mine');
  expect(existsSync(join(project, '.agents'))).toBe(false);
  expect(existsSync(join(project, '.claude/skills/debug'))).toBe(false);
  expect(existsSync(join(home, 'Claude settings/CLAUDE.md'))).toBe(false);
});

it('protects unrelated paths, including linked skills roots and Claude instructions', async () => {
  const skills = join(project, '.agents/skills');
  const target = join(skills, 'cto');
  mkdirSync(skills, { recursive: true });
  writeFileSync(target, 'mine');
  await expect(run(['cto'])).rejects.toThrow(/cto.*directory/);
  expect(readFileSync(target, 'utf8')).toBe('mine');
  rmSync(target);
  symlinkSync(home, target, 'junction');
  await expect(run(['cto'])).rejects.toThrow(/cto.*link/);
  rmSync(target);
  symlinkSync(home, join(project, '.claude'), 'junction');
  await expect(run(['cto'])).rejects.toThrow(/\.claude.*link/);
  expect(readdirSync(home)).toEqual([]);
  const file = join(home, 'CLAUDE.md');
  mkdirSync(file);
  await expect(run(['--agent', 'claude-code', 'verify'], mkdtempSync(join(sandbox, 'other')), home))
    .rejects.toThrow(/CLAUDE\.md.*file/);
});

it('rejects wrong targets and lists the supported choices before making changes', async () => {
  await expect(run(['--agent', 'claude', 'verify'])).rejects.toThrow(/claude.*codex.*claude-code/);
  await expect(run(['--agent'])).rejects.toThrow(/--agent/);
  await expect(run(['--target', 'foo'])).rejects.toThrow(/--target/);
  await expect(run(['debug', '../cto'])).rejects.toThrow(/Unknown skill.*cto/);
  expect(readdirSync(project)).toEqual([]);
  expect(readdirSync(home)).toEqual([]);
});

it('keeps the source checkout inert', async () => {
  await expect(run(['cto'], bundle)).rejects.toThrow(/checkout/);
  expect(existsSync(join(bundle, '.agents'))).toBe(false);
});

it('keeps help, the catalog, both invocation forms and the install guide aligned', async () => {
  const { stdout } = await run(['-h']);
  const readme = readFileSync(join(root, 'README.md'), 'utf8');
  const guide = readFileSync(join(root, 'docs/install.md'), 'utf8');
  const rows = [...readme.matchAll(/\| `([a-z0-9-]+)` \| `\$\1` \| `\/\1` \|/g)];
  expect(rows.map(row => row[1]).sort()).toEqual(consumers);
  expect(stdout).toContain('Available: ' + consumers.join(', '));
  expect(stdout).toContain('Rerun to update');
  for (const name of consumers) {
    expect(readme).toContain('](skills/' + name + '/');
    expect(guide).toContain('`$' + name + '`');
  }
  expect(readdirSync(project)).toEqual([]);
});

it('refuses linked personal instructions before copying any skill', async () => {
  const other = join(sandbox, 'other');
  mkdirSync(other);
  symlinkSync(other, join(home, 'CLAUDE.md'), 'junction');
  await expect(run(['verify'], project, home)).rejects.toThrow(/CLAUDE\.md.*link/);
  expect(readdirSync(project)).toEqual([]);
  expect(readdirSync(other)).toEqual([]);
});

function seed(directory: string, name: string, content = `---\nname: ${name}\n---\n`) {
  const target = join(directory, name);
  mkdirSync(target, { recursive: true });
  writeFileSync(join(target, 'SKILL.md'), content);
  return target;
}

it('removes both retired skills on update and leaves a repeat install unchanged', async () => {
  await run([]);
  for (const host of Object.values(hosts)) {
    const directory = join(project, host, 'skills');
    seed(directory, 'delegate');
    seed(directory, 'refresh-models', '---\r\nname: "refresh-models"\r\n---\r\nOld copy');
    seed(directory, 'user-skill');
    writeFileSync(join(directory, 'debug/SKILL.md'), 'old version');
  }
  const { stdout } = await run([]);
  expect(stdout.match(/^Removed retired /gm)).toHaveLength(4);
  expect(stdout).toContain('Delegate routing (test period)');
  expect(stdout).toContain('UserPromptSubmit');
  expect(stdout).toContain('scripts/audit-context.mjs');
  for (const [agent, host] of Object.entries(hosts)) {
    const directory = join(project, host, 'skills');
    for (const name of ['delegate', 'refresh-models']) {
      expect(stdout).toContain(`Removed retired ${name} for ${agent} at ${join(directory, name)}`);
    }
    expect(readdirSync(directory).sort()).toEqual([...consumers, 'user-skill'].sort());
    for (const name of consumers) compareTree(join(bundle, 'skills', name), join(directory, name));
  }
  const again = await run([]);
  expect(again.stdout.match(/^Already installed /gm)).toHaveLength(2 * consumers.length);
  expect(again.stdout).not.toContain('Removed retired');
});

it.each([
  '---\nname: user-skill\n---\nname: delegate',
  '---\nname: refresh-models\n---\n',
  '---\nname: delegate\nname: user-skill\n---\n',
  '---\nmetadata:\n  name: delegate\n---\n',
  '---\nname: delegate\n',
  'My notes\n---\nname: delegate\n---\n',
])('warns and preserves a folder with unverified frontmatter %j', async content => {
  const target = seed(join(project, '.agents/skills'), 'delegate', content);
  const { stderr } = await run(['--agent', 'codex', 'debug']);
  expect(stderr).toContain('Warning: kept ' + target);
  expect(readFileSync(join(target, 'SKILL.md'), 'utf8')).toBe(content);
});

it('leaves linked folders, linked or absent manifests and non-directories alone', async () => {
  const source = seed(home, 'delegate');
  const codex = join(project, '.agents/skills');
  const claude = join(project, '.claude/skills');
  mkdirSync(join(codex, 'refresh-models'), { recursive: true });
  mkdirSync(join(claude, 'delegate'), { recursive: true });
  symlinkSync(source, join(codex, 'delegate'), 'junction');
  symlinkSync(join(source, 'SKILL.md'), join(claude, 'delegate/SKILL.md'));
  writeFileSync(join(claude, 'refresh-models'), 'mine');
  const { stderr } = await run(['debug']);
  expect(stderr.match(/^Warning: kept /gm)).toHaveLength(4);
  expect(lstatSync(join(codex, 'delegate')).isSymbolicLink()).toBe(true);
  expect(lstatSync(join(claude, 'delegate/SKILL.md')).isSymbolicLink()).toBe(true);
  expect(readdirSync(source)).toEqual(['SKILL.md']);
  expect(readdirSync(join(codex, 'refresh-models'))).toEqual([]);
  expect(readFileSync(join(claude, 'refresh-models'), 'utf8')).toBe('mine');
});

it('cleans only the selected agent and scope on a named install without editing configuration', async () => {
  const config = join(home, 'Claude settings');
  const selected = seed(join(config, 'skills'), 'delegate');
  const others = [home, project].map(base => seed(join(base, '.agents/skills'), 'delegate'));
  others.push(seed(join(project, '.claude/skills'), 'delegate'));
  for (const file of ['CLAUDE.md', 'AGENTS.md', 'settings.json']) writeFileSync(join(config, file), 'unchanged');
  await run(['--global', '--agent', 'claude-code', 'focus']);
  expect(existsSync(selected)).toBe(false);
  expect(readdirSync(join(config, 'skills'))).toEqual(['focus']);
  for (const path of others) expect(existsSync(path)).toBe(true);
  for (const file of ['CLAUDE.md', 'AGENTS.md', 'settings.json']) expect(readFileSync(join(config, file), 'utf8')).toBe('unchanged');
});
