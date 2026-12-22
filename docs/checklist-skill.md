# Checklist skill

## Current design (2026-12-21)

Checklist shows the finish line first, builds, runs its checks again and has a
fresh reviewer attack the result. It replaces a longer version whose record the
agent wrote and a 565-line script then checked for wording.

### Why it changed

- The old validator printed `CHECKLIST VERIFIED COMPLETE` for a record that
  claimed a failing test had passed and cited a log that did not exist. It
  rejected a truthful plain-language observation because the text lacked a
  number, path or command.
- On one large real build, a list of more than 100 items did not stop the owner
  from finding, after sign-in, something he could not change.
- A small task meant reading up to 5,600 words of reference text.

### What it does now

| Part | Behavior |
| --- | --- |
| First message | A people-by-things grid for products with users, one line per item, superseded requirements marked, at most three costly choices. The build follows in the same turn |
| Record | One line per item in `.checklists/`. Only the user can drop an item |
| Attack | One fresh reviewer who gets the request and the change, not the checklist, and chooses how to break the work |
| First use | One sentence, not a separate brief. See below |
| `scripts/compare.mjs` | Shows items dropped or reworded since the first saved version. Runs no checks |
| Ending | Items shown working, what the user needs to do, what was not proven |

A first-use comparison on one real past miss ran a current model twice per arm:
with no extra instruction, with one plain sentence and with a full brief. Every
run found the miss. A separate brief file was therefore not added.

### Why the script runs no checks

An earlier build of this version also ran the list's commands and judged their
results. Independent testers made it report success for test runs in which every
test was skipped, for a text search placed after `cd`, and for a program that
crashed. It also ran publishing and deleting commands that its refusal list did
not know. Two earlier prototypes had failed in similar ways. Longer lists of
patterns would only have moved the gaps, so that part was removed. The agent runs
the checks itself, under the host's normal permission prompts.

What remains compares the list with its earlier versions. It prints that no check
was run, and exit 0 means only that nothing was missing, dropped or reworded.

`test/skills/checklist.test.ts` covers:

- a list that claims success, which is reported as a claim;
- ticks with no result, empty lists, duplicate and hidden items;
- items with an unreadable checkbox or none at all;
- dropped, softened, renumbered and reassigned items, and damaged history.

Twelve protections were also removed in turn from a throwaway copy, to confirm
that a test fails without each.

Known limits:

- Nothing mechanical stops an agent from writing a false result. The repeated
  checks and the attack have to find it.
- Rewording is shown, not judged. A correct edit is listed too.
- Deleting the history folder, or renaming the record without it, starts a new
  comparison. The script then says that it compared nothing.
- Changes to the quoted requests are not compared.
- No live agent session has run this version. Whether the grid makes owners spot
  gaps sooner is untested.

### Older records

`compare.mjs` reads the earlier multi-line format, its `.history/` folder and
`.baseline.md` copies, and deletes none of them. Written evidence in those
records is counted as a claim.

## Earlier version (2026-10-09 to 2026-12-21)

The first version adapted the maintainer's guiding prompt, preserved in
[checklist-source-prompt.md](checklist-source-prompt.md). It had three references
(discovery, format and close-out) and `validate-checklist.mjs`, which went through
seven adversarial review rounds. Its results do not describe the current version.
The full prompt trace, probe tables and behavior exercises are in this file's Git
history before 2026-12-21.

Two behaviors were kept because the owner asked for them:

- A bare `/checklist` or `$checklist` after a discussion shows the strict list as
  the first message, then builds in the same turn.
- The report puts each check's command and result beside the item it supports.
