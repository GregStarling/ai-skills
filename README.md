# AI Skills

## Build More. Babysit Less.

Your coding agent can write the code. You still find yourself reconstructing the
project, keeping the plan moving, questioning the design, chasing bugs, deciding
what needs review, and checking whether the release worked.

**Give your agent a process for those jobs, too.**

AI Skills is a collection of thirteen independently installable skills for **Codex
and Claude Code**. Each owns a specific part of the work, with clear boundaries
and evidence for its conclusions. Use one to solve the problem in front of you,
or combine them across a project.

| Skill | What you hand off | What you get back |
| --- | --- | --- |
| [**Catchup**](skills/catchup/) | “Bring me up to speed.” | A concise briefing on current work, unfinished changes, and the next supported step. |
| [**Checklist**](skills/checklist/) | “Prove this is actually done.” | A falsifiable checklist, evidence for every item, and a blind review that tries to prove the work incomplete. |
| [**CTO**](skills/cto/) | “Take this plan through completion.” | Implementation, a persistent work ledger, and evidence against the agreed outcome. |
| [**Delegate**](skills/delegate/) | “Give this work the reasoning it needs.” | Economical coordination, stronger reasoning where warranted, and required independent review. |
| [**Design Director**](skills/design-director/) | “Give this interface a direction.” | Design decisions grounded in product evidence, with explicit unknowns and verification criteria. |
| [**Debug**](skills/debug/) | “Find the cause and prove the fix.” | A faithful reproduction, a scoped correction, and regression evidence. |
| [**Focus**](skills/focus/) | “Complete this request and stop.” | Scoped execution, proportionate verification, and brief notes about material adjacent findings. |
| [**Prompt Improve**](skills/prompt-improve/SKILL.md) | “Help me tighten this prompt.” | A copy-ready prompt grounded in your conversation or project. Reply `run` to execute it. |
| [**Ship**](skills/ship/) | “Get these changes released.” | A verified release, with the revision, check results, and published-result evidence. |
| [**Verify**](skills/verify/SKILL.md) | “Check that retry zero makes one attempt.” | The observed result from the real entry point, with a repeatable project check when useful. |
| [**Spec**](skills/spec/SKILL.md) | “Turn our decisions into a spec for CTO.” | A draft in chat with acceptance criteria and the choices still open. |
| [**Impact**](skills/impact/SKILL.md) | “Can the new reader load records saved by the old version?” | A focused compatibility check, the result, and remaining uncertainty. |
| [**Skill Audit**](skills/skill-audit/) | “Check this new skill, or all of them.” | Lint and approved fixes, collisions and name clashes against every installed skill, and before/after trigger results. |

Install the full collection from the project where you use your agent:

```sh
npx skills add GregStarling/ai-skills --skill catchup checklist cto delegate design-director debug focus prompt-improve ship skill-audit verify spec impact --agent codex claude-code --copy
```

Every skill is readable source. Inspect the instructions, install only what you
need, and adapt them to your work.

## Catchup: Pick Up Where the Work Actually Stands.

Returning to a project creates a job before the job: reconstructing what
happened. Which branch has the work? Did the PR merge? Does the task list still
match the code?

Catchup reads the working tree, recent history, available PR and CI evidence,
and existing project records. If CTO has a ledger, it checks those claims against
the repository. You get a short brief covering current state, work in flight,
material uncertainty, and the next supported action.

**The briefing leaves your project alone.** Catchup does not edit files, fetch
Git refs, run builds, or resume implementation. It labels inferred priorities
and missing remote information instead of presenting guesses as current facts.

```text
Catchup. What is unfinished, what changed recently, and what should I pick up
next? Read only; do not resume the build.
```

[Explore Catchup →](skills/catchup/)

## Checklist: Make Done Something You Can Prove.

> A checklist written by the worker and graded by the worker is a diary. A
> checklist that can prove the worker wrong is quality control.

“Done” is easy to claim. The build passed, the happy path works, and every box
is checked. Then someone finds the empty state, the failed save, or the setting
that was never connected.

Checklist defines complete before the work starts. It turns the request into
falsifiable items covering three things: the stated requirements, the implied
ones a competent reviewer would expect, and the failures a pre-mortem predicts.
It records them in `.checklists/<task-id>.md`. An item gets its check only with
evidence, and the list can grow but never silently shrink. Only you can waive a
requirement.

**Completion has to survive an attempt to disprove it.** A blind reviewer
re-derives the requirements without seeing the checklist, then challenges the
evidence. A bundled validator rejects placeholder evidence, unauthorized waivers,
and silently removed or weakened items before the agent can report VERIFIED
COMPLETE. Use Checklist to build, to audit existing work, or to plan.

```text
Checklist mode. Add CSV export to the reports page. Define what complete means
first, verify every item, and run a blind close-out before calling it done.
```

[Explore Checklist →](skills/checklist/)

## CTO: Hand Over the Plan. Get Back to Your Work.

> The user handed you a plan and left the room. They are buying one thing:
> they come back and it is shipped.

Give CTO a PRD, roadmap, issue set, or implementation plan. It turns the outcome
into acceptance criteria and keeps moving through implementation, integration,
checks, and repairs. A progress update does not end the assignment.

Long builds need continuity. CTO maintains `.cto/ledger.md` with requirements,
work items, decisions, failed attempts, and verification evidence. After a restart
or handoff, the next session can inspect the ledger and repository before resuming.
When repeated fixes fail, CTO changes the diagnostic approach or escalates.

**Completion has to survive a separate acceptance pass.** CTO rereads the original
plan and looks for missing requirements, broken flows, and tests that pass while
the behavior is wrong. Requested release steps remain part of completion when
authorized; external blockers remain visible.

```text
CTO mode. Implement the plan in PLAN.md. Preserve the existing public API,
verify the main user flows, and continue until every requirement is complete.
```

[Explore CTO →](skills/cto/)

## Delegate: Put Stronger Reasoning Where It Matters.

A routine edit, an architecture decision, and an unexplained production failure
need different kinds of attention. Delegate keeps a capable, economical
coordinator on routine work and brings in frontier reasoning for plans,
consequential decisions, and difficult diagnosis.

Execution and review are separate decisions. Medium-risk and higher implemented
behavior requires fresh independent review. Low-risk work gets direct checks and
a stable audit sample. Hard-bug fixes and consequential decisions retain their
review requirements through handoffs and repairs.

**A review finding goes back into the work.** Reviewers return PASS, REPAIR, or
BLOCKED, and corrections get verified before acceptance. Models and tools depend
on what the host actually provides; the skill does not change saved settings or
claim measured savings from the conversation.

```text
Use Delegate to implement this change. Route the consequential decisions and
satisfy the required review before calling it complete.
```

[Explore Delegate →](skills/delegate/) · [Routing and architecture](docs/delegate.md)

## Design Director: Give Every Design Choice a Reason.

“Make it look good” leaves too much unanswered. Who uses this product? What are
they trying to accomplish? Which behaviors and promises must survive a redesign?
Design Director starts with those questions and the evidence available to answer
them.

It can derive a design direction, analyze a conflict, evaluate a built interface,
or propose a focused amendment. A mandatory floor protects accessibility,
truthful content, user autonomy, and recovery. Design principles guide the work;
product evidence determines the product-specific direction.

**You get decisions you can inspect and challenge.** Each pass produces a
structured proposal with evidence and open questions. A bundled validator checks
the artifact's structure and encoded evidence requirements. Rendered inspection
and behavior checks still determine whether the design works. Standalone
proposals are advisory; durable adoption and storage require a host runtime.

```text
Use Design Director to evaluate the onboarding flow. Preserve the product's
promises, inspect the real states, and distinguish implementation problems
from evidence that the design direction needs to change.
```

[Explore Design Director →](skills/design-director/)

## Debug: Make the Bug Show Its Work.

A plausible explanation can send an agent straight into editing. Debug asks for
evidence first. It traces the failing path and checks that the reproduction fails
for the reported reason before changing production code.

The correction must pass the check that exposed the failure. Debug also runs
relevant surrounding checks and follows shared callers when the same cause
affects more than one entry point. Unrelated improvements stay out of the fix.

**One lucky passing run does not close an intermittent bug.** Debug investigates
timing, configuration, environment, and data; records the conditions; and states
what the evidence can prove. If reproduction remains unavailable, you get the
observations, remaining hypotheses, and the next useful experiment. Diagnosis-only
requests remain diagnosis-only. Debug itself does not authorize publishing.

```text
Debug this failure: --retries 0 still performs retries. Reproduce the bug,
fix its cause, and verify the CLI and any callers sharing the same logic.
```

[Explore Debug →](skills/debug/)

## Focus: Complete the Request. Then Stop.

A small request can send an agent into adjacent bugs, refactors, and questions.
Focus treats your request as the scope and stops when the result and its necessary
verification are complete. It follows existing conventions, makes reasonable
assumptions, and expands work only when your result would otherwise be wrong,
unsafe, or unusable. Each necessary expansion gets a one-line explanation.

Material adjacent findings stay brief notes for you to consider. Plan requests
produce plans; analysis and recommendations retain depth, relevant alternatives,
and thoughtful pushback. Required correctness, security, and review checks still
apply, with valid evidence reused for unchanged work.

```text
Use Focus to add CSV export to the reports page. Follow existing conventions,
verify the export, and stop when the requested result is complete.
```

[Explore Focus →](skills/focus/)

## Prompt Improve

Ask explicitly to improve a draft you want to run later. Prompt Improve carries
forward decisions from your conversation and, when needed, reads the relevant
part of a project or document. It can add a concrete way to check success
while preserving your voice and scope. If a consequential choice remains
open, you get one focused question. A draft that already works comes back
verbatim. Once the prompt is ready, you can copy it, ask for another edit,
or reply `run` in the same chat to execute the latest version.

To use it across projects, copy the same file to the path for each agent you use.
Replace `<draft>` with your text in the agent's input.

| Agent | User-level install path | Invocation |
| --- | --- | --- |
| Codex | `~/.agents/skills/prompt-improve/SKILL.md` | `$prompt-improve <draft>` |
| Claude Code | `~/.claude/skills/prompt-improve/SKILL.md` | `/prompt-improve <draft>` |

[Read Prompt Improve →](skills/prompt-improve/SKILL.md)

## Ship: Close the Gap Between Done and Live.

Completed code still needs a release. Ship reviews the intended changes, runs
the relevant checks, updates existing project records, and follows the
repository's branch, pull-request, and publication rules.

It tracks the actual released revision through required CI and deployment
checks. Failures lead to diagnosis and bounded repairs. Unrelated work and
existing commit history stay protected, and required human approvals remain
release gates.

**The finish line is the result people receive.** Ship verifies changed behavior
in a live app, a package installed from its registry, or the files published in
a repository. The final proof identifies the revision, checks, publication,
verification, and time. Missing infrastructure is reported honestly; an incomplete
required step cannot become a successful release claim.

```text
Ship the current changes. Follow this repository's release process, chase
required checks, and verify the published result.
```

[Explore Ship →](skills/ship/)

## Skill Audit: Keep Every Skill Firing When It Should.

A skill can look fine on its own while the collection misfires: two
descriptions claim the same request, a reference grows past the point anyone
reads it, or a skill fresh from skill-creator arrives with a "pushy"
description and no exclusions.

Point Skill Audit at the skill you just made, or at everything you have
installed. Either way it checks against every installed skill, so a new skill
cannot quietly take another skill's requests or shadow its name. It lints
against Anthropic's authoring guidance, maps competing descriptions, fixes
reference hygiene on the spot, and writes numbered proposals for everything
else. Generated, synced and installed copies are reported to their
owners, never edited.

**A description change has to prove it helped.** After you approve the
proposals, Skill Audit applies them and measures which skill fires for real
prompts before and after, in isolated Claude Code sessions. It runs only when
you invoke it.

```text
/skill-audit .claude/skills/release-notes
```

Or audit everything installed:

```text
/skill-audit
```

Use `/skill-audit retro` with a run to trace a specific difficulty to its source.
Use `/skill-audit outcomes` to compare the finished task with and without a proposed change.
On Codex use `$skill-audit retro` or `$skill-audit outcomes`. Both modes are explicit.

[Explore Skill Audit →](skills/skill-audit/)

## Choose the Job. Combine the Skills When It Helps.

You do not need all thirteen for every task. Catchup can brief you without starting
a build. Checklist can audit finished work without changing it. Debug can resolve
a defect without releasing it. Ship can publish completed work without requiring
a CTO plan.

For a larger project, their responsibilities fit together:

| Responsibility | Skill |
| --- | --- |
| Establish the current state before resuming | Catchup |
| Define what complete means and hold the work to evidence | Checklist |
| Own scope, dependencies, the ledger, and final acceptance | CTO |
| Route reasoning, escalation, and required review throughout the work | Delegate |
| Ground interface decisions and design verification in product evidence | Design Director |
| Investigate failures and prove scoped corrections | Debug |
| Keep execution within the request and stop when it is complete | Focus |
| Rewrite a draft prompt before running it | Prompt Improve |
| Draft a conversation's settled requirements for implementation | Spec |
| Exercise a flow through its user entry point | Verify |
| Check the compatibility assumption behind a change | Impact |
| Execute and verify the authorized release | Ship |
| Keep the skills themselves precise and non-overlapping | Skill Audit |

Installing the collection makes these workflows available; it does not start
all of them or authorize every action. CTO retains overall acceptance when it
owns the plan; with Checklist installed, its checklist becomes the ledger's item
record. The other skills contribute their work and evidence.

If you also use [Ponytail](https://github.com/DietrichGebert/ponytail), it pushes
implementation toward the simplest correct solution. Requested behavior and
required verification still matter. Ponytail is a separate project and an
optional companion.

## Install One Skill or the Whole Collection

Use the [open skills CLI](https://github.com/vercel-labs/skills) from your project.
Choose one name or list the skills you want:

```sh
# One skill
npx skills add GregStarling/ai-skills --skill debug --agent codex claude-code --copy

# A selection
npx skills add GregStarling/ai-skills --skill catchup debug ship --agent codex claude-code --copy

# All thirteen
npx skills add GregStarling/ai-skills --skill catchup checklist cto delegate design-director debug focus prompt-improve ship skill-audit verify spec impact --agent codex claude-code --copy
```

| Skill | Install name | Codex | Claude Code |
| --- | --- | --- | --- |
| Catchup | `catchup` | `$catchup` | `/catchup` |
| Checklist | `checklist` | `$checklist` | `/checklist` |
| CTO | `cto` | `$cto` | `/cto` |
| Delegate | `delegate` | `$delegate` | `/delegate` |
| Design Director | `design-director` | `$design-director` | `/design-director` |
| Debug | `debug` | `$debug` | `/debug` |
| Focus | `focus` | `$focus` | `/focus` |
| Prompt Improve | `prompt-improve` | `$prompt-improve` | `/prompt-improve` |
| Ship | `ship` | `$ship` | `/ship` |
| Verify | `verify` | `$verify` | `/verify` |
| Spec | `spec` | `$spec` | `/spec` |
| Impact | `impact` | `$impact` | `/impact` |
| Skill Audit | `skill-audit` | `$skill-audit` | `/skill-audit` |

Add `--global` for availability across projects. Remove the agent name you do
not use. `--copy` installs complete copies of the selected folders.

Node.js runs the installer, Delegate's review helper, the Checklist, Design
Director and CTO ledger validators, Catchup's read-only Git snapshot, Ship's
release scan and proof check, and Skill Audit's lint, inventory and trigger tests.
Debug, Focus, and Prompt Improve are instructions only. Consumer skills
need no repository build or separate service. They use the tools and authorized
access available in your existing agent session.

Skills can activate for matching requests or be invoked by name. Start a fresh
session if a new installation does not appear. They preserve your permissions
and model settings, and cannot keep running after their host closes. Reinvoke
CTO or Checklist in the same project to resume from its ledger or checklist.

[Manual installation, updates, and removal →](docs/install.md)

## Bringing Your Existing Skills Across

Catchup and Ship have portable successors here. **Repro is now Debug**, installed
and invoked as `debug`; this collection does not register a `repro` alias.
Design Director includes its original validator, references, source lineage,
and MIT license, with installation adapted to this collection.

If you already use a copy from `claude-commands` or `design-director`, follow the
[migration instructions](docs/install.md#migrating-from-claude-commands). Preserve
local customizations before replacing a complete skill folder and confirm which
copy the host loads. Installing from this collection does not uninstall an old
plugin or retire either original repository.

## Inspect the Evidence Behind the Promise

Validation includes clean installations for both hosts, packaging and reference
checks, independent review, and the repository's regression suite. Behavioral
exercises include a CTO build, read-only Catchup briefings, a failing-to-passing
Debug repair, an isolated Ship release, and Checklist build and audit runs.
Checklist and Design Director have validator contract tests and installed-helper
checks.

These are bounded checks. Simulated provider cases and synthetic contract
fixtures do not prove production behavior or design quality for every project.
The records keep those limits explicit:

- [Collection installation and discovery](docs/skills-collection.md)
- [Delegate validation history](docs/validation-status.md)
- [Catchup and Debug exercises](docs/catchup-debug.md)
- [Ship release exercise](docs/ship-skill.md)
- [Design Director import and contract checks](docs/design-director-import.md)
- [Checklist validator and behavior exercises](docs/checklist-skill.md)
- [Skill Audit design and exercises](docs/skill-audit-skill.md)

<details>
<summary><strong>For Skill Authors and Maintainers</strong></summary>

Add `skills/<name>/SKILL.md` with `name` and `description` frontmatter and only
the resources it needs. Include a short README if the skill needs an overview
beyond the catalog. Keep consumer references inside the skill folder and
installation paths out of portable behavior. Add the skill to the
catalog and install table, then run `node scripts/verify/skills.mjs` after
`npm ci`; it includes Skill Audit's lint. Consumer skills are checked from isolated copies; no central
registration file is needed.

Keep this library checkout inert by installing into your own projects or
personal directory. [refresh-models](skills/refresh-models/SKILL.md) is a maintainer
workflow for Delegate's routing pack. Model Governor, policy, fixtures, and
evaluation history remain maintainer tooling, separate from the thirteen consumer
skills above.

Repository checks: `npm test`, `npm run typecheck`, `npm run build`, and
`node scripts/verify/skills.mjs`.

[Maintainer activation and measurement notes](docs/delegate-install.md)

</details>
