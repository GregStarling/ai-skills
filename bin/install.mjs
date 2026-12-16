import { appendFile, cp, lstat, mkdir, mkdtemp, readFile, readdir, rename, rm } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import lockfile from 'proper-lockfile';
import { isMap, parseDocument } from 'yaml';

const retired = ['delegate', 'refresh-models'];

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

async function matchesRetiredSkill(target, name) {
  const file = join(target, 'SKILL.md');
  if (!(await inspect(file))?.isFile()) return false;
  const source = await readFile(file, 'utf8');
  const header = /^---[ \t]*\r?\n([\s\S]*?)^---[ \t]*\r?$/m.exec(source);
  if (!header || header.index !== 0) return false;
  const doc = parseDocument(header[1]);
  return !doc.errors.length && !doc.warnings.length && isMap(doc.contents) && doc.get('name') === name;
}

async function removeRetired(agent, directory) {
  for (const name of retired) {
    const target = join(directory, name);
    try {
      const entry = await inspect(target);
      if (!entry) continue;
      if (!entry.isDirectory() || !await matchesRetiredSkill(target, name)) {
        console.warn(`Warning: kept ${target}. Expected a real directory with a regular SKILL.md named ${name} in frontmatter.`);
        continue;
      }
    } catch (error) {
      console.warn(`Warning: kept ${target}. Could not verify the retired skill (${error.code ?? 'invalid frontmatter'}).`);
      continue;
    }
    await rm(target, { recursive: true });
    console.log(`Removed retired ${name} for ${agent} at ${target}`);
    if (name === 'delegate') {
      console.log('If configured, remove the “Delegate routing (test period)” block from CLAUDE.md, Codex UserPromptSubmit hooks running scripts/audit-context.mjs, and any Delegate helper references in AGENTS.md or other instructions.');
    }
  }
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
Even a named install removes matching retired delegate and refresh-models copies
for the selected agents and scope. Review old hooks and instructions manually.
Verify for Claude Code also adds an instruction to your personal CLAUDE.md.
Available: ${catalog.join(', ')}`);
    return;
  }

  const skills = new Set(positionals.length ? positionals : catalog);
  for (const name of skills) {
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
}
