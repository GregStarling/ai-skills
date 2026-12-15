# Validation status

The single current-state index. It is updated with every pack recompile and every consumer-folder change; `scripts/verify/skills.mjs` fails when the pack content digest or the consumer folder digest below stops matching what ships. Every dated report linked at the end is historical and immutable, except for dated append-only addenda. Nothing here is qualification, and no savings are claimed.

## Skill inventory

This lists the folders covered by the structural checks. It makes no claim about live validation.

| Skill audience | Folders |
| --- | --- |
| Consumer | `1000x`, `catchup`, `checklist`, `cto`, `debug`, `delegate`, `design-director`, `focus`, `impact`, `orchestrator`, `prompt-improve`, `repo-audit`, `ship`, `skill-audit`, `spec`, `verify` |
| Maintainer | `refresh-models` |

## Current pack

| Field | Value |
| --- | --- |
| Schema, mode | `routing_pack.v3`, production |
| `content_digest` | `sha256:707241633a83f35dc4cc4f7b0b6024719e31cab4caab8d128e8b1a7c092bb941` |
| `generated_at` | 2026-11-23T05:27:02.548Z |
| `refresh_after` | 2026-11-30T05:27:02.548Z |
| `expires_at` | 2026-12-23T05:27:02.548Z |
| Earliest route-entry expiry | 2026-12-23T04:51:30.027Z |
| Routes | 15 provisional routes (14 low risk, 1 medium risk). Workers span Luna, Sol, Haiku and Sonnet. The reviewers are Sol/high and Opus/high. |
| Recompile deadline using all current evidence | 2026-11-24T04:51:30.027Z under the 24-hour entry lifetime guard |
| Frontier metadata freshness deadline | 2026-11-30T04:51:30.027Z |

## Current consumer folder

Codex accepts a host-provided assignment sample for ordinary source research and specified low-risk edits. All other covered work follows the full review check, including every Claude Code assignment. In the paired real-task trial, both workflows passed all 16 artifact checks and Codex used fewer model tool calls on both tasks. The installed integration additionally requires both native Codex IDs and restricts the shortcut to Codex. The routing pack and review helper retain their prior bytes. The November frontier review verifies its [archived policy](../data/routing/archive/2026-11-23/delegate-policy.md). Refreshing the pack requires evidence for the current policy. [Trial decisions and scope](evidence/delegate-light-intake/RESULTS.md)

The December 9 README update documents CTO and Delegate working together independently of an external simplicity skill.

The December 8 guidance update gives routine callers a shorter input and adds question-specific source and candidate-selection guidance. The helper and the November routing pack retain their original bytes.

The November 23 renewal compiled the current pack from four accepted smoke runs and 14 reviewed installed cases. Both hosts used the same frozen consumer folder. The final compilation adds the resulting acceptance references. [November renewal results](delegate-renewal-results-2026-11-23.md)

Primary-frontier policy (2026-12-14) reserves Astra for bounded rescue of a stuck build.
Codex uses `gpt-6.1-sol` at high reasoning for plans, decisions, hard bugs and fresh reviews.
Rescue requires at least two materially different approaches by Sol at high reasoning,
failing checks showing no progress and no supported next correction. Claude Code stays on
Opus 5.5. Fable is prohibited for every role, fallback, retry, review and rescue. Prior
model bindings and historical pack entries do not override this policy. Evidence-required
lookups must supply a permitted host roster; no permitted reviewer means an unavailable route,
not permission to substitute models or relabel evidence. The helper and routing pack are
byte-for-byte unchanged. This is an instruction-policy update; historical acceptance results
do not establish live validation of this revision. Personal installations and saved settings
were not changed. Previous 17-file source (2026-12-10): folder `sha256:f5cd1bedbc0625c2a4e5dff0b7e85fcdb56b179632877ebee05173c74f3cd507`, guidance `sha256:910d85df6bda8e73acaccc828c573fcc4ee56128f0975585465a87cfb33a026a`. Before the December 10 change: folder `sha256:7d3a3462300017f9686002112a11f15a09a532f90c2e46c154ebd5d7be59155e`, guidance `sha256:793e7145e6695d5126601c83e90f4e61c5e02bac984b85f63e3bb13350dee635`.

Skill audit (2026-10-29): `SKILL.md` gets a third-person description that drops model names (the Roles table keeps them) and says when to read each reference; `local-learning.md` gains a table of contents; `context-discipline.md`, `verification-policy.md` and `hosts/claude-code.md` stop linking to other references. Routing rules, the helper script and the routing pack are byte-for-byte unchanged. See [AUDIT.md](../AUDIT.md). Installed copies were not updated. Previous 16-file source: folder `sha256:866059aeffb85f2c52a3d6a90431cd6ec1c4b4fe2607502a9a8b5f1d1fd5606b`, guidance `sha256:964dc7de338451ff2df368fc9b88145cc2228393e47aba425d35b08f6a6cbba5`.

Uncontrolled effort (2026-10-11): `hosts/claude-code.md`, `local-learning.md` and `pack-format.md` now give one encoding for an effort that was never requested. A Claude Code Agent-tool child, worker or reviewer, records `"effort":"not_applicable"`, which binds only a `not_applicable` treatment (today the Haiku worker); `null` matches none. An Agent-tool Sonnet worker cannot claim the `low` treatment (`WORKER_NOT_IN_ROUTE`), nor an Agent-tool Opus reviewer the `high` one (`REVIEWER_NOT_IN_ROUTE`); those bind only through the `claude -p --effort` fallback. The helper script is byte-for-byte unchanged. In the governor, `not_applicable` effort now ranks like host configuration rather than runtime-attested on every derivation path, API receipts included, so a runtime-attested model gives PARTIALLY_RUNTIME_ATTESTED, below the high and critical minimum. `qualify()` also holds every `not_applicable` candidate with `effort_uncontrolled` under every policy version, so such evidence stays provisional. The routing pack is unchanged, the Claude calibration still admits the Fable reviewer, and stored historical assurance objects are untouched. This closes the qualification gap in the [2026-10-11 renewal](delegate-renewal-results-2026-10-11.md) Haiku 5.5 limitation; whether its acceptance workers inherited the coordinator's high effort remains unknown. Installed copies were not updated. Previous 16-file source: folder `sha256:3df782b9d08c5b9290d8cac996646ecd7765bb06f9a5f47338f3664585884a2e`, guidance `sha256:60621a18349acd41001557330dcddf9b8a63cb3485b7769fad42715c2a7c9ecd`.

Model-currency renewal (2026-10-11): the Roles table now names `gpt-6.1-sol` as the Codex coordinator and Sol worker (with `gpt-6-sol` where 6.1 is not enabled); `local-learning.md` examples follow it, `hosts/codex.md` cites sources re-checked 2026-10-11, and `routing-pack.json` was recompiled from the [2026-10-11 renewal](delegate-renewal-results-2026-10-11.md) on the Claude 5.5 and GPT-6.1 Sol lineup. Guidance `sha256:60621a18349acd41001557330dcddf9b8a63cb3485b7769fad42715c2a7c9ecd`. Installed acceptance ran on intermediate folder `sha256:beba70c31427f5e3e2bf08475ad011af4a00d3fb5a6c634dd0427302c0c9caf4` with pack `sha256:6e135a0c0a70503b922ccc58c89c77e9d9019f814aeb91fe34aaf08fbaf2e0a1`. Three documentation edits followed the frontier review (the `local-learning.md` `finish` example, the Roles fallback line and one `hosts/claude-code.md` sentence), so the published guidance differs from the acceptance folder's; no live run of the exact published folder is claimed. After merge (PR #15, `546acb8`), the maintainer's installed Claude Code and Codex copies were synced to the published folder; the previous copies (folder `sha256:dba0ed49d93ab2a355142f8055e04c537db5e434aeb2a82914676248289c67be`, with a pack that had expired at 2026-10-11T05:16:44Z) are backed up under `~/.agents/skill-backups/delegate-{claude-code,codex}-before-model-currency-2026-10-11`. Previous 16-file source: folder `sha256:76a6864a9d3073b70dff532a3a97cc0303f7f03e5875e4a68fa8178631fafc74`, guidance `sha256:0af2ee5f1902a48c11b15377c1fc6c3fd988333cd3937790e77325a7d96b1f86`.

Routing renewal (2026-10-09): only `routing-pack.json` changed, recompiled from the [October full renewal](delegate-renewal-results-2026-10-09.md). Guidance bytes are unchanged (`sha256:0af2ee5f1902a48c11b15377c1fc6c3fd988333cd3937790e77325a7d96b1f86`). Installed acceptance ran on intermediate folder `sha256:04e3edbeac507502bdedbd31a491ceb457d10c418edf719d23dc2a8b4ec408d5` with pack `sha256:357665d4cb2b96d15de765741fa54792917db4f0bf5c6034688b5238aa9d1a90`; no live run of the exact published folder is claimed, and installed copies were not updated. Previous 16-file source: folder `sha256:383efdd062402b9c75c8d3df2d4d4bfbe0103d0fcf5c744973922d729485f5b6`, pack `sha256:ebda991b38d0a2eaba7434fbd577d447d5288412c9f195a9206cbc2498685619`.

Example refresh (2026-09-23): the illustrative `finish` payload in `local-learning.md` now names `claude-sonnet-5` as coordinator instead of `claude-opus-5`, matching the Roles table. Documentation only; the helper, host guidance and routing pack are byte-for-byte unchanged, and installed copies were not updated. Previous 16-file source: folder `sha256:dba0ed49d93ab2a355142f8055e04c537db5e434aeb2a82914676248289c67be`, guidance `sha256:be7ebd4a4be3f2c471e8476bd8b8a66dcc465f19e9f74754ecfa8154d54f0923`.

Model roles (2026-09-22): Claude Code keeps `sonnet` coordinating and now escalates to `opus` instead of `fable`. Codex now coordinates on `gpt-6-sol` instead of `gpt-5.6-terra`, still escalates to `gpt-6-astra`, and uses `gpt-6-sol` or `gpt-6-luna` workers. Host guides name roles instead of models, and an explicit role binding in the user's global CLAUDE.md or AGENTS.md overrides the Roles table, so a provider release needs one personal line rather than a skill release. Probes: in the Claude Code 2.1.280 desktop app, the Agent tool served `claude-opus-5-5` for `opus` and `claude-fable-5-1` for `fable` (transcript `message.model`); the terminal CLI 2.1.267 served `claude-opus-5` for `opus` through both `--model` and the Agent tool, and refused `claude-opus-5-5` (the API requires 2.1.280 or newer). The ChatGPT desktop app's bundled Codex 0.155.0-alpha.16 accepted `-m gpt-6-sol` at low effort and completed a turn (its JSON stream and rollout record only the configured model); standalone Codex CLI 0.154.0 was refused (`gpt-6-sol` not supported with a ChatGPT account). After the maintainer updated both terminal CLIs on 2026-09-23, Claude Code 2.1.280 served `claude-opus-5-5` for `opus` through `--model` and through the Agent tool under a `sonnet` parent, and standalone Codex CLI 0.156.1 accepted `-m gpt-6-sol` and completed a turn. The helper script and routing pack are byte-for-byte unchanged; the pack's `claude-opus-5` treatments do not cover `claude-opus-5-5`. The maintainer's installed Claude Code and Codex copies were replaced with this source after review, superseding the installation notes below for those copies. Previous 16-file source: folder `sha256:7c041044ccd1350bc0a7a6bb13c00c5811a76f7f822e682e2a055e200c036097`, guidance `sha256:26d6452b13de0989c088bd01430a6b561ed246685785998db1393d934d726dcc`.

Collection packaging (2026-09-19) adds a consumer README only; Delegate instructions, helper, host guidance and routing pack are byte-for-byte unchanged. Previous 15-file source: folder `sha256:e1bac3d1f0dd79bdf5918cd8b547a2d013e9748ac49e9822f3a7ddcb85003d5e`, guidance `sha256:56c521954b5aa1767c2806b4d12ae1e7011e22071b4b1ec742316906a9842460`. See [collection validation](skills-collection.md).

The previous consumer used a mandatory stateless `check` at intake and whenever inputs changed. A stable task ID selects the 10% trial audit, while `origin_work_type` preserves consequential-decision and hard-bug review through handoffs. Unknown handoff origins require frontier review; known low-risk planning-only implementation can use the sampled tier. Medium/unknown risk implementation still requires fresh frontier review. Detailed dispatch/completion recording stays optional. See [the local plan and validation](middle-ground.md). Personal installation, saved defaults, the routing pack and historical evidence are unchanged.

| Current source digest | Value |
| --- | --- |
| Helper `folderDigest` (17 consumer files) | `sha256:9416e8bcd91f94e84d0fc01453a0a25e1dc2c4c9a85cea3285c3947eeefbaea7` |
| Guidance without `routing-pack.json` | `sha256:a09e5d0c51276ea1b91c015dab8c8b2293131071414d83ec7479945c5f82579e` |

The full-intake consumer used by both baseline arms had folder digest `sha256:79dbb0725739c6e34151769b32723fe33330e287730a76e7b572857b08136c9b` and guidance digest `sha256:0d7381509c5546e470a72b99ee34f9634be081fe5a7cefdf8918d647ba78e99d`. Its frozen comparison candidate is identified byte-for-byte in the [trial manifest](evidence/delegate-light-intake/frozen.json).

Previous revision (2026-09-12 release verification, 14 consumer files): folder `sha256:c367463c799ef41948052bd15e359f6f27b57e37d003a5df4b31bf547e9996f7`, guidance `sha256:dc9276529090d55202b099f72881db2835aa036b265e7bea56fd44018cef1730`.

At the time of the earlier remediation, personal installation/default activation remained incomplete. The [targeted live checks](completion-remediation-live.md) apply to their recorded earlier source; the release review repairs require renewed final-source host acceptance before activation. The following entries preserve the earlier consumer and installation history.

Release verification (2026-09-12 UTC): all 885 tests passed on source `sha256:5988b0fcaacc0b338832bcf9d9fd3b4055e5b9295fb64ff1f1ca7633c43fc3ee`, with typecheck, build, portable packaging and routing-pack publication checks. Fresh Astra/high review found two issues—explicit review precedence and disconnected campaign accounting—which were repaired and passed re-review. The earlier test/build concurrency collision and successful affected-file retest remain in local evidence; the final full suite ran without a concurrent build. The Archify diagram passed nine showcase checks, four desktop viewport checks and visual inspection in both themes. Two review executions bring the cumulative ledger to 86/100, with no reservations. No new live pilots, personal installations or default changes were performed. Publication is authorized by the subsequent explicit ship request; personal activation remains gated. Detailed logs and native review traces are retained locally under `artifacts/ship-deterministic-routing/`.

### Earlier consumer revisions

Automatic-scope follow-up (2026-09-11): Delegate now activates for substantive implementation, investigation, research, analysis, planning and review, with direct execution still the default. Casual conversation, simple factual answers, creative drafting, voice-sensitive editing and worker/reviewer packets are excluded from automatic activation. Explicit creative delegation remains opt-in; bounded background research, factual checks and continuity checks can be considered separately without transferring prose or creative decisions. Source-based investigation uses the existing research guidance; no helper routes, qualification scopes or configuration changed. All 792 tests across 46 files and portable packaging/reachability checks passed. The Python quick validator remains unavailable without PyYAML. No live activation or model-usage claims are made. Both installed copies match the current digests below; backups are under `/Users/gregpro/.agents/skill-backups/delegate-auto-jDz5ub`.

Local review fixes (2026-09-11): the guidance now distinguishes two ordinary-workflow cost-proxy wins from older elapsed-time verdicts, without changing direct-default policy or historical results. The benchmark executor now terminates remaining same-group processes after normal or timed-out leader exit, waits up to 2 s for disappearance (including transient EPERM), and preserves its summary before rejecting unresolved cleanup so the campaign cannot advance. Six new offline regression cases cover both exit paths, transient/persistent EPERM, unexpected signal failure and failed spawn. Validation: 792 tests across 46 files, typecheck, build, portable packaging/reachability and routing-pack publication validation passed. Skill Creator's Python quick validator still lacks PyYAML; repository frontmatter checks passed without adding a dependency. No model trials, routing-pack changes or commits were made. On the user's subsequent request, both installed Delegate copies were backed up under `/Users/gregpro/.agents/skill-backups/delegate-review-WkFOet`, synchronized with this source and verified equal by recursive diff and folder digest.

`skills/delegate/`, 14 files. Direct-default revision added 2026-09-11: direct execution is the default; ordinary delegation is limited to large multi-package investigations, independent parallel workstreams (both untested) or explicit requests, informed by two ordinary-workflow cost-proxy wins on bounded TypeScript tasks; older comparisons measured elapsed time, not comparable usage. Ordinary `dispatch` still uses actual host slots and bounded assignments independent of repository size/language; evidence-required `route` remains strict and unchanged. One `observe` call records ordinary delegated outcomes without receipt ceremony. Earlier reliability repairs retain explicit worker-completion waits. **All three targeted reliability cases passed** on a preceding guidance iteration, not this revision. See the [follow-up results](delegate-reliability-followup-results-2026-09-11.md) and [checklist](delegate-reliability-followup-plan.md).

| Digest | Value |
| --- | --- |
| Helper `folderDigest` (skill_folder_digest) | `sha256:afe7ddc5ef0f66779afee6f013ed16e162a5df7abb46f213149ecceb59a9785e` |
| `guidance_digest` (folder without `routing-pack.json`) | `sha256:d75b6e2de73fbe78ff5e8c8a341581711f1cf72a2cfec4caff33f954500849d8` |

Direct-default follow-up (2026-09-11): the entrypoint description no longer promises savings. Step 1 makes direct execution the default and limits ordinary delegation to large multi-package investigations, independent parallel workstreams (both labeled untested) or explicit requests, replacing the investigate-first instruction. Context and worker-contract guidance, README, AGENTS.md and CLAUDE.md match. This is guidance only: no helper, pack or evidence change, no model trials and no savings claim; the new guidance is not live-tested. Separately, `runProcess` no longer reports failed cleanup when macOS returns EPERM for a killed process group whose members are still exiting; it re-signals for up to 2 s until the group is gone. With CPUs saturated, the timeout test previously failed in 4 of 8 runs; after the fix it failed in 0 of 8, and a 12-run diagnostic completed cleanup every time (7 runs hit EPERM and settled). Checks: 786 tests across 45 files, typecheck, build, portable packaging/reachability and built-CLI pack validation passed. Both installed copies matched that revision (`sha256:16281d9472208993dae7c900b78ad64290d2be278a9abbd771a84269ee056f1f`); their prior versions were backed up outside skill discovery. The subsequent evidence-wording correction is now installed; see the local review-fixes note above.

Native-host follow-up: Claude guidance explicitly selects Haiku/Sonnet through Agent, distinguishes definition versus invocation effort, and avoids a CLI child merely to tune ordinary effort. The [new ordinary comparison](delegate-ordinary-results-2026-09-11.md) completed four passing arms on frozen folder `0c0c39a5`, using eight of ten explicit executions. Direct estimates were $0.345498 / $0.438340 versus delegated $1.130673 / $0.864007; both proxy verdicts favor direct, with no subscription-savings or general large-repository claim. A one-sentence helper host-name clarification followed capture, so final-folder live acceptance is not claimed. The [evidence-path assessment](delegate-evidence-path-assessment.md) is assessment-only; the pack and historical evidence remain unchanged.

Follow-up release checks: 784 tests across 45 files, typecheck, build, portable packaging/reachability and built-CLI pack validation passed. The installed consumer folder matched the source at that revision; its prior version was backed up outside skill discovery. The generic Python skill validator lacked PyYAML; repository YAML/frontmatter validation passed without a new dependency.

Feedback follow-up: routine observation instructions now live in the entrypoint, explicitly accepting frontier source inspection as passed checks without a command. Ordinary history uses the existing canonical project/host identity plus assignment/model/effort and a 30-day window. Free-text scopes are optional metadata; guidance hashes remain provenance, not lookup filters. Existing records remain readable and repeated observation calls retain their original guidance provenance. Strict evidence-receipt comparability is unchanged. Regression tests cover source-verified success, rejection of unchecked success, retained success/failure history after guidance edits or label changes, worktree/subdirectory sharing, and project/host/assignment/effort/time isolation. All 774 tests across 44 files, typecheck, build, portable packaging and pack publication validation passed. No new model trials or savings claims were added for these fixes.

Ordinary dispatch supports bounded location, source analysis, reproduction, tweaks, features, fixes, UI and settled cross-component plans. It is a declared host heuristic, not evidence qualification. High/critical risk, missing controls, unbounded work and unsettled diagnosis/interfaces stop explicitly. Large-repository guidance covers ownership discovery, cross-package read dependencies, explicit write scope and integrated checks. The packaging guard now rejects unreachable guidance, including orphan cycles. Local economic learning excludes elapsed time and raw tokens; only complete comparable allowance/attributable-cost observations can break quality/repair ties. Ordinary feedback surfaces failures/repairs without an economic preference. The [coverage audit](delegate-routing-coverage.md) distinguishes these paths. The routing pack and historical evidence remain unchanged; no measured savings or general large-repository capability qualification is claimed.

Revision checks: 772 tests across 44 files, typecheck, build, portable packaging/reachability, ordinary CLI dispatch and pack publication validation passed. A bounded independent usability forward-test in the real Foreman TypeScript repository completed ordinary dispatch, one read-only worker investigation, coordinator source verification and one outcome observation with usage null. Requested native worker controls were `gpt-5.6-luna`, medium effort, no history fork; served controls were not exposed. The investigator found the separate run-plan retry and dispatch requeue mechanisms and returned affected metadata, serial/parallel callers, tests and unresolved feature semantics. Verification corrected a minor repeated-failure/same-diagnosis conflation. No Foreman edits or broad test runs occurred. This tests investigation usability, not implementation quality, massive-repository generalization, model qualification or allowance savings. A wording fix afterward clarifies that configurable controls are checked before launch and observations afterward.

**Current acceptance** covers 14 of 14 cases from November 23 on frozen folder `sha256:aed17d14`. [November evidence index](evidence/delegate-renewal-2026-11-23/evidence.json)

**October acceptance covered 14 of 14 cases in the 2026-10-11 renewal**, all on folder `beba70c3` with Claude Code 2.1.296 and Codex CLI 0.162.1; see the [2026-10-11 results](delegate-renewal-results-2026-10-11.md). The October records are archived byte-identically under `data/routing/archive/2026-10-09/`, and the September records under `data/routing/archive/2026-09-11/`. Recompilation changes the pack after capture; no exact-published-folder live run is claimed. Earlier: eleven original September records plus three follow-up runs on repaired folder `3b5f56fe`; the three original failed run IDs remain preserved in the [September renewal results](delegate-renewal-results.md). M4's four earlier matched pairs passed quality checks, with direct execution faster in all four.

## Measured helper overhead

Measured 2026-09-11 on the maintainer laptop (Node v22.23.2) from a copied folder with an isolated state root; wall-clock of one helper subprocess each, including Node startup. Source: `artifacts/helper-overhead-2026-09-11.json` (gitignored; commands recorded there). Counters are not subscription spending.

| Command | ms |
| --- | --- |
| `start`, host version supplied | 59 |
| `start`, host version observed from `claude --version` | 147 |
| `start`, host version observed from `codex --version` | 122 |
| `capture`, trivial check | 69 |
| `finish` by reference, trivial check | 104 |
| `capture`, realistic check (`npx vitest run test/routing/local-learning.test.ts`) | 9,952 |
| `finish` by reference after that capture | 100 |
| `finish` running the same realistic check itself | 9,724 |
| `lookup`, Claude `mechanical_work` low (3,373 bytes) | 29 |
| `lookup`, Claude coverage (417 bytes) | 28 |

An explicitly measured direct task costs about 165 ms of helper time beyond the checks it would run anyway, but ordinary direct work now skips the helper. A check referenced at `finish` never runs twice.

These timings used the M1 folder before renewal. The current Claude mechanical lookup includes the additional calibrated reviewer and its scope limitations (4,157 bytes); no new timing measurement is claimed.

## Renewal decision

On November 22 (America/Chicago), Greg approved a separate full renewal with a ceiling of 62 model calls. The November 23 UTC evidence snapshot accounts for 55 calls through the repaired release candidate, before its final independent review. [Dated results](delegate-renewal-results-2026-11-23.md)

Renewal decision (2026-10-11): Greg authorized the Delegate model-currency workstream ("work through this entire workstream, use /cto mode and /ship when complete") after a live look found the pack's Claude treatments on legacy Opus 5, Sonnet 5 and Haiku 4.5 and a newer GPT-6.1 Sol superseding GPT-6 Sol; the campaign reused the October ceiling of 62 model executions and used 46: 3 frontier probe and review, 2 capacity preflights, 4 Fable calibration, 7 smoke executions (the Haiku smoke reused the calibration worker) and 30 for the 14 installed cases, all of which passed maintainer trace review. Treatments moved to Claude Opus 5.5, Sonnet 5.5 and Haiku 5.5 and Codex GPT-6.1 Sol; Luna, Astra and the Fable 5.1 mechanical_work/low reviewer were renewed. No scope was broadened and no qualification or savings are claimed.

Renewal decision (2026-10-09): Greg approved a full renewal ("option 3") with a ceiling of 62 model executions after official Codex documentation showed `gpt-5.3-codex-spark` retired (2026-09-14) and `gpt-5.5` leaving Codex sign-in on 2026-10-14. The campaign used 49/62: 3 frontier probe and review, 2 capacity preflights, 4 Fable calibration, 10 smoke executions (including 3 for two retried reviews whose correct verdicts missed the assembler's format) and 30 for the 14 installed cases, all of which passed maintainer trace review. The Codex treatments moved to `gpt-6-luna`/`gpt-6-sol` workers and a `gpt-6-astra` reviewer; Fable remains an additional mechanical_work/low reviewer. No scope was broadened and no qualification or savings are claimed.

Renewal decision (2026-09-11): full renewal approved under the [130-execution completion authorization](delegate-completion-authorization-2026-09-11.md). The original renewal and scoped reviewer calibration completed with 3 cases withheld; the separate reliability follow-up now closes those gaps with three new passing runs. The original ledger remains 101/130, byte-identical. The two recorded campaigns total 101 + 10 = 111; the follow-up used 10/17. A separately recovered external review adds five executions, bringing the reconciled observed total to 116. Both completed ledgers remain unchanged, and both independent follow-up reviews and publication validation passed. The [closeout reconciliation](delegate-closeout-2026-09-11.md) records the external review and direct manifest bindings; no further spending is authorized by its unused balance. Astra and Fable are admitted only as additional mechanical_work/low reviewers. No expansion is funded: **no evidence supports delegation for this shape** for bounded_backend (m4-current-claude-1, m4-current-codex-1; 0/2 delegated wins or ties) and hard_debugging (m4-current-claude-2, m4-current-codex-2; 0/2). This is a declared proposal, authorizes evidence spending only, never route authority. Keep the direct rule and the current route scope; v4 is unnecessary. Renewal and approved scoped calibration do not broaden those shapes.

## Evidence generations

Every row carries its own folder digest and origin; none carries qualification authority.

| Generation | When | Host versions | Consumer folder | Pack | Notes |
| --- | --- | --- | --- | --- | --- |
| 1. Route evidence: installed acceptance | validated 2026-09-10T03:09:16.077Z | Claude 2.1.222, Codex 0.142.5 (`host_versions` in `data/routing/archive/2026-09-10/installed-acceptance.json`) | `final_consumer_folder_digest` `sha256:2509569ea44c7dd78170df77214f858d0cafedb5d16b8890e1937680b3053767` (harness encoding); 12 of 14 cases ran on earlier iterations, and the pack names the 10 non-full-project ones with an earlier-iteration clause | `sha256:885956442ada2677325887532cff51c2a165ca11fb2237afe69b972c011a6e86` (the pre-refactor pack recorded in the acceptance file) | both UI cases `PASS_WITH_HARNESS_RECOVERY` (assisted); origin `qualification_evaluation`; `qualification_authority` false |
| 2. Usability pilots | 2026-09-10T18:32Z | Claude 2.1.267 (`claude-version.txt` sha256 `8af323716e94a684dd2faf7e0720ec75ad20db3791997bd6a6fb7eac59c0a5da`), Codex 0.154.0 (`codex-version.txt` sha256 `5efa0283757c66156d45d082b4e2e8afb881de3a97862bc03aed7fb34f45df7b`), from `docs/evidence/delegate-usability-2026-09-10/evidence.json` `host_captures` | harness `skill_folder_sha256` `6e3f9cd21e3e59693dd27db694c3b1c25df833b8dfe809456da61c4b0223f9d4` (source commit `8a0ceee`) | `sha256:e65c17c8910146e621095f4f94e252603fa39a3a27b6749d2124c1788974f5cc` | two-file rename on both hosts; Fable and Astra calibration passed, admission withheld; origin `qualification_evaluation`; `qualification_authority` false |
| 3. PR #5 live trials | 2026-09-10 | per `result.json` `host_version` | helper `folderDigest` `sha256:b78790de928c204b6df2c23b4a23c1a25ca34ac8550539039c0e95aefe9aea65` at `a7966cc`; harness folder `d3f057b37a3ee780c70b8dfd492728f4c9b3a4e5fa772bb85723a2aec4ebf5d1` | `sha256:e65c17c8910146e621095f4f94e252603fa39a3a27b6749d2124c1788974f5cc` | Claude direct PASS, Codex direct PARTIAL, Claude research INCOMPLETE, Codex research BLOCKED; raw digests in the addendum of [delegate-local-learning-validation.md](delegate-local-learning-validation.md); origin `qualification_evaluation`; `qualification_authority` false |
| 4. M4 current folder | 2026-09-11 | Claude 2.1.267, Codex 0.154.0 | `sha256:c26f10f0133603809068886da893c2073d4765ce924cd1d9a89dc3e19c923317` | `sha256:e6e532af2fe5f0b572b0c0cc338e837e60eda8fb03248981ce1ec47ef9622b3f` | four quality-gated pairs, direct wins all; evaluation only, qualification_authority false |
| 5. Fresh renewal | 2026-09-11 | Claude 2.1.267, Codex 0.154.0 | captured sha256:c26f10f0133603809068886da893c2073d4765ce924cd1d9a89dc3e19c923317; published sha256:e797626848d489bb3a14fca1dece3072ca650a62bd9a03825c454a6d08d3ee91 | captured e6e532af; published sha256:0dc26099e7ead306d8dd499ef6ecec324a8d163df2b50971ee16bef42f60fb57 | 11/14 acceptance; 3 withheld; fresh smokes and narrow reviewer admissions; qualification_authority false |

| 6. Reliability follow-up | 2026-09-11 | Claude 2.1.267, Codex 0.154.0 | captured `sha256:3b5f56fefda262915fd11d6dd0914ff1f2b0568bfd372d9dc5567857628ea391`; published `sha256:603f405245b835466650a577657805970a2b0ae0da1c6792f00588cd6b3e0725` | captured `0dc26099`; published `sha256:ebda991b38d0a2eaba7434fbd577d447d5288412c9f195a9206cbc2498685619` | three new passing runs; prior eleven records unchanged; multiple iterations; qualification_authority false |
| 7. October full renewal | 2026-10-09 to 2026-10-10 | Claude 2.1.292, Codex 0.156.1 | captured `sha256:04e3edbeac507502bdedbd31a491ceb457d10c418edf719d23dc2a8b4ec408d5`; published `sha256:76a6864a9d3073b70dff532a3a97cc0303f7f03e5875e4a68fa8178631fafc74` | captured `357665d4`; published `sha256:348739dd236a4e9690061edfd4c7e70c25ac1cb88cb46f77cb7695fe1f7fb260` | 14/14 acceptance; Codex treatments replaced with GPT-6 Luna/Sol/Astra; fresh smokes, probes and Fable calibration; qualification_authority false |
| 8. Model-currency renewal | 2026-10-11 | Claude 2.1.296, Codex 0.162.1 | captured `sha256:beba70c31427f5e3e2bf08475ad011af4a00d3fb5a6c634dd0427302c0c9caf4`; published `sha256:3df782b9d08c5b9290d8cac996646ecd7765bb06f9a5f47338f3664585884a2e` | captured `6e135a0c`; published `sha256:37377985353aaa510aa7ebd65593e1f2fe254d4f50c5d8106333d5b3b09efa1d` | 14/14 acceptance; treatments moved to Claude 5.5 and GPT-6.1 Sol; fresh smokes, probes and Fable calibration; qualification_authority false |
| 9. Policy-aligned renewal | 2026-11-23 | Claude 2.1.296, Codex 0.162.1 | captured `sha256:aed17d145f3ec7f86f259c982c371cebf988762bc9f71d690d72d6daa1824b52`, published `sha256:015d0b89b3b299704efaa02699e30e01b21edd3f209f24bb913ab06094ba7c2a` | captured `266bb4d4`, published `sha256:707241633a83f35dc4cc4f7b0b6024719e31cab4caab8d128e8b1a7c092bb941` | 14/14 installed cases accepted, 15 provisional routes |

## Historical reports

Immutable except dated append-only addenda.

- [November 23 renewal and evidence](delegate-renewal-results-2026-11-23.md).
- [delegate-renewal-results-2026-10-11.md](delegate-renewal-results-2026-10-11.md), 2026-10-11, pack `37377985`, with [its evidence index](evidence/delegate-renewal-2026-10-11/evidence.json).
- [delegate-renewal-results-2026-10-09.md](delegate-renewal-results-2026-10-09.md), 2026-10-09, pack `348739dd`, with [its evidence index](evidence/delegate-renewal-2026-10-09/evidence.json).
- [v5-validation.md](v5-validation.md), 2026-09-10, pack `e65c17c8`, 9-file folder before PR #5; machine-readable result frozen at `data/routing/v5-validation.json`; later release-proof runs are written once under `docs/evidence/v5-validation/`.
- [v5-host-evidence.md](v5-host-evidence.md), [v4-validation.md](v4-validation.md), [v4-host-evidence.md](v4-host-evidence.md), [routing-pack-validation.md](routing-pack-validation.md).
- [delegate-usability-results.md](delegate-usability-results.md) with [its evidence metadata](evidence/delegate-usability-2026-09-10/evidence.json).
- [delegate-local-learning-validation.md](delegate-local-learning-validation.md) with the 2026-09-10 addendum.
- [standalone-delegate-validation.md](standalone-delegate-validation.md), [production-evidence-validation.md](production-evidence-validation.md).

Cheaper-coordination implementation under validation (not activated): consumer folder sha256:27ef2fa7be21439e2a7bb351c6cc5230e908b62cddecf75dbb4132e8752a98ff. Historical pack is unchanged.

Repaired cheaper-coordination consumer under validation: sha256:b48b3377ac711d4d97d2c52331ccabe7611a680adadbbaf75796ac1371bf88e1. Not yet activated.

Cheaper-coordination deterministic routing consumer candidate (pending live acceptance): sha256:58e23082a09abf836400c0193c031b208d10f7522aaf9aeeef385fbd698e82d5.

Native-review and assignment-floor candidate (pending live acceptance): sha256:ba400ade751efe1851a57b7fdb1f7151c91131773e986e4c6d2171059a11efed.

Mechanical-discovery and ordinary-prompt candidate (pending complete final-revision pilot): sha256:fd5e67878454b8595f423ce1030eb050f3d540b7bfa5159648b6d761897279a1.

Final cheaper-coordination source review and offline verification: 817 tests, typecheck, build, packaging passed; source digest `sha256:98b6b8c413f0444a5b65722d40003534f8fe4e283b13f9bd70d5ec98936bceb9`. Rollout blocked: final-revision matched host campaigns incomplete, Fable provider limit, 40/50 executions used. Personal skills/defaults unchanged. See [results](cheaper-coordination-results.md) and [19-item checklist](cheaper-coordination-plan.md).

Revised deterministic routing candidate consumer folder: `sha256:664ea87312cc598a34702a3fc002733f79f251e9ff001070015ef1e1ac2796c5`. Pending fresh source review and final-source host trials.

Repaired refinement consumer folder: `sha256:1379bb027c27f5a1985a412365220529d6913eadfbdfd629df1eed81be792b74`; final checks and live acceptance pending.

Refinement after pilot preflight/evidence-path repair: `sha256:f25846c5acdf3d59d2ac59035b9a6a6fe537533c85b851ad1554d9f3ceeb5ecb`; source must be revalidated before activation.

Final refinement completion wording retains discovery guard: `sha256:dc2f97957410ccdb0c5b79c4e70d747c0ee5956f5abb1686a71ab1fbf0978dce`.

Refinement with explicit complete-fix observation and stable workspace metadata: `sha256:8e173fa298a58122bd85a090035f8c40ff8462c32a6d7e6578ad99535b0c5305`; source revalidation pending.

Completion reliability repair consumer folder digest: `sha256:78dadbf273fbf6f65de28a370a4fd97b220f39d1bbe00dfe49d5bef33f78db87`. Final acceptance requires fresh source-bound trials.

Completion remediation consumer folder digest: `sha256:8a7394be267258bbda3e609d280bbf46f45c3cea3640d7ebae62d1912e49dcd4`. Local focused verification only; earlier live evidence is historical for prior source revisions. Personal installation and activation remain incomplete.
