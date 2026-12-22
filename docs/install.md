# Install skills

1000x, Catchup, Checklist, CTO, Design Director, Debug, Focus, Orchestrator, Prompt Improve,
Readback, Repo Audit, Ship, Skill Audit, Spec and Verify are independent skills. Install any combination. Copy the complete
folder, including references, metadata and any scripts. None needs a build or a separate service.
Node.js runs the bundled scripts of 1000x, Catchup, Checklist, Design Director, Orchestrator, Ship,
Skill Audit and Verify. CTO, Debug, Focus, Prompt Improve, Readback, Repo Audit and Spec are instructions only. Ship uses
the project's existing release tools and reads CI through the GitHub CLI (`gh`), signed in. Catchup's landed-branch check
needs Git 2.40 or newer. Verify's page check uses the project's own Playwright. Skill Audit's trigger tests need the `claude` CLI.

## Install from your project

With Git, Node.js 22.20+ LTS or a newer LTS release and npm, run the following command from your project.
It downloads this repository and copies all fifteen consumer skills for Codex and Claude Code.
Run it outside this library checkout. It needs network access. npm 12 and later refuse to install
from GitHub without `--allow-git=root`. Earlier versions work with or without it.
The full collection includes Verify, which also updates your personal Claude instructions.

```sh
npx --yes --allow-git=root github:GregStarling/ai-skills
```

Pass skill names to install a subset. To make Repo Audit available in every project for both Codex and Claude Code, run

```sh
npx --yes --allow-git=root github:GregStarling/ai-skills --global repo-audit
```

Start a fresh session and ask “Audit this repo for bugs our checks could miss,” or invoke
`$repo-audit` in Codex or `/repo-audit` in Claude Code. The skill returns its findings for review
and edits your project only after you reply `fix all`.
Its folder includes the [MIT notice](../skills/repo-audit/LICENSE) from Dietrich Gebert’s Ponytail Audit.

For a personal install of just Verify for Claude Code, run

```sh
npx --yes --allow-git=root github:GregStarling/ai-skills --global --agent claude-code verify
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
The installer leaves identical copies alone and replaces any other folder with the
same name, including a skill you wrote yourself or edited. It stops if that path is a link or
has no regular `SKILL.md`. See
[updates and removal](#update-or-remove) before you run it.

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
`focus`, `orchestrator`, `prompt-improve`, `readback`, `repo-audit`, `ship`, `skill-audit`, `spec`, or `verify` to install that skill.
The guards refuse an existing file, folder or symlink; use the update
procedure below instead of nesting a new copy inside an old installation.

For project scope, use `<your-project>/.agents/skills/<name>` for Codex or
`<your-project>/.claude/skills/<name>` for Claude Code. Do not install into this
library checkout: its `skills/` source stays inert.

## Invoke and check discovery

Check that each printed folder contains `SKILL.md` directly inside it, alongside
the bundled resources. Start a fresh session from the project. Use `$1000x`, `$catchup`, `$checklist`, `$cto`, `$design-director`,
`$debug`, `$focus`, `$orchestrator`, `$prompt-improve`, `$readback`, `$repo-audit`, `$ship`, `$skill-audit`, `$spec`, or `$verify` in Codex.
Use the corresponding `/name` invocation in Claude Code.
For Prompt Improve, follow the name with your draft, or type it alone after a discussion to get a brief for a fresh session.
Put `hilltop` before the draft to ask for the most ambitious prompt your goal and constraints allow.
Reply `run` to the finished prompt's invitation to execute it in the same chat.
Skill Audit runs only when invoked by name. `/skill-audit` checks whether your skills load. `/skill-audit <folder>` or `/skill-audit collection` reviews how they are written, and `retro` and `outcomes` are further modes (in Codex, `$skill-audit retro`).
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

Earlier versions of 1000x saved prompts and scoreboards. `/1000x resume` or
`$1000x resume` continues a campaign you had started. If you only saved a prompt, it
shows that prompt and asks before starting it. New `/1000x` answers are not saved.

The bundled Node.js helper keeps those prompts and scoreboards under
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
The current version shows rendered options and waits for your pick. Earlier versions
returned a JSON record every time. If you relied on that record, ask for
`design_resolution.v1` by name.
See the [skill overview](../skills/design-director/README.md#source-and-migration).

## Update or remove

**Bundled installer.** Rerun the same command to update. Earlier versions of this guide
used an address ending in `archive/main.tar.gz`. Use the command below instead: npm can keep
reusing that old download and report `Already installed`, and npm 12 refuses it. Each installed skill
is overwritten with the downloaded version, and the installer reports `Updated`
for each one it replaced. Keep the original host and scope flags. For example,
to update only the project Codex copy of CTO, run

```sh
npx --yes --allow-git=root github:GregStarling/ai-skills --agent codex cto
```

Updating deletes local changes and obsolete files in each selected skill, so
back up any edits you want to keep first. Omitting names selects all fifteen. The installer refuses a linked host or skills
directory, a linked target, a non-directory target, or a folder without a regular
`SKILL.md`. Move the conflicting item aside after reviewing it. For a linked
personal Claude directory, set `CLAUDE_CONFIG_DIR` to the real directory.

**Retired skills.** Every install, including a named install, checks for
`delegate`, `refresh-models` and `impact` in the selected hosts and scope. It removes
a folder only if every file matches a version this collection published. Anything else
is left untouched with a warning: your own skill with the same name, a copy you edited
or added files to, or a link. If you do not want a kept folder, delete it yourself.
Impact's old-data check now lives in Ship. Run separately in each project and with
`--global` to clean up both scopes.

Remove the “Delegate routing (test period)” block from `CLAUDE.md`, any Codex
`UserPromptSubmit` hook running `scripts/audit-context.mjs` from that folder,
and stale helper paths in `AGENTS.md` or other instructions if present.
Cleanup leaves those files alone. The separate Verify instruction described
above still applies when installing Verify for Claude Code.

**Checklist and CTO records.** Checklist's `validate-checklist.mjs` is replaced by
`compare.mjs`, which compares a list with its earlier versions and runs no checks.
Existing `.checklists` records and history still work. Treat an older
VERIFIED COMPLETE as a claim to check again. CTO no longer has a ledger script but
can resume from an older `.cto/ledger.md`.

**Ship and the built-in /ship.** Some Claude Code versions have their own `/ship`
and do not load a custom skill of that name. When you install Ship for Claude Code,
the installer reads your Claude settings and prints a note if the built-in command is
not turned off. To use this skill, merge
`{ "skillOverrides": { "ship-local": "off" } }` into `~/.claude/settings.json`
(Claude Code 2.1.333 or later) and restart Claude Code. The installer never changes
settings.

When you install Ship for Codex, it also tells you if an older
`~/.codex/prompts/ship.md` exists, because two sets of instructions could then apply.
It leaves the file in place.

**Manual copies.** Pull the repository, move the entire old installed folder to
a backup outside discovery directories, then copy the new complete folder.

**Removal.** For bundled and manual copies, remove just the selected skill folder
from each intended host and scope in the table above. The bundled installer has
no uninstall command and leaves Skills CLI lockfiles alone.

**Skills CLI installs.** For copies tracked by the separate Skills CLI, including
older installer versions that wrote Skills CLI lockfiles, use `npx skills update`
and `npx skills remove` with that tool’s scope and agent options. Back up local
edits first. Avoid managing the same copy with both tools.

Removing CTO does not delete its notes or an older `.cto/ledger.md` in your project. If you retire Verify from all
Claude projects, you can remove its instruction from your personal `CLAUDE.md`.
