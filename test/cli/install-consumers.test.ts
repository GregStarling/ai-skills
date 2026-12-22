import { execFile } from 'node:child_process';
import { cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { afterEach, beforeEach, expect, it } from 'vitest';

const exec = promisify(execFile);
const root = resolve(import.meta.dirname, '../..');
const consumers = readdirSync(join(root, 'skills')).sort();
const retired = ['delegate', 'refresh-models', 'impact'];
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
  for (const dependency of ['proper-lockfile']) {
    symlinkSync(join(root, 'node_modules', dependency), join(bundle, 'node_modules', dependency), 'junction');
  }
});
afterEach(() => rmSync(sandbox, { recursive: true, force: true }));

function run(args: string[], cwd = project, config = join(home, 'Claude settings'), extra: Record<string, string> = {}) {
  return exec(process.execPath, [join(bundle, 'bin/install-ai-skills.mjs'), ...args], {
    cwd, env: { ...process.env, HOME: home, USERPROFILE: home, CODEX_HOME: join(home, 'Codex settings'),
      CLAUDE_CONFIG_DIR: config, XDG_CONFIG_HOME: join(home, '.config'), DISABLE_TELEMETRY: '1',
      CLAUDE_CODE_DISABLE_SHIP: '', ...extra },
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
  for (const name of retired) {
    expect(consumers).not.toContain(name);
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

// Real copies this repository once published, as { skill: { path: content } }.
const published: Record<string, Record<string, string>> =
  JSON.parse(readFileSync(join(import.meta.dirname, 'retired-published.json'), 'utf8'));

function seed(directory: string, name: string, files = published[name]!) {
  const target = join(directory, name);
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(target, path)), { recursive: true });
    writeFileSync(join(target, path), content);
  }
  return target;
}

function snapshot(directory: string) {
  return readdirSync(directory, { recursive: true, withFileTypes: true }).filter(entry => !entry.isDirectory())
    .map(entry => join(entry.parentPath, entry.name)).sort().map(file => [file, readFileSync(file, 'utf8')]);
}

const keptWarnings = (stderr: string) => stderr.split('\n').filter(line => line.startsWith('Warning: kept '));

const scopes = Object.keys(hosts).flatMap(agent => [['project', agent], ['global', agent]] as const);
function skillsFolder(scope: string, agent: string) {
  if (scope === 'project') return join(project, hosts[agent as keyof typeof hosts], 'skills');
  return agent === 'codex' ? join(home, '.agents/skills') : join(home, 'Claude settings/skills');
}
const install = (scope: string, agent: string) =>
  run([...(scope === 'global' ? ['--global'] : []), '--agent', agent, 'focus']);

it.each(scopes)('keeps your own skill that shares a retired name, with one warning (%s, %s)', async (scope, agent) => {
  const directory = skillsFolder(scope, agent);
  for (const name of retired) {
    const target = seed(directory, name, {
      'SKILL.md': `---\nname: ${name}\ndescription: Our own skill.\n---\nMine\n`, 'data/donors.csv': 'a,b\n', '.notes': 'mine',
    });
    const before = snapshot(target);
    const { stdout, stderr } = await install(scope, agent);
    expect(snapshot(target)).toEqual(before);
    expect(stdout).not.toMatch(/Removed retired|is retired/);
    expect(keptWarnings(stderr)).toHaveLength(1);
    expect(stderr).toContain(`Warning: kept ${target}. `);
    expect(stderr).toMatch(new RegExp(`${name} is retired.*delete it yourself`));
    rmSync(target, { recursive: true });
  }
});

it.each(scopes)('removes published copies of every retired skill (%s, %s)', async (scope, agent) => {
  const directory = skillsFolder(scope, agent);
  for (const name of retired) seed(directory, name);
  const { stdout, stderr } = await install(scope, agent);
  expect(readdirSync(directory)).toEqual(['focus']);
  expect(keptWarnings(stderr)).toEqual([]);
  for (const name of retired) {
    expect(stdout).toContain(`Removed retired ${name} for ${agent} at ${join(directory, name)}`);
  }
});

it.each(scopes)('keeps a published copy that was edited in any way (%s, %s)', async (scope, agent) => {
  const directory = skillsFolder(scope, agent);
  const { 'swarm-policy.md': _dropped, ...missing } = published['delegate']!;
  const edits: [string, Record<string, string>][] = [
    ['impact', { 'SKILL.md': published['impact']!['SKILL.md'] + '\nMy extra rule.\n' }],
    ['impact', { ...published['impact'], 'notes.md': 'mine' }],
    ['refresh-models', { 'SKILL.md': published['impact']!['SKILL.md']! }],
    ['delegate', { ...published['delegate'], 'hosts/codex.md': 'edited' }],
    ['delegate', missing],
  ];
  for (const [name, files] of edits) {
    const target = seed(directory, name, files);
    const before = snapshot(target);
    const { stdout, stderr } = await install(scope, agent);
    expect(snapshot(target)).toEqual(before);
    expect(stdout).not.toContain('Removed retired');
    expect(keptWarnings(stderr)).toHaveLength(1);
    rmSync(target, { recursive: true });
  }
});

it.each(scopes)('never follows a link to or inside a published copy (%s, %s)', async (scope, agent) => {
  const directory = skillsFolder(scope, agent);
  const source = join(sandbox, 'elsewhere');
  for (const name of retired) seed(source, name);
  const before = snapshot(source);
  mkdirSync(join(directory, 'impact'), { recursive: true });
  symlinkSync(join(source, 'refresh-models'), join(directory, 'refresh-models'), 'junction');
  symlinkSync(join(source, 'impact/SKILL.md'), join(directory, 'impact/SKILL.md'));
  const delegate = seed(directory, 'delegate');
  rmSync(join(delegate, 'hosts'), { recursive: true });
  symlinkSync(join(source, 'delegate/hosts'), join(delegate, 'hosts'), 'junction');
  const { stdout, stderr } = await install(scope, agent);
  expect(stdout).not.toContain('Removed retired');
  expect(keptWarnings(stderr)).toHaveLength(3);
  expect(snapshot(source)).toEqual(before);
  for (const path of ['refresh-models', 'impact/SKILL.md', 'delegate/hosts']) {
    expect(lstatSync(join(directory, path)).isSymbolicLink()).toBe(true);
  }
});

it.each([
  '---\nname: user-skill\n---\nname: delegate',
  '---\nname: refresh-models\n---\n',
  '---\nname: delegate\nname: user-skill\n---\n',
  '---\nmetadata:\n  name: delegate\n---\n',
  '---\nname: delegate\n',
  'My notes\n---\nname: delegate\n---\n',
])('warns and preserves a folder with unusual frontmatter %j', async content => {
  const target = seed(skillsFolder('project', 'codex'), 'delegate', { 'SKILL.md': content });
  const { stderr } = await install('project', 'codex');
  expect(stderr).toContain('Warning: kept ' + target);
  expect(readFileSync(join(target, 'SKILL.md'), 'utf8')).toBe(content);
});

it('keeps empty folders and plain files that use a retired name', async () => {
  const directory = skillsFolder('project', 'codex');
  mkdirSync(join(directory, 'refresh-models'), { recursive: true });
  writeFileSync(join(directory, 'impact'), 'mine');
  const { stderr } = await install('project', 'codex');
  expect(keptWarnings(stderr)).toHaveLength(2);
  expect(readdirSync(join(directory, 'refresh-models'))).toEqual([]);
  expect(readFileSync(join(directory, 'impact'), 'utf8')).toBe('mine');
});

it('removes every retired skill on update and leaves a repeat install unchanged', async () => {
  await run([]);
  for (const host of Object.values(hosts)) {
    const directory = join(project, host, 'skills');
    for (const name of retired) seed(directory, name);
    seed(directory, 'user-skill', { 'SKILL.md': '---\nname: user-skill\n---\n' });
    writeFileSync(join(directory, 'debug/SKILL.md'), 'old version');
  }
  const { stdout } = await run([]);
  expect(stdout.match(/^Removed retired /gm)).toHaveLength(2 * retired.length);
  expect(stdout.match(/^Impact is retired\. Its old-data check now lives in Ship\.$/gm)).toHaveLength(2);
  expect(stdout).toContain('Delegate routing (test period)');
  expect(stdout).toContain('UserPromptSubmit');
  expect(stdout).toContain('scripts/audit-context.mjs');
  for (const host of Object.values(hosts)) {
    const directory = join(project, host, 'skills');
    expect(readdirSync(directory).sort()).toEqual([...consumers, 'user-skill'].sort());
    for (const name of consumers) compareTree(join(bundle, 'skills', name), join(directory, name));
  }
  const again = await run([]);
  expect(again.stdout.match(/^Already installed /gm)).toHaveLength(2 * consumers.length);
  expect(again.stdout).not.toMatch(/Removed retired|Impact is retired/);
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

it('says where the check went when asked to install impact', async () => {
  await expect(run(['impact'])).rejects.toThrow(/Unknown skill "impact".*now lives in Ship.*Install ship/);
});

const setting = '{ "skillOverrides": { "ship-local": "off" } }';
const off = JSON.parse(setting);
const on = { skillOverrides: { 'ship-local': 'on' } };
const variable = (value: unknown) => ({ env: { CLAUDE_CODE_DISABLE_SHIP: value } });
const notes = (stdout: string) => stdout.split('\n').filter(line => line.startsWith('Note: '));

it.each([
  ['no settings', undefined, 1],
  ['the documented setting', off, 0],
  ['the documented setting among others', { model: 'x', skillOverrides: { other: 'on', 'ship-local': 'off' } }, 0],
  ['the documented variable', variable('1'), 0],
  ['the variable switched off', variable('0'), 1],
  ['a different override', { skillOverrides: { ship: 'off' } }, 1],
  ['the built-in command left on', on, 1],
  ['a non-string value', { skillOverrides: { 'ship-local': false } }, 1],
  ['a misplaced key', { 'ship-local': 'off' }, 1],
  ['null', null, 1],
  ['a list', [off], 1],
  ['null sections', { skillOverrides: null, env: null }, 1],
  ['broken JSON', setting.slice(0, -1), 1],
  ['an empty file', '', 1],
])('explains the built-in /ship clash only when needed: %s', async (_label, settings, count) => {
  const config = join(home, 'Claude settings');
  const file = join(config, 'settings.json');
  mkdirSync(config);
  const content = typeof settings === 'string' ? settings : JSON.stringify(settings);
  if (settings !== undefined) writeFileSync(file, content);
  const { stdout } = await run(['--global', '--agent', 'claude-code', 'ship']);
  expect(notes(stdout)).toHaveLength(count);
  if (count) {
    expect(notes(stdout)[0]).toContain(setting);
    expect(notes(stdout)[0]).toContain(file);
  }
  if (settings === undefined) expect(existsSync(file)).toBe(false);
  else expect(readFileSync(file, 'utf8')).toBe(content);
});

it('reads project settings for a project install, where the most local value wins', async () => {
  const personal = join(home, 'Claude settings');
  const shared = join(project, '.claude/settings.json');
  const local = join(project, '.claude/settings.local.json');
  mkdirSync(personal);
  mkdirSync(join(project, '.claude'));
  const ship = async (...args: string[]) => notes((await run(['--agent', 'claude-code', ...args, 'ship'])).stdout);
  writeFileSync(shared, setting);
  expect(await ship()).toEqual([]);
  expect(await ship('--global')).toHaveLength(1);
  writeFileSync(local, JSON.stringify(on));
  const [note] = await ship();
  expect(note).toContain(local);
  writeFileSync(join(personal, 'settings.json'), setting);
  expect(await ship()).toHaveLength(1);
  expect(await ship('--global')).toEqual([]);
  expect(readFileSync(shared, 'utf8')).toBe(setting);
  expect(readFileSync(local, 'utf8')).toBe(JSON.stringify(on));
  const shell = await run(['--agent', 'claude-code', 'ship'], project, personal, { CLAUDE_CODE_DISABLE_SHIP: '1' });
  expect(notes(shell.stdout)).toEqual([]);
});

it('finishes the install when a settings path cannot be read as a file', async () => {
  mkdirSync(join(home, 'Claude settings/settings.json'), { recursive: true });
  writeFileSync(join(home, 'Codex settings'), 'not a folder');
  const { stdout } = await run(['ship']);
  expect(notes(stdout)).toHaveLength(1);
  compareTree(join(bundle, 'skills/ship'), join(project, '.claude/skills/ship'));
  compareTree(join(bundle, 'skills/ship'), join(project, '.agents/skills/ship'));
});

it('points out an older Codex /ship prompt on every Ship install and leaves it in place', async () => {
  const prompt = join(home, 'Codex settings/prompts/ship.md');
  mkdirSync(join(prompt, '..'), { recursive: true });
  writeFileSync(prompt, 'my old prompt');
  for (const args of [['ship'], ['ship'], ['--global', 'ship']]) {
    const found = notes((await run(['--agent', 'codex', ...args])).stdout);
    expect(found).toHaveLength(1);
    expect(found[0]).toContain(prompt);
    expect(found[0]).toContain('also runs on /ship');
  }
  expect(readFileSync(prompt, 'utf8')).toBe('my old prompt');
  expect(notes((await run(['--agent', 'codex', 'focus'])).stdout)).toEqual([]);
  expect(notes((await run(['--agent', 'claude-code', 'focus'])).stdout)).toEqual([]);
  expect(notes((await run(['--agent', 'claude-code', 'ship'])).stdout).join()).not.toContain(prompt);
  rmSync(prompt);
  expect(notes((await run(['--agent', 'codex', 'ship'])).stdout)).toEqual([]);
});
