---
name: ship
description: >-
  Releases finished repository changes through the authorized path, checks
  readiness and CI, and proves delivery at the destination or reports the
  blocker. Use when the user asks to publish, e.g. "ship it", "deploy this
  branch", "release the package", "commit, push and chase CI", "/ship" or
  "$ship". Do not use for readiness questions alone, unfinished feature
  development, local checks, previews, deployment advice or publishing written
  content.
---

# Ship

Release finished work through the project's own path, then see it working for users. "PR only" and "do not deploy" are limits.

A release request covers the normal commit, push, pull request, merge and configured publication. Ask first for destructive migrations, unexpected destinations, production rollbacks or bypassing a protection. Approvals, spending limits and credentials stay with their owners.

## 1. Check what is going out

Read outgoing commits and uncommitted changes. Commit only this release's files, by name; leave the index and history alone. If nothing needs releasing, say so. Run required checks and:

```sh
node "<installed-skill-directory>/scripts/scan-release.mjs" <remote>/<release-branch>
```

Use the published branch, such as `origin/main`, never a local one. Judge every hit; clean means only that no known pattern matched. If a commit carries a credential, even one removed later, do not push: have it rotated and ask before rewriting commits. `SCAN UNAVAILABLE` or `NOT COVERED` is not clean: fix the branch, or inspect the diff and say so.

If saved data is written or read differently, run `scripts/replay-data.mjs` as its header explains. If the live version is unknown, ask. Never alter old data to pass. `CHANGED` needs the owner's decision before publishing. Pass a skipped or `NOT PROVEN` replay to `--unchecked`.

## 2. Start the watcher, then publish

For a PR-only request, do not start the watcher. Open the PR and report `Live: not yet - PR is open` with its CI state.

Otherwise, write a command that tests the change where users get it and prints what it saw: exit 0 works, 1 fails. For a package or repository, test the published copy in a clean folder. Keep credentials out of commands. **Before** publishing, start in the background:

```sh
node "<installed-skill-directory>/scripts/watch-release.mjs" --target app --branch main --sha <commit> \
  --check "<command>" --rev "<prints the live commit>"
```

To merge a PR, pass `--pr <number>` instead of `--sha`. The script's header lists other options. Heed warnings before `Ready`, then push, merge or deploy.

Stay until it exits, asking nothing meanwhile, then follow its `Agent next` line. Retry with a new watch, only if the release did not already succeed. After three failed attempts at one problem, stop and say so.

Afterwards, fast-forward the local release branch if safe, remove worktrees you made and, after a GitHub PR, offer branch auto-delete once.

## Required final step on every invocation

End with these three lines, from the watcher if it ran:

```text
Live: <yes, no or not yet> - <why>
You need to do: <action, or nothing>
Not proven: <what, or nothing>
```

Write `Live: yes` only if the watcher exited 0 for this release. Mark hand checks as not machine-checked.
