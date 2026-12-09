// Filesystem boundaries for the forward-facing replay, not historical grading.
import {constants,closeSync,fstatSync,lstatSync,mkdirSync,openSync,readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';

export function readRegular(path) {
  if (!lstatSync(path).isFile()) throw Error(`nonregular entry rejected: ${path}`);
  const fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW);
  try {
    if (!fstatSync(fd).isFile()) throw Error(`nonregular descriptor rejected: ${path}`);
    return readFileSync(fd, 'utf8');
  } finally {
    closeSync(fd);
  }
}

function regularPaths(directory, prefix = '') {
  const root = lstatSync(directory);
  if (!root.isDirectory() || root.isSymbolicLink()) throw Error('nonregular directory rejected');
  return readdirSync(directory, {withFileTypes: true}).sort((a, b) => a.name.localeCompare(b.name)).flatMap(entry => {
    const path = join(directory, entry.name);
    const stat = lstatSync(path);
    if (stat.isSymbolicLink() || !stat.isFile() && !stat.isDirectory()) throw Error(`nonregular entry rejected: ${entry.name}`);
    return stat.isDirectory() ? regularPaths(path, `${prefix}${entry.name}/`) : [[`${prefix}${entry.name}`, path]];
  });
}

export function regularSnapshot(directory) {
  // Complete the no-follow tree inspection before reading generated file bytes.
  return regularPaths(directory).map(([relative, path]) => [relative, readRegular(path)]);
}

export function copySnapshot(entries, destination) {
  mkdirSync(destination);
  for (const [name, bytes] of entries) {
    const parts = name.split('/');
    if (parts.some(part => !part || part === '.' || part === '..')) throw Error('invalid snapshot name');
    if (parts.length > 1) mkdirSync(join(destination, ...parts.slice(0, -1)), {recursive: true});
    writeFileSync(join(destination, name), bytes, {flag: 'wx'});
  }
}
