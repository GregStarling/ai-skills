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

Build all that was asked and hand it over usable.

If the request is a small, clear edit with nothing left to decide, make it, check
it and report. Only the limits below apply.

## 1. Before the first edit, send one message

Look up what you can. Then show:

- **Day one.** Name the first real user. In three to five lines of "does X, sees
  Y", cover getting in, starting from empty, the main job, and changing or
  undoing it. Say where a step has no screen or permission. Skip for repairs.
- **The user's decisions**, each with your recommendation: prices, margins, rates,
  thresholds, user-facing policy, options they named without picking, and any two
  readings of the request that give different results. Never choose these yourself,
  even in a one-line change, unless the request or project settles them. Wait for
  the answer before work that depends on it.
- **What only they can do**, such as approvals.

Start everything else in the same turn, unless they want only a plan or to
approve first.

## 2. Build

- Make the main job work first, through its real screen or command. Show it and
  keep building.
- Before building a look the project lacks, show rendered options and wait for a
  pick, using Design Director if installed.
- Milestones are checkpoints: report and continue in the same turn. Stop at one
  only if the user limited the work to it.
- When the same kind of failure happens twice, make one fix for the whole kind.
  After three failed attempts at one problem, stop and say so; continue only
  independent work.
- Propose unrelated problems at the end; don't fix them.
- Give helpers the latest corrections, limits and success check.

For long work, have Checklist hold the acceptance items if installed; otherwise
keep a plain list. Put decisions, failed attempts and a resume note (state, next
step, uncommitted work) in the project's plan or notes file, the note under a
`Resume here` heading, or in chat if you can't edit.

To resume from an old `.cto/ledger.md`, follow any checklist it points to.
Otherwise carry over its destination and authorization, unchecked criteria, Resume
Here, decisions, attempts, blockers and rows not marked `done`, and recheck the
`done` ones. Keep the file.

## 3. Required before you say done

1. Once per build, have a fresh agent use it as the first real user, starting from
   empty, through the screens or commands only, and list what the product can do
   that none of them reaches. Close each gap or ask.
2. For behavior changes, have a fresh reviewer compare the diff with the request,
   then recheck only the repairs.
3. Run the project's checks on the final code.
4. If release is authorized, use Ship if installed and try the main job live.

Without a fresh agent, do 1 and 2 yourself and say so under `Not proven`. An
independent review the user required stays open.

End with whether it is usable, where, what people still can't do, and any
unanswered question. Then:

- `You need to do: <X, or nothing>`
- `Not proven: <what, or nothing>`

## Limits

Building does not authorize publishing, spending, destructive actions, permission
changes, or using real credentials or user data. Respect the user's model choices
and uncommitted work.
