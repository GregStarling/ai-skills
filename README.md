# AI Skills

## Build from a conversation

With CTO installed in **Codex or Claude Code**, you can start with
**“This is what I want to build…”** and describe your idea. CTO reads your project, asks
you about decisions it can’t settle from context, and starts building as soon
as it has what it needs. Where they are installed and fit the task, CTO also uses
Checklist, Design Director and Ship.

> **You:** This is what I want to build: a local tool that reads `orders.csv`
> and lists the orders I still need to ship.
>
> **CTO:** Your CSV has both paid and partially paid orders waiting to ship.
> Should the list include partially paid orders?
>
> **You:** Only include fully paid orders.

CTO uses your answer to build the tool in the same chat. Before calling it done,
it has a fresh agent use the tool as its first real user would, on sample orders,
and check that only fully paid orders waiting to ship appear in the list.

[Install CTO](#install-one-skill-or-the-whole-collection)

## The skill collection

Each of the fifteen skills can be installed on its own.

| Skill | What you hand off | What you get back |
| --- | --- | --- |
| [**1000x**](skills/1000x/) | “What would make this project really special?” | One bold idea tested on a temporary copy of your project, answered on one screen. Say `go` to build the first slice. |
| [**Catchup**](skills/catchup/) | “Sync me and tell me what is still open.” | A safe sync, then at most six lines on what is still open across every branch, worktree and stash. |
| [**Checklist**](skills/checklist/) | “Prove this is actually done.” | What finished means on one screen first, then the build, every check repeated, and a fresh reviewer who tries to break the result. |
| [**CTO**](skills/cto/) | “This is what I want to build…” or “Take this plan through completion.” | A working result that a fresh agent has tried as its first user, what people still can’t do, and what you need to do. |
| [**Design Director**](skills/design-director/) | “Make this page feel modern.” | Your current screen beside two or three rendered options, one recommendation, and one real screen to try before the look spreads. |
| [**Debug**](skills/debug/) | “Find the cause and prove the fix.” | A reproduction, a fix for the cause (or for the whole kind when it keeps coming back), and proof from undoing it. |
| [**Focus**](skills/focus/) | “Complete this request and stop.” | The requested result with its required checks, and up to three side findings as proposals you can start. |
| [**Orchestrator**](skills/orchestrator/SKILL.md) | “Coordinate this multi-step build with a Spymaster review.” | A confirmed model roster, dependency plan, live-steered worker diffs, a 4-point anti-cheat gate before merge, and a hard stop after three attempts at any work item. |
| [**Prompt Improve**](skills/prompt-improve/) | “Help me tighten this prompt.” | A copy-ready prompt in your own voice, or a brief for a fresh session when you give no draft. Reply `run` to execute it. |
| [**Readback**](skills/readback/) | “Tell me what you think I’m asking for.” | What your first user will do and see on day one, one sample result and what the agent guessed. |
| [**Ship**](skills/ship/) | “Get these changes released.” | A release watched to its destination, ending in three lines: whether it is live, what you need to do, and what is not proven. |
| [**Verify**](skills/verify/) | “Check that retry zero makes one attempt.” | What the flow really did from its real entry point, including changes nobody asked for. |
| [**Spec**](skills/spec/) | “Turn our decisions into a spec for CTO.” | A draft in chat built around what people need to do, with up to three questions and one line that starts the build. Give it a spec to get its problems back, worst first. |
| [**Repo Audit**](skills/repo-audit/) | “Audit this repo. What could go wrong and still pass CI?” | Bugs proven by running a disposable copy, promises no test protects, and suspicions. Reply `fix all` to have them repaired with tests. |
| [**Skill Audit**](skills/skill-audit/) | “Do my skills load, and what went wrong when I used them?” | Which of your skills an app did not load, up to three problems seen in recent runs, and one fix. On request, a review of one skill or the whole collection. |

With Node.js 22.20+ LTS or a newer LTS and npm, run this from your project root
to install all fifteen skills for Codex and Claude Code. This also adds Verify’s
instruction to your personal `CLAUDE.md` if missing. See [paths and the exact instruction](docs/install.md#install-from-your-project).

```sh
npx --yes --package=https://github.com/GregStarling/ai-skills/archive/main.tar.gz install-ai-skills
```

## 1000x

Open a project and invoke `$1000x` in Codex or `/1000x` in Claude Code. You can
narrow it, for example `$1000x focus on onboarding`. The agent does the main job
on the running product in a temporary copy, tests up to three ideas there and
answers on one screen. It recommends only an idea that survived its test. If none
did, it says there is nothing to build yet. Your project is not edited in this mode.

| Intent | Codex | Claude Code |
| --- | --- | --- |
| Test one bold idea | `$1000x` | `/1000x` |
| Build the recommended idea | `go` or `$1000x run` | `go` or `/1000x run` |
| Get a prompt to paste elsewhere | `$1000x write me a prompt` | `/1000x write me a prompt` |
| Continue an older saved campaign | `$1000x resume` | `/1000x resume` |

Publishing, deploying, spending and deleting user data still need your approval.

[Explore 1000x →](skills/1000x/) · [Saved campaigns](docs/install.md#1000x-records)

## Changing how an app stores settings

Suppose you're changing the format of an app's settings file. People who chose
dark mode should keep that preference after upgrading.

- **Spec** records the agreement in chat as a job, with how it will be proved.
  Someone who upgrades with dark mode selected should see a dark screen on first
  launch. The draft lists cross-device sync as an open question.
- **Verify** opens the upgraded app with a settings file from the old version and
  checks that the screen is dark. Switch to light mode in Settings, save, quit, and
  reopen the app. Check that the screen is light and that Settings still shows light
  mode.
- **Ship** replays made-up old data before publishing. It saves
  `{"theme":"dark"}` with the version people have now, reads it with the new one,
  then tries the reverse. A reader that silently falls back to light mode shows up
  as a change, and the release waits for your decision.

## Catchup: Pick Up Where the Work Actually Stands.

Catchup fetches and fast-forwards your current branch, then lists what is still
open across every branch, worktree and stash. If your edits, commits, a submodule
folder or a second worktree on the same branch are in the way, it moves nothing and
says why. It never stashes, rebases, switches branch or discards work, and it removes
nothing until you approve the exact commands.

`/catchup look` makes no fetch and changes nothing. Neither form resumes the build.

```text
/catchup
```

[Explore Catchup →](skills/catchup/)

## Checklist: Make Done Something You Can Prove.

Checklist shows you what finished will mean before work starts: who can do what,
one line per item with a check that could fail, what you put off, and what only you
can do. It then builds in the same turn, repeats every check, and gives a fresh
reviewer your request and the change, but not the checklist, to choose how to break
it. It can also audit existing work or stop at the list.

Lists are saved in `.checklists/<task-id>.md`, with earlier versions in
`<task-id>.md.history/`. Keep both together. A small script shows any item dropped
or reworded since the first version. It runs no checks and never says the work is
finished. Only you can drop an item.

```text
/checklist Add CSV export to the reports page.
```

[Explore Checklist →](skills/checklist/)

## How CTO handles longer builds

CTO can take an existing plan, PRD, or issue set. Before the first edit it sends one
message: the first real user's day one, the decisions that are yours with a
recommendation for each, and what only you can do. Work that doesn't depend on your
answers starts right away.

Milestones are reported and the build continues, unless you limited the request to
one. CTO shows rendered options before building a new look. The second failure of
the same kind gets one fix for the whole kind, and after three failed attempts at
one problem CTO stops and tells you.

On longer work, Checklist holds the acceptance items if installed. CTO keeps
decisions, failed attempts and a short resume note in the project's plan or notes
file, the note under a `Resume here` heading that Catchup can find. It can still
resume from an older `.cto/ledger.md`. An independent review you required stays open
until it happens.

Before saying done, CTO has a fresh agent use the result as the first real user,
starting from empty. Release happens only when authorized.

[Explore CTO →](skills/cto/)

## Design Director: See It Before You Choose It.

Ask for a new look and you get today's screen beside two or three rendered options,
with one recommendation and one question. The agent waits for your answer, builds one
real screen, and lets you try it before the look spreads. Say “you decide” and it
chooses, and labels the choice as its own.

Small refinements are simply made, with before and after pictures. A look you
supplied or already approved goes straight to one real screen. Questions get a plain
answer from the real screen. Every option must stay accessible, honest and
recoverable. A pick approves the look, not publishing.

A structured `design_resolution.v1` record is available if a host or tool asks for
one. Its validator checks format only, not whether anyone saw or approved the design.

```text
Use Design Director to make the billing page feel modern.
```

[Explore Design Director →](skills/design-director/)

## Debug: Make the Bug Show Its Work.

A plausible explanation can send an agent straight into editing. Debug first runs a
check that fails for the reported reason, then traces the cause and fixes it,
including in other callers that share it. It proves each fix by undoing it and
watching the check fail. Unrelated improvements stay out.

When the same kind of failure returns, Debug makes one change for the whole kind
instead of patching another variant. After three failed attempts at one problem, it
stops and says so.

**One lucky passing run does not close an intermittent bug.** If the failure can't be
reproduced, you get what was tried and the evidence still needed. If a check or
replay could touch real or shared data, send a message or charge money, Debug works
on an isolated copy or asks first.

The report opens with `Fixed: yes / no / already fixed / diagnosis only`.
Diagnosis-only requests change no project files, and Debug itself does not authorize
publishing.

```text
Debug this failure: --retries 0 still performs retries. Reproduce the bug,
fix its cause, and verify the CLI and any callers sharing the same logic.
```

[Explore Debug →](skills/debug/)

## Focus: Complete the Request. Then Stop.

A small request can send an agent into adjacent bugs, refactors and questions. Focus
treats your request as the scope, runs the required checks and stops. It adds
something you did not ask for only when the result would otherwise be wrong, unsafe
or unusable, and says so in one line.

Other problems it notices are left alone and handed to you as up to three proposals,
each with the file, what was seen, a check and what done looks like. Start one from
its card where the host supports that, or reply “do 1”. A plan request still produces
only a plan.

```text
Use Focus to add CSV export to the reports page. Follow existing conventions,
verify the export, and stop when the requested result is complete.
```

[Explore Focus →](skills/focus/)

## Prompt Improve

Ask explicitly to improve a draft you want to run later, or type the command with no
draft after a discussion to get a brief for a fresh session. Prompt Improve keeps your
voice, limits and scope, carries forward what you decided, and reads the relevant part
of a project when it needs to. Where your plain words describe something with an
established name, the rewrite uses that name. If the draft says how to work but not
what you want, you get one question: “What should this produce?”

Start with `hilltop` (for example `/prompt-improve hilltop <draft>`) for the most
ambitious prompt your goal and limits allow. It questions assumptions and looks for
the practical limit without widening scope, spending or risk, and removals come back
as proposals. A draft that already works comes back unchanged. Copy the prompt, ask
for an edit, or reply `run` in the same chat to execute the latest version.

To use it across projects, install `prompt-improve` with `--global` or follow the [manual steps](docs/install.md#manual-install).
Replace `<draft>` with your text in the agent's input.

| Agent | Default user-level install path | Invocation |
| --- | --- | --- |
| Codex | `~/.agents/skills/prompt-improve/SKILL.md` | `$prompt-improve <draft>` |
| Claude Code | `~/.claude/skills/prompt-improve/SKILL.md` | `/prompt-improve <draft>` |

[Explore Prompt Improve →](skills/prompt-improve/)

## Readback

“Let editors preview the newsletter” could mean opening a preview in the
editor or sending a test email. Ask for a readback before the agent starts.

```text
$readback
```

Readback walks through what the first real user does and sees on day one, including
starting from empty and any step that has no screen. It shows one sample result, lists
the guesses that would change it and asks at most one question. Correct any line or say
“go” to start. Until then nothing is changed. CTO opens a build with a similar walk
and keeps going on work that needs no decision from you.

[Explore Readback →](skills/readback/)

## Ship: Close the Gap Between Done and Live.

Completed code still needs a release. Ship reviews the intended changes, scans them for
secrets and leftovers, runs the project's required checks, and follows the repository's
branch, pull-request and publication rules. Unrelated work and existing commit history
stay protected, and required human approvals remain release gates.

A read-only watcher starts before publishing. It follows the branch, GitHub CI and the
destination, and runs a check of the change where users get it. It says `Live: yes` only
after seeing all of that. Anything missing, failed or unreadable gives `no` or `not yet`,
with the reason. [Its limits](skills/ship/README.md#what-the-scripts-do) list the
exceptions. On a host other than GitHub it cannot read CI, so it says `not yet` at best
unless the agent states how it knows the project has no CI. That statement is listed
under `Not proven`. After three failed attempts at one problem, Ship stops and says so.
When a release changes how saved data is stored, Ship also replays made-up old data
through the new version.

```text
Ship the current changes. Follow this repository's release process, chase
required checks, and verify the published result.
```

If Claude Code answers `/ship` with its own command, see
[the fix](skills/ship/README.md#if-claude-code-does-not-load-it).

[Explore Ship →](skills/ship/)

## Skill Audit: Find Out Whether Your Skills Load.

A well-written skill can still never reach the agent. An app update can add a built-in
command with the same name and quietly drop yours. Claude Code did this to custom
`/ship` skills.

```text
/skill-audit
```

You get one screen: which of your skills an app did not load, what went wrong in recent
runs, and the one fix worth making. It reads Claude Code session records already on your
computer and changes nothing without your yes. When there is no usable record it says it
cannot tell. Codex records, synced skills and plugin skills are not checked.

To review how skills are written, and whether they compete for the same requests:

```text
/skill-audit .claude/skills/release-notes
/skill-audit collection
```

Use `/skill-audit retro <run>` to diagnose one run and `/skill-audit outcomes <plan>` to
compare finished tasks with and without a change. It runs only when you type it. On Codex
use `$skill-audit`.

[Explore Skill Audit →](skills/skill-audit/)

## Choose the Job. Combine the Skills When It Helps.

You do not need all fifteen for every task. Catchup can sync and brief you without
starting a build. Checklist can audit finished work without changing it. Debug can resolve
a defect without releasing it. Ship can publish completed work without requiring
a CTO plan.

For a larger project, their responsibilities fit together:

| Responsibility | Skill |
| --- | --- |
| Test one bold idea for what a project could become | 1000x |
| Sync and see what is still open before resuming | Catchup |
| Define what complete means and hold the acceptance items | Checklist |
| Build the whole request, integrate it and try it as its first user | CTO |
| Choose how a screen should look or work from rendered options | Design Director |
| Investigate failures and prove scoped corrections | Debug |
| Keep execution within the request and stop when it is complete | Focus |
| Coordinate multi-model builders with live diff steering and an adversarial gate | Orchestrator |
| Rewrite a draft prompt before running it | Prompt Improve |
| Check the agent’s understanding before work starts | Readback |
| Draft a conversation's settled requirements for implementation | Spec |
| Find the problems in a spec before building it | Spec |
| Run one flow through its real entry point and list everything it changed | Verify |
| Replay old data, then execute and watch the authorized release | Ship |
| Find consequential bugs and regressions the codebase’s checks could miss | Repo Audit |
| Check that your skills load and see what went wrong in use | Skill Audit |

Installing the collection makes these workflows available; it does not start
all of them or authorize every action. Each skill also works alone. When CTO leads,
it owns the plan and the first-use pass, and Checklist holds the acceptance items if
installed. A failing import can bring in Debug. A straightforward build can keep its
criteria and checks in the conversation.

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

# All fifteen in this project
npx --yes --package=https://github.com/GregStarling/ai-skills/archive/main.tar.gz install-ai-skills

# All fifteen for your Codex and Claude Code sessions across projects
npx --yes --package=https://github.com/GregStarling/ai-skills/archive/main.tar.gz install-ai-skills --global
```

| Skill | Install name | Codex | Claude Code |
| --- | --- | --- | --- |
| 1000x | `1000x` | `$1000x` | `/1000x` |
| Catchup | `catchup` | `$catchup` | `/catchup` |
| Checklist | `checklist` | `$checklist` | `/checklist` |
| CTO | `cto` | `$cto` | `/cto` |
| Design Director | `design-director` | `$design-director` | `/design-director` |
| Debug | `debug` | `$debug` | `/debug` |
| Focus | `focus` | `$focus` | `/focus` |
| Orchestrator | `orchestrator` | `$orchestrator` | `/orchestrator` |
| Prompt Improve | `prompt-improve` | `$prompt-improve` | `/prompt-improve` |
| Readback | `readback` | `$readback` | `/readback` |
| Ship | `ship` | `$ship` | `/ship` |
| Verify | `verify` | `$verify` | `/verify` |
| Spec | `spec` | `$spec` | `/spec` |
| Repo Audit | `repo-audit` | `$repo-audit` | `/repo-audit` |
| Skill Audit | `skill-audit` | `$skill-audit` | `/skill-audit` |

The installer copies skills for Codex and Claude Code by default. Add `--agent codex` or
`--agent claude-code` for a single host, and `--global` for availability across projects.
The project copies live in `.agents/skills/<name>` and `.claude/skills/<name>`.
Installing Verify for Claude Code also adds its invocation instruction to your personal
`~/.claude/CLAUDE.md` if missing. `CLAUDE_CONFIG_DIR` overrides the personal Claude directory.
To update, rerun the same command: earlier installs are overwritten with the new version,
including any local edits, and identical copies are left in place. [Update details](docs/install.md#update-or-remove).

Node.js runs the installer, the 1000x campaign record helper, Catchup's sync and
loose-ends script, Checklist's list comparison, Design Director's optional validator,
Orchestrator's attempt counter, Ship's release scan, old-data replay and release watcher,
Skill Audit's load check, lint, inventory and trigger tests, and Verify's change list.
CTO, Debug, Focus, Prompt Improve, Readback, Repo Audit and Spec are instructions only.
Consumer skills need no repository build or separate service. They use the tools and
authorized access available in your existing agent session.

Start a fresh session and invoke a skill using the table above. Most skills
can also activate for matching requests. Skill Audit requires explicit invocation.
Skills preserve your permissions and model settings, and cannot keep running
after their host closes. Reinvoke CTO or Checklist in the same project to resume
from its notes or checklist.

[Manual installation, updates, and removal →](docs/install.md)

## Retired: Delegate, refresh-models and Impact

The installer removes old copies of these three skills in the selected hosts and scope,
even when installing one skill. It removes only exact, unedited copies of versions this
collection published. Your own skill with one of these names, or a copy you edited, is
kept with a warning. Impact's old-data check now lives in Ship.
[Review old instructions and hooks](docs/install.md#update-or-remove).

## Bringing Your Existing Skills Across

Catchup and Ship have portable successors here. **Repro is now Debug**, installed
and invoked as `debug`; this collection does not register a `repro` alias.
Design Director keeps its references, source lineage and MIT license. Its
instructions have been rewritten since the import, and its validator is now optional.

Repo Audit includes [source credits](skills/repo-audit/SKILL.md) and the
[upstream MIT notice](skills/repo-audit/LICENSE).

If you already use a copy from `claude-commands` or `design-director`, follow the
[migration instructions](docs/install.md#migrating-from-claude-commands). Preserve
local customizations before replacing a complete skill folder and confirm which
copy the host loads. Installing from this collection does not uninstall an old
plugin or retire either original repository.

## Inspect the Evidence Behind the Promise

Validation includes clean installations for both hosts, packaging and reference
checks, and the repository's regression suite, which covers the bundled scripts.

Every skill except Orchestrator was rewritten on December 21, 2026. No live agent
session has been recorded with the new instructions yet. Behavioral exercises recorded
before then cover earlier versions. They include a CTO build, read-only Catchup
briefings, a failing-to-passing Debug repair, an isolated Ship release, and Checklist
build and audit runs.

An earlier 12-session pilot did not settle whether shorter Debug instructions work
better. Debug has since been cut by about half; the shorter version has not been compared
in live sessions. [Debug pilot results](docs/evidence/agent-capabilities/outcomes/decision.md)

These are bounded checks. Historical exercises describe the versions tested.
The records keep those limits explicit:

- [Collection installation and discovery checks](docs/skills-collection.md)
- [Skill inventory and folder digests](docs/validation-status.md)
- [Catchup design and limits, and earlier Catchup and Debug exercises](docs/catchup-debug.md)
- [Ship design, script limits and earlier release exercise](docs/ship-skill.md)
- [Design Director import and later changes](docs/design-director-import.md)
- [Checklist design, script limits and tests](docs/checklist-skill.md)
- [Readback cases and live-run notes](docs/readback-evals.md)
- [Repo Audit pilot findings, earlier version](docs/evidence/repo-audit-pilot/RESULTS.md)
- [Skill Audit design and exercises](docs/skill-audit-skill.md)

<details>
<summary><strong>For Skill Authors and Maintainers</strong></summary>

Add `skills/<name>/SKILL.md` with `name` and `description` frontmatter and only
the resources it needs. Include a short README if the skill needs an overview
beyond the catalog. Keep consumer references inside the skill folder and
installation paths out of portable behavior. Add the skill to the
catalog, install table, [install guide](docs/install.md) and
[validation index](docs/validation-status.md). Keep the library checkout inert.
Use disposable installations to exercise the skills.

After `npm ci`, run `npm test`, `npm run typecheck`, `npm run build` and
`node scripts/verify/skills.mjs`. The build compiles the TypeScript tests.
The verifier checks isolated copies and runs Skill Audit's lint.

</details>
