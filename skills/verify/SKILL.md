---
name: verify
description: >-
  Tests a specific user flow through its real entrypoint and reports observed
  effects and cleanup. Use when asked to run a specific flow and check its
  result, e.g. "run checkout and show that the order was saved", "check that
  zero retries makes one attempt", "verify this flow", "/verify" or "$verify".
  Do not use for general questions, proving a whole task is complete, building
  a feature, resolving a blocker, diagnosing a bug, assessing backward
  compatibility or publishing a release.
---

# Verify

Prove the named flow works in the requested environment. A running process,
HTTP 200, green unrelated suite or assertion about mocked-away behavior does
not prove its observable result.

## Locate and prepare

Read the request and repository instructions. Identify the real user entrypoint,
its owning code, directly relevant callers, expected effects and existing flow
harness or documented command. Define what would falsify success. Prefer existing
project tools and conventions. Do not assume companion skills or installed paths.

Before execution, check prerequisites: runtime, build, configuration, environment,
authorized authentication, safe inputs, isolation and cleanup. Never print secrets.
Record the target revision and relevant uncommitted-file hashes; a commit alone
does not identify a dirty checkout. Preserve unrelated files, HEAD and index.
A missing prerequisite means UNAVAILABLE; failed setup means INCOMPLETE, not a
reproduced product failure. Do not run an unsafe flow to collect more evidence.

Verification does not grant edit, installation, deployment or publication authority.
Honor read-only and local-only requests. Use a disposable copy when effects could
disturb user work. Do not change permissions, install services or touch production
data to make a check possible. Ask only for a genuinely missing authorization or
input while doing independent safe work.

## Reuse or create the smallest check

Use an adequate existing harness unchanged. If a recurring flow lacks one and
project edits are authorized, add the smallest project-local command with current
tools. It should state prerequisites and inputs, exercise the real entrypoint,
assert meaningful effects and clean up its isolated state. No new testing platform
or generic framework is needed. Run a new command twice from clean state and
compare assertions and retained effects. For a one-off or read-only request,
record repeatable steps instead of creating files.

Exercise the named inputs and meaningful boundaries, including relevant callers
of shared code. Assert resulting values, attempt counts, persisted state or other
user-visible effects; process exit alone is insufficient. Keep a deliberately
wrong-effect check when it demonstrates that the harness detects the defect.
Run cleanup even after failure where safe. Inspect cleanup results and remaining
state; failed cleanup makes the overall run INCOMPLETE even if assertions passed.
Do not delete unrelated state or conceal failures to obtain green output.

## Reuse evidence carefully

Evidence belongs to a specific command, inputs, assertions, environment, revision
and relevant source/configuration state. Reuse unchanged valid evidence without
unnecessary reruns. Stale revisions, changed dependencies/configuration, different
targets or missing cleanup/results require a fresh relevant check or an explicit
incomplete result. Local fixture, local app, installed artifact and published
environment are distinct labels; local success cannot prove a published flow.

Discover optional companions and read their instructions when available:

- **Debug** owns diagnosis, faithful before/after evidence and cause correction.
  Return the command and observed failure; never describe setup failure as its
  regression proof or substitute after-only evidence.
- **Checklist** owns acceptance, its ratchet and blind close-out. Map results to
  its existing items; a command result does not complete unrelated acceptance.
- **Ship** owns publication authority and released-revision/destination proof.
  Return local evidence with its actual environment; Ship still verifies what
  users receive at the released destination.

Standalone verification needs none of these companions. Do not create a second
tracker or waive another owner's required review.

## Report the observation

Record exact commands or steps, timestamp, revision/source hashes, inputs,
relevant environment and prerequisites (without secrets), assertions and observed
effects, cleanup result, evidence paths and remaining limits. Retain failed runs.
Use the existing task record when present. A short inline record is enough for a
one-off run; reusable evidence can live in the project's established evidence area.

End with one honest line:

`VERIFY <VERIFIED | FAILED | UNAVAILABLE | INCOMPLETE> | flow=<name> | target=<environment + revision/state> | checks=<assertions and results> | cleanup=<result> | evidence=<paths or inline observations> | next=<needed action or none>`

VERIFIED requires all requested assertions, prerequisites and cleanup to pass.
FAILED means an executed assertion contradicted expected behavior. UNAVAILABLE
means a prerequisite prevented execution. INCOMPLETE means setup, cleanup, missing
results or required checks prevent a conclusion. Report failed assertions even
when a cleanup failure also makes the overall run incomplete. Never imply release
or broader product completion from a local run.
