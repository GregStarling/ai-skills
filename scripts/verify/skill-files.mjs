import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {statSync} from 'node:fs';
import {isBuiltin} from 'node:module';
import {dirname, isAbsolute, relative, resolve, sep} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

export function inside(root, file) {
  const rel = relative(root, file);
  return rel !== '..' && !rel.startsWith('..'+sep) && !isAbsolute(rel);
}

// High-confidence literal patterns, including Ship's token families. Never echo
// the matched bytes or a source excerpt into a public CI log.
const secrets = [
  /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b|-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----/,
  /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{22,})/,
  /\b(?:sk|rk)[-_][A-Za-z0-9_-]{20,}|\bxox[abprs]-[A-Za-z0-9-]{10,}/,
  /\b(?:[\w-]*[_-])?(?:api[_-]?key|secret|password|token)["']?\s*[:=]\s*["'][\w.+/-]{12,}["']/i,
];

export function checkContent(file, source) {
  assert.ok(!secrets.some(pattern => pattern.test(source)), `Possible secret in ${file}`);
  assert.ok(!/(?:\/(?:Users|home)\/[^/\s]+(?:\/|\b)|[a-z]:[\\/]+Users[\\/]+)/i.test(source), `Machine-specific path in ${file}`);
  // Permit the policy's explicit prohibitions, including wrapped lines.
  const text = source.replace(/\r?\n/g, ' ');
  for (const match of text.matchAll(/\bfable\b/ig)) {
    const prefix = text.slice(Math.max(0, match.index-80), match.index);
    const prohibition = /(?:never(?: selects?| use| launch(?: `fable` or any)?)?|exclude|cannot (?:authorize|re-enable)|does not authorize Astra or|do not relabel old Astra or)\s+`?(?:claude-)?$/i;
    assert.ok(file.endsWith('.md') && prohibition.test(prefix), `Prohibited model in ${file}`);
  }
}

export function checkImports(root, path, source) {
  for (const [,specifier] of source.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)['"`]([^'"`]+)['"`]/g)) {
    if (specifier.startsWith('node:')) {
      assert.ok(isBuiltin(specifier), `Unknown Node builtin: ${specifier}`);
      continue;
    }
    assert.ok(/^\.\.?\//.test(specifier), `Consumer helper must import only node: or relative modules: ${relative(root,path)} imports '${specifier}'`);
    const linked = fileURLToPath(new URL(specifier, pathToFileURL(path)));
    assert.ok(inside(root,linked), `External consumer import: ${specifier}`);
    assert.ok(statSync(linked,{throwIfNoEntry:false})?.isFile(), `Missing consumer import: ${specifier}`);
  }
}

export function checkSyntax(path, file) {
  // Parse, never execute the skill's code. Node-invoked modules need read
  // access only. A directly invoked script also needs its executable bit.
  const commands = {
    mjs:[process.execPath,'--check'], js:[process.execPath,'--check'], cjs:[process.execPath,'--check'],
    sh:['bash','-n'], bash:['bash','-n'],
    py:['python3','-I','-c','import sys; compile(open(sys.argv[1],"rb").read(), sys.argv[1], "exec")'],
  };
  const ext = file.split('.').at(-1);
  if (!Object.hasOwn(commands,ext)) return;
  const [command,...args] = commands[ext];
  const result = spawnSync(command,[...args,path],{encoding:'utf8'});
  if (result.error) throw result.error;
  assert.equal(result.status,0,`Invalid syntax: ${file}`);
}

export function markdownLinks(root, path, source, delegate) {
  const links = [];
  function add(target, base = dirname(path)) {
    if (/^(https?:|mailto:|#)/i.test(target)) return;
    const linked = resolve(base,decodeURIComponent(target.split(/[?#]/)[0]));
    assert.ok(inside(root,linked),`External consumer dependency: ${target}`);
    assert.ok(statSync(linked,{throwIfNoEntry:false}),`Missing copied reference: ${target}`);
    links.push(linked);
  }
  for (const [,target] of source.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)) add(target);
  const definitions = new Set();
  for (const [,id,target] of source.matchAll(/^ {0,3}\[([^\]\n]+)\]:\s*<?([^>\s]+)/gm)) {
    definitions.add(id.trim().toLowerCase());
    add(target);
  }
  for (const [,label,id] of source.matchAll(/\[([^\]\n]+)\]\[([^\]\n]*)\]/g)) {
    assert.ok(definitions.has((id || label).trim().toLowerCase()), `Missing link definition: ${id || label}`);
  }
  // Include documented commands even if there is no Markdown hyperlink.
  for (const [,command,prefix,target] of source.matchAll(/(?:^|[\s`])((?:node|bash|sh|python3)\s+)?["']?(<[^>\n]+>\/|\.\/)?(scripts\/[\w./-]+\.(?:[cm]?js|sh|bash|py))\b/gm)) {
    add(target,root);
    assert.ok(statSync(resolve(root,target)).isFile(), `Expected script file: ${target}`);
    if (!command && prefix === './' && process.platform !== 'win32') {
      assert.ok(statSync(resolve(root,target)).mode & 0o111, `Direct invocation requires executable: ${target}`);
    }
  }
  for (const [,quoted] of source.matchAll(/`([A-Za-z0-9_./-]+\.(?:md|mjs))`/g)) {
    if (!delegate && !quoted.startsWith('references/')) continue;
    const local = resolve(dirname(path),quoted);
    add(quoted,inside(root,local) && statSync(local,{throwIfNoEntry:false}) ? dirname(path) : root);
  }
  return links;
}
