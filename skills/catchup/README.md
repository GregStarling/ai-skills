# Catchup

## Sit Down, Sync, See What Is Still Open.

Type `/catchup` when you come back to a project. It fetches and fast-forwards
your current branch, keeps your unfinished work, then tells you what is still
open across every branch, worktree and stash. **To look without changing
anything, type `/catchup look`.** It makes no fetch.

You get at most six lines, and one line when there is nothing to report.

```text
Synced: 6 new commits on main, your edits kept.
Broken: CI is failing on PR #41 (tests).
Still open: 2 branches; export-csv has 3 commits that exist only on this machine.
Safe to tidy: 4 worktrees and 3 branches. Want the list?
```

**What sync does.** It fetches, then fast-forwards the branch you are on. If your
edits overlap the incoming files, both sides have new commits, a second worktree
has the same branch checked out, or an incoming file would replace a submodule
folder, it moves nothing and says why. Submodule folders are not updated. It never stashes, rebases, switches branch or discards
anything, and it will not let an incoming commit replace an ignored file such as
`.env`, which a plain `git pull` does. Project hooks do not run, so a post-merge
install step will not fire.

**What it calls finished.** A branch counts as landed only when its work is still
in main. Anything that conflicts, or landed and was later edited or reverted, is
listed for you to check. Test merges go to a temporary folder.

**What it removes.** Nothing, until you say yes to the exact commands. Worktrees
that hold edits, ignored files such as `.env`, unlanded commits or activity
within the last day are left alone.

## Install and use

```sh
npx skills add GregStarling/ai-skills --skill catchup --agent codex claude-code --copy
```

Run from your project; add `--global` for personal installation. Or copy this
complete folder into your agent's skill directory. No build is required. Syncing
needs Git and Node.js. Checking whether branches landed needs Git 2.40 or newer;
older versions list them for you to check. Pull requests and CI are shown when
the remote is on GitHub and the `gh` command is signed in.

- Codex: `$catchup`, or `$catchup look`
- Claude Code: `/catchup`, or `/catchup look`
- Natural language: “Sync me with GitHub and tell me what is still open.”

It covers branches on this machine. Work that exists only on the remote shows up
through its open pull request, not as a branch.

## Upgrading

Earlier versions were always read-only. `/catchup` now syncs by default; use
`/catchup look` for the old promise. Catchup finds Checklist records, CTO's
`Resume here` note in your plan or notes file, and handoff, todo, next and status
files. It reports what they say as recorded, not checked, resumes nothing, and
needs no other skill. If it finds none, it says so.

This replaces the [original Catchup command](https://github.com/GregStarling/claude-commands/blob/d5babaa934f80fe00a5dad7ccc88f708c67f5ca9/plugins/starling-commands/commands/catchup.md).
If you replace a manually copied command, keep its backup outside the host's
discovery folders.

[Canonical instructions](SKILL.md)
