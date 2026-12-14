# Delegate

## Coordinate Cheaply. Bring in Frontier When It Matters.

Delegate keeps a capable, economical model in charge of the conversation. It does routine work directly and automatically brings in frontier agents for planning, consequential decisions, difficult bugs, and reviews of implemented behavior.

The coordinator classifies the request, applies a prescribed routing rule, and records the reason. Execution and review are separate decisions. Research and PDF analysis stay economical, even when the documents are long or the sources disagree.

| Host | Starting coordinator | Frontier agents |
| --- | --- | --- |
| Codex | `gpt-6.1-sol` · medium reasoning (`gpt-6-sol` where 6.1 is not enabled) | `gpt-6.1-sol` · high reasoning |
| Claude Code | `sonnet` | `opus` (Opus 5.5) · supported effort controls |

Plans, decisions, difficult bugs and independent reviews use this primary frontier. Codex uses
Astra only for a bounded rescue when a build is stuck after at least two materially different
approaches by Sol 6.1 at high reasoning, with failing checks and no supported next correction.
Task size, risk, review requirements, routine retries and access or quota failures do not qualify.
After rescue, implementation and fresh review return to Sol. Claude Code stays on Opus 5.5
when stuck. Neither host may select Fable for any role, fallback, retry, review or rescue.

The parent conversation keeps its model. Agents receive bounded assignments, return their results, and the coordinator continues. Routine launches need no extra confirmation within the user's existing permissions. Explicit model choices and restrictions on delegation take precedence; unavailable models or quota limits are reported as blockers.

These are the intended host settings. Installing the skill does not change saved models or switch an existing session. An explicit role binding in your global `~/.claude/CLAUDE.md` (Claude Code) or `~/.codex/AGENTS.md` (Codex), such as `Delegate frontier: <model>`, can override the role table within the user's current model policy. Older bindings and routing-pack entries cannot re-enable Fable or bypass the Astra rescue conditions. Independent Sol review uses a separate fresh context even when Sol also coordinates.

## The Architecture

[![Delegate architecture: economical coordinator, prescribed frontier assignments, independent review, and validated completion](delegate-system.png)](delegate-system.html)

The diagram's model labels are historical; the table above is current.

[Open the interactive map](delegate-system.html) · [Editable Archify source](delegate-system.architecture.json)

The main path stays with the economical coordinator. Frontier assignments and independent reviews branch from that path only when their rules apply. Codex can use a trusted assignment sample for ordinary source research and specified low-risk edits. Other work, and Claude Code on every covered assignment, uses the intake helper. The same ID selects the audit in both paths. Task IDs and original work classifications carry through handoffs, so consequential decisions and hard bugs keep their review requirements. Detailed `dispatch`/`complete` evaluation records remain optional. [scripts/measure-usage.mjs](../scripts/measure-usage.mjs) measures Claude Code transcript consumption as a cost proxy. The map above predates this simplification.

## What Goes Where

| Work | Execution | Verification |
| --- | --- | --- |
| Create or materially revise a plan | Frontier | Evidence, constraints, and acceptance checks; no second frontier call just for producing a plan |
| Critical UI/UX, architecture, security, migration, or public-contract decisions | Frontier decides; settled implementation can return to the coordinator | Fresh frontier review of implemented behavior |
| Hard bugs, races, unexplained failures, or uncertain root causes | Frontier by default | Fresh frontier review of behavior-changing fixes, at any risk |
| Features, understood fixes, and substantial refactors | Economical coordinator or bounded workers | Fresh frontier review at medium risk and above; declared low risk gets coordinator checks plus a stable 10% frontier audit |
| Research, source comparison, synthesis, and PDF analysis | Economical coordinator or bounded workers | Source, extraction, citation, calculation, and completeness checks; sampled audits use an independent economical reviewer |
| Exact edits, documentation sync, formatting, and settled cosmetic changes | Economical coordinator | Proportionate checks and stable audits |
| Unmatched work | Brief inspection, then a recorded routing decision | The resulting category's review rule |

Following an accepted plan stays economical. A new consequential choice returns to frontier. A mixed request to read documents and create a plan separates economical evidence gathering from frontier planning.

A hard bug can return to economical execution once there is evidence of the reproduction, root cause, bounded correction, and regression check. Two execution attempts without new evidence or measurable progress trigger the primary frontier, not automatic Astra rescue; research and PDF failures instead use appropriate economical tools or report the limitation.

Reviewers return `PASS`, `REPAIR`, or `BLOCKED`. Repairs return to the executor for targeted fixes and retesting, followed by fresh review where required. Two unsuccessful repairs move difficult execution to frontier. Missing required review prevents accepted completion.

## Install

Clone the repository, then copy one folder. There is no build step, service, API key, or second account.

### Codex

```sh
git clone https://github.com/GregStarling/ai-skills.git
mkdir -p ~/.agents/skills
cp -R ai-skills/skills/delegate ~/.agents/skills/delegate
```

Start a new task with your chosen coordinator and write an ordinary request:

```text
Trace where this setting is read and explain its default.
```

### Claude Code

```sh
git clone https://github.com/GregStarling/ai-skills.git
mkdir -p ~/.claude/skills
cp -R ai-skills/skills/delegate ~/.claude/skills/delegate
```

For a guaranteed second activation path during a test period, append the block from `skills/delegate/hosts/claude-md-snippet.md` to `~/.claude/CLAUDE.md`; remove it when the test ends.

Start a new session with your chosen coordinator and write:

```text
Trace where this setting is read and explain its default.
```

The skill is designed for automatic discovery on covered tasks. You can also invoke it explicitly with `$delegate` in Codex or `/delegate` in Claude Code. Casual conversation, creative drafting, and voice-sensitive editing stay outside automatic delegation.

For a project-only install, copy the folder into that project's `.agents/skills/` or `.claude/skills/` directory instead. To update, replace the complete installed `delegate` folder. Keep backups outside a skill-discovery directory. Keep the canonical repository's `skills/` source inert.

## Try It on a Real Job

```text
This OAuth error only happens in production. Trace the request from the route to the callback, show me the deciding code, and fix it if the cause is clear. Run the relevant checks.
```

The coordinator inspects the symptom and routes an uncertain diagnosis to frontier. Once the correction is established, routine implementation can return to the coordinator. The fix gets regression checks and a fresh frontier review before reporting completion.

For a request to compare policy documents, the coordinator gathers and checks the evidence economically. Conflicting sources alone do not trigger frontier. If the user also needs a consequential decision or a plan, that becomes a separate frontier assignment.

## One Rule for a Tiny App or a Monorepo

The assignment is the unit of work. A small change in a large codebase stays small when the owner, write boundary, and relevant checks are clear. Delegate starts from a symbol, symptom, or feature, then follows the dependencies needed to finish the job.

Independent investigations and settled workstreams can use bounded workers when useful. Repository size, document length, file type, and source volume never independently require frontier.

## Validation and Rollout Status

**2026-12-14 model policy.** The primary frontier is GPT-6.1 Sol at high reasoning on Codex and
Opus 5.5 on Claude Code. Astra is reserved for documented stuck-build rescue. Fable is prohibited.
The historical routing pack and benchmark records remain unchanged and do not authorize a model
that this policy excludes. Evidence-qualified routing needs a permitted observed treatment;
ordinary frontier routing does not claim that qualification. This repository update does not
replace personal installations or saved settings.

**2026-10-11 model currency (historical).** Codex coordinates on `gpt-6.1-sol`, which supersedes `gpt-6-sol` at the same price, and still escalates to `gpt-6-astra`; Claude Code keeps `sonnet` and `opus`, now serving Sonnet 5.5 and Opus 5.5, with Haiku 5.5 workers from Claude Code 2.1.293. The routing pack was renewed on these models; see [the renewal results](delegate-renewal-results-2026-10-11.md). After merge (PR #15, `546acb8`), the maintainer's installed Claude Code and Codex copies were synced to this source (folder `sha256:3df782b9d08c5b9290d8cac996646ecd7765bb06f9a5f47338f3664585884a2e`); the previous copies are backed up under `~/.agents/skill-backups/delegate-{claude-code,codex}-before-model-currency-2026-10-11`.

**2026-09-22 model roles.** Claude Code escalates from `sonnet` to `opus`; Codex coordinates on `gpt-6-sol` and escalates to `gpt-6-astra`. This revision is installed in the maintainer's personal Claude Code and Codex locations. Saved defaults are unchanged, and it has not been tested in live provider sessions. See the [validation record](validation-status.md). Earlier "not installed" notes below describe their own revisions.

**Local middle-ground revision.** The lightweight `check` is mandatory, stable task IDs select audits, and `origin_work_type` preserves review requirements through implementation handoffs. Unknown handoff origins require review. Detailed outcome recording remains optional; see the [local implementation plan and validation](middle-ground.md). This revision has not been installed or tested in live provider sessions.

**2026-09-13 test-readiness revision (historical).** Review of implemented behavior is now tiered by declared risk, the recording protocol is optional, the skill text is about a page, and a CLAUDE.md activation snippet exists for test periods. These are design changes for a real-session test, not new evidence; see [the change record](test-readiness-2026-09-13.md). The historical results below describe earlier revisions.

The targeted Codex trials verified economical execution, automatic fresh frontier review, and persisted completion for a bug fix with 21 passing regression checks. A research trial completed on Terra with no frontier calls and passed the strict output checks. These trials precede the release-review fixes to explicit independent review and campaign accounting. Local regression tests cover those fixes, completion validation, persistence failures, and idempotent retries.

Full rollout remains incomplete. Claude live validation is blocked by the recorded Fable quota failure, and final acceptance plus fresh installed-session/default checks remain outstanding. The revised skill has not been installed into the personal discovery locations, and saved defaults have not been changed as part of this rollout. These trials do not establish general model qualification or a broad savings claim.

See the [latest targeted results](completion-remediation-live.md) and [local repair checks](completion-remediation.md). Earlier campaign results remain historical evidence for their recorded source revisions.

## The Details, If You Want Them

Delegate is the skill you install. Model Governor is the maintainer tooling used to test and maintain it. The engine, benchmark notes, routing policy, and validation record live in the docs.

- [Install details](install.md)
- [Test-readiness changes and measurement protocol](test-readiness-2026-09-13.md)
- [Skill instructions and routing policy](../skills/delegate/SKILL.md)
- [Interactive system map](delegate-system.html)
- [Deterministic routing policy and checklist](deterministic-routing-refinement.md)
- [Latest targeted live checks](completion-remediation-live.md)
- [Historical evaluation notes](delegate-ordinary-results-2026-09-11.md)
- [Validation record](validation-status.md)
- [Model Governor](model-governor-spec.md)
