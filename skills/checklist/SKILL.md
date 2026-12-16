---
name: checklist
description: >-
  Defines what counts as done and checks each requirement against evidence,
  with a blind review before close-out. Use when the user asks for an
  acceptance checklist, a completion audit or proof that the whole task is
  finished, e.g. "prove it's done", "what's still missing from the delivery?",
  "make sure this is actually complete", "/checklist" or "$checklist". Do not
  use for testing one flow, diagnosing a failure, executing a supplied plan
  end to end, publishing finished work, casual questions, trivial edits,
  ordinary to-do lists or lists written as content.
---

# Checklist

Define observable acceptance criteria from the request, preserve later corrections, and show which criteria the delivered work actually satisfies. The checklist is the task's item record and handoff.

## Default to BUILD

A bare `/checklist` or `$checklist` after discussion is the go-ahead to BUILD and overrides an earlier "don't start yet".

- **BUILD** — your first message, before any tool call, is the checklist in chat, even if you summarized a plan earlier: one compact line per item with ID, outcome and check, then each superseded requirement marked superseded. Save it to the record. Then implement within scope and verify in the same turn without waiting for approval. Ask only if a missing decision blocks progress.
- **AUDIT** — only when asked to check existing work. Record gaps as open items with failure evidence. The audit can finish with open items. Fixes require authorization.
- **PLAN** — only when the user asks for the checklist without implementation ("just the checklist", "plan only", "don't build").

Give an explicitly read-only request its record in chat. When the user specifies which files or paths to change or forbids extra files or cleanup, leave no working-tree changes outside that scope. Keep the checklist at `$(git rev-parse --absolute-git-dir)/.checklists/<task-id>.md` with its history and review inventory alongside it. Use chat only if that location is unavailable or disallowed. Never widen the scope or an acceptance criterion to allow your own artifacts.

For other requests, use the project's established record if it supports the checklist format. Otherwise use `.checklists/<task-id>.md`. Only the user can waive a required outcome, authorize publication, or widen the scope.

## Define and preserve requirements

Trace each explicit requirement to its source. Mark superseded requirements as such in the Change Log or Exclusions and omit them from Items. Add an implied item when leaving it out would make the requested result incomplete, defective, or unusable. Use the actual callers, users, delivery environment, and credible failure cases to decide what matters. The [discovery guide](references/discovery.md) offers questions for an unfamiliar or complex task. Record material failure scenarios and the checks that cover them. A straightforward task can have none.

For a small, straightforward BUILD, skip the references. Use these `##` headings in order — Request (quote the user, include constraints and revision), Definition of Complete, Items, Decisions, Pre-Mortem, Exclusions, Change Log, Verification, Close-Out, Resume. Under Items repeat this pattern with stable IDs.

```text
- [ ] C-001 [build] Observable outcome
  - Source: User request
  - Accept: Specific success condition
  - Verify: Check that could fail
  - Evidence: Pending.
  - Depends on: None.
```

Mark `[x]` only with verified evidence. Start Close-Out with separate bullets `- Review: pending`, `- Inventory: pending`, `- Result: pending`. For other tasks, findings, exceptions or corrections, consult the relevant [format sections](references/checklist-format.md). Create release items only for an authorized release. Retain evidence and authority for exceptions. Log corrections with the ID, original criterion, justification, and decision.

When you accept new requirements or findings, run the bundled validator on the saved checklist. For a file in `.checklists/` it automatically retains changes to requirement definitions, findings, and the Change Log in `<file>.history/`. Preserve that directory with the checklist across sessions and commits. A valid open checklist also records its requirements.

```sh
node "<installed-skill-directory>/scripts/validate-checklist.mjs" "<checklist-path>"
```

For an existing checklist, supply an earlier copy with `--baseline <path>` when available. The original `--init-baseline` command still saves the first version and enables tracking for a checklist outside `.checklists/`. History starts at the first observed version. For read-only checks, add `--read-only` to compare against existing history without recording a revision.

## Verify the work

Work in dependency order where it matters. Store the command or observation, inputs, target revision or environment, and the result with the item. Existing valid evidence can cover several items. A defect needs a check that distinguishes the original failure from the correction. For a release, exercise the changed behavior at the authorized destination. Preserve the applicable project checks, approval boundaries, and unrelated user work.

If a change invalidates evidence, reopen affected items and dependent items, mark the old evidence stale, and recheck the relevant behavior. Record new scope, evidence, and meaningful discoveries as they arise. Give a genuine external blocker its dependency and the action needed. Continue independent work within scope.

## Close out and report

When implementation items have evidence, run a blind close-out. Use the [full close-out](references/close-out.md) unless this is a small, straightforward BUILD with optional independence. Required independence stays open until satisfied.

For that small BUILD, give one fresh reviewer only the original request, constraints, relevant context and complete diff (including new files). Ask it to return required outcomes, failure cases and suspected gaps in one pass without exploring the repo or seeing the checklist. Save its inventory beside the checklist (in chat for chat records) before comparing it with the items, artifacts and check results. Record Review (`independent inventory, executor comparison`), Inventory location and Result (`PASS` only after resolving material gaps).

If no reviewer is available and independence is optional, derive and save the inventory yourself without consulting the checklist. Record and disclose `self (not independent)`. Use the full close-out for insufficient context or material findings. Reopen affected items and record findings and resolutions.

Check your working-tree changes, including untracked files, against the original request. Run the validator with `--status-line` to report the result. It checks the record, including retained requirements and the recorded review. Verify the underlying behavior with the item's own evidence. For chat records or an unavailable validator, inspect the entries, identify the limitation, and report the observed state.

- **CHECKLIST VERIFIED COMPLETE** requires verified evidence for every required item and a passing close-out.
- **CHECKLIST ACCEPTED WITH EXCEPTIONS** identifies explicitly waived requirements.
- **CHECKLIST OPEN** identifies actionable or unverified work.
- **CHECKLIST BLOCKED** identifies the genuine external dependency that prevents all remaining progress.

End the final report with the validator's status line, copied verbatim. Without a passing close-out, the result is not VERIFIED COMPLETE. In the final report, put each check's exact command and observed result beside the item it proves. Fill remaining evidence or next-action fields. Keep findings, corrections and the next action in the record.

## Working with other skills

When CTO owns the build, use this checklist as its active item record. Keep the destination, dependencies, decisions and evidence alongside the requirements. CTO derives counts and completion state from the checklist validator. If adopting a checklist mid-build, reconcile outstanding items and earlier evidence once and link the prior ledger to the active record.

One blind close-out can also satisfy CTO review when its independent reviewer, artifact, scope and verdict meet every applicable requirement. Record that review once and reopen it when the applicable policy requires a fresh review. An explicitly required independent review remains open until performed.

Use Verify's evidence for the exact flow and environment it exercised, Debug's before-and-after results for a repaired defect, and Ship's published-destination proof for authorized release items. Each can supply evidence without creating a second tracker.
