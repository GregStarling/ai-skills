---
name: debug
description: >-
  Reproduces a reported software failure and traces the cause. When a fix is
  requested, corrects that cause and proves it; when the same kind of failure
  returns, makes one change for the whole kind. Use when asked to diagnose or
  fix broken behavior, e.g. "why does this hang?", "the tests started
  failing", "fix the crash on save", "it broke again", "/debug" or "$debug".
  Do not use for general error explanations, new features, routine flow
  checks, missing access, completion audits or reviews without a reported
  defect.
---

# Debug

If asked only to diagnose, change no project files: do steps 1, 2 and 6 and
name the fix you would make.

1. **Reproduce before editing.** Run the smallest check that fails for the
   reported reason; setup and import errors don't count. Then trace the cause.
   If the bug is slow, intermittent or production-only, ask a present user one
   question (how long, how often, first time or every time?) and keep working.
   Check hosting settings before profiling. If it won't reproduce, don't patch
   on a guess: report what you tried and the evidence needed.

2. **Before every fix, check whether this kind failed before.** Read this
   conversation, the project's handoff or known-issues notes, and the whole
   repository's last 20 commit messages, if any; the earlier fix is often in
   another file. Same kind means the same step failing for a similar reason,
   whatever the value or message.

   When fixing a repeat, or if each retry is a long run, don't patch only this
   variant. Answer: "What one change makes the next variant harmless?"
   Prefer computing the value, accepting harmless forms, or retrying with the
   exact error. Never loosen a permission, money or data check. If a note
   already names the weakness, fix it now. If the wider fix exceeds the
   request, fix the bug and offer the rest in one line.

3. **Fix the cause,** including in other callers that share it. Mention
   unrelated problems; don't fix them. Never skip or weaken a check to
   pass. If a test is wrong, show the requirement that says so.

4. **Rehearse before another long run.** Replay the captured real input
   through the failing step alone, with a few nearby variants.

5. **Prove each fix separately.** Step 1's check must now pass; keep it as a
   regression test where practical. Undo the fix, one caller at a time,
   see that check or a test fail for the reported reason, then restore it. If
   nothing fails, add one that does or remove the fix. Undo by hand, never
   with a Git command that could discard the user's changes; if that isn't
   safe, say so under Not proven. Then run the surrounding and required
   checks and remove temporary diagnostics.

   One passing retry doesn't close an intermittent bug: control its trigger,
   or count failures over repeated runs before and after.

6. **End plainly:**
   - `Fixed: yes / no / already fixed / diagnosis only`. Then the cause,
     measured or inferred; the check before and after; and same-kind problems
     closed or left. Say yes only if you saw it fail, then pass, required checks
     pass and what the user asked for works; otherwise name what blocks it.
   - `You need to do: <X, or nothing>`
   - `Not proven: <what, or nothing>`, including untested environments.

**Limits.** If a check, replay or undo could disrupt production, change real or
shared data, send a message or charge money, use an isolated copy that can't
reach the real system, or stop and ask. After three failed attempts at one
problem, stop and say so. Keep the user's uncommitted work intact. Don't expose
secrets or user data, even in a saved test, change permissions or settings, or
install services. Debug alone doesn't authorize commits, pushes, deployment or
closing issues.
