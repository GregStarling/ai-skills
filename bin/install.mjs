import { appendFile, mkdir, readFile, readdir } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import lockfile from 'proper-lockfile';

const instruction = 'When I ask you to check how existing software behaves, invoke the installed `verify` skill with the Skill tool before running the check.';

async function configureClaude() {
  const directory = process.env.CLAUDE_CONFIG_DIR?.trim() || join(homedir(), '.claude');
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

export async function install(args, source = 'GregStarling/ai-skills') {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      global: { type: 'boolean', short: 'g' },
      agent: { type: 'string', multiple: true },
      help: { type: 'boolean', short: 'h' },
    },
  });
  if (values.help) {
    console.log('Usage: install-ai-skills [--global] [--agent <name>]... [skill ...]');
    return;
  }

  const folders = await readdir(new URL('../skills/', import.meta.url), { withFileTypes: true });
  const catalog = folders.filter(entry => entry.isDirectory() && entry.name !== 'refresh-models').map(entry => entry.name);
  const skills = positionals.length ? positionals : catalog;
  for (const name of skills) {
    if (!catalog.includes(name)) throw new Error(`Unknown skill "${name}". Available: ${catalog.join(', ')}`);
  }
  // The engine can run without the installer's optional dependency on older Node releases.
  const { installSkills } = await import('skills').catch(error => {
    if (error.code === 'ERR_MODULE_NOT_FOUND') {
      throw new Error('The installer needs the skills package. Use Node.js 22.20+ LTS and enable optional npm dependencies.', { cause: error });
    }
    throw error;
  });
  const result = await installSkills(source, {
    skills,
    agents: values.agent ?? ['codex', 'claude-code'],
    scope: values.global ? 'global' : 'project',
    mode: 'copy',
  });

  for (const target of result.installed) console.log(`Installed ${target.skill} for ${target.agent} at ${target.path}`);
  for (const target of result.skipped) console.error(`Skipped ${target.skill} for ${target.agent}: ${target.reason}`);
  for (const failure of result.failed) console.error(failure.message);
  if (result.failed.length || result.skipped.length) process.exitCode = 1;
  if (result.installed.some(target => target.skill === 'verify' && target.agent === 'claude-code')) {
    await configureClaude();
  }
}
