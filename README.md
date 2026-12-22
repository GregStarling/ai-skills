# AI Skills

**Fifteen skills that make Claude Code and Codex show you the work is done, not
just say so.**

Coding agents often stop at "tests pass." These skills push past that. They use the
result the way a person would, try to break it, watch the release go live, and tell
you what they couldn't prove. A release with Ship, for example, might end like this:

```text
Live: yes - order export failed on the old version and works on the live site
You need to do: nothing
Not proven: exports over 10,000 rows
```

A skill is a folder of instructions for your agent. Your agent can start one when your
request fits, or you can type its name. Each works alone, so install one or all of them.

## Quick start

You need Git and [Node.js](https://nodejs.org) 22.20 or a newer LTS release. From your
project folder, install CTO, the skill that builds things. This adds a `cto` folder to
`.claude/skills` and `.agents/skills`, replacing any already there:

```sh
npx --yes --allow-git=root github:GregStarling/ai-skills cto
```

Start a new Claude Code or Codex session there and describe what you want built, for
example:

| Claude Code | Codex |
| --- | --- |
| `/cto Build a tool that lists the unshipped orders in orders.csv` | `$cto Build a tool that lists the unshipped orders in orders.csv` |

CTO reads your project and asks about decisions only you can make, such as whether
partially paid orders count. It then builds the tool and has a fresh agent try it as
its first user before calling it done.

Want more of them? See [Install](#install).

## Which one do I need?

- **You know what you want built:** CTO. It asks about anything unclear.
- **You've talked an idea through:** Spec writes it down. Readback shows you what the
  agent thinks you mean.
- **You're coming back to a project:** Catchup.
- **Something is broken, or a test is flaky:** Debug.
- **Nothing is broken, but you're worried:** Repo Audit.
- **The agent says it's done:** Verify checks one flow. Checklist checks the whole job.
- **You're ready to release:** Ship.

## The skill collection

| Skill | What you hand off | What you get back |
| --- | --- | --- |
| [**1000x**](skills/1000x/) | "What would make this project really special?" | One bold idea, already tried on a temporary copy of your project. Say `go` to build a first version. |
| [**Spec**](skills/spec/) | "Turn our discussion into a spec." | A draft built around what people need to do. Or give it a spec and get the problems back, worst first. |
| [**Readback**](skills/readback/) | "Tell me what you think I'm asking for." In Codex, type `$readback`. | What your first user will do and see, one sample result, and what the agent guessed. |
| [**Prompt Improve**](skills/prompt-improve/) | "Tighten this prompt." | The same request in your voice, ready to send. With no draft, a brief for a fresh session. |
| [**CTO**](skills/cto/) | "Build the whole thing." | A working result that a fresh agent has tried as its first user, and what people still can't do. |
| [**Design Director**](skills/design-director/) | "Make this page feel modern." | Your current screen beside two or three rendered options. You pick before the new look spreads. |
| [**Orchestrator**](skills/orchestrator/SKILL.md) | "Split this build across several models." | Work from several agents, each change checked by a reviewer that didn't write it. |
| [**Focus**](skills/focus/) | "Do only what I asked." | The requested change and its checks. Other problems come back as proposals, not surprise edits. |
| [**Catchup**](skills/catchup/) | "Sync me and show me what's still open." | Your branch brought up to date with your edits kept, then at most six lines on what's still open across branches, worktrees and stashes. |
| [**Debug**](skills/debug/) | "Fix this bug and prove it." | A reproduction, a fix for the cause, and proof that the check fails again without the fix. |
| [**Verify**](skills/verify/) | "Run checkout and show me the order was saved." | What the flow really did, including changes nobody asked for. |
| [**Checklist**](skills/checklist/) | "Prove this is finished." | What "finished" means, every check run again, and a reviewer who tries to break the result. Give it a new task and it does the work too. |
| [**Repo Audit**](skills/repo-audit/) | "What could go wrong while the tests stay green?" | Bugs proven in a throwaway copy, and behavior no test covers. Say `fix all` to repair them. |
| [**Ship**](skills/ship/) | "Release this." | A release watched until it's live, or a plain reason why it isn't. [Check that `/ship` loads](#what-some-skills-need). |
| [**Skill Audit**](skills/skill-audit/) | `/skill-audit` | Which skills Claude Code didn't load, what went wrong when you used them, and the fix to make first. |

Each link explains what the skill does, how to use it, and its limits.

## How they behave

- **They say what isn't proven.** Most of them, including CTO, Checklist, Debug, Ship
  and Verify, end with what you need to do and what they couldn't confirm.
- **They stop instead of looping.** The skills that build, fix or release stop after
  three failed attempts at the same problem and tell you.
- **They leave big decisions to you.** Installing a skill doesn't authorize it to
  publish, spend money or delete your data. Asking Ship to release does authorize the
  commit, push and publishing that release needs.
- **They work together, but don't need to.** CTO can use Checklist, Design Director
  and Ship if they're installed.

These are instructions, and an agent can still get them wrong. Read what it reports,
especially the `Not proven` line. Some, such as CTO, Checklist and Orchestrator, start
extra agents, which uses more of your plan or API budget.

## Install

**What the installer changes:**

- **It adds skill folders** to `.claude/skills` for Claude Code and `.agents/skills` for
  Codex, in your project or, with `--global`, your home folder.
- **It replaces any skill folder with the same name**, including one you wrote or
  edited. Back yours up first.
- **Verify adds one line to your personal `~/.claude/CLAUDE.md`** when installed for
  Claude Code, even in a single project. To avoid that, name the skills you want and
  leave out `verify`. The line is:

  > When I ask you to check how existing software behaves, invoke the installed `verify` skill with the Skill tool before running the check.

- **It removes unedited copies of three retired skills** from this collection:
  `delegate`, `refresh-models` and `impact`.

Pick one of these and run it from your project folder.

All fifteen, in this project:

```sh
npx --yes --allow-git=root github:GregStarling/ai-skills
```

All fifteen, in every project:

```sh
npx --yes --allow-git=root github:GregStarling/ai-skills --global
```

Only the ones you name:

```sh
npx --yes --allow-git=root github:GregStarling/ai-skills catchup debug ship
```

Each installs for both agents. Add `--agent claude-code` or `--agent codex` for just
one. Start a new session afterwards so your agent picks them up.

- **To update,** run the same command again. If you installed with an older command that
  contains `main.tar.gz`, switch to this one. npm can keep reusing the old download.
- **To pin a version,** add a commit ID: `github:GregStarling/ai-skills#e8c4449`.
- **To remove a skill,** delete its folder from both places above. If you remove Verify
  from Claude Code everywhere, delete its line from `~/.claude/CLAUDE.md` too.

The [install guide](docs/install.md) covers manual installs, moving from older
versions and other details.

### What some skills need

- **Ship:** some Claude Code versions have their own `/ship` that replaces this one.
  [Here's the fix](skills/ship/README.md#if-claude-code-does-not-load-it). Ship and
  Catchup read pull requests and CI from GitHub only, through the
  [GitHub CLI](https://cli.github.com), signed in. On other hosts, Ship usually can't
  confirm that a release is live.
- **Orchestrator** is led by the app you start it in. That model plans and splits the
  work, and another company's model builds it: GPT when Claude leads, Claude when GPT or
  Gemini leads. It needs access to those models, through the app or their signed-in
  command-line tools. It shows you the list and waits for your `go`, unless your request
  already says `go` or picks a model. The default fallback is an uncensored model, which takes over when the main worker refuses
  a task on policy grounds. You can swap any of them.
- **Skill Audit** runs only when you type its name, and checks loading in Claude Code only.
- **Verify** uses your project's Playwright for its automatic page check. Without it, your
  agent uses its own browser tool.
- **Catchup** needs Git 2.40 or newer to tell which branches have landed.

Several skills run small Node.js scripts, so keep Node.js installed.

<details>
<summary>Install names and commands for every skill</summary>

| Skill | Install name | Codex | Claude Code |
| --- | --- | --- | --- |
| 1000x | `1000x` | `$1000x` | `/1000x` |
| Spec | `spec` | `$spec` | `/spec` |
| Readback | `readback` | `$readback` | `/readback` |
| Prompt Improve | `prompt-improve` | `$prompt-improve` | `/prompt-improve` |
| CTO | `cto` | `$cto` | `/cto` |
| Design Director | `design-director` | `$design-director` | `/design-director` |
| Orchestrator | `orchestrator` | `$orchestrator` | `/orchestrator` |
| Focus | `focus` | `$focus` | `/focus` |
| Catchup | `catchup` | `$catchup` | `/catchup` |
| Debug | `debug` | `$debug` | `/debug` |
| Verify | `verify` | `$verify` | `/verify` |
| Checklist | `checklist` | `$checklist` | `/checklist` |
| Repo Audit | `repo-audit` | `$repo-audit` | `/repo-audit` |
| Ship | `ship` | `$ship` | `/ship` |
| Skill Audit | `skill-audit` | `$skill-audit` | `/skill-audit` |

</details>

## Working on the skills

The source is in [`skills/`](skills/). The
[collection checks](docs/skills-collection.md) explain how to test a change.

Repo Audit is adapted from Dietrich Gebert's Ponytail Audit. Its folder and Design
Director's each include an MIT license.
