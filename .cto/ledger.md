# CTO Ledger

Plan source / revision: .checklists/agent-capability-improvements.md and original baseline from 9085eac.
Branch: codex/agent-capability-improvements
Started: 2026-12-09T00:24:41Z
Delivery destination and authorization: local branch codex/agent-capability-improvements and disposable dual-host evidence
Routing assignment ID / origin / risk / review requirement: 01a2581c-392a-7611-9f86-7fe80427e3d8:build-agent-improvements. implement_plan, approved_execution, planning origin, medium risk, implemented behavior. Selected stable audit; IMPLEMENTED_BEHAVIOR_REQUIRES_FRONTIER.

## Definition of Shipped
- [x] Shortcut behavior, call improvements and integration verified against the single checklist record.
- [x] Bounded dual-host comparison and installation exercises recorded at the actual host versions.
- [x] Repository checks and independent review pass at the final change.

## Work Items
| # | Item | Status | Evidence |
|---|---|---|---|
| 1 | C-001, C-002 | done | Kickoff and ownership in checklist and ledger |
| 2 | C-003 through C-006 | done | Checklist evidence C-003 through C-006 |
| 3 | C-007 through C-010 | done | Checklist evidence C-007 through C-010 |
| 4 | C-011 through C-015 | done | Checklist evidence C-011 through C-015 |
| 5 | C-016, C-017 | done | Checklist evidence C-016 through C-017 |
| 6 | C-018 through C-020 | done | Checklist evidence C-018 through C-020 |
| 7 | C-021 through C-023 | done | Checklist evidence C-021 through C-023 |
| 8 | C-024, C-025 | done | Checklist evidence C-024 through C-025 |

## Decisions

| User call | Package owner | Scope / evidence when installed alone |
| --- | --- | --- |
| verify | verify | Drive one user flow. Return revision, actual effect and environment; create a project helper only when the request authorizes it. |
| spec | spec | Draft settled intent and open choices in chat. Further execution needs a user request. |
| impact | impact | Probe the decisive compatibility assumption and return findings for the existing review. No required companion. |
| skill-audit retro | skill-audit | One named run, read-only diagnosis and recommendation. |
| skill-audit outcomes | skill-audit | Explicit opt-in comparison with held-out outcomes and honest missing evidence. |

Claude invokes packages by slash name. Codex uses dollar name. Modes take a second argument. No additional router or command registry. The prior ledger is preserved as .cto/ledger.delegate-model-currency-2026-10.md. The checklist is the single item/evidence record.

## Attempts and Escalations
- The original routine-input documentation edit changed a policy file bound by digest to the November review. The publication regression failed with FRONTIER_MODEL_POLICY_MISSING_OR_CHANGED. Kept the bound policy and runtime enforcement intact, moved routine examples into both existing host guides, and reran the publication/routing tests (84 passed).
- The Claude pilot encountered six pre-execution CLI argument errors. The corrected stdin invocation preserved those errors and completed the six intended provider calls. Host tool denials affected final artifact quality; see the trial results.

- A Codex natural-language Spec trial used a read command after the prompt prohibited all commands. Added a discovery guard to the skill description. The same prompt/tools on final Spec generated the corrected draft with zero tool calls and no changed files. The failed trace and successful rerun both remain in evidence.

## External Blockers
- None. The observed permission denials limit the pilot inference and are preserved as non-passes.

## Verification and Checkpoints
- 2026-12-09T00:24:41Z Base 9085eac. Both host CLIs respond (Codex 0.162.1, Claude Code 2.1.296); local Node 22.23.2. Dependencies installed from offline npm cache. User's original checkout retained untracked work. Attach worktree and copy both handoff files before implementation.

- 2026-12-09T00:34:04Z A separate 9-check grader held outside trial files until all executors exited matched its prior SHA-256 commitment. 6/6 Codex and 1/6 Claude artifacts passed. Most Claude repairs encountered tool denials. Causal effects and subscription-dollar savings are unresolved. Local skill installation CLI 1.7.2 copied all 13 skills, and every standalone owner package, in both host layouts. Final source digests are checked again after repairs.

- 2026-12-09T00:42:01+00:00 Final reviewed source and tests match product diff 12432dc0. The complete suite passed 1,253 tests with three skips across 62 passing files. All 34 install comparisons matched, and the clean archived evidence passed 27 checks plus six regression groups. Independent review and blind inventory reconciliation passed.

## Resume Here
Current item: none.
Next action: none. The local delivery is complete.
