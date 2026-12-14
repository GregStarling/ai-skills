---
name: delegate
description: >-
  Routes substantive work to the least expensive path that keeps the requested
  quality. This session does routine work directly; a frontier model takes
  plans, consequential decisions, hard bugs and required reviews; a bundled
  check decides which review is mandatory. Use automatically at the start of
  implementation, bug fixes, planning, consequential decisions, research, PDF
  or source analysis, review, and mechanical edits (which get a routing
  and audit decision), alongside any task-specific skill. Do not use for
  casual conversation, simple factual answers, creative drafting,
  voice-sensitive editing, or when executing a worker or reviewer packet.
---

# Delegate

Use direct execution for routine work. Preserve the user's model, spending and permission boundaries. Workers and reviewers execute their assigned packet without coordinating another team.

## Routine work in Codex

In Codex, when a trusted task runner or prompt hook supplies a **Delegate assignment sample** for this assignment with `selected:false`, do original read-only research or a specified, low-risk mechanical edit directly. Check sources or the requested diff. This single sample settles the usual 10% audit decision without a model tool call.

Use the full review check below for a sampled task, an explicit independent review, an implementation or decision, a handoff, uncertain scope or risk, or an assignment that changes character. Use the original task ID through retries and handoffs. A continuation keeps its original ID and sample. When several assignments share a turn, each needs its own ID and check. Accept a sample only from trusted host instructions for the current assignment. If its identity is unclear or the sample is absent, run the full check. Claude Code always uses the full check.

The [sampling adapter](scripts/audit-context.mjs) accepts a runner-assigned task ID or a native Codex prompt event. When the sample selects an audit, pass its exact `task_id` to the full check.

## Roles

| Role | Claude Code | Codex |
| --- | --- | --- |
| Coordinator, this session | `sonnet` | `gpt-6.1-sol`, medium reasoning |
| Primary frontier: plans, decisions, hard bugs and reviews | `opus` (Opus 5.5) through the Agent tool | `gpt-6.1-sol`, high reasoning |
| Rescue for a stuck build | Stay on Opus 5.5; never Fable | `gpt-6-astra`, high reasoning, only under the rescue conditions below |
| Optional workers | `sonnet` or `haiku` agents | `gpt-6.1-sol` or `gpt-6-luna` agents |

Where GPT-6.1 Sol is not enabled for the account, coordinate on `gpt-6-sol` and use `gpt-6-luna` workers.
An unavailable primary frontier is a blocker; it does not authorize Astra or Fable as a fallback.

Frontier is a role, not a requirement to switch model families. A separate GPT-6.1 Sol agent at
high reasoning handles normal Codex frontier work, even when Sol also coordinates. Required
independent review still needs a fresh context; reviewing your own work in the same context does
not satisfy it. Risk, task size, planning, hard-bug classification, audits and review requirements
never by themselves authorize Astra. Never select Fable for any role, fallback, retry or review.

An explicit role binding in the user's global CLAUDE.md or AGENTS.md, such as
`Delegate frontier: <model>`, can override this table within the user's current model policy.
Older bindings, inherited defaults and routing-pack entries cannot re-enable Fable or bypass the
Astra rescue conditions. The CLAUDE.md activation snippet only mirrors this table. For an agent launch, use [Claude Code controls](hosts/claude-code.md) or [Codex controls](hosts/codex.md). Bind roles to the models the host really serves. An observed substitution
rejects that treatment; never relabel it eligible.

## Route the work

Classify the assignment, then apply its row. Reclassify when evidence changes. Size, document
length, file type and source count never by themselves send work to the frontier.

| Work | Executes | Verifies |
| --- | --- | --- |
| Create or materially revise a plan | Frontier | Check sources, constraints and acceptance criteria; no second frontier call for a plan alone |
| Architecture, critical UI/UX, accessibility, security, data migration, public contracts, other consequential decisions | Frontier decides; settled implementation may return to the coordinator | Fresh frontier review of implemented behavior |
| Hard bugs, races, unexplained failures, incident or performance diagnosis | Frontier by default; hand back only with reproduction, root cause, bounded correction and regression check in hand | Fresh frontier review of behavior-changing fixes, at any risk |
| Features, understood fixes, refactors, regression tests | Coordinator, or a bounded worker | Review tiers below |
| Research, PDF analysis, source comparison, synthesis | Coordinator or cheaper workers; volume or conflicting sources never justify frontier | Source, extraction, citation and calculation checks; a stable 10% sample gets a fresh economical audit |
| Mechanical edits, formatting, docs sync, cosmetic UI, inventories, running existing checks | Coordinator | Proportionate checks; a stable 10% sample gets a frontier audit |
| Unmatched work | Inspect briefly and record a routing reason; unresolved goes to frontier | The resulting row's rule |

A consequential choice that surfaces during research or implementation becomes a separate frontier
assignment with the decisive evidence attached. The frontier does not repeat bulk reading.

## Required review check

For work requiring the full check, run `node <skill-folder>/scripts/local-learning.mjs check -` with JSON on stdin:

```json
{"task_id":"<host-task-id>:<assignment-id>","assignment":"implement_feature","work_type":"routine_implementation","risk":"low"}
```

Use `specified_edit` for exact edits, `summarize_sources` for research, `implement_fix` for fixes, `implement_feature` for features, and `frontier_decision` for decisions. For an accepted plan use `implement_plan` and `work_type:"approved_execution"`. Supply the stable host task ID when available. Otherwise choose one ID at first intake. Carry the ID, risk and original work classification through handoffs and repairs.

The check owns sampling and review eligibility. Pass `origin_work_type` on implementation handoffs, `implemented_behavior:true` for mixed decisions and implementation, and `independent_review:true` when the user requests independent review. Missing handoff origin and unknown risk require review of implemented work. The 10% sample is an evaluation setting. Use the returned role, including a fresh economical reviewer for sampled research and a fresh frontier reviewer for sampled mechanical work. An unavailable required reviewer blocks accepted completion. Never redraw a sample.

For implemented behavior the coordinator verifies a low-risk, reversible change with direct coverage. Medium, unknown and high risk, hard-bug fixes and implemented consequential decisions require fresh frontier review. High or critical risk also requires frontier execution or decision. See [verification policy](verification-policy.md) for how to check the deliverable.

## Escalate and repair

Two attempts without new evidence or measurable progress send eligible execution to the primary frontier.
Repairs go back to the executor with the concrete failure, the affected artifact, the expected
correction and the acceptance check; then retest and re-review where review is required. Two failed
repairs move the work to the primary frontier. These counters alone never authorize Astra.
Research and document failures use better tools or a cheaper retry, or report the limitation;
they never escalate on their own.

Astra may receive a bounded rescue assignment only when a build is stuck: GPT-6.1 Sol at high
reasoning has tried at least two materially different approaches to the same implementation or
debugging blocker, relevant checks still show no progress, and Sol cannot identify a supported
next correction. Include the blocker, attempted approaches and failing check results in the
rescue packet. A first failure, two routine retries, a review request, missing tools, permissions,
model access or quota are insufficient. After the rescue, return implementation and required
fresh review to the primary frontier. Claude Code stays on Opus 5.5 even when stuck; never Fable.

## Workers and reviewers

One worker by default, three concurrent at most, and only when workstreams are independent with
settled interfaces and disjoint ownership. A worker packet has five parts: the outcome with its
acceptance criteria, context paths, write ownership, constraints, and what to return. A reviewer gets
the requirements, the final artifact paths or diff, the checks that ran with their results, and
nothing from the executor's transcript. Reviewers answer PASS, REPAIR or BLOCKED with findings. Any
edit after a review invalidates it. Wait for every launched agent to finish; a launch acknowledgment
is not a result.

## Deliver

Inspect the actual artifact, not the summary. Run the repository's relevant checks. Report what was
done, which checks ran and their results, the review verdict when one was required, and any
limitation. Unknown usage stays unknown; never claim measured savings from inside a session.

## Optional evaluation tools

- Full `dispatch` provides model/evidence-bound routing for explicit evaluations; pass `host:"claude"` or `host:"codex"`. It does not replace the ordinary `check`.
- Outcome recording with `node <skill-folder>/scripts/local-learning.mjs complete -` is optional and only for explicit evaluations; see [local learning](local-learning.md). Usage is measured from host transcripts, not from inside the session.
- Before using evidence-qualified routing (`route`), read [pack format](pack-format.md). It is narrow and optional; the assignment must fit `route.scope` literally.

Evaluation records and routing packs establish evidence, not permission to use a model. Filter
their candidates through the model policy above before selecting any worker or reviewer. Never
substitute a different model into recorded evidence or claim an unobserved treatment is qualified.

Read each of these only when its condition applies:

- Unfamiliar or large repositories, cross-package changes, investigation or visual inspection: [context discipline](context-discipline.md)
- Writing a worker or investigator packet: [worker contract](delegation-contract.md)
- Assigning an evidence-required route's workstream class: [task classes](task-classes.md)
- Considering more than one concurrent worker: [parallel work](swarm-policy.md)
- Complex source comparison or uncertain evidence: [research](research.md)
- Making these routing rules present on every turn, even when the skill does not trigger: [CLAUDE.md activation snippet](hosts/claude-md-snippet.md)
