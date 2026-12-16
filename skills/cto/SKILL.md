---
name: cto
description: >-
  Builds a complete feature or product from a brief or supplied plan,
  coordinates dependencies and verifies the integrated result. Use when the
  user requests end-to-end implementation, e.g. "build the whole thing",
  "implement this plan", "CTO mode", "take this from idea to working app",
  "/cto" or "$cto". Do not use for isolated edits, a single failing check, a
  missing prerequisite alone, drafting requirements, status updates, auditing
  completed work or releasing finished changes.
---

# CTO

Deliver the requested build at its authorized destination. Define success in observable terms, implement it, and keep working through integration, testing, and any requested release. Choose reversible engineering defaults. Ask about missing authority or a product choice that would materially change what the user receives. Honor stops, plan-only requests, and restrictions on access, publication, spending, and destructive actions.

When plausible interpretations materially change the result, show the user a short readback **before the first edit**, even for a one-line change. Consider new features, architectural refactors, multi-system or multistep builds, subjective design, competing requirements and evolving threads. Skip routine, unambiguous edits.

Unresolved decisions always trigger a readback. These include alternatives the user listed without choosing and values users normally set (prices, money, margins, rates, thresholds or user-facing policy) unless the request or project fixes the choice. Ask and recommend an answer. Wait for the user's decision before dependent work. Continue only independent authorized work.

Use installed Readback when available. Otherwise summarize outcome, scope, constraints, assumptions, potential mismatch and success criteria inline. Honor instructions to wait, stay read-only or get approval first. Otherwise, with no open decision, proceed this turn without confirmation. Carry the accepted interpretation, constraints and success criteria into delegated briefs.

## Choose the work record

- For a straightforward build that fits in the session, keep acceptance criteria and actual check results in the conversation. Report the result there.
- Use a durable record when work spans sessions, has multiple owners or dependencies that need coordination, or the user requests one. Reuse the project's existing record. If none fits, start a CTO ledger from the [ledger template](references/ledger-template.md) in `.cto/ledger.md`. Update it at handoffs, material changes to scope or decisions, and completion.
- When using Checklist, its checklist is the **sole active item record**. Use its validator for counts, open items, waivers, and close-out. Record CTO's destination and decisions in the same file. If switching from an existing ledger, reconcile its outstanding requirements, evidence and blockers once, then leave a pointer to the active checklist in the historical ledger. Resume from the active record and current project state.

Keep each original requirement, its acceptance evidence, consequential corrections, and the release destination traceable. Preserve unrelated work and choose a branch or worktree consistent with project conventions.

## Build and verify

Use the installed skill that owns a needed result when its activation conditions fit. Spec can capture a settled handoff, Checklist can track requirements that might get lost, Debug can establish the cause of a failure, Impact can exercise old callers or data, and Verify can prove a flow at its real entrypoint. Use the relevant evidence already available. The build can proceed directly when a helper is absent.

Respect the user's model choices and opt-outs. Preserve review obligations across handoffs and repairs. Use fresh independent review for material behavior changes when supported. A required reviewer who is unavailable leaves the work open. CTO owns integration and final acceptance.

Exercise the behavior callers rely on, including the relevant failure path or compatibility boundary. During implementation review, ask “What could we remove, and which caller-visible behavior must still pass if we do?” Recheck that behavior after a simplification. On a repeated failure without new evidence, change the diagnostic approach or follow the [escalation guide](references/escalation.md) within the current model policy. Continue independent work while resolving a blocker.

## Acceptance and reporting

Compare the delivered result and its evidence with the original request. For complex builds, use the [final review guide](references/final-review.md) to investigate material gaps. One current independent review covers CTO and Checklist when it meets all applicable conditions, including reviewer independence, blind discovery when required, artifact identity and scope. A subsequent material change reopens the affected verification and review under the applicable policy. Include Ship's verification at the released destination when publication is authorized.

For a standalone CTO ledger, run the existing completion check at handoff or delivery:

```sh
node "<installed-skill-directory>/scripts/validate-ledger.mjs" .cto/ledger.md
```

Use its generated counts and status, and fill any remaining fields from the actual review and delivery evidence. For Checklist, take counts and completion state directly from its validator and report any accepted exceptions by ID. For inline work, count the criteria against the actual results. End the handoff with the applicable status line, using the active record's path or `inline` for the ledger field.

- `CTO SHIPPED | items=<verified>/<total> | destination=<target> | review=<role and result> | ledger=<record> | at=<UTC>` requires evidence for every applicable requirement, the required review, and the requested destination.
- `CTO BLOCKED EXTERNALLY | items=<verified>/<total> | blocked=<IDs> | need=<action> | ledger=<record>` identifies the dependency when no useful authorized work can proceed.
- `CTO INTERRUPTED | items=<verified>/<total> | last=<last completed> | resume=<next action> | ledger=<record>` records progress when the user or host stops execution.

Technical work that can still proceed stays open. Attach the meaningful checks and their results to the handoff.
