# Repo Audit pilot

[Repo Audit](../../../skills/repo-audit/SKILL.md) is a standalone ai-skills workflow. Dietrich Gebert’s [Ponytail Audit](https://github.com/DietrichGebert/ponytail/blob/ebd8654c2c627f721eb8f9c0d1bd4090a29f9e10/skills/ponytail-audit/SKILL.md) contributed the focus on real entry points, concrete consequences and small corrections. The local Guardrails pilot contributed the history check and the requirement to explain which verification step a bad change could survive. The complete [upstream MIT notice](../../../skills/repo-audit/LICENSE) travels with every installed copy.

The two-file package contains the instructions and the notice. It runs without an upstream plugin, hook, script or service. Routine implementation advice, cleanup quotas and mandatory categories add little to this particular read-only audit.

## Same-commit ai-skills audit

The candidate reported three leads on [the benchmark commit](https://github.com/GregStarling/ai-skills/tree/bc69d5cd1c82b17332c8d3f7d32daece2e22dbbf).

| Finding | Independent assessment |
| --- | --- |
| Checklist can lose a requirement added after the original baseline | Reproduced with the public validator and its own synthetic fixture. The checklist with a later third item returned open (exit 2). When the item disappeared, the original baseline comparison declared the remaining two complete (exit 0). A control using the snapshot that included the third item correctly rejected its disappearance (exit 1). This matters especially in the documented workflow that retains one baseline when commits are unavailable. [Validator](../../../skills/checklist/scripts/validate-checklist.mjs#L345) |
| Ship can declare a release scan clean after Git history could not be read | Matches an earlier Ponytail Audit finding. Source confirms the required read can become an empty comparison. Reporting an unavailable scan would give the caller a reliable signal. [Scanner](../../../skills/ship/scripts/scan-release.mjs#L10) |
| Runtime identity evidence is handled differently in qualification and production delegation | Source confirms the delegation check requires an observed model and effort, while v5 permits some configuration-based evidence in qualification. The auditor labeled this a production defect. The policy document explicitly scopes the change to qualification. The intended contract for production dispatch needs clarification before changing its gate. No live dispatch was exercised. [Delegation](../../../src/delegation/index.ts#L131) · [Policy scope](../../../docs/v5-identity-assurance.md#L3) |

The disappearing post-baseline item is a specific regression case absent from the earlier three reports. The combined run did not rediscover the standalone Guardrails finding about the offline evidence verifier. A single run samples what the combined approach catches.

## An audit requested in plain language

A small, separate Git fixture contains three commits. A historical repair made the library include the last day of a date range. A subsequent formatting change duplicated the filter in the CLI, reintroducing the bug. The fixture and the scoring criteria were frozen before its audit. The prompt asked what could give users the wrong result and what check would prevent a recurrence.

Both fresh Codex runs read Repo Audit. The first had Debug, Impact, Verify and Skill Audit as alternatives. The second also had the upstream Ponytail Audit skill installed. Neither prompt named a skill, and both reports:

- Reproduced the wrong output through the CLI. A single-day export returned an empty array for a day with a reading.
- Found the historical fix and traced the recurrence to the new CLI path.
- Explained why the one passing library test missed the broken entry point.
- Recommended reusing the fixed helper and asserting the actual CLI output for a single day and a multi-day range.

The coordinator rebuilt the [three-commit fixture](fixture.patch) from the patch, obtained commit `12623184d7c5d56efc1e92de88d8b9de41fc0402`, and ran the test and both CLI examples. The existing test passed and both exports omitted the last day. These are two observations on one prompt and one synthetic bug.

## Packaging and controls

Skill Creator validation and the repository's portable-skill validation passed. The local installer copied both files byte for byte into disposable Codex and Claude Code project skill directories. The behavioral trials used Codex CLI 0.162.1 with requested model `gpt-6.1-sol` at medium reasoning. Claude Code coverage was installation only.

Each audit ran in its own read-only checkout and isolated home. The ai-skills run had only the candidate audit installed and received an explicit invocation, as in the earlier named-skill runs. Its checkout contained all 134 commits reachable from the benchmark and no pilot branches. Prior findings were withheld. The candidate was written after the earlier comparison, so the ai-skills result is a retest on a familiar benchmark. The separate fixture tests transfer to one new example.

The full repository test suite passed 1,259 tests with three skipped. Typechecking and build passed. [Run receipts](runs.json) record the prompts, observed skill reads, source hashes, elapsed time and native token usage.
