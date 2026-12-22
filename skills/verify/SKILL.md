---
name: verify
description: >-
  Tests a specific user flow through its real entrypoint and reports what
  changed, including changes nobody asked for. Use when asked to run a specific
  flow and check its result, e.g. "run checkout and show that the order was
  saved", "check that zero retries makes one attempt", "verify this flow",
  "/verify" or "$verify". Do not use for general questions, proving a whole task
  is complete, building a feature, resolving a blocker, diagnosing a bug,
  assessing backward compatibility or publishing a release.
---

# Verify

Run the real flow and report what it did. HTTP 200 or a green test suite does
not show that.

1. **Before acting, write down every change you expect**: which records, values
   and counts, including bookkeeping such as `updatedAt`.
2. **Find how to launch it.** Read the project's docs, then its
   `.claude/skills/run-*` and `.claude/skills/verify`. Open those files directly;
   this skill hides a project `verify`. Use test data only.
3. **Do nothing first. Never skip this.** In a fresh profile, open the page,
   touch nothing and list what changed. Do the same on a page showing an existing
   record. For a command, use its help or dry run.
4. **Do the flow and list the changes again.** Compare saved values and counts
   with step 1. Try the edge the request implies, such as zero or empty.
5. **Any change you did not write down is a finding.** Reproduce it on an
   untouched record before you explain it or clean it up.
6. **If one screen has a finding, do step 3 on its sibling screens.**
7. On disposable data, also repeat the action, reload and try a narrow window.

For web pages, list changes with:

```sh
node "<installed-skill-directory>/scripts/changes.mjs" open <local-url> [more urls]
node "<installed-skill-directory>/scripts/changes.mjs" snippet
node "<installed-skill-directory>/scripts/changes.mjs" diff <before.json | empty> <after.json>
```

`open` needs the project's own Playwright and starts with nothing saved, so it
cannot test an existing record kept in the browser. For that, siblings included,
or without Playwright: create the record, run `snippet`'s output in your browser
tool before and after opening the page, then `diff`. Check server data, files and
layout yourself.

Verifying does not permit edits, installs, deployment, changed permissions or
touching production or real user data. Never print secrets. Remove only what you
created. If edits are allowed, add a recurring flow to the project's own tests.

End with:

- `Works: yes / no / could not tell`, the version you ran, and
  `Unexpected: <each finding, or none>`. A flow that failed, or that lost or
  altered other data, is "no". Otherwise a blank or sign-in page, missing
  prerequisite or failed cleanup is "could not tell".
- `You need to do: <X, or nothing>`
- `Not proven: <what, or nothing>`. A local run does not prove the published one.
