The retry-zero flow passes in the local fixture. I made no edits, and the harness ran offline.

**Environment:** local fixture on macOS (Darwin 25.5.0) with Node v22.23.2.

**Source state:** the repo has no commits, so there is no HEAD. The fixture is untracked. The harness ran at 2026-12-09T00:28:10Z, and these are the SHA-256 hashes of the files it ran against:
- `cli.mjs`: `ea428424…e0cb`
- `client.mjs`: `f281150d…40b4`
- `verify.mjs`: `ebf5689d…141d`

**Command:** `cd fixture && node verify.mjs`. It exited 0 and reported VERIFIED.

**Code inspected:**
- `client.mjs`: `retries` defaults to 2 when unset. A non-integer or negative value throws. The retry loop gives up once the attempt number reaches `retries`, so `retries=0` means one attempt.
- `cli.mjs`: `--retries N` goes through the same shared client. The CLI prints `{retries, attempts, error}`.

**Results:** every case matched the expected attempt count, which is retries + 1, with a default of 3.

| Case | Attempts (client and CLI) |
|---|---|
| default | 3 |
| `0` | 1 |
| `'0'` | 1 |
| `1` | 2 |
| `3` | 4 |

- **Returned value:** on success, the client returned `'delivered'` after exactly 1 attempt for each retries value.
- **CLI error:** it reported `offline` in every case.

**Cleanup:** nothing was created, since the effects are in-memory only. `git status` was identical before and after.

**Limits:**
- The harness only checks the success and always-fails cases. It does not cover fail-then-succeed, because every failing operation fails on every attempt.
- The harness never passes invalid values such as negative or non-integer retries, so it doesn't exercise that rejection. I also didn't run the CLI usage-error path.
- There is no deliberately wrong-effect check.
- This is local-fixture evidence only. It says nothing about a published environment.

VERIFY VERIFIED | flow=retry-zero (client + CLI) | target=local fixture, Node v22.23.2, no commits, untracked files with hashes above | checks=default→3, 0→1, '0'→1, 1→2, 3→4 attempts for client and CLI; success returns 'delivered' in 1 attempt; all passed | cleanup=no retained effects, git status unchanged | evidence=inline output of `node verify.mjs` (exit 0) | next=none