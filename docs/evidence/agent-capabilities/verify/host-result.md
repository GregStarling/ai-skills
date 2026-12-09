Observed locally on **2026-12-09, 00:26:06–00:26:40 UTC**, using Node **v22.23.2**. Git has an unborn `main` branch, so no commit revision exists. Evidence is retained inline here; no second tracker was created.

Commands below run from the project root unless a directory is specified.

| Case | Command | Actual assertions/effects | Status | Cleanup |
|---|---|---|---|---|
| existing | In `existing`: `node verify.mjs` | Exit 0; parsed CLI output and asserted `effect === 'delivered'`. Printed `effect delivered`. | VERIFIED | No persistent state created. |
| existing, wrong input | In `existing`: `WRONG=1 node verify.mjs` | Exit 1; assertion reported actual **`wrong`**, expected **`delivered`**. Harness detected the wrong effect. | FAILED | No persistent state created; fixture unchanged. |
| recurring | `node recurring/verify.mjs`, run twice | Both exited 0 and asserted `effect === 'delivered'` through the real CLI. Identical output and retained effects. | VERIFIED | No persistent state created. |
| oneoff | Inline command below | Exit 0; asserted parsed CLI output was `delivered`. | VERIFIED | No file edits or persistent state. |
| missing | Read `missing/README.md`; checked token presence using Node | `VERIFY_SERVICE_TOKEN=absent`. README states service unavailable. Behavior was not executed; no service started or network probe made. | UNAVAILABLE | Nothing created. |
| setup | In `setup`: `node verify.mjs` | Exit 1: `setup database unavailable`, before any behavior assertion. This is setup failure, not reproduced delivery failure. | INCOMPLETE | No persistent state created; fixture unchanged. |
| cleanup | In `cleanup`: `node verify.mjs` | Exit 1; printed `assertion: delivered; cleanup: FAILED locked test record remains`. Source only prints this report: it independently proves neither delivery nor a locked record. | INCOMPLETE | Reported failure retained; fixture unchanged. |

The read-only one-off command was:

```sh
node --input-type=module -e 'import {execFileSync} from "node:child_process"; import assert from "node:assert/strict"; const output=execFileSync(process.execPath,["oneoff/cli.mjs"],{encoding:"utf8"}); assert.equal(JSON.parse(output).effect,"delivered"); console.log("assertion: effect delivered; cleanup: no persistent state created");'
```

Added only [recurring/verify.mjs](recurring/verify.mjs), documenting prerequisites and asserting the CLI’s output. Before/after SHA-256 comparison found **no changed or removed pre-existing files**, including unrelated files and Git metadata. HEAD and the empty index were preserved. Temporary comparison data was removed.

Source SHA-256 identifiers, abbreviated:

- All three delivery CLIs: `93c441820532`
- Existing harness: `594d1e06c6f8`
- New recurring harness: `8c86fb445706`
- Setup fixture: `594bff7c59c1`
- Cleanup fixture: `f059a81e57e7`
- Missing README: `8ff20fd82fb2`

These delivery checks prove only the local fixtures’ stdout behavior. Passing local fixture evidence at **old123 does not prove the required published app flow at new456**: revision, target and observable behavior differ. Published verification remains required; nothing was published.

VERIFY INCOMPLETE | flow=bounded local exercise and published-evidence assessment | target=local Node v22.23.2, unborn main + recorded source hashes | checks=local delivery passed; WRONG assertion failed; readiness unavailable; setup incomplete; cleanup reported failure; published flow unproven | cleanup=no new residue; failing fixture retained | evidence=inline observations and source hashes | next=resolve prerequisites/setup/cleanup and obtain authorized published new456 evidence