// Retired one-time historical capture, retained only to prevent accidental reuse.
// The measured artifacts and their digests have already been finalized.
import {existsSync} from 'node:fs';
import {join} from 'node:path';
if (existsSync(join(import.meta.dirname, 'results-final.json'))) {
  throw Error('historical finalization already completed; evidence is immutable');
}
throw Error('one-time historical capture is retired; use run-pilot.mjs with a fresh replay output');
