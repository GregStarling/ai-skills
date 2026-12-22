# Verify

Runs one real flow and tells you what it did, including changes nobody asked for.

Before trying the flow, it opens the page and touches nothing. Anything saved at
that point is a finding, for example an empty draft created just by looking. It
then runs the flow, compares what changed with what it wrote down beforehand, and
checks sibling screens if one has a problem. The reply says whether the flow
works, what was unexpected, what you need to do and what was not proven.

## Install and use

```sh
npx --yes --package=https://github.com/GregStarling/ai-skills/archive/main.tar.gz install-ai-skills verify
```

For Claude Code, the installer adds the Verify instruction to your personal
`~/.claude/CLAUDE.md` once.

Codex: `$verify <flow>`. Claude Code: `/verify <flow>`.

## The change list

[`changes.mjs`](scripts/changes.mjs) needs Node 22 or later and installs nothing.

- `open <local-url> [more urls]` opens each page in a fresh profile, waits, lists
  what was stored or sent, WebSocket messages included, reloads and lists again. It uses the project's own
  Playwright and stops if there is none. It visits this machine only and blocks
  requests to other sites, so a page that depends on one may look different.
  It cannot see where your local server sends data, so run that on test data.
  `--wait <seconds>` (default 5) allows for slower saves.
- `snippet` prints code to run in any browser tool. It reads the page's storage,
  readable cookies, IndexedDB rows and cached addresses, and changes nothing.
  Values whose name or form looks like a password or token are hidden but still
  compared. This is best effort, so do not store real secrets in the test profile.
- `diff <before.json | empty> <after.json>` lists added, removed and changed
  values. It refuses a result that was cut short, edited or swapped.
- `--noise <text>` labels a known harmless entry. The entry is still listed.

It prints a list, never a pass. Exit code 0 means the list is complete, not that
the page is right; 2 means something could not be read or the page
threw an error.

It does not see data on a server, files, cookies hidden from the page, text saved
after the wait, a missing button, a poor layout or a wrong requirement. `open`
starts with no data, so a bug that only touches existing records needs `snippet`
and `diff`. Other data, such as names or email addresses, is shown as stored, so
use test data.
