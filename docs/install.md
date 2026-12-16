# Install skills

1000x, Catchup, Checklist, CTO, Delegate, Design Director, Debug, Focus, Orchestrator, Prompt Improve,
Repo Audit, Ship, Skill Audit, Verify, Spec, and Impact are independent skills. Install any combination. Copy the complete
folder, including references, metadata and any scripts. None needs the repository's build or Model Governor engine.
Node.js runs the bundled scripts of 1000x, Catchup, Checklist, CTO, Delegate, Design Director, Ship
and Skill Audit. Debug, Focus, Orchestrator, Prompt Improve, Repo Audit, Verify, Spec, and Impact are instructions only. Ship uses
the project's existing release tools. Skill Audit's trigger tests need the `claude` CLI. refresh-models is a
repository maintenance workflow, not a standalone consumer skill.

## Install from your project

With Node.js 22.20+ LTS or a newer LTS release and npm, run the following command from your project.
It copies all sixteen skills for Codex and Claude Code.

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

Use `--agent codex` for Codex alone. The underlying Skills CLI is also available for
file-only installs and listing skills with `npx skills add GregStarling/ai-skills --list`.
See the [Skills CLI documentation](https://github.com/vercel-labs/skills).

## Manual install

Clone once:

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
mkdir -p ~/.claude/skills
test ! -e ~/.claude/skills/cto && test ! -L ~/.claude/skills/cto && cp -R skills/cto ~/.claude/skills/cto
```

Replace each `cto` with `1000x`, `catchup`, `checklist`, `delegate`, `design-director`, `debug`,
`focus`, `orchestrator`, `prompt-improve`, `repo-audit`, `ship`, `skill-audit`, `verify`, `spec`, or `impact` to install that skill.
The guards refuse an existing file, folder or symlink; use the update
procedure below instead of nesting a new copy inside an old installation.

For project scope, use `<your-project>/.agents/skills/<name>` for Codex or
`<your-project>/.claude/skills/<name>` for Claude Code. Do not install into this
library checkout: its `skills/` source stays inert.

## Invoke and check discovery

Start a fresh session. Use `$1000x`, `$catchup`, `$checklist`, `$cto`, `$delegate`, `$design-director`,
`$debug`, `$focus`, `$orchestrator`, `$prompt-improve`, `$repo-audit`, `$ship`, `$skill-audit`, `$spec`, `$impact`, or `$verify` in Codex.
Use the corresponding `/name` invocation in Claude Code.
For Prompt Improve, follow the name with your draft or explicitly ask to improve it.
Put `hilltop` before the draft to ask for the most ambitious prompt your goal and constraints allow.
Reply `run` to the finished prompt's invitation to execute it in the same chat.
Skill Audit runs only when invoked by name. Install `skill-audit` to use its `retro` and `outcomes` modes (for example, `$skill-audit retro` or `/skill-audit outcomes`).
Codex also exposes skills through its skill selector. Keep Claude
project settings enabled for project-scope discovery. A personal Claude skill
with the same name takes precedence over a project copy; update or remove the
personal copy when switching versions ([host precedence rules](https://code.claude.com/docs/en/skills#resolve-skills-that-share-a-name)).

The shared SKILL.md is authoritative for either host; optional metadata does not
create a separate behavioral implementation. See the [skill catalog](../README.md)
for each skill's triggers and how the skills work together.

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

For CLI-managed installs, use `npx skills update` and `npx skills remove` as
appropriate for the installation scope; consult their help for targeting agents.
For manual installs, pull the repository, move the entire old installed folder
to a backup outside any skill-discovery directory, then copy the new complete
folder. Do not merge old and new files. Local edits belong in your backup.

To remove a manual install, remove only that installed skill folder or link.
Removing CTO does not delete a project's execution ledger. If you retire Verify from all
Claude projects, you can remove its instruction from your personal `CLAUDE.md`.

[Delegate maintainer activation and measurement notes](delegate-install.md)
