---
name: ship
description: >-
  Releases completed repository work: reviews the scoped diff, commits and
  integrates, pushes through the required release process, chases CI and
  publication failures, and verifies the published result, ending with a SHIP
  PROOF or SHIP BLOCKED line. Use when the user intends publication, e.g.
  "/ship", "$ship", "ship these changes", "commit, push and chase", "deploy
  this". Do not use for unfinished implementation, deployment advice,
  preview-only work or editing this skill.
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

Reuse a valid check against the same inputs, environment, and affected behavior. Verify can supply a project-owned command. Delegate's required independent review still applies. Give CTO, Checklist, or the existing release record a reference to the same evidence. A passing local check alone cannot establish an external release.

## Report from release evidence

Use the actual Git or registry readback, required CI results, deployment state and destination assertions from the release. Record when the destination check ran. A request for current status calls for a fresh observation of any mutable destination. When collecting results into the existing release job or task record, use the [receipt format](references/release-evidence.md). Pass that JSON on standard input or name its file.

```sh
node "<installed-skill-directory>/scripts/validate-proof.mjs" --evidence release.json
```

The helper prints the final `SHIP PROOF` line on success. It derives `SHIP BLOCKED` and an exit status of 2 for a missing, failed, pending, or mismatched required result. Include human or browser observations in the receipt with their actual values and sources. Report the observed blocker and the specific next action. Existing consumers can still use `validate-proof.mjs "<line>"` to check a prior line's format.

For a PR-only handoff, report the PR and distinguish any outstanding publication stage. Respect a user interruption and identify the last verified step. Keep exact release results available to the owner in its existing task record.
