import {execFileSync} from 'node:child_process';
import {mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {expect, it} from 'vitest';

it('installs every validated consumer file byte-for-byte on both hosts offline', () => {
  const sandbox = mkdtempSync(join(tmpdir(), 'collection-install-'));
  try {
    const home = join(sandbox, 'home');
    const project = join(sandbox, 'project');
    mkdirSync(home);
    mkdirSync(project);
    const installer = pathToFileURL(resolve('bin/install.mjs')).href;
    const script = `import {install} from ${JSON.stringify(installer)}; await install([], process.argv[1]);`;
    execFileSync(process.execPath, ['--input-type=module', '-e', script, resolve('.')], {
      cwd: project,
      env: {HOME:home, USERPROFILE:home, CODEX_HOME:join(home,'.codex'), CLAUDE_CONFIG_DIR:join(home,'.claude'),
        XDG_CONFIG_HOME:join(home,'.config'), DISABLE_TELEMETRY:'1', npm_config_offline:'true'},
    });
    const consumers = readdirSync('skills', {withFileTypes:true})
      .filter(entry => entry.isDirectory() && entry.name !== 'refresh-models').map(entry => entry.name).sort();
    for (const host of ['.agents', '.claude']) {
      const installed = join(project, host, 'skills');
      expect(readdirSync(installed).sort()).toEqual(consumers);
      for (const name of consumers) {
        const source = join('skills', name);
        for (const file of readdirSync(source, {recursive:true, withFileTypes:true})) {
          if (!file.isFile()) continue;
          const original = join(file.parentPath, file.name);
          const copy = join(project, host, original);
          expect(readFileSync(copy).equals(readFileSync(original)), copy).toBe(true);
        }
      }
    }
  } finally {
    rmSync(sandbox, {recursive:true, force:true});
  }
});
