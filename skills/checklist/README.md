# Checklist

> A checklist written and graded by the same worker is a diary.

Checklist shows you what "finished" will mean before the work starts, on one
screen you can correct. It then builds, runs the checks again and has a fresh
reviewer try to break the result.

## Install

```sh
npx skills add GregStarling/ai-skills --skill checklist --agent codex claude-code --copy
```

Run this from your project, or add `--global` for a personal installation. You
can also copy this complete folder into your agent's skill directory. The
instructions need no build. The bundled script needs Node.js.

## Use

- Codex: `$checklist Add CSV export to the reports page`
- Claude Code: `/checklist Add CSV export to the reports page`
- After talking a change through: just `$checklist` or `/checklist`

| Ask for | You get |
| --- | --- |
| **Build** (default) | The checklist first, then the work, the checks and the attack, without another go-ahead |
| **Audit** ("check what's there") | The same checks and attack on existing work, with nothing fixed. The list is still saved unless you ask for read-only |
| **Plan** ("just the checklist") | The checklist only |

## What you see first

- For a product with users, a grid of who can add, see, change, remove and hand
  over each thing. It has a row for you, in the role you sign in with, and marks
  guesses with `?`. This is the cheapest moment to say "I need to change that
  too".
- One line per item: the outcome and the check that could prove it wrong.
- Anything you said earlier that a later message replaced.
- What you put off for later, and what only you can do.
- Up to three choices that would be costly to change later.

## What you get at the end

Each item with the command that ran and its result, what the reviewer found,
and three lines: how many items were shown working, what you need to do and
what was not proven. Only you can drop an item.

## The script

```sh
node "<installed-skill-directory>/scripts/compare.mjs" .checklists/<task-id>.md
```

It lists open items and shows any that were dropped or reworded since the list
was first saved. It runs no checks and never says the work is finished. The agent
runs the checks itself, under your usual permission prompts, and the independent
attack looks for checks that prove nothing.

Lists live in `.checklists/`, with earlier versions in `<record>.history/`. Commit
or ignore them as you prefer. When you limit which files may change, they go in the worktree's Git directory.
Read-only requests stay in chat.

## Upgrading

`compare.mjs` replaces `validate-checklist.mjs`. Existing records and their history
still work as they are. The old script printed "VERIFIED COMPLETE" from the
record's wording alone, so treat past results as claims to re-run.

## With other skills

Checklist needs no other skill. When **CTO** leads a build, Checklist holds the
items and CTO runs the first-use pass. Evidence from **Verify**, **Debug** or
**Ship** can support an item without a second list.

[Canonical instructions](SKILL.md) · [Record guide](references/record.md)
