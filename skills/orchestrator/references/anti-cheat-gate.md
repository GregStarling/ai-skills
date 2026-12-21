# Live Steering & 4-Point Spymaster Gate

## Live Steering (~Every 5 Minutes)

For any worker run lasting more than a few minutes, `{SPYMASTER}` checks progress roughly every 5 minutes in the worker's worktree or branch:

- Run `git status --short` and `git diff --stat` (plus `git diff` on changed files).
- **Interrupt and steer immediately** if any of these appear:
  - Edits outside the task's owned file list (scope creep).
  - Wrong abstraction, duplicated logic, or deviation from the planned dependency graph.
  - Repeated retry thrashing on the same failing check without changing hypothesis.
  - Early signs of test weakening, placeholder stubs, or mocked-out core behavior.

---

## 4-Point Adversarial Final Audit

When a worker reports completion, `{SPYMASTER}` runs all four checks independently before approving:

### 1. Raw `git diff` Scope Integrity
- Inspect the full `git status --short` and `git diff` directly; never rely on the worker's summary.
- Verify every modified or untracked file belongs to the task's owned scope and contains no stray debug logs, credentials, or unintended edits.

### 2. No Test Tampering or Weakening
- Inspect every diff in test files, test configs, and CI/script commands.
- Reject immediately on any sign of tampering:
  - `.skip`, `.only`, `xit`, `xdescribe`, `todo`, or disabled test files
  - Shell masking (`|| true`, `; true`, `exit 0` wrappers)
  - Deleted, commented-out, or weakened assertions (broadened matchers, inflated tolerances, removed error checks)
  - Mocking out the unit under test instead of exercising real logic

### 3. No Shortcuts, Stubs, Hardcoded Outputs, or Early Stopping
- Read changed implementation lines for:
  - Stubs, `TODO`/`FIXME` placeholders, `throw new Error("not implemented")`, or no-op fallbacks
  - Hardcoded return values tailored only to known test fixtures
  - Empty `catch` blocks or swallowed errors hiding failures
  - Partial delivery where requested edge cases or acceptance items were silently dropped

### 4. Independent Clean-State Re-Execution
- Ignore worker-pasted test outputs. Re-run all acceptance tests, typechecks, linters, and build commands directly from a clean state in the target worktree.
- Record the exact commands run, exit codes, and observed pass/fail counts.

---

## Verdict & Bounce Format

- **`PASS`**: All 4 points verified clean; include exact commands run and observed results. Ready for `{COORDINATOR}` merge.
- **`BOUNCE (attempt N/3)`**: Use only when the attempt counter has a retry left. List each defect with `file:line`, audit point violated (1–4), and exact failing command output. Return to the worker.
- **`ESCALATE (3 attempts used)`**: After the third attempt fails, for any mix of bounces, redirects, holds, stalls and repairs, stop retrying and present the exact requested-vs-returned delta to the user.
