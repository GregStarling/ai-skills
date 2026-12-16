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

Take completed work through the project's authorized release path and verify the changed behavior where users receive it. Establish the intended branch, channel, package version or deployment from the request and repository. A PR-only or local-only limit still applies. Required approvals, protections, spend limits and credentials remain under their existing owners.

## Publish the scoped change

Inspect outgoing commits, staged and unstaged changes. From the repository root, run `node "<installed-skill-directory>/scripts/scan-release.mjs" <release-target>`. Review reported hits and untracked files that will ship. If the scanner is unavailable, inspect the same release diff and disclose the limitation. Preserve unrelated changes, the user's index and existing commit history.

Run the project's required checks, integrate using its branch or merge queue conventions, and publish through the configured path. An explicit release request authorizes the normal commit, push, PR, merge and configured publication for that destination. Destructive migrations, unexpected destinations, production rollbacks and bypassing protections require separate authority. A clean working tree may have outgoing commits or a release in progress. If there is genuinely nothing to release, report the observed state.

Track the actual merged or published revision. Match required CI to the revision it checked, including a provider's verified merge-result mapping where applicable. Check the target's state before retrying a release that may already have succeeded. Diagnose failures from the logs and repair within scope. Retain the existing limit of four corrective attempts per invocation and one evidence-supported infrastructure retry. Continue watching an authorized run through completion while the host is available.

## Verify the destination

- For an **application**, confirm the serving revision and exercise the changed live flow, using authorized authentication and a browser when the behavior requires it.
- For a **package or artifact**, confirm the registry, channel, version, and provenance or digest. Exercise the published artifact from an isolated consumer.
- For a **repository release**, confirm integration at the requested remote ref and exercise the published change. An installable skill calls for a consumer install check, and rendered documentation calls for inspecting the delivered result.

Reuse a valid check against the same inputs, environment, and affected behavior. Verify can supply a project-owned command. Preserve any required independent review. Give CTO, Checklist, or the existing release record a reference to the same evidence. A passing local check alone cannot establish an external release.

## Required final step on every invocation

When preparing your final response, always build a [JSON receipt](references/release-evidence.md) even without a release record. Pipe it to the helper on stdin. Never write the receipt inside the repository or commit it.

```sh
node "<installed-skill-directory>/scripts/validate-proof.mjs" --evidence -
```

- Use actual check results, destination readback, assertions, sources and verification time. Refresh mutable destinations for current status. If CI is absent, give the reason in `ci.notConfigured` and the configuration source in `ci.evidence`.
- If blocked or interrupted, supply `blocked` with `stage`, `reason`, `evidence` and `next`, plus the top-level `revision` (`null` before a release commit). Respect interruptions and report the last verified step.

For PR-only handoffs, identify the PR and any outstanding publication. End your final response with exactly one line copied verbatim from the helper, either `SHIP PROOF` (exit 0) or `SHIP BLOCKED` (exit 2).
