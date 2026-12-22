# Worker Handoff & Sub-Delegation Policy

## Reusable Handoff Template

Prepend this template to every `{PRIMARY_WORKER}` dispatch (and adapt the role line only when rerouting to `{FALLBACK_WORKER}` after a primary refusal or an explicit user override):

```markdown
### Task Assignment: <TASK_ID> — <TITLE>

**Objective:**
<Clear, observable outcome in 1-3 sentences, and why it is needed.>

**Method:**
Yours to choose within the scope and constraints below. <Name a required approach only if the user or the project fixes one.>

**Writable Scope (Owned Files):**
- `<path/or/glob>` (only edit files listed here)

**Read-Only / Out-of-Scope:**
- All other repository files remain read-only; do not modify shared configs or unrelated tests unless explicitly listed above.

**Dependencies & Constraints:**
- Base branch / worktree: `<branch-or-worktree>`
- Follow repo conventions and keep existing unrelated comments/docstrings intact.
- Do not weaken tests, skip assertions, or hardcode fixture outputs.

**Executable Acceptance Criteria:**
- `<exact command 1>` -> expected: `<exit 0 / exact assertion count or output>`
- `<exact command 2>` -> expected: `<exit 0 / typecheck or build clean>`

**Sub-Delegation Authorization (`{SUB_WORKER}`):**
You may delegate well-bounded mechanical subtasks to `{SUB_WORKER}` ONLY when every subtask satisfies all three rules:
1. Fully specified inputs (exact file paths, signatures, and edge cases fixed).
2. No design decisions (zero architectural, API, or security choices remain open).
3. Test-verifiable (an automated test, typecheck, or linter validates the result).
You must review and integrate all `{SUB_WORKER}` output yourself before reporting completion, and tag every delegated slice as `[Sub-delegated: <model-id>]`.

**Loop Limit:**
Stop and return if the same check fails 3 times or 3 approaches to one problem fail. A new error message on the same problem does not reset the count. The same limit covers your `{SUB_WORKER}` retries. Return what you tried, the last failing output and your best guess at the cause. An honest stop is a good result.

**Required Return Packet:**
1. List of modified/created files
2. Raw verification command outputs (no paraphrased counts)
3. `[Sub-delegated: <model-id>]` lines for every subtask delegated (or `Sub-delegations: none`)
```

---

## 3-Part Sub-Delegation Rubric

`{PRIMARY_WORKER}` may offload subtasks to `{SUB_WORKER}` only when **all three** gates pass:

1. **Fully Specified Inputs** — Target file paths, function/type signatures, input shapes, and edge-case rules are explicitly settled before handoff.
2. **No Design Decisions** — The subtask involves purely mechanical edits (scaffolding, repetitive handlers, test-case expansion from a fixed matrix, formatting, or schema-driven boilerplate).
3. **Test-Verifiable** — An automated check (unit test, schema check, typecheck, or linter) directly verifies the subtask's output.

## Mandatory Output Tagging

- Every delegated slice must appear in the completion report with `[Sub-delegated: <model-id>]`, the files it touched, and the check run against it.
- Unlabeled sub-delegation or delegating open-ended design work fails the handoff contract and triggers a `BOUNCE`.
