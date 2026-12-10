# Blind adversarial close-out

Contents: [Phase A: re-derive blind](#phase-a-re-derive-the-requirements-blind) ·
[Phase B: compare](#phase-b-compare-requirements) ·
[Phase C: challenge the evidence](#phase-c-challenge-the-evidence) ·
[Phase D: reconcile](#phase-d-final-reconciliation) ·
[The completion gate](#the-completion-gate) · [Final standard](#final-standard)

Run this when every required implementation item appears complete. Release
items still awaiting publication and `BLOCKED` items may remain open. In AUDIT
mode, run it once every item has a recorded result. The central question is:

> What is required for this task to be complete that the original checklist
> failed to discover?

Do not start by reading the existing checklist.

## Phase A: re-derive the requirements blind

Work from the original request, the authoritative specifications and the
delivered artifacts.

**Prefer a fresh-context reviewer** that did not help write the checklist, if
the environment can provide one: a new agent, a separate session or a person.
Give it:

- the original requirements, including conversation-only requirements quoted verbatim from the checklist's Request section (the user's words only, never the item list);
- the relevant system context, as paths rather than a narrative;
- the delivered implementation or change, as the diff, revision or artifact paths;
- the applicable constraints.

Withhold at first:

- the existing checklist;
- the executor's completion summary;
- arguments defending implementation decisions.

Ask the reviewer to identify the necessary behaviors, important failure cases,
integration requirements and acceptance criteria independently. It must record
that inventory before it sees the checklist. Persist it in
`.checklists/<task-id>.review.md` (or the reviewer's own durable file) so that a
later session can inspect it; a reply that disappears with the session is not
a record. Put that location in the Close-Out `Inventory` field.

**Without independent review capability,** do a distinct adversarial
self-review:

1. Reopen the original requirements.
2. Derive a fresh completion inventory without consulting the checklist.
3. Record that inventory.
4. Only then compare it with the checklist.
5. Record `Review: self (not independent)` and say so in the final report.

Never manufacture an independent reviewer, and never claim self-review gives the
same assurance. If the user explicitly required independent review and none is
available, that requirement stays unresolved. Record it as an item marked
`BLOCKED`, with the action needed, such as a person or a separate session
reviewing the work.

When another installed skill sets review rules (for example, which model or
reviewer tier is required for this risk), the blind reviewer must also meet
them. Otherwise run the required review separately.

## Phase B: compare requirements

Compare the independent inventory with the checklist. For each newly
identified requirement:

- add it as an item if it passes the Scope Gate;
- reject it as optional or beyond scope only with a recorded explanation, as an
  `F-` finding with a Resolution or as an Exclusion;
- reopen an existing item whose acceptance criteria were insufficient.

Review the Exclusions, waivers, `BLOCKED` items and Change Log corrections for
unjustified scope reduction. A technical problem relabelled as an external
blocker is a finding. Do not let a reviewer add unrelated features because they might
improve the product.

## Phase C: challenge the evidence

Examine the actual artifacts and verification results, not their summaries.
Pay particular attention to:

- explicitly requested functionality;
- critical user workflows;
- security and data integrity;
- previously failing behavior;
- integration boundaries;
- items with weak or stale evidence;
- user-visible functionality that could be stubbed or disconnected;
- scope exclusions and authorized waivers.

Re-execute high-risk or questionable verification yourself when that is
practical and safe. A reviewer's assertion is not proof either: each finding
must identify a requirement, an observed defect, a missing verification or a
credible failure mechanism. Record findings as `F-` entries in Close-Out.

For each material omission:

1. Add or reopen the affected item.
2. Correct the implementation. In AUDIT mode, or when changes are not
   authorized, leave the item open with the observed failure as evidence instead.
3. Verify the result and record the evidence.
4. Repeat the affected review.

Keep one Review, Inventory and Result in Close-Out. Update them after each
round, and record the earlier rounds' outcomes in Verification. In AUDIT mode,
Result reports the review's outcome, not the audited work's.

Later rounds focus on what changed or was newly discovered, while keeping
critical dependencies covered. After two full review rounds, a new requirement
must rest on an explicit requirement, a demonstrated defect or a concrete
failure risk. Speculative improvements belong under Exclusions.

## Phase D: final reconciliation

Compare the original request to the delivered result and the evidence supporting each requirement. Reuse the blind inventory and valid checks. If a release is pending, add evidence from that destination when it becomes available.

## The completion gate

Run the checklist validator against its retained history and any supplied baseline. Use `--read-only` for inspections without writes. The helper checks recorded fields, dependencies, exceptions, and whether findings are open. The reviewer judges whether the evidence actually establishes the result, every authorized release has been verified, and corrections or waivers have the stated authority. An unavailable validator leaves those record checks to the reviewer. Disclose that limitation.

## Final standard

Before declaring completion, ask:

> If a competent engineer who never saw my checklist started with the user's
> original request, inspected the delivered result, and attempted to prove it
> incomplete, would they find any required functionality missing, broken, or
> unverified?

If the evidence reveals a material gap, reopen the checklist and resolve it. If
the review is inconclusive, record and report that uncertainty rather than
claiming proof.
