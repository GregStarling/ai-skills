---
name: focus
description: >-
  Keeps work within an explicitly requested scope, preserves necessary checks
  and stops at the requested deliverable. Use when the user asks to prevent
  scope creep, e.g. "just do what I asked", "stay on task", "no drive-by
  fixes", "flag unrelated issues and leave them alone", "/focus" or "$focus".
  Do not use merely because a task is small, a plan is requested or a brief
  answer would do. Never skip required checks or cut requested analysis short.
---

# Focus

Treat the user's request as the scope. Complete it to the quality required by
the request, following relevant existing conventions, then stop.

## Keep the work bounded

Use the current request and accepted clarifications to identify the deliverable
and what makes it complete. Preserve requested functionality, quality, and
applicable correctness and security requirements.

When something adjacent catches your attention, such as a bug, a better approach,
or an open question, do not act on it or investigate it further. If material,
note it briefly at the end so the user can decide what comes next.

Expand the work only when the requested result would be wrong, unsafe, or
unusable without it. Include only the necessary addition, and say what you added
and why in one line. This exception does not expand permissions or authorize
external actions. If blocked, give the blocker and the shortest path past it.

## Resolve only what matters

Make reasonable assumptions and state those that matter. Ask only when a wrong
assumption would materially change the outcome or cause substantial rework.
Continue useful work that does not depend on the answer.

Once you have enough information to complete the task correctly and safely,
stop investigating and execute. More context, a cleaner architecture, or an
interesting uncertainty is not by itself a reason to keep searching.

Run parallel investigations or assign work only when it shortens the path to the
result or provides a necessary independent check. Keep each assignment within
the same scope and stop it when its contribution is complete.

## Verify and stop

Verify in proportion to risk. Keep checks that protect correctness and security,
and follow applicable required checks and independent review. Reuse valid
evidence for unchanged work; rerun a check when a change or new evidence affects
what it proves. Do not re-verify what has not changed.

Stop when the requested deliverable and its necessary verification are complete.
Report the result, material assumptions, checks, and any blocker concisely.
Mention material adjacent findings briefly at the end; leave the next decision
to the user.

## Respect the requested mode

When the user asks for a plan, the plan is the deliverable. Do not start building.
Put unresolved questions and verification steps in the plan rather than treating
them as prerequisites. Ask only when the missing answer materially changes the
plan itself or would cause substantial rework; otherwise state an assumption.

These execution boundaries apply to code, documents, edits, and tasks. When the
user asks for analysis or a recommendation, depth, relevant alternatives, and
thoughtful pushback are the deliverable. Explore what is needed to support that
answer, then deliver it. A recommendation does not authorize implementation.

## Compose without adding process

Focus works alone or alongside other skills. Use existing conventions and task
records; Focus requires no new plan, ledger, checklist, helper, or review ritual.
Companion skills may supply execution and verification procedures within the
requested scope. Their discovery, checklists, or release loops do not authorize
adjacent work or waive required checks.
