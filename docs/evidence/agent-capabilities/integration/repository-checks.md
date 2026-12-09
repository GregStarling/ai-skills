# Local repository checks

The reviewed source starts at `9085eac2323b84e7bc823e7abe99ec40aac58bf5`. GitHub main and local main both resolved to that revision when checked on December 8, 2026 (America/Chicago). The local implementation branch is `codex/agent-capability-improvements`.

| Command or check | Observed result |
| --- | --- |
| `npm test` | 62 test files passed, 1,253 tests passed and 3 skipped, in 20.22 seconds. |
| `npm run typecheck`, `npm run build`, `node dist/cli/index.js help` | All exited 0 on Node 22.23.2. |
| `node scripts/verify/skills.mjs` | All 14 packages passed structural closure. One package, Refresh Models, is maintainer-only. The library checkout stayed inert. |
| Standalone and collection copy installs | CLI 1.7.2 installed four independent owners and the full 13-skill collection into both disposable project layouts. All 34 recursive byte comparisons passed. [Installation records](installations.json) |
| `python3 docs/evidence/agent-capabilities/spec-impact/verify-evidence.py` | On a fresh Git archive of staged files, 27 checks passed against 38 retained native invocations. All six final artifacts matched their recorded turn. The earlier failed no-command case remains recorded. |
| `python3 docs/evidence/agent-capabilities/spec-impact/test-evidence.py` | Six offline regression groups passed from that same archive, including missing or contradictory evidence and read-only verification. |
| Lint for Verify, Spec, Impact and Skill Audit | Zero failures. Two voice-style warnings flag the imperative opening verbs in the Spec and Impact descriptions. |
| `git diff --check` and `git diff --cached --check` | Passed, including the previously untracked evidence files. |
| Historical routing and ledger identities | The routing data, frozen Delegate policy, routing pack and original archived CTO ledger match their base bytes. The immutable handoff baseline matches the original checkout. |

The product and test diff is identified by `git diff --binary 9085eac -- README.md docs/install.md docs/validation-status.md skills fixtures test | shasum -a 256`: `12432dc06cbc24be6280c924d6aa7e2814bf195cdbd00abcc0817945ad30ee0d`. To reproduce it after delivery, give Git the final implementation commit as the second revision. The clean archive used for the evidence checks came from staged tree `28521bf6585143bfd8800dbbcb5ec9887f451d16`.

The [pilot decisions](../outcomes/decision.md) cover the three Debug arms. Source checks and fixture results apply to the reviewed local environment.
