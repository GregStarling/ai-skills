---
name: repo-audit
description: >-
  Audits a repository or subsystem by running and breaking a disposable copy,
  reports proven bugs and missing tests, then repairs them on "fix all". Use
  when asked "what could go wrong here while tests stay green?", "audit this
  codebase", "/repo-audit" or "$repo-audit". Do not use for one reported
  defect, a pull request review, completion checks or auditing skills.
---

# Repo Audit

Until the user asks for fixes, don't edit the real project. Run and break
things only in a disposable copy, never with production, real credentials or
user data.

## Audit

1. Read the project's rules, past decisions, recent reverts and earlier audits;
   recheck open items first. List 5–10 promises the software makes, and keep
   working.
2. Read and follow [the copy rules](references/disposable-copy.md) before
   running anything. Test each promise through its real entry point. Interrupt,
   repeat, run two at once, and feed missing, corrupt and old data.
3. Break the code behind each promise and run the project's checks. If they stay
   green, read that code and report a missing test, not a live bug.
4. Have read-only helpers split the reading, and a fresh one, given past
   decisions, attack the top findings. Without helpers, do it yourself and say
   so under `Not proven`.
5. Report, then stop. List proven findings worst first: consequence, file
   and line, smallest fix, and a proof command that needs no copy or real data,
   else the output seen. If none, say so. Then list promises no test protects.
   End with:
   - `You need to do: say "fix all", or name any to drop` (or `nothing`)
   - `Not proven: <suspicions and areas not covered>`

## Fix all

This authorises project edits, not commits, publishing, touching real data or
changing product promises.

1. Save findings, proofs and dropped items, without secrets, in the existing
   plan file or `docs/AUDIT.md`.
2. Use `cto` if installed. Fix causes and check sibling code. Turn each proof
   into a project test that fails without its fix.
3. Review only the repairs, once, as in step 4 above. Stop after three failed
   attempts on a finding.
4. End with `Fixed: <n of n>` and those two lines, not `cto`'s ending.

Adapted from Dietrich Gebert’s [Ponytail Audit](https://github.com/DietrichGebert/ponytail/blob/ebd8654c2c627f721eb8f9c0d1bd4090a29f9e10/skills/ponytail-audit/SKILL.md) under the [MIT licence](LICENSE).
