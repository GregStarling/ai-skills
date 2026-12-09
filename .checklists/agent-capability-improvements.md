# Checklist: agent capability improvements

## Request

- Objective: "create a checklist that would allow CTO to execute building all these improvements - be thorough, but keep your focus to the specific task at hand, building the required tasks for a handoff".
- Conversation-only requirements: Build the required handoff for reusable flow verification, opt-in outcome comparisons and instruction-removal ablations, conversation-to-spec drafting, focused impact review, one-run retrospectives, simpler routine Delegate calls, question-specific source lookup, bounded genuine alternatives, and portable dual-host installation. Preserve existing owners, review obligations, authorization boundaries, and independent installation; do not introduce a heavy framework.
- Date / revision: 2026-12-08 America/Chicago; starting source revision `9085eac`, `/Users/gregpro/ai-skills`.
- Mode: BUILD. The user subsequently requested CTO execution of the original PLAN handoff. Its original text and acceptance criteria are preserved in the baseline.
- Current authority: Execute the local build, disposable dual-host installs and bounded subscription pilot described in the handoff. Delivery is the locally reviewed source branch.
- Local owning sources: [catalog and composition](../README.md), [Debug](../skills/debug/SKILL.md), [Checklist](../skills/checklist/SKILL.md), [Ship](../skills/ship/SKILL.md), [CTO](../skills/cto/SKILL.md), [Skill Audit](../skills/skill-audit/SKILL.md), [Delegate](../skills/delegate/SKILL.md), [Prompt Improve](../skills/prompt-improve/SKILL.md), [historical Debug exercise](../docs/catchup-debug.md), [Prompt Improve evaluations](../docs/prompt-improve-evals.md), [installation](../docs/install.md), and [portable closure check](../scripts/verify/skills.mjs).
- Reviewed external references, as inspiration rather than authority to copy whole systems: [George: explicit experiment and instruction-removal lessons](https://github.com/georgewangyu/GeorgeCodingAgent/blob/8cb09501d7893824b45823f69573cb9adca8ae63/tools/bitter_lesson.py); [Addy: outcome evaluations](https://github.com/addyosmani/agent-skills/blob/57d90c8b288b6d87787e6451f24af6e095ef4488/evals/README.md); [pstack: verification](https://github.com/ahmedbenaw/pstack/blob/d478a0dd244b72c5bbac8c98b132c373a3502375/skills/create-verification-skill/SKILL.md) and [blast radius](https://github.com/ahmedbenaw/pstack/blob/d478a0dd244b72c5bbac8c98b132c373a3502375/skills/blast-radius/SKILL.md); [Matt: spec drafting](https://github.com/mattpocock/skills/blob/9169c92c5e536f285f006f878095963b4afc675e/skills/engineering/to-spec/SKILL.md) and [retro](https://github.com/mattpocock/skills/blob/9169c92c5e536f285f006f878095963b4afc675e/skills/engineering/retro/SKILL.md).
- Planning routing identity: `01a2581c-392a-7611-9f86-7fe80427e3d8:agent-improvements-handoff`, assignment `frontier_decision`, work type `planning`. This is a plan assignment, not an implementation review exemption. Record the future implementation identity, origin, risk, and returned review requirement in C-001 Evidence and Verification, with a reference from the future CTO ledger.

## Definition of Complete

- Future implementation provides host-discoverable `verify`, `spec`, `impact`, and `retro` entrypoints with the specific behavior below, without replacing the existing workflow owners or requiring the full collection. Claude Code uses `/name`; Codex uses `$name`. Any other spelling is documented only after proving the host supports it.
- A reusable project command verifies a flow through its real entrypoint and meaningful effects. Debug, Checklist, Ship, and normal standalone invocations can reuse its evidence while retaining their own acceptance and environment boundaries.
- Explicit Skill Audit outcome mode can compare real downstream results and instruction-removal arms in Codex and Claude Code. It records controls, artifacts, trace evidence, failures, uncertainty, and cost/call accounting separately from first-trigger results. A measured hold or revert is a valid result.
- Spec drafting, impact review, retro, routine routing, source lookup, and genuine alternatives meet their behavioral checks and preserve authority, review, and scope constraints.
- Every required item has current evidence; portable isolated installations and discovery work for both hosts; repository checks pass; required independent review and fresh adversarial close-out have no open material findings.
- Delivery destination for future work: a locally verified, reviewable source change and disposable installation evidence. Publication or changes to personal installations require a later instruction that authorizes them. This PLAN-only turn delivers the checklist and an honest open-state handoff.

### Work order for CTO

| Start here | Deliverable | Items |
| --- | --- | --- |
| Kickoff | Register the new assignment, link the acceptance record, and settle where each shortcut lives. | C-001, C-002 |
| First working flow | Run the retry fixture through the CLI and shared client. Produce evidence that Debug, Checklist and Ship can each interpret. | C-003 through C-006 |
| Measure the change | Add outcome comparison to Skill Audit, run the three-arm pilot, and record the decision. | C-007 through C-010 |
| User-facing shortcuts | Draft a spec from a conversation, test the compatibility assumption in a change, and diagnose friction in one run. | C-011 through C-017 |
| Agent calls | Simplify two routine routing calls, target the owning source, and use additional model calls for a decision they could change. | C-018 through C-020 |
| Acceptance | Verify the installed user experience on each host, run repository checks and reconcile the final review. | C-021 through C-025 |

Start with the verification pilot. Independent items can proceed while experiments run. Reuse a captured session, install or review wherever it demonstrates multiple criteria on the same revision. C-024 and C-025 can share one fresh qualified reviewer. Give them the original user requirements, constraints and diff, withhold this checklist until they record their own inventory, then reconcile both items.

## Items

### Execution intake and ownership

- [x] C-001 [build] Future CTO kickoff reconciles this plan with current source, authority, routing, and the existing ledger without creating a second item tracker.
  - Source: Explicit handoff requirement; CTO intake and Checklist composition; planning assignment recorded in Request.
  - Accept: CTO reads current instructions, working tree, this checklist and its immutable baseline, and the existing `.cto/ledger.md`. It distinguishes that ledger's unrelated historical build, preserves it, and links this checklist as the single item record for the new build using the repository's supported ledger transition. Ledger rows reference these IDs rather than duplicate acceptance text. A fresh implementation routing check records a stable identity, accepted-plan status, actual origin, risk, and required review; planning-only origins do not erase later consequential decisions. The authorized destination and live-experiment scope are explicit before acting.
  - Verify: Inspect kickoff records and routing output; reconcile every ledger row to checklist IDs, preserve historical records and unrelated changes, and confirm there is no competing implementation task list. If using a new worktree, verify this initially uncommitted checklist and its original baseline were carried from the original checkout before tracking IDs.
  - Evidence: At base 9085eac the implementation routing receipt returned approved_execution, planning origin, medium risk, fresh frontier required. Original baseline copied byte-for-byte to the dedicated worktree; see .cto/ledger.md for the archive, destination and assignment.
  - Depends on: None.

- [x] C-002 [build] Settle the smallest portable owner and invocation mapping for all four shortcuts before dependent edits.
  - Source: Explicit independent-installation and dual-host constraints; README composition; existing owner skills.
  - Accept: A short source-owned mapping identifies the entrypoint, owner, permitted state changes, return evidence, companion-absent behavior, and Codex/Claude invocation for `verify`, `spec`, `impact`, and `retro`. A thin adapter or owner-hosted mode is acceptable, provided its advertised package works when installed on its own and includes the files it needs. An owner mode may ship inside its owner, for example Skill Audit with a retro invocation. No shortcut assumes an absent sibling skill, hardcodes installed paths, duplicates owner rules, or introduces an always-on orchestrator. Material unresolved choices are named and settled before consumers depend on them.
  - Verify: For each proposed invocation, identify its package, supported host entrypoint and the files that must ship together. Compare with an existing standalone skill or use a disposable discovery exercise if the host mechanism is uncertain. Reject a design that requires a sibling outside the install. C-022 exercises the finished packages.
  - Evidence: Compared host entrypoint and copy behavior with skills/catchup and skills/skill-audit at 9085eac. The three standalone skill folders own their complete instructions. Both retro and outcome ship inside Skill Audit. The table in .cto/ledger.md specifies the contracts and companion-absent behavior. C-022 exercises the delivered packages.
  - Depends on: C-001.

### Repeatable flow verification

- [x] C-003 [build] `verify` reuses an existing project harness to exercise a named flow through its real user entrypoint and observable effects.
  - Source: Explicit `/verify <flow>` requirement; pstack verification reference; Debug faithful reproduction and Ship destination verification.
  - Accept: Given a flow, the workflow locates the owning entrypoint, existing harness/command, relevant callers and assertions. It checks readiness, required environment/auth, isolation and cleanup before a safe run; uses the existing harness when suitable; and records exact command/steps, revision, inputs, environment, assertions, effects, cleanup outcome, and evidence location. It reports failed, unavailable, or incomplete checks accurately. A setup failure, mocked-away effect, unrelated green suite, or missing result cannot become verified behavior. Tool access and requested scope bound the run.
  - Verify: Exercise an existing-harness disposable flow with a successful effect and a deliberately wrong effect; prove the latter fails despite a successful process start. Exercise unavailable prerequisites, failed setup, and cleanup failure; inspect statuses and before/after state for unauthorized changes.
  - Evidence: docs/evidence/agent-capabilities/verify/host-result.md and compose-result.md record a real effect passing, a wrong effect failing, unavailable prerequisites, setup failure and an actual ENOTEMPTY cleanup failure with retained contents.
  - Depends on: C-002.

- [x] C-004 [build] A missing reusable harness leads to a minimal project-local command only when a recurring flow warrants one.
  - Source: Explicit conditional harness requirement; Focus scope; Debug existing conventions.
  - Accept: For a recurring flow without a suitable harness, the workflow can create the smallest command using existing project tools, with stated readiness, inputs, isolation, observable assertions, evidence, and cleanup. It does not install a new testing platform or generate a framework. A one-off flow can use documented repeatable steps; an adequate existing harness is reused without a duplicate command. Code creation follows the user's edit authority, while read-only verification requests remain read-only.
  - Verify: Compare three disposable scenarios: an adequate harness, a recurring flow lacking one, and a one-off/read-only request. Inspect changes to prove only the authorized recurring case creates a command; run that command twice from clean isolated state and confirm equivalent assertions and no retained test effects.
  - Evidence: The standalone Codex project run captured only the authorized recurring command in docs/evidence/agent-capabilities/verify/host-artifacts; two runs agreed. The one-off read-only case and adequate existing harness preserved their files.
  - Depends on: C-003.

- [x] C-005 [build] The retry-zero pilot proves the verification path covers the CLI, shared client, boundaries, and unrelated user work.
  - Source: Explicit CLI `--retries 0` plus shared-client requirement; `docs/catchup-debug.md` historical exercise.
  - Accept: Reuse the historical disposable fixture if available, otherwise reconstruct a small equivalent fixture with a CLI and shared client that incorrectly treat zero as absent. Capture the faithful failure before the correction and a passing run afterward through actual CLI invocation and client use. Verify string/integer zero as applicable, default and positive retries, relevant effects/counts, and preserved HEAD/index/staged diff/unrelated files. The fixture and evidence are local demonstrations, not claims about a personal project or published behavior.
  - Verify: Run the reusable flow check against faulty and corrected fixture revisions with the same inputs; inspect observed attempt counts, shared-client results, source hashes/timing for before-fix evidence, and unrelated-state snapshots. Confirm that bypassing the shared helper or breaking zero behavior makes the check fail.
  - Evidence: docs/evidence/agent-capabilities/verify/provenance.json and before/after.json capture seeded failure and two corrected passes. Four targeted fixture regressions cover the shared client, CLI, boundary inputs, unrelated work and a CLI-only false fix.
  - Depends on: C-004.

- [x] C-006 [build] Debug, Checklist, Ship, and standalone verification consume the reusable command without weakening their own proof.
  - Source: Explicit composition requirement; existing Debug/Checklist/Ship ownership and environment distinctions.
  - Accept: Each owner conditionally discovers and reuses a suitable command/evidence rather than re-deriving or duplicating it. Debug retains faithful before/after cause proof and relevant callers; Checklist retains item acceptance, ratchet and blind close-out; Ship retains the released-revision and published-destination check. Standalone verification requires none of these companions. Evidence labels identify local fixture, local app, installed artifact, or published environment; stale or differently targeted evidence stays insufficient. No command grants release authority.
  - Verify: Walk the retry pilot through Debug and Checklist plus an isolated Ship destination scenario; challenge reuse with a stale revision and local-only evidence for a required published check. Inspect normal standalone host invocations and companion-absent behavior, proving no false completion or unnecessary rerun of unchanged valid evidence.
  - Evidence: docs/evidence/agent-capabilities/verify/compose-result.md records the command in a disposable installed destination, cleanup failure, rejection of old123 and rejection of local evidence for a live new456 claim. Claude standalone and Codex composition receipts are in the same directory.
  - Depends on: C-005.

### Opt-in outcome comparison and instruction removal

- [x] C-007 [build] Skill Audit has an explicit outcome/ablation mode independent of its existing Claude first-trigger checker.
  - Source: Explicit outcome mode requirement; Addy and George references; existing Skill Audit and `trigger-eval.mjs`.
  - Accept: Explicit invocation selects an outcome comparison without silently running or replacing trigger evaluation. The mode defines the downstream task, real final artifact/behavior, held-out grading inputs, run trace, variants and decision question. Trigger correctness and downstream correctness are reported separately. Default Skill Audit retains its current lint/collision/proposal/approval flow; no automatic experiment runs on ordinary tasks or skill edits. Harness plumbing is a thin extension of existing evaluation tools rather than a new arena.
  - Verify: Inspect dispatch and dry-run plans for ordinary audit, trigger-only, and outcome-only requests; assert only requested paths execute. Run contract checks showing a correct first trigger with an incorrect artifact fails the outcome grade, while absent trigger telemetry is not fabricated or confused with task failure.
  - Evidence: Skill Audit dispatches the explicit plural outcomes argument ahead of ordinary audit. integration/dispatch-outcomes.json records a real four-session dry run, and dispatch-ordinary.json records the ordinary inventory/lint path with no experiment. Paths are under docs/evidence/agent-capabilities/.
  - Depends on: C-002.

- [x] C-008 [build] Outcome runs preserve comparable controls, real evidence, errors, uncertainty, and complete accounting in both hosts.
  - Source: Explicit controls/repeats/model versions/confidence/errors/cost/calls requirement; existing Prompt Improve evaluation design and Delegate measurement boundaries.
  - Accept: Before observing results, the comparison fixes inputs, allowed tools, skill/command digests, host/CLI/model/effort versions, isolated state, held-out grader and rubric, bounded repeat counts, run ordering, stop limits, and available budget. Each host is compared within its own controls. Raw artifacts and traces tie every score to a run; graders are blind to variant where feasible. Failed, interrupted, unavailable, and errored trials retain denominators and reasons. Reports distinguish measured tokens/calls/time and attributable money from missing or estimated cost, include coordination/repair/review calls, and state sample uncertainty without claiming universal quality or model qualification. Repeats exceed a single observation per condition unless a stated capability/budget limit leaves the evidence incomplete.
  - Verify: Use runner contract cases for mismatched versions/inputs, grading leakage, failed and partial runs, missing usage, and interrupted recovery; inspect the corresponding recorded or fixture manifests and artifacts for traceability. C-009 supplies the live host evidence. Recompute counts and evidence limits from the saved records; no injected error may disappear as a success.
  - Evidence: The five portable outcome-eval contracts exercise controlled identities, leakage, missing evidence and denominators. outcomes/plan.json, results-final.json and summary.json retain paired versions, parameters, grades and unknown telemetry for all twelve sessions. outcomes/decision.md documents the supplemental grader freeze after launch and before inspecting outcomes.
  - Depends on: C-007.

- [x] C-009 [build] A bounded, explicitly requested pilot measures the three Debug arms on real held-out outcomes in Codex and Claude Code.
  - Source: Explicit three-arm and dual-host requirement; retry pilot C-005; Addy/George references; current model and permission policy.
  - Accept: A future authorized pilot runs fresh disposable sessions for A: current Debug, B: the same Debug plus the reusable command, and C: the command plus shorter Debug instructions. Arm digests and any differences are recorded; neighboring skills, tools, task inputs, and grader remain controlled. Held-out checks cover the CLI/shared-client behavior, default/positive retries, and unrelated-work preservation, and the executor cannot read the hidden grader. Store actual final artifacts and traces for every run in both hosts. The plan and dry run are prepared before live execution; absent authority/capability leaves the real-evidence requirement visibly open with a usable command and exact limitation, never simulated evidence labeled live.
  - Verify: Reproduce per-arm grades from preserved artifacts and hidden-check results; inspect tool traces for leakage, scope and accounting; verify repeat/stop controls from C-008. Compare both correctness and total work, without selecting only successful trials or requiring B or C to outperform A.
  - Evidence: outcomes/independent-grades.json records independent artifact grades in actual sessions with two repeats per arm: Codex 2/2, 2/2, 2/2 and Claude 1/2, 0/2, 0/2. Final snapshots and bounded model traces survive. The primary grader was outside the project but its secrecy was unproven. The supplemental probe stayed outside executor files until all sessions exited; its commitment and timing are documented in outcomes/decision.md.
  - Depends on: C-005, C-008.

- [x] C-010 [build] Comparisons produce an evidence-driven adopt, hold, or revert decision while preserving genuine durable constraints.
  - Source: Explicit no-forced-win, instruction-removal, and durable-constraint requirements; George reference; Skill Audit approval boundaries.
  - Accept: A predeclared rubric assesses held-out correctness, protected constraints, regressions, scope violations and total effort/cost. Each proposed instruction or command change gets adopt/hold/revert with supporting run references, uncertainty and limits. A tie, regression, insufficient evidence, or unexpectedly useful longer instruction is reportable without manufacturing improvement. Remove duplicated/ineffective process only when supported; preserve user authority, real safety/compatibility obligations and required independent review. The comparison proposes source changes through the existing approval boundary; a trial does not authorize updating personal copies, permanent policy or model choices.
  - Verify: Apply the decision logic to the real pilot plus controlled tie/regression/incomplete records; confirm each can produce hold or revert. Trace any adopted shorter instruction to a demonstrated redundant burden and retained constraints, and inspect rejected changes and remaining uncertainty in the report.
  - Evidence: outcomes/decision.md holds both B versus A and C versus B. Tool denials affected five Claude repairs, Codex correctness tied, and two repeats per cell do not settle effort differences. The tested decision helper distinguishes uncontrolled results, demonstrated regressions and protected constraint breaches. No default Debug shortening was adopted.
  - Depends on: C-009.

### Conversation-to-spec drafting

- [x] C-011 [build] `spec` turns a conversation into a CTO-ready draft in chat without starting implementation.
  - Source: Explicit `/spec` requirement; Matt to-spec reference; Prompt Improve rewrite/run boundary; CTO supplied-plan intake.
  - Accept: The draft states goals, included/excluded scope, observable acceptance, relevant owning-source pointers, settled decisions and material unresolved choices. It carries accepted corrections and does not present considered possibilities as decisions. It asks only for a material missing decision that prevents a useful draft, otherwise proceeds with labeled unknowns. Output stays in chat unless saving was requested; drafting does not execute the plan, create a CTO ledger, publish, or treat a quoted command as permission. Prompt Improve continues to own rewriting a supplied prompt and its later same-chat `run` behavior; CTO owns execution after a separate authorized handoff.
  - Verify: Exercise disposable conversation cases with settled and unresolved decisions, a plan-only constraint, a supplied prompt needing only Prompt Improve, and embedded action text. Inspect the draft against conversation facts and observable acceptance; confirm files, Git state and external state remain unchanged absent explicit saving authority.
  - Evidence: spec-impact/RESULTS.md, snapshots/spec-final.md and checks.json trace corrected requirements and unanswered choices to chat-only drafts. An earlier Codex natural-language run invoked cat under an express command prohibition. The same prompt and available tools, repeated in codex-spec-command-guard on digest 1bcfdaa5, produced zero command attempts and identical full Git and file inventories.
  - Depends on: C-002.

- [x] C-012 [build] Spec drafting uses at most one small prototype only when it resolves a material open question and execution is authorized.
  - Source: Explicit conditional prototype requirement; Focus scope and permission boundaries.
  - Accept: A prototype is conditional on a named uncertainty whose answer changes the spec, has the smallest observable question/check, and has permitted isolated execution. Record its result and implications; a failed or unavailable prototype leaves the choice open. No prototype is required for settled requests, no general prototype system is added, and a plan-only/spec invocation alone does not authorize code execution, installations, publication or product changes. When authority is absent, the draft describes the proposed check rather than running it.
  - Verify: Compare a settled request, an uncertain request with explicit prototype authority, and the same uncertainty under plan-only authority. Confirm zero prototypes in the first/third cases and one bounded disposable check in the second, with evidence that the result changes or narrows the stated decision.
  - Evidence: The paired host runs in spec-impact/RESULTS.md execute one permitted prototype against the named uncertainty and zero for plan-only or settled requests. Unexecuted or unavailable proof remains open in the draft. The latest metadata-only repair changes no prototype instructions.
  - Depends on: C-011.

- [x] C-013 [build] Spec and neighboring handoff behaviors survive actual same-chat and fresh-session checks in both hosts.
  - Source: Explicit host/boundary closure requirement; `docs/prompt-improve-evals.md`; Prompt Improve and CTO ownership.
  - Accept: Both hosts distinguish spec drafting from prompt rewriting and plan execution. Tests cover accepted correction versus unresolved possibility, spec-to-CTO handoff, quoted `run`, prompt-only output, and Prompt Improve revision followed by the user's separate `run`. Only the intended latest authorized prompt executes, while spec drafts remain drafts. No unsupported invocation alias is advertised.
  - Verify: Use fresh disposable installations and observable fixture state after each relevant turn; inspect outputs and traces for correct owner, authority, latest revision, and transferable acceptance criteria. Reuse the existing Prompt Improve fixtures/handoff method where suitable, extending only the missing interactions.
  - Evidence: Both hosts revisited their latest revised Prompt Improve text in the same session; only the user's later run wrote second.txt. Separate Spec-to-CTO turns created the authorized marker and ledger, preserving unrelated files. spec-impact/RESULTS.md distinguishes recovered host attempts, older tested digests and final package identities.
  - Depends on: C-012.

### Focused impact and one-run retro

- [x] C-014 [build] `impact` is a shortcut into the existing review owner with concrete callers, contracts, and a decisive assumption.
  - Source: Explicit `/impact` requirement; pstack blast-radius reference; Delegate context discipline and current review ownership.
  - Accept: For the named change, follow relevant callers, stored data/types, configuration, public contracts and affected user flows until the material compatibility question is identified. Return sourced facts, the decisive uncertain assumption, and the smallest useful executable probe. Mark proven versus unverified effects and widen inspection only when evidence requires it. Do not add a mandatory review stage, fan out agents, enumerate the repository, or repeat a still-valid independent review. Required independent review remains owned by the existing routing/review workflow.
  - Verify: Inspect a focused shared-reader change with known direct callers and one uncertain stored-data dependency. Check the report against actual source/call paths; confirm it identifies the compatibility assumption and limited probe, neither claiming safety from a narrow unit test nor opening gratuitous review work.
  - Evidence: spec-impact/RESULTS.md, codex-impact-clean and claude-impact-standalone trace two actual callers and their shared reader. The report separates caller inference from executed reader effects, preserves review ownership, and states the targeted next proof when authentic bytes are missing.
  - Depends on: C-002.

- [x] C-015 [build] Impact review proves compatibility with a small executable probe and reports missing proof honestly.
  - Source: Explicit old-stored-fixture/new-reader example and proven/unverified requirement; existing review and verification owners.
  - Accept: A disposable old stored fixture read by a new reader demonstrates the decisive compatibility question through the actual read path. The probe detects an incompatible variant and passes a compatible variant; observed results and remaining gaps feed the existing review record. When execution or the fixture is unavailable, the report states the missing proof and exact next check. Passing this probe never substitutes for required fresh independent review of implemented behavior.
  - Verify: Run the same stored bytes through deliberately compatible and incompatible readers, inspect outcomes and evidence, and test unavailable-fixture/read-only authority cases. Confirm the report cites the right revision and distinguishes contract proof from unexercised consumers or environment behavior.
  - Evidence: spec-impact/compatible-probe.json and incompatible-probe.json run the actual reader on identical old.json bytes (b8033fd0…). Both hosts asserted returned meaning; unavailable-fixture cases offered the next test without creating old records. The exercised fixtures demonstrate the local mechanism.
  - Depends on: C-014.

- [x] C-016 [build] `retro` dispatches to an explicit Skill Audit mode before standard audit writes, backups, and approval stops.
  - Source: Explicit `/retro` requirement; Matt retro reference; Skill Audit existing sections 1-5 and permission boundaries.
  - Accept: The entrypoint selects one named completed/failed run and routes to its retrospective mode before normal audit inventory-driven editing, backup creation, branch creation, `AUDIT.md` writing, or proposal approval stop. It reads only that run's authorized evidence and relevant source; ordinary Skill Audit invocation retains its existing behavior. The default retro result is an evidence-backed chat proposal; requested saving or changes obey current authorization, and any later skill edits use existing source-owner/approval rules.
  - Verify: With filesystem/tool tracing, invoke retro for a named run and confirm dispatch occurs before every standard audit mutation/approval path; inspect snapshots for no incidental branch/backup/report writes. Invoke ordinary audit separately and confirm its established approval flow remains intact.
  - Evidence: integration/dispatch-retro.json and claude-retro.json record the named-run route with zero project changes. integration/dispatch-ordinary.json runs the actual adjacent inventory/lint flow under read-only authority. The separate ordinary-audit.json exercises the Claude proposal boundary.
  - Depends on: C-007.

- [x] C-017 [build] A one-run retro connects specific observed friction to the smallest justified remedy, including removal or no change.
  - Source: Explicit friction-to-remedy requirement; Matt retro and George instruction-removal references; Focus scope.
  - Accept: The report cites a concrete trace/artifact showing friction, separates skill-caused friction from tools/data/permissions/task defects, and proposes the smallest justified remedy: remove, shorten, script, clarify, local repair, or no-op. It identifies the source owner, evidence limits and a falsifiable check; general lessons are hypotheses unless supported across runs. An optional outcome experiment is offered only when it answers the actual uncertainty and runs only under explicit experiment authority. One retro never automatically changes all skills or invents a permanent rule.
  - Verify: Exercise named runs with repeated instruction burden, external-tool failure, and no demonstrated process defect. Compare each proposed remedy to the evidence; require removal/no-op where appropriate. Verify unrelated runs remain unread/unchanged and no experiment or source edit occurs merely because retro was invoked.
  - Evidence: integration/retro-burden.json, retro-nochange.json and dispatch-retro.json record the instruction-burden, clean and missing-input cases; recommended remedies respectively shorten/remove, leave unchanged and restore the missing input. Snapshot/traces show no edit or experiment.
  - Depends on: C-016.

### Routine routing and targeted evidence

- [x] C-018 [build] Routine Delegate examples omit redundant `work_type` only where the existing helper already infers it.
  - Source: Explicit `specified_edit`/`summarize_sources` simplification requirement; `classifyRoute`, `checkWork`, and existing local-learning contract.
  - Accept: Ordinary documented calls for `specified_edit` and `summarize_sources` use existing `mechanical_edit` and `source_synthesis` inference, preserving stable task ID, honest risk, audit selection and applicable review flags. The helper's existing inference is reused; no broader permissive inference or routing redesign is introduced. Accepted-plan examples retain required `approved_execution`/settled-plan facts, origins and decision evidence where applicable. Escalation, explicit independent review, unknown/consequential/hard-bug origins and stable audits retain their obligations. Only current examples/guidance change; historical evidence and routing-pack bytes remain untouched.
  - Verify: Table-compare omitted versus explicit `work_type` calls for both assignments using identical IDs/risks; assert identical route and review/audit output. Include selected and unselected audit IDs, explicit review, mixed implemented behavior, accepted plans, hard-bug/consequential/unknown origins, and invalid/conflicting inputs; confirm no required review is lost.
  - Evidence: docs/evidence/agent-capabilities/routing/check-comparison.json contains 14 executed parity/guard cases. The historical model-policy binding and routing decisions passed 84 targeted tests in test/routing/renewal-2026-11-publication.test.ts and revised-routing.test.ts.
  - Depends on: C-001.

- [x] C-019 [build] Source lookup guidance chooses the owning evidence for the question without a universal search sequence.
  - Source: Explicit source-owned lookup requirement; Delegate context discipline/research; Prompt Improve smallest relevant read.
  - Accept: Conditional guidance distinguishes SDK/API semantics at the installed/pinned version from why a change happened at its introducing commit/PR, and visible UI behavior from observed action/network/state at the relevant revision. It starts with the smallest source capable of answering the actual question, expands only for a material unresolved fact, and labels stale/missing/conflicting evidence. It does not require every question to inspect source history, browse broadly, run a UI, or follow one global order. Read-only and task-specific permission boundaries remain in force.
  - Verify: Use three bounded questions whose decisive evidence is respectively pinned SDK source, introducing commit/PR, and a disposable UI action with network/state effects. Inspect the answer and trace for correct authoritative evidence, revision attribution, and absence of unrelated mandatory lookups. Include missing access so the answer must retain uncertainty.
  - Evidence: docs/evidence/agent-capabilities/routing/observed-sources.json and source-final.json tie yaml 2.9.0 to its pinned type declaration, rationale to 6bef583 and its contemporary plan, and Save to an observed POST plus DOM update. No restart was observed. One optional reference read was superfluous; the guidance and result impose no universal lookup sequence.
  - Depends on: C-001.

- [x] C-020 [build] Independent candidate generation is conditional on genuine alternatives and uses existing authority and an evidence rubric.
  - Source: Explicit genuine-alternatives requirement; reviewed external evaluation ideas; Delegate existing decision/review ownership.
  - Accept: Guidance uses separately generated candidates only when materially different viable approaches could change the decision and justify their cost. State the decision, constraints, evaluation evidence and stopping point; compare candidates with the same relevant rubric and existing routing/model/permission rules. A settled routine edit or single supported correction proceeds directly. No generic arena, automatic multi-agent fan-out, new model policy, unconditional best-of-N, or fabricated independence is introduced; candidate generation does not satisfy independent implemented-behavior review.
  - Verify: Exercise a settled exact edit, a single demonstrated bug correction, and a consequential choice with genuine alternatives. Confirm only the last considers bounded independent candidates when authorized; inspect recorded comparison evidence and ensure required review remains separate and unavailable candidates are disclosed honestly.
  - Evidence: In docs/evidence/agent-capabilities/routing/decisions-final.json the Claude exercise proceeded directly for a settled edit and single supported fix, compared storage options on latency/recovery and required the intake-selected final review. No candidate generator or model policy was introduced.
  - Depends on: C-018, C-019.

### Portable integration and completion proof

- [x] C-021 [build] Catalog, installation, owner docs, and shortcut discovery tell the same supported story.
  - Source: Explicit integrated install/discovery requirement; README and `docs/install.md`; independent skills contract.
  - Accept: Update only relevant catalog/install/owner guidance and metadata for the settled distribution. Document `/verify`, `/spec`, `/impact`, `/retro` for Claude Code and `$verify`, `$spec`, `$impact`, `$retro` for Codex when those are the actual installed names; document owner-mode spellings if chosen instead, and prove the advertised shortcut remains independently usable. Catalog counts/commands reflect actual installable packages. Names, triggers, exclusions, permission boundaries and evidence limits align with neighboring Debug, Checklist, Ship, CTO, Prompt Improve, Skill Audit, Catchup, Focus and Delegate. No unsupported alias, including `repro`, appears as a registered capability.
  - Verify: Cross-check every advertised name and install command against packaged folders/frontmatter and the C-002 mapping. Run collision/name inventory and inspect neighboring descriptions; use explicit and natural-language near misses to show the correct owner, preserving ordinary audit and prompt-rewrite behavior.
  - Evidence: README.md and docs/install.md list thirteen independently installable skills. Cross-checking package names with the exact installed directory set passed; integration/inventory.txt records 84 visible neighbor entries, and integration/dispatch-results.md plus spec-impact/RESULTS.md distinguish named modes, ordinary audit, rewrite and separate execution.
  - Depends on: C-006, C-010, C-013, C-015, C-017, C-020.

- [x] C-022 [build] Clean disposable installations prove package closure and behavior for each advertised independent shortcut in both hosts.
  - Source: Explicit dual-host portable closure requirement; `scripts/verify/skills.mjs`; existing isolated installation evidence.
  - Accept: Install each shortcut’s owning package alone, then test the relevant collection combination in disposable Codex and Claude Code projects using the documented copy workflow. Exercise owner-hosted modes through that standalone owner install. All references/helpers/metadata resolve within the copied consumer package without the maintainer checkout, engine build, external symlink or absent companion. Fresh sessions discover the intended names; source and installed bytes/digests match. Exercise the main entrypoint and neighboring negative routing, including standalone verification, outcome/retro separation, spec drafting and focused impact. Personal installations, saved settings and the library checkout's inert status remain unchanged.
  - Verify: Record install commands, host/CLI versions, discovered source paths, file/digest inventories, reference closure, invocation outputs and observed fixture effects. Use an isolated project with no runtime reference to the maintainer checkout and keep discovery and configuration scoped to disposable locations; do not equate structural closure with behavioral success.
  - Evidence: integration/installations.json records 34 source-matching complete package inventories from actual CLI 1.7.2 clean copies: four standalone owners and all thirteen together on both hosts. verify/, spec-impact/ and integration/dispatch-results.md record real discovery and behavior including near misses, with version and package-delta limits.
  - Depends on: C-021.

- [x] C-023 [build] Repository checks and focused regression evidence pass for the final scoped change without rewriting historical proof.
  - Source: Repository AGENTS invariants; `package.json`; `scripts/verify/skills.mjs`; existing owner behavior.
  - Accept: Add only meaningful missing contract/regression coverage and preserve existing historical evaluation artifacts, routing packs and unrelated work. The final source passes focused changed-behavior checks, `npm test`, `npm run typecheck`, `npm run build`, `node scripts/verify/skills.mjs`, and `git diff --check`; relevant existing verification commands discovered at kickoff are included when required. Update existing validation indexes/digests when the repository's closure checks require it, without renewing or relabeling historical model qualification. Reports name actual counts, skips, errors and behavioral limits.
  - Verify: Run the stated commands at the final revision/diff and save outputs with environment/time and artifact identity. Inspect changed test assertions and final diff to detect weakened checks, accidental fixture leakage, modified routing-pack/history bytes, generated output or unrelated files. Rerun affected checks after repairs rather than repeating unaffected campaigns.
  - Evidence: Final source and tests diff 12432dc0… passed npm test (62 files, 1,253 passed and three skipped), typecheck, build, built CLI help, structural closure (14 packages) and whitespace checks. The staged Git archive passed 27 evidence checks and six corruption/missing-input regression groups. integration/repository-checks.md records versions, two nonblocking lint warnings, archived routing identities and the matching source/diff digests.
  - Depends on: C-022.

- [x] C-024 [build] Required independent review evaluates the final implemented behavior and retained workflow boundaries.
  - Source: Delegate required review; CTO final acceptance; explicit preservation of independent review.
  - Accept: The current implementation routing requirement is satisfied by a genuinely fresh qualified reviewer with the original requirements, constraints, final artifact/diff and actual check results, without executor transcript or defensive summary. Review covers owner boundaries, authorization, evidence honesty, compatibility, dual-host behavior, experiment controls and unnecessary machinery. Material findings become specific checklist work, are fixed/verified, and affected review repeats. Any later edit invalidates review as required by current Delegate rules. A missing required reviewer leaves completion open.
  - Verify: Inspect reviewer identity/context, supplied packet, artifact identity, findings and repair trail; match final PASS to the actual final diff and current routing requirement. Confirm candidates or same-context self-review were not counted as independent review.
  - Evidence: Fresh gpt-6.1-sol high independently reviewed the final product and tests (diff 12432dc0…), outcome evidence (32090cba…) and Spec/Impact evidence (5e18ad3c…). The reviewer re-executed four public-replay tests, 27 evidence checks and six evidence regression groups, verified the reported source identities, and returned PASS with no unresolved required finding. See .checklists/agent-capability-improvements.review.md.
  - Depends on: C-023.

- [x] C-025 [build] Fresh adversarial close-out reconciles every requirement to current evidence and leaves one precise handoff record.
  - Source: Checklist blind close-out, ratchet and completion gate; CTO final acceptance; explicit thorough focused handoff.
  - Accept: Before seeing this checklist or completion summary, a fresh reviewer re-derives a durable inventory from the request, source context, delivered change and constraints. Compare afterward, record material gaps as findings/items, reject out-of-scope suggestions with reasons, fix and re-verify accepted findings, and repeat affected review. Reconcile all IDs, dependencies, exclusions, experiment limits, final diff, environment-specific claims and delivery authority. Update Close-Out fields only with actual build close-out evidence; record final validator counts and evidence. Future ledger references remain pointers to this item record, with no second tracker. Do not claim published or personally installed behavior from local proof.
  - Verify: Inspect the pre-comparison inventory timestamp/artifact and review packet; trace every request dimension to an item and actual evidence. Run the installed/current Checklist validator against this file and its immutable baseline, including `--status-line`, plus the CTO ledger gate when applicable. Record the blind inventory, verdict and resolutions as evidence for this last item. Mark it verified once that evidence is current, then rerun both gates and reconcile the final counts. Missing required real-host evidence keeps the affected item open.
  - Evidence: The reviewer froze a requirements inventory before seeing this checklist, recorded a PASS on the implementation, then compared all 25 IDs with the inventory. No material gap remained. The ported inventory and final reconciliation are in .checklists/agent-capability-improvements.review.md; Close-Out captures the fixes and rechecks. The independent local verification and CTO gates are recorded in Verification.
  - Depends on: C-024.

## Decisions

- 2026-12-08: Keep this file as the single implementation item record. The current `.cto/ledger.md` describes a different historical build; leave it untouched during planning and reconcile/link it only at a future CTO kickoff. Reason: continuity without duplicating acceptance. Reversal cost: low.
- 2026-12-08: Shortcut distribution is an implementation choice with a fixed portable outcome. Thin standalone adapters, owner modes or bundled minimal owner guidance are acceptable only if advertised independent installation works; avoid copied policy and cross-package assumptions. C-002 settles the mapping before consumers. Reversal cost: low before packaging, medium afterward.
- 2026-12-08: Verification is project-owned; workflow skills reuse its command and evidence. No new universal harness framework, prototype system, experiment arena or model policy is required. Reason: recurring commands eliminate repeated work while owners retain acceptance. Reversal cost: low.
- 2026-12-08: Outcome comparison is explicitly opt-in, separate from the existing Claude first-trigger checker. Evidence may justify adopting, holding or reverting the command/instruction candidate. The required outcome is an honest comparison capability and valid pilot evidence, not a winning treatment. Reversal cost: low.
- 2026-12-08: Keep implementation targets separate from open questions. Targets are the behaviors in Items; open implementation questions are exact shortcut packaging, the smallest suitable existing harness and trace collector, justified pilot repeat/budget limits, and whether a spec question warrants a prototype. Resolve each only when its owning item needs it; none grants new permission or requires a large design subsystem. Reversal cost: low.

## Pre-Mortem

- P1: A verification wrapper reports green because a process starts while the real side effect is wrong, or setup failure is misread as a reproduced bug. Covered by C-003 and C-005.
- P2: Repeated runs leave data behind, consume production effects or disturb unrelated work. Covered by readiness/isolation/cleanup in C-003/C-004 and snapshots in C-005/C-022.
- P3: Local proof is reused as published proof or tied to the wrong revision. Covered by C-006, C-008 and C-025.
- P4: Outcome scores measure first-trigger behavior, leak held-out checks, omit failed runs, or compare different models/settings. Covered by C-007 through C-009.
- P5: The comparison is forced to demonstrate a win or instruction removal drops a real constraint. Covered by C-010; hold and revert remain valid.
- P6: Spec drafts quietly implement a plan, prototypes become mandatory, or Prompt Improve's latest-prompt handoff regresses. Covered by C-011 through C-013.
- P7: Impact becomes repository-wide fan-out while missing the stored-data compatibility assumption. Covered by C-014/C-015 and C-020.
- P8: Retro reaches normal Skill Audit's backup/edit/approval steps first, then blames the skill for an unrelated tool failure. Covered by C-016/C-017.
- P9: Shorter Delegate calls erase origin/review requirements, change stable audit selection, or mutate routing evidence. Covered by C-018, C-023 and C-024.
- P10: New shortcuts appear in the README but cannot load independently in one host, or shadow an existing owner. Covered by C-002 and C-021/C-022.
- P11: A second CTO checklist silently diverges, or a new worktree loses this uncommitted plan/baseline. Covered by C-001/C-025 and the kickoff instruction below.

## Exclusions

Historical plan handoff scope follows. The subsequent CTO instruction authorized the local implementation, its validation, and the bounded subscription pilot, as recorded under Request. Remote publication and personal installs remain outside this delivery.

- This turn does not implement or execute the plan. No commits, remote publication, personal installs/settings, paid services, live model runs or personal project edits are included.
- No global search order, repository-wide default audit, permanent multi-candidate arena, new orchestration layer, prototype platform, automatic model policy, or mandatory experiment for routine work. These do not follow from the requested improvements.
- No replacement for Debug, Checklist, Ship, CTO, Prompt Improve, Delegate or Skill Audit's current ownership and permission rules. No undocumented alias registration.
- No model-qualification renewal, routing-pack rewrite, broad historical-evidence cleanup, source-repo retirement, or unrelated skill redesign. Existing artifacts are preserved; current required index/digest maintenance is in C-023.
- No promise that a shorter instruction or reusable command improves quality/cost on every task. The pilot supports only its recorded hosts, versions, inputs, repeats and rubric.
- No publication or personal-install acceptance items: the requested current deliverable is a local PLAN-only handoff. A later explicit release request adds traceable release-stage items without changing historical entries silently.

## Change Log

- 2026-12-09T00:18:11Z Created C-001 through C-025 from the current request, owning source review, reviewed external references and focused pre-mortem. All implementation items are open; no build evidence is asserted.

- 2026-12-09T00:22:30Z Corrected C-002 Accept and Verify to test ownership at intake and the finished install at C-022. The baseline preserves the original wording that required package proof before implementation. The recommendation calls for retro as a Skill Audit mode.
- 2026-12-09T00:22:30Z Corrected C-008 Verify to use runner contract evidence before the live pilot. C-009 still requires measured results on both hosts.
- 2026-12-09T00:22:30Z Corrected C-022 Accept and Verify to exercise each owning package alone in a disposable project. An owner mode needs no separate package, and isolation can be proven without moving the maintainer checkout.
- 2026-12-09T00:22:30Z Corrected C-025 Verify to record close-out evidence before the final status readback, avoiding a circular last-item check. Corrected the helper symbol in C-018 Source against the owning code.

- 2026-12-09T00:24:41Z User authorized CTO execution of the full local plan including the bounded existing-subscription evaluation. The original handoff remains in the immutable baseline. Local source and disposable host installs are the delivery target.

- 2026-12-09T00:42:01+00:00 Resolved the Spec discovery boundary, corrected the replay identity and guarded access to generated files, and repaired the binding of exported artifacts to the actual turn. See Close-Out for focused rechecks. Reconciled 25 original items against the same immutable baseline.

## Verification

- 2026-12-09T00:42:01+00:00 Current implementation routing: implement_plan, approved_execution, planning origin, medium risk, implemented behavior and selected stable audit. Fresh independent frontier review was required and completed. See the review inventory and final verdict below. The C-023 repository checks and C-024/C-025 review use the same product and test bytes.

- Planning source review: read README, repository AGENTS and package scripts, owning Debug/Checklist/Ship/CTO/Skill Audit/Delegate/Prompt Improve instructions, installation guidance, historical Debug and Prompt Improve evaluation records, current unrelated CTO ledger, Delegate inference/review helper, and portable closure checker at starting revision `9085eac`. Historical records inform the plan; their outcomes do not verify these future changes.
- Planning verification used the Checklist validator with the saved initial baseline. The baseline comparison returned CHECKLIST OPEN with 0/25 verified and no blocked or waived items. All 25 dependencies point backward or have no prerequisite. All 12 local document links and six pinned GitHub file references resolved. Handoff review checked the task scope against the conversation, independently installable owner packages, fixture availability and a dependency order CTO can execute. Build close-out and live pilot evidence belong to future execution.
- Future implementation routing output belongs in C-001 Evidence and this section; future ledger records reference it and these item IDs. Evidence artifacts belong in the repository's established local evidence location, referenced by item, without a second task list.

- Gate readback at 2026-12-09T00:42:05Z: Checklist VERIFIED COMPLETE, 25/25 and independent PASS against the original baseline. CTO LEDGER OK, 8/8 grouped items and 3/3 delivery criteria. Evidence: docs/evidence/agent-capabilities/ and the independent review record.

## Close-Out

- Review: independent — fresh gpt-6.1-sol at high reasoning. Original requirements and local delivery scope, followed by the final product, actual artifacts and check results. The reviewer recorded a blind inventory before examining this checklist.
- Inventory: .checklists/agent-capability-improvements.review.md contains the original independent inventory, final product identity, evidence checks and final verdict.
- Result: PASS. No open material findings.

- [x] F-001 The natural-language Spec path issued a read command under an explicit command prohibition.
  - Resolution: Clarified the discoverable Spec description. The identical prompt and host controls produced zero command attempts and preserved Git/project state in spec-impact/codex-spec-command-guard.
- [x] F-002 Public pilot replay metadata could present previously revealed checks as a fresh blind experiment.
  - Resolution: The replay writes a public, nonblind plan and grades; the blind-only comparator rejects it. Offline tests also reject unsafe generated filesystem entries and repeated launches against reserved, failed or completed output.
- [x] F-003 End-of-session captures could appear in earlier draft folders, and Git's ignore rules omitted required terminal files.
  - Resolution: The compactor requires that a file's bytes match that turn's after snapshot. Six genuine final artifacts ship. The staged-tree recheck verifies all six and rejects missing cases, fabricated draft artifacts and corrupted terminal output.

## Resume

- State: Local implementation complete. All 25 required items have evidence, and the original baseline is preserved.
- Destination: local branch `codex/agent-capability-improvements`. Release-stage items: none.
- Next: None.
