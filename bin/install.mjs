import { appendFile, cp, lstat, mkdir, mkdtemp, readFile, readdir, rename, rm } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import lockfile from 'proper-lockfile';
import { isPublishedCopy, retired } from './retired.mjs';

const impactMoved = 'Impact is retired. Its old-data check now lives in Ship.';

const instruction = 'When I ask you to check how existing software behaves, invoke the installed `verify` skill with the Skill tool before running the check.';

async function configureClaude(directory) {
  const file = join(directory, 'CLAUDE.md');
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const release = await lockfile.lock(file, {
    realpath: false,
    lockfilePath: join(directory, '.verify-install.lock'),
    retries: { retries: 10, minTimeout: 30, maxTimeout: 250 },
  });
  try {
    let content = '';
    try {
      content = await readFile(file, 'utf8');
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
    if (content.split('\n').some(line => line.trim() === instruction)) {
      console.log(`Verify instruction already present in ${file}`);
      return;
    }
    const newline = content.includes('\r\n') ? '\r\n' : '\n';
    const separator = content && !content.endsWith('\n') ? newline : '';
    await appendFile(file, separator + instruction + newline, { mode: 0o600 });
    console.log(`Added Verify instruction to ${file}`);
  } finally {
    await release();
  }
}

async function inspect(path) {
  try {
    return await lstat(path);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

async function checkDirectory(path) {
  const entry = await inspect(path);
  if (entry?.isSymbolicLink()) throw new Error(`${path} is a link. Move it aside before installing.`);
  if (entry && !entry.isDirectory()) throw new Error(`${path} is not a directory.`);
  return entry;
}

async function removeRetired(agent, directory) {
  for (const name of retired) {
    const target = join(directory, name);
    const entry = await inspect(target);
    if (!entry) continue;
    // Only an exact published copy is ours to delete. The name alone proves nothing.
    if (!entry.isDirectory() || !await isPublishedCopy(name, target)) {
      console.warn(`Warning: kept ${target}. This collection's ${name} is retired, but this is not an unedited copy of it. If you do not want it, delete it yourself.`);
      continue;
    }
    await rm(target, { recursive: true });
    console.log(`Removed retired ${name} for ${agent} at ${target}`);
    if (name === 'delegate') {
      console.log('If configured, remove the “Delegate routing (test period)” block from CLAUDE.md, Codex UserPromptSubmit hooks running scripts/audit-context.mjs, and any Delegate helper references in AGENTS.md or other instructions.');
    }
    if (name === 'impact') console.log(impactMoved);
  }
}

const turnsOff = value => /^(1|true)$/i.test(value);

// Claude Code's built-in /ship stops a custom one from loading unless it is turned off:
// https://code.claude.com/docs/en/ship-command-troubleshooting
// Later files win, as in Claude Code. Settings are only read, never written.
async function noteBuiltInShip(files) {
  let [fix] = files;
  let off = false;
  let disabled = turnsOff(process.env.CLAUDE_CODE_DISABLE_SHIP);
  for (const file of files) {
    let settings;
    try {
      settings = JSON.parse(await readFile(file, 'utf8'));
    } catch {
      continue; // Missing or unreadable settings cannot show that it is off.
    }
    const override = settings?.skillOverrides?.['ship-local'];
    if (override !== undefined) {
      off = override === 'off';
      fix = file;
    }
    const variable = settings?.env?.CLAUDE_CODE_DISABLE_SHIP;
    if (variable !== undefined) disabled = turnsOff(variable);
  }
  if (off || disabled) return;
  console.log(`Note: some Claude Code versions replace /ship with a built-in command and do not load this skill. To use this skill, merge { "skillOverrides": { "ship-local": "off" } } into ${fix} (Claude Code 2.1.333 or later) and restart Claude Code. This installer does not change settings.`);
}

async function noteCodexPrompt() {
  const file = join(resolve(process.env.CODEX_HOME?.trim() || join(homedir(), '.codex')), 'prompts', 'ship.md');
  try {
    if (!await inspect(file)) return;
  } catch {
    return; // An unreadable prompts folder must not fail a finished install.
  }
  console.log(`Note: the older Codex prompt ${file} also runs on /ship, so two sets of instructions can apply. Move it out of that folder to use only this skill. This installer does not remove it.`);
}

// Compare the whole tree, including extra files, without following installed links.
async function sameTree(source, target) {
  const entries = await readdir(source, { withFileTypes: true });
  if (entries.length !== (await readdir(target)).length) return false;
  for (const entry of entries) {
    const from = join(source, entry.name);
    const to = join(target, entry.name);
    const existing = await inspect(to);
    if (entry.isDirectory()) {
      if (!existing?.isDirectory() || !await sameTree(from, to)) return false;
    } else if (!existing?.isFile() || !(await readFile(from)).equals(await readFile(to))) {
      return false;
    }
  }
  return true;
}

async function place({ source, target, existing }) {
  const parent = dirname(target);
  await mkdir(parent, { recursive: true });
  const staging = await mkdtemp(join(parent, '.install-'));
  const next = join(staging, 'new');
  const previous = join(staging, 'previous');
  try {
    await cp(source, next, { recursive: true });
    if (existing) await rename(target, previous);
    try {
      await rename(next, target);
    } catch (error) {
      if (existing) await rename(previous, target);
      throw error;
    }
    if (existing) await rm(previous, { recursive: true });
  } finally {
    // A failed rollback must never delete the previous installation.
    if (!await inspect(previous)) await rm(staging, { recursive: true, force: true });
  }
}

export async function install(args, source = fileURLToPath(new URL('../', import.meta.url))) {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      global: { type: 'boolean', short: 'g' },
      agent: { type: 'string', multiple: true },
      help: { type: 'boolean', short: 'h' },
    },
  });
  const folders = await readdir(join(source, 'skills'), { withFileTypes: true });
  const catalog = folders.filter(entry => entry.isDirectory() && !retired.includes(entry.name))
    .map(entry => entry.name).sort();
  if (values.help) {
    console.log(`Usage: install-ai-skills [--global] [--agent <name>]... [skill ...]
Defaults to all skills for both codex and claude-code in the current project.
  -g, --global   Install for your user across projects.
  --agent        Select codex or claude-code. Repeat to select both.
  -h, --help     Show this help.
Rerun to update: installed skills are overwritten with this version.
Even a named install removes unedited copies of this collection's retired delegate,
refresh-models and impact skills for the selected agents and scope. Edited copies and
your own skills with those names are kept. Review old hooks and instructions manually.
Verify for Claude Code also adds an instruction to your personal CLAUDE.md.
Available: ${catalog.join(', ')}`);
    return;
  }

  const skills = new Set(positionals.length ? positionals : catalog);
  for (const name of skills) {
    if (name === 'impact') throw new Error(`Unknown skill "impact". ${impactMoved} Install ship instead.`);
    if (!catalog.includes(name)) throw new Error(`Unknown skill "${name}". Available: ${catalog.join(', ')}`);
    const file = join(source, 'skills', name, 'SKILL.md');
    if (!(await inspect(file))?.isFile()) throw new Error(`Incomplete package: missing ${file}`);
  }
  const agents = new Set(values.agent ?? ['codex', 'claude-code']);
  for (const name of agents) {
    if (name !== 'codex' && name !== 'claude-code') {
      throw new Error(`Unknown agent "${name}". Use --agent codex or --agent claude-code.`);
    }
  }
  const cwd = process.cwd();
  if (!values.global && await inspect(join(cwd, 'bin/install-ai-skills.mjs')) && await inspect(join(cwd, 'skills'))) {
    throw new Error('Run the installer from your target project, outside the ai-skills checkout.');
  }

  const claude = resolve(process.env.CLAUDE_CONFIG_DIR?.trim() || join(homedir(), '.claude'));
  const configure = agents.has('claude-code') && skills.has('verify');
  if (configure) {
    await checkDirectory(claude);
    const file = join(claude, 'CLAUDE.md');
    const entry = await inspect(file);
    if (entry && !entry.isFile()) throw new Error(`${file} must be a regular file, not a link or directory.`);
  }

  // Preflight every selected host before changing any of them.
  const plan = [];
  const destinations = new Map();
  for (const agent of agents) {
    const base = agent === 'codex' ? join(values.global ? homedir() : cwd, '.agents')
      : values.global ? claude : join(cwd, '.claude');
    await checkDirectory(base);
    await checkDirectory(join(base, 'skills'));
    destinations.set(agent, join(base, 'skills'));
    for (const skill of skills) {
      const from = join(source, 'skills', skill);
      const target = join(base, 'skills', skill);
      const existing = await checkDirectory(target);
      if (existing) {
        if (!(await inspect(join(target, 'SKILL.md')))?.isFile()) {
          throw new Error(`${target} has no regular SKILL.md. Move it aside before installing.`);
        }
        if (await sameTree(from, target)) {
          console.log(`Already installed ${skill} for ${agent} at ${target}`);
          continue;
        }
      }
      plan.push({ agent, skill, source: from, target, existing });
    }
  }
  for (const item of plan) {
    await place(item);
    console.log(`${item.existing ? 'Updated' : 'Installed'} ${item.skill} for ${item.agent} at ${item.target}`);
  }
  if (configure) await configureClaude(claude);
  for (const [agent, directory] of destinations) await removeRetired(agent, directory);
  if (skills.has('ship')) {
    if (agents.has('claude-code')) {
      const files = [join(claude, 'settings.json')];
      if (!values.global) files.push(join(cwd, '.claude/settings.json'), join(cwd, '.claude/settings.local.json'));
      await noteBuiltInShip(files);
    }
    if (agents.has('codex')) await noteCodexPrompt();
  }
}
