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

## Choose the requested mode

- **BUILD** — implement within the user's scope and verify the required outcomes.
- **AUDIT** — inspect the existing result. Record demonstrated gaps as open items with the failure evidence. The audit can finish with open items. Implementing fixes requires the user's authorization.
- **PLAN** — deliver the acceptance checklist. Implementation stays open.

Give an explicitly read-only request its record in chat. When the user specifies which files or paths to change or forbids extra files or cleanup, leave no working-tree changes outside that scope. Keep the checklist at `$(git rev-parse --absolute-git-dir)/.checklists/<task-id>.md` with its history and review inventory alongside it. Use chat if that location is unavailable or disallowed. Never widen the scope or an acceptance criterion to allow your own artifacts.

For other requests, use the project's established record if it supports the [checklist format](references/checklist-format.md). Otherwise keep the items in `.checklists/<task-id>.md`. Another tracker can link to the whole file. Only the user can waive a required outcome, authorize publication, or widen the scope.

## Define and preserve requirements

Trace each explicit requirement to its source. Add an implied item when leaving it out would make the requested result incomplete, defective, or unusable. Use the actual callers, users, delivery environment, and credible failure cases to decide what matters. The [discovery guide](references/discovery.md) offers questions for an unfamiliar or complex task. Record material failure scenarios and the checks that cover them. A straightforward task can have none.

Each item has a stable ID, a build or release stage, an outcome, source, acceptance criterion, a check that could fail, and evidence. Record dependencies where applicable. Create release items only for an authorized release. Keep an unmet or unverified item open. Retain the evidence and authority for a waiver, exclusion, or correction. Log corrections with the ID, original criterion, justification, and decision.

When you accept new requirements or findings, run the bundled validator on the saved checklist. For a file in `.checklists/` it automatically retains changes to requirement definitions, findings, and the Change Log in `<file>.history/`. Preserve that directory with the checklist across sessions and commits. A valid open checklist also records its requirements.

```sh
node "<installed-skill-directory>/scripts/validate-checklist.mjs" "<checklist-path>"
```

For an existing checklist, supply an earlier copy with `--baseline <path>` when available. The original `--init-baseline` command still saves the first version and enables tracking for a checklist outside `.checklists/`. History starts at the first observed version. For read-only checks, add `--read-only` to compare against existing history without recording a revision.

## Verify the work

Work in dependency order where it matters. Store the command or observation, inputs, target revision or environment, and the result with the item. Existing valid evidence can cover several items. A defect needs a check that distinguishes the original failure from the correction. For a release, exercise the changed behavior at the authorized destination. Preserve the applicable project checks, approval boundaries, and unrelated user work.

If a change invalidates evidence, reopen affected items and dependent items, mark the old evidence stale, and recheck the relevant behavior. Record new scope, evidence, and meaningful discoveries as they arise. Give a genuine external blocker its dependency and the action needed. Continue independent work within scope.

## Close out and report

When the implementation items have evidence, use the [blind close-out](references/close-out.md) to find a required outcome the checklist missed. The reviewer first derives an inventory from the request, constraints, system, and delivered work, then compares it with the checklist and evidence. One qualifying review can cover multiple skills. Record material findings and their resolution. When independent review is optional and unavailable, disclose a self-review. When independence is required, an unavailable reviewer leaves that requirement open.

Check your working-tree changes, including untracked files, against the original request. Run the validator with `--status-line` to report the result. It checks the record, including retained requirements and the recorded review. Verify the underlying behavior with the item's own evidence. For chat records or an unavailable validator, inspect the entries, identify the limitation, and report the observed state.

- **CHECKLIST VERIFIED COMPLETE** requires verified evidence for every required item and a passing close-out.
- **CHECKLIST ACCEPTED WITH EXCEPTIONS** identifies explicitly waived requirements.
- **CHECKLIST OPEN** identifies actionable or unverified work.
- **CHECKLIST BLOCKED** identifies the genuine external dependency that prevents all remaining progress.

Use the generated counts, IDs and status. Fill any remaining evidence or next-action field from the actual result. Keep current findings, corrections, and the next action in the same record so work can resume.

## Working with other skills

When CTO owns the build, use this checklist as its active item record. Keep the destination, dependencies, decisions and evidence alongside the requirements. CTO derives counts and completion state from the checklist validator. If adopting a checklist mid-build, reconcile outstanding items and earlier evidence once and link the prior ledger to the active record.

One blind close-out can also satisfy CTO or Delegate review when its independent reviewer, artifact, scope and verdict meet every applicable requirement. Record that review once and reopen it when the applicable policy requires a fresh review. An explicitly required independent review remains open until performed.

Use Verify's evidence for the exact flow and environment it exercised, Debug's before-and-after results for a repaired defect, and Ship's published-destination proof for authorized release items. Each can supply evidence without creating a second tracker.
