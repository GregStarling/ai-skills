---
name: repo-audit
description: >-
  Reviews a repository or subsystem for consequential bugs and regressions
  that current checks could miss. Ranks findings and recommends checks before
  any edits. Use when asked "what could go wrong here while tests stay
  green?", "audit this codebase", "where could automated changes cause silent
  failures?", "/repo-audit" or "$repo-audit". Do not use for a single reported
  defect, a pull request review, compatibility of one change, completion
  checks or auditing skill descriptions.
---

# Repo Audit

Trace the behavior people rely on from its real entry point through the result they see. Prioritize paths where a wrong answer, lost work, or a misleading success would matter under the project's actual usage. Inspect the checks that run on those paths.

Use fixes, reverts and incident notes to look for mistakes that could return. Check the current implementation and its tests before counting an old incident as a finding. If history is sparse, use current callers and observable behavior. Flag duplication or complexity when you can show how it makes a wrong change plausible.

For each finding, cite the code or history, give a concrete case and its consequence, and say what today's checks would do. Distinguish what you reproduced from what the source suggests. Recommend the smallest correction or earlier signal that addresses the cause. Describe a check that would catch the bad behavior and accept the intended one. Give a rough sense of the work involved.

Lead with the finding you'd act on first. State material coverage limits. If the evidence supports no findings, say so. Return the report for review before editing the project.

Adapted from Dietrich Gebert’s [Ponytail Audit](https://github.com/DietrichGebert/ponytail/blob/ebd8654c2c627f721eb8f9c0d1bd4090a29f9e10/skills/ponytail-audit/SKILL.md) and the ai-skills Guardrails pilot. The [upstream MIT notice](LICENSE) ships with this skill.
