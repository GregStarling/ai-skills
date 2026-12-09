import { createClient } from './client.mjs';
const args = process.argv.slice(2);
if (args.length && (args.length !== 2 || args[0] !== '--retries')) {
  console.error('Usage: node cli.mjs [--retries N]'); process.exit(2);
}
const retries = args.length ? Number(args[1]) : undefined;
let attempts = 0;
try {
  await createClient({ retries }).request(async () => { attempts++; throw new Error('offline'); });
} catch (error) {
  console.log(JSON.stringify({ retries: retries ?? 2, attempts, error: error.message }));
  if (error.message !== 'offline') process.exitCode = 2;
}
