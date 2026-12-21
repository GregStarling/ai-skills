# Install skills

1000x, Catchup, Checklist, CTO, Design Director, Debug, Focus, Orchestrator, Prompt Improve,
Readback, Repo Audit, Ship, Skill Audit, Verify, Spec, and Impact are independent skills. Install any combination. Copy the complete
folder, including references, metadata and any scripts. None needs a build or a separate service.
Node.js runs the bundled scripts of 1000x, Catchup, Checklist, CTO, Design Director, Orchestrator, Ship
and Skill Audit. Debug, Focus, Prompt Improve, Readback, Repo Audit, Verify, Spec, and Impact are instructions only. Ship uses
the project's existing release tools. Skill Audit's trigger tests need the `claude` CLI.

## Install from your project

With Node.js 22.20+ LTS or a newer LTS release and npm, run the following command from your project.
It copies all sixteen consumer skills for Codex and Claude Code from the downloaded
package. Run it outside this library checkout. The initial download needs network
access or a populated npm cache. The copy step uses no separate repository fetch.
The full collection includes Verify, which also updates your personal Claude instructions.

```sh
npx --yes --package=https://github.com/GregStarling/ai-skills/archive/main.tar.gz install-ai-skills
```

Pass skill names to install a subset. To make Repo Audit available in every project for both Codex and Claude Code, run

```sh
npx --yes --package=https://github.com/GregStarling/ai-skills/archive/main.tar.gz install-ai-skills --global repo-audit
```

Start a fresh session and ask “Audit this repo for bugs our checks could miss,” or invoke
`$repo-audit` in Codex or `/repo-audit` in Claude Code. The skill returns its findings for review.
Its folder includes the [MIT notice](../skills/repo-audit/LICENSE) from Dietrich Gebert’s Ponytail Audit.

For a personal install of just Verify for Claude Code, run

```sh
npx --yes --package=https://github.com/GregStarling/ai-skills/archive/main.tar.gz install-ai-skills --global --agent claude-code verify
```

Whenever the installer installs Verify for Claude Code, it adds the following line to
your personal `~/.claude/CLAUDE.md` if missing, even for a project install. It creates
the file if needed and honors `CLAUDE_CONFIG_DIR` when set.

> When I ask you to check how existing software behaves, invoke the installed `verify` skill with the Skill tool before running the check.

Use `--agent codex` for Codex alone. Repeat `--agent` for multiple hosts. Omit it
for both. Use `--global` (or `-g`) to install for your user and `--help` (or `-h`)
to list supported names and options. Without `--global`, the current directory is
the project root. Missing host directories are created.

| Host | Project folder | Personal folder |
| --- | --- | --- |
| Codex | `.agents/skills/<name>` | `~/.agents/skills/<name>` |
| Claude Code | `.claude/skills/<name>` | `~/.claude/skills/<name>` |

`CLAUDE_CONFIG_DIR` replaces the personal `~/.claude` directory for both skills
and `CLAUDE.md`. `CODEX_HOME` does not move the personal `.agents` folder.
The installer leaves identical copies alone and stops on conflicts. See
[updates and removal](#update-or-remove) before replacing a folder.

For a file-only install, follow the manual steps below or use the separate
[Skills CLI](https://github.com/vercel-labs/skills). For example,
`npx skills add GregStarling/ai-skills --skill cto --agent codex claude-code --copy`
installs CTO. Only `install-ai-skills` adds the personal Verify instruction.

## Manual install

Use a POSIX shell with Git. Clone once:

```sh
git clone https://github.com/GregStarling/ai-skills.git
cd ai-skills
```

For a fresh personal CTO install in Codex:

```sh
mkdir -p ~/.agents/skills
test ! -e ~/.agents/skills/cto && test ! -L ~/.agents/skills/cto && cp -R skills/cto ~/.agents/skills/cto
```

For a fresh personal CTO install in Claude Code:

```sh
claude_skills="${CLAUDE_CONFIG_DIR:-$HOME/.claude}/skills"
mkdir -p "$claude_skills"
test ! -e "$claude_skills/cto" && test ! -L "$claude_skills/cto" && cp -R skills/cto "$claude_skills/cto"
```

Replace each `cto` with `1000x`, `catchup`, `checklist`, `design-director`, `debug`,
`focus`, `orchestrator`, `prompt-improve`, `readback`, `repo-audit`, `ship`, `skill-audit`, `verify`, `spec`, or `impact` to install that skill.
The guards refuse an existing file, folder or symlink; use the update
procedure below instead of nesting a new copy inside an old installation.

For project scope, use `<your-project>/.agents/skills/<name>` for Codex or
`<your-project>/.claude/skills/<name>` for Claude Code. Do not install into this
library checkout: its `skills/` source stays inert.

## Invoke and check discovery

Check that each printed folder contains `SKILL.md` directly inside it, alongside
the bundled resources. Start a fresh session from the project. Use `$1000x`, `$catchup`, `$checklist`, `$cto`, `$design-director`,
`$debug`, `$focus`, `$orchestrator`, `$prompt-improve`, `$readback`, `$repo-audit`, `$ship`, `$skill-audit`, `$spec`, `$impact`, or `$verify` in Codex.
Use the corresponding `/name` invocation in Claude Code.
For Prompt Improve, follow the name with your draft or explicitly ask to improve it.
Put `hilltop` before the draft to ask for the most ambitious prompt your goal and constraints allow.
Reply `run` to the finished prompt's invitation to execute it in the same chat.
Skill Audit runs only when invoked by name. Install `skill-audit` to use its `retro` and `outcomes` modes (for example, `$skill-audit retro` or `/skill-audit outcomes`).
If you set `CLAUDE_CONFIG_DIR`, give Skill Audit the full path of that directory’s
`skills` folder explicitly. Its default inventory checks `~/.claude/skills`.
Codex also exposes skills through its skill selector. Keep Claude
project settings enabled for project-scope discovery. A personal Claude skill
with the same name takes precedence over a project copy; update or remove the
personal copy when switching versions ([host precedence rules](https://code.claude.com/docs/en/skills#resolve-skills-that-share-a-name)).

The shared SKILL.md is authoritative for either host; optional metadata does not
create a separate behavioral implementation. See the [skill catalog](../README.md)
for each skill's triggers and how the skills work together.

## Orchestrator records

Orchestrator’s bundled Node.js helper counts attempts per work item under
`~/.local/state/ai-skills/orchestrator/`, outside the checkout. Linked worktrees
share the count. You can delete the folder once no orchestration is running.

## 1000x records

Use `$1000x` in Codex or `/1000x` in Claude Code from the project root. Review
the prompt before adding `run` to start. In a fresh session add `resume` to
continue the last started campaign, even after drafting another prompt.

The bundled Node.js helper keeps the prompt and scoreboard under
`~/.local/state/ai-skills/1000x/` outside the checkout. Both hosts and linked
Git worktrees share the record for a given Git common directory. Separate
clones and non-Git project directories have separate records. Moving a project
can change its key. Keep the record if you need to recover work on another
machine. Uninstalling the skill leaves that history in place.

To locate the current project's records without starting a campaign, run
`node ~/.agents/skills/1000x/scripts/campaign.mjs status` from the project root
for a global Codex install. Use the equivalent Claude Code skill path if needed.

## Migrating from claude-commands

This collection includes portable successors to `catchup`, `repro`, and `ship`.
Install `catchup`, **`debug`** (the new name for Repro), and/or `ship`. Start a
fresh session and confirm the loaded instruction source before use. There is no
`repro` alias in this collection.

See the [Ship migration notes](../skills/ship/README.md#moving-from-claude-commands)
for old plugin and manually copied command installations. You can keep the old
plugin for its remaining commands; installing these skills does not uninstall
it or retire the old repository. Back up any manual command copies outside the
host's discovery folders when replacing them.

## Migrating Design Director

Install `design-director` from this collection. The complete folder includes its
validator, reference guidance, source ledger, and MIT license. The original
repository's custom installer is not required. Preserve any local modifications
in a backup outside discovery folders before replacing an old installation.
See the [skill overview](../skills/design-director/README.md#source-and-migration).

## Update or remove

**Bundled installer.** Rerun the same command to update. Each installed skill
is overwritten with the downloaded version, and the installer reports `Updated`
for each one it replaced. Keep the original host and scope flags. For example,
to update only the project Codex copy of CTO, run

```sh
npx --yes --package=https://github.com/GregStarling/ai-skills/archive/main.tar.gz install-ai-skills --agent codex cto
```

Updating deletes local changes and obsolete files in each selected skill, so
back up any edits you want to keep first. Omitting names selects all sixteen. The installer refuses a linked host or skills
directory, a linked target, a non-directory target, or a folder without a regular
`SKILL.md`. Move the conflicting item aside after reviewing it. For a linked
personal Claude directory, set `CLAUDE_CONFIG_DIR` to the real directory.

**Retired skills.** Every install, including a named install, checks for
`delegate` and `refresh-models` in the selected hosts and scope. Back up any
local edits first. The installer removes each entire folder only if it is a real
directory with a regular `SKILL.md` whose frontmatter name matches the folder.
It warns and keeps ambiguous entries, including links. Run separately in each
project and with `--global` to clean up both scopes.

Remove the “Delegate routing (test period)” block from `CLAUDE.md`, any Codex
`UserPromptSubmit` hook running `scripts/audit-context.mjs` from that folder,
and stale helper paths in `AGENTS.md` or other instructions if present.
Cleanup leaves those files alone. The separate Verify instruction described
above still applies when installing Verify for Claude Code.

**Manual copies.** Pull the repository, move the entire old installed folder to
a backup outside discovery directories, then copy the new complete folder.

**Removal.** For bundled and manual copies, remove just the selected skill folder
from each intended host and scope in the table above. The bundled installer has
no uninstall command and leaves Skills CLI lockfiles alone.

**Skills CLI installs.** For copies tracked by the separate Skills CLI, including
older installer versions that wrote Skills CLI lockfiles, use `npx skills update`
and `npx skills remove` with that tool’s scope and agent options. Back up local
edits first. Avoid managing the same copy with both tools.

Removing CTO does not delete a project's execution ledger. If you retire Verify from all
Claude projects, you can remove its instruction from your personal `CLAUDE.md`.
