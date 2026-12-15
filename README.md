# AI Skills

## Build from a conversation

With CTO installed in **Codex or Claude Code**, you can start with
**“This is what I want to build…”** and describe your idea. CTO reads your project, asks
you about decisions it can’t settle from context, and starts building as soon
as it has what it needs. As the work progresses, CTO calls the installed skills
that fit the task.

> **You:** This is what I want to build: a local tool that reads `orders.csv`
> and lists the orders I still need to ship.
>
> **CTO:** Your CSV has both paid and partially paid orders waiting to ship.
> Should the list include partially paid orders?
>
> **You:** Only include fully paid orders.

CTO uses your answer to build the tool in the same chat. It can then call
**Verify** to run it on sample orders and check that only fully paid orders
waiting to ship appear in the list.

In a fresh-repo test, Codex (GPT-6.2 Astra) and Claude Code (Opus 5.5) each used
CTO, Delegate, Impact, and Verify to complete a build request that named no
skills. [See the prompt, skill calls, and test results](docs/evidence/cto-fresh-repo-tests/RESULTS.md).

[Install CTO](#install-one-skill-or-the-whole-collection)

## The skill collection

Each of the sixteen skills can be installed on its own.

| Skill | What you hand off | What you get back |
| --- | --- | --- |
| [**1000x**](skills/1000x/SKILL.md) | “What would a world-class version of this project do?” | A project-specific Gauntlet prompt. Start it with `run` or continue the last campaign with `resume`. |
| [**Catchup**](skills/catchup/) | “Bring me up to speed.” | A concise briefing on current work, unfinished changes, and the next supported step. |
| [**Checklist**](skills/checklist/) | “Prove this is actually done.” | A falsifiable checklist, evidence for every item, and a blind review that tries to prove the work incomplete. |
| [**CTO**](skills/cto/) | “This is what I want to build…” or “Take this plan through completion.” | Implementation and evidence against the agreed outcome, with a durable record for longer work. |
| [**Delegate**](skills/delegate/) | “Give this work the reasoning it needs.” | Economical coordination, stronger reasoning where warranted, and required independent review. |
| [**Design Director**](skills/design-director/) | “Give this interface a direction.” | Design decisions grounded in product evidence, with explicit unknowns and verification criteria. |
| [**Debug**](skills/debug/) | “Find the cause and prove the fix.” | A faithful reproduction, a scoped correction, and regression evidence. |
| [**Focus**](skills/focus/) | “Complete this request and stop.” | Scoped execution, proportionate verification, and brief notes about material adjacent findings. |
| [**Orchestrator**](skills/orchestrator/SKILL.md) | “Coordinate this multi-step build with a Spymaster review.” | A confirmed model roster, dependency plan, live-steered worker diffs, and a 4-point anti-cheat gate before merge. |
| [**Prompt Improve**](skills/prompt-improve/SKILL.md) | “Help me tighten this prompt.” | A copy-ready prompt grounded in your conversation or project. Reply `run` to execute it. |
| [**Ship**](skills/ship/) | “Get these changes released.” | A verified release, with the revision, check results, and published-result evidence. |
| [**Verify**](skills/verify/SKILL.md) | “Check that retry zero makes one attempt.” | The observed result from the real entry point, with a repeatable project check when useful. |
| [**Spec**](skills/spec/SKILL.md) | “Turn our decisions into a spec for CTO.” | A draft in chat with acceptance criteria and the choices still open. |
| [**Impact**](skills/impact/SKILL.md) | “Can the new reader load records saved by the old version?” | A focused compatibility check, the result, and remaining uncertainty. |
| [**Repo Audit**](skills/repo-audit/SKILL.md) | “Audit this repo. What could go wrong and still pass CI?” | A read-only report showing the failure, which checks miss it, and the smallest useful fix or regression test. |
| [**Skill Audit**](skills/skill-audit/) | “Check this new skill, or all of them.” | Lint and approved fixes, collisions and name clashes against every installed skill, and before/after trigger results. |

With Node.js 22.20+ LTS or a newer LTS and npm, run this from your project root
to install all sixteen skills for Codex and Claude Code. This also adds Verify’s
instruction to your personal `CLAUDE.md` if missing. See [paths and the exact instruction](docs/install.md#install-from-your-project).

```sh
npx --yes --package=https://github.com/GregStarling/ai-skills/archive/main.tar.gz install-ai-skills
```

## 1000x

Open a project and invoke `$1000x` in Codex or `/1000x` in Claude Code.
You can narrow the brief, for example `$1000x focus on game feel`.
The skill studies the project, chooses real benchmarks and returns a
standalone prompt you can review or paste into another session. Generation
leaves the project untouched.

| Intent | Codex | Claude Code |
| --- | --- | --- |
| Generate or revise a prompt | `$1000x` | `/1000x` |
| Accept and execute the latest draft | `$1000x run` | `/1000x run` |
| Continue the last started campaign | `$1000x resume` | `/1000x resume` |

In a campaign, builders try to beat the current version. A fresh judge checks
real results against the chosen benchmarks. The local scoreboard tracks wins,
failed attempts, evidence and what to try next. Generating another draft leaves
the running campaign intact. Both agents share records on the same machine.
Execution stays within existing permissions and stops when the session stops.

[Read 1000x](skills/1000x/SKILL.md) · [Local records](docs/install.md#1000x-records)

## Changing how an app stores settings

Suppose you're changing the format of an app's settings file. People who chose
dark mode should keep that preference after upgrading.

- **Spec** records the agreement in chat as an acceptance criterion. Someone
  who upgrades with dark mode selected should see a dark screen on first
  launch. The draft lists cross-device sync as an open question.
- **Impact** checks compatibility. Give the new reader a file saved by the old
  version with `{"theme":"dark"}` and check that it returns the dark theme.
  A reader that silently falls back to light mode fails this check.
- **Verify** opens the upgraded app with that file and checks that the screen
  is dark. Switch to light mode in Settings, save, quit, and reopen the app.
  Check that the screen is light and that Settings still shows light mode.

## Catchup: Pick Up Where the Work Actually Stands.

Catchup reads the working tree, recent history, available PR and CI evidence,
and existing project records. If CTO has a ledger, it checks those claims against
the repository. You get a short brief covering current state, work in flight,
material uncertainty, and the next supported action.

Catchup does not edit files, fetch Git refs, run builds, or resume
implementation. It labels inferred priorities and missing remote information.

```text
Catchup. What is unfinished, what changed recently, and what should I pick up
next? Read only; do not resume the build.
```

[Explore Catchup →](skills/catchup/)

## Checklist: Make Done Something You Can Prove.

Checklist turns the request into requirements you can verify. It also records
implied requirements and failure cases that matter to the task. Each item needs
evidence to pass. Only you can waive a requirement.

When you validate `.checklists/<task-id>.md`, the validator saves requirement
changes beside it in `<task-id>.md.history/`. Keep both together. If a later
revision drops an item you added after the original baseline, the validator
reports the missing item.

A blind reviewer re-derives the requirements without seeing the checklist, then
challenges the evidence. A bundled validator rejects placeholder evidence,
unauthorized waivers, and silently removed or weakened items before the agent
can report VERIFIED COMPLETE. Use Checklist to build, to audit existing work,
or to plan.

```text
Checklist mode. Add CSV export to the reports page. Define what complete means
first, verify every item, and run a blind close-out before calling it done.
```

[Explore Checklist →](skills/checklist/)

## How CTO handles longer builds

CTO can take an existing plan, PRD, or issue set. A small build can keep its
acceptance criteria and check results in the conversation. For work that spans
sessions or owners, CTO reuses the project record or starts `.cto/ledger.md`.
When Checklist is involved, its checklist holds the items and evidence. One
independent review can satisfy both skills when it meets both sets of criteria.
When repeated fixes fail, CTO changes the diagnostic approach or escalates.

Before accepting the result, CTO rereads the original request and looks for missing
requirements, broken flows, and tests that pass while the behavior is wrong.
Requested release steps remain part of completion when
authorized; external blockers remain visible.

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

For ordinary source research and specified low-risk edits, Codex can use a
trusted hook or task runner to supply the 10% audit decision. An unsampled task
then proceeds directly. Sampled work, missing assignment data, and Claude Code
use the full intake check. Across 16 runs on two real repository tasks, both
workflows produced correct results. Codex used 20 model tool calls versus 28
with full intake. Claude needed an extra call on each research run.
[Trial results](docs/evidence/delegate-light-intake/RESULTS.md) · [Codex hook setup](skills/delegate/hosts/codex.md#helper-inputs)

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

Each pass produces a structured proposal with evidence and open questions. A
bundled validator checks the artifact's structure and encoded evidence
requirements. Rendered inspection and behavior checks still determine whether
the design works. Standalone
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

To use it across projects, install `prompt-improve` with `--global` or follow the [manual steps](docs/install.md#manual-install).
Replace `<draft>` with your text in the agent's input.

| Agent | Default user-level install path | Invocation |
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

Ship verifies changed behavior in a live app, a package installed from its
registry, or the files published in a repository. Its proof combines the
released revision, required checks, and what the destination actually returned.
The timestamp records when the destination was checked. A failed or missing
required result identifies the blocked stage. [Release evidence format](skills/ship/references/release-evidence.md)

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

Point Skill Audit at one skill or the whole collection. It inventories and
lints the collection to find competing descriptions, name clashes, and broken
references. It reads the guidance relevant to each finding, applies mechanical
reference fixes within scope, and proposes changes that require judgment.
It directs fixes for generated or installed copies to their source.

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

You do not need all sixteen for every task. Catchup can brief you without starting
a build. Checklist can audit finished work without changing it. Debug can resolve
a defect without releasing it. Ship can publish completed work without requiring
a CTO plan.

For a larger project, their responsibilities fit together:

| Responsibility | Skill |
| --- | --- |
| Generate, run or resume a project improvement campaign | 1000x |
| Establish the current state before resuming | Catchup |
| Define what complete means and hold the work to evidence | Checklist |
| Own scope, dependencies, integration, and final acceptance | CTO |
| Route reasoning, escalation, and required review throughout the work | Delegate |
| Ground interface decisions and design verification in product evidence | Design Director |
| Investigate failures and prove scoped corrections | Debug |
| Keep execution within the request and stop when it is complete | Focus |
| Coordinate multi-model builders with live diff steering and an adversarial gate | Orchestrator |
| Rewrite a draft prompt before running it | Prompt Improve |
| Draft a conversation's settled requirements for implementation | Spec |
| Exercise a flow through its user entry point | Verify |
| Check the compatibility assumption behind a change | Impact |
| Execute and verify the authorized release | Ship |
| Find consequential bugs and regressions the codebase’s checks could miss | Repo Audit |
| Keep the skills themselves precise and non-overlapping | Skill Audit |

Installing the collection makes these workflows available; it does not start
all of them or authorize every action. CTO retains overall acceptance when it
owns the plan. As needs emerge, it uses the descriptions of installed skills
to choose help. A failing import can bring in Debug, and a question about old
file formats can bring in Impact. When CTO uses Checklist, the checklist holds the only active item rows. A straightforward build can keep its criteria and checks in the conversation.

During review, CTO asks, “What could we remove, and which caller-visible behavior must still pass if we do?”

## Install One Skill or the Whole Collection

Use Node.js 22.20+ LTS or a newer LTS and npm. From the target project root,
pass names from the table or omit them for the full collection. The installer
copies the folders included in the downloaded package. No clone or build is needed.

```sh
# CTO for Codex only
npx --yes --package=https://github.com/GregStarling/ai-skills/archive/main.tar.gz install-ai-skills --agent codex cto

# One skill for both hosts
npx --yes --package=https://github.com/GregStarling/ai-skills/archive/main.tar.gz install-ai-skills debug

# A selection
npx --yes --package=https://github.com/GregStarling/ai-skills/archive/main.tar.gz install-ai-skills catchup debug ship

# All sixteen in this project
npx --yes --package=https://github.com/GregStarling/ai-skills/archive/main.tar.gz install-ai-skills

# All sixteen for your Codex and Claude Code sessions across projects
npx --yes --package=https://github.com/GregStarling/ai-skills/archive/main.tar.gz install-ai-skills --global
```

| Skill | Install name | Codex | Claude Code |
| --- | --- | --- | --- |
| 1000x | `1000x` | `$1000x` | `/1000x` |
| Catchup | `catchup` | `$catchup` | `/catchup` |
| Checklist | `checklist` | `$checklist` | `/checklist` |
| CTO | `cto` | `$cto` | `/cto` |
| Delegate | `delegate` | `$delegate` | `/delegate` |
| Design Director | `design-director` | `$design-director` | `/design-director` |
| Debug | `debug` | `$debug` | `/debug` |
| Focus | `focus` | `$focus` | `/focus` |
| Orchestrator | `orchestrator` | `$orchestrator` | `/orchestrator` |
| Prompt Improve | `prompt-improve` | `$prompt-improve` | `/prompt-improve` |
| Ship | `ship` | `$ship` | `/ship` |
| Verify | `verify` | `$verify` | `/verify` |
| Spec | `spec` | `$spec` | `/spec` |
| Impact | `impact` | `$impact` | `/impact` |
| Repo Audit | `repo-audit` | `$repo-audit` | `/repo-audit` |
| Skill Audit | `skill-audit` | `$skill-audit` | `/skill-audit` |

The installer copies skills for Codex and Claude Code by default. Add `--agent codex` or
`--agent claude-code` for a single host, and `--global` for availability across projects.
The project copies live in `.agents/skills/<name>` and `.claude/skills/<name>`.
Installing Verify for Claude Code also adds its invocation instruction to your personal
`~/.claude/CLAUDE.md` if missing. `CLAUDE_CONFIG_DIR` overrides the personal Claude directory.
To update, rerun the same command: earlier installs are overwritten with the new version,
including any local edits, and identical copies are left in place. [Update details](docs/install.md#update-or-remove).

Node.js runs the installer, the 1000x campaign record helper, Delegate's review helper, the Checklist, Design
Director and CTO ledger validators, Catchup's read-only Git snapshot, Ship's
release scan and receipt-based proof, and Skill Audit's lint, inventory and trigger tests.
Debug, Focus, Orchestrator, Prompt Improve, Repo Audit, Verify, Spec, and Impact are instructions only. Consumer skills
need no repository build or separate service. They use the tools and authorized
access available in your existing agent session.

Start a fresh session and invoke a skill using the table above. Most skills
can also activate for matching requests. Skill Audit requires explicit invocation.
Skills preserve your permissions and model settings, and cannot keep running
after their host closes. Reinvoke
CTO or Checklist in the same project to resume from its ledger or checklist.

[Manual installation, updates, and removal →](docs/install.md)

## Bringing Your Existing Skills Across

Catchup and Ship have portable successors here. **Repro is now Debug**, installed
and invoked as `debug`; this collection does not register a `repro` alias.
Design Director includes its original validator, references, source lineage,
and MIT license, with installation adapted to this collection.

Repo Audit includes [source credits](skills/repo-audit/SKILL.md) and the
[upstream MIT notice](skills/repo-audit/LICENSE).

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

A 12-session pilot didn't establish a benefit from shortening Debug's
instructions, so we kept them. [Debug pilot results](docs/evidence/agent-capabilities/outcomes/decision.md)

These are bounded checks. Simulated provider cases and synthetic contract
fixtures do not prove production behavior or design quality for every project.
The records keep those limits explicit:

- [Original collection installation and discovery report](docs/skills-collection.md)
- [Delegate validation history](docs/validation-status.md)
- [Catchup and Debug exercises](docs/catchup-debug.md)
- [Ship release exercise](docs/ship-skill.md)
- [Design Director import and contract checks](docs/design-director-import.md)
- [Checklist validator and behavior exercises](docs/checklist-skill.md)
- [Repo Audit pilot findings](docs/evidence/repo-audit-pilot/RESULTS.md)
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
evaluation history remain maintainer tooling, separate from the sixteen consumer
skills above.

Repository checks: `npm test`, `npm run typecheck`, `npm run build`, and
`node scripts/verify/skills.mjs`.

[Maintainer activation and measurement notes](docs/delegate-install.md)

</details>
