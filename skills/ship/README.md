# Ship

## Close the Gap Between Done and Live.

The code works locally. It still needs a commit, passing CI and a look at the
published result. Ship takes that last stretch. Type `/ship`, leave, and come
back to three lines:

```text
Live: yes - the check failed before publishing and passes now
You need to do: nothing
Not proven: the signed-in orders page
```

Ship releases only what you asked for, through your repository's own process.
Failed checks lead to diagnosis and repair. After three failed attempts at one
problem, Ship stops and says so. A required approval or a sign-in comes back to
you as one clear action. If you ask for a pull request only, Ship opens it and
reports `Live: not yet - PR is open` with its CI state.

## Install

```sh
npx skills add GregStarling/ai-skills --skill ship --agent codex claude-code --copy
```

Run from your project; add `--global` for personal installation. Or copy this
complete folder into your agent's skill directory. Ship uses your existing Git, hosting, CI and deployment tools. Node.js runs its bundled scripts. Reading CI needs the GitHub CLI (`gh`), signed in.

### If Claude Code does not load it

Some Claude Code versions reserve the name `/ship` for a built-in command and do
not load your own skill of that name. You may see "A custom /ship isn't loaded".
The documented fix, for version 2.1.333 or later, is this entry in
`~/.claude/settings.json`, followed by a new session:

```json
{ "skillOverrides": { "ship-local": "off" } }
```

## Use

- Codex: `$ship`
- Claude Code: `/ship`
- Natural language: “Ship the current changes and verify the release.”

Ship applies when you ask to publish completed work. Asking how deployment works,
requesting a preview, or editing this skill does not authorize a release.
Your explicit limits still apply, including “open a PR only” or “do not deploy.”

## What the scripts do

`scan-release.mjs` lists what the release would carry and flags likely secrets,
local files and leftovers. If any part cannot be read, it says
`SCAN UNAVAILABLE`, never clean. It compares with a published branch, such as
`origin/main`, and asks the remote where that branch is now. A local branch, tag or
commit that is not on the remote's main branch is refused, because it could hide
commits about to ship. If you scan against a pushed branch other than the main one,
a `NOT COVERED` line counts the commits that leaves out. With nothing published
yet, it scans every commit. Files that a later commit removed are still flagged,
because pushing publishes the earlier commit too. `SCAN CLEAN` means no known pattern
matched, not that no secret exists. Known misses are a password inside a URL and a
private key whose body changed while its `BEGIN` line stayed the same. A merge that
also moves a file can flag a secret that is already published.

`replay-data.mjs` is for releases that change how saved data is written or read. It
saves made-up data with the version users have now and reads it with the new one,
then the reverse. A difference waits for your decision.

`watch-release.mjs` starts before publishing. It never pushes, merges, deploys or
saves a record. It says `Live: yes` only after it has seen all of this:

1. The commit is on the release branch, including after a squash merge.
2. Every GitHub workflow in the released commit that a release should start has a
   run, and no run failed, was cancelled (unless a newer run replaced it) or is
   still going. New workflows and chained deploys count. If the repository root
   holds a CI file for an outside service that Ship recognizes, that service has
   reported to GitHub too.
3. The destination serves this version, or a check that failed before publishing
   now passes.
4. The check of the change passes there.

Anything missing, failed, unreadable or still running gives `no` or `not yet`,
with the reason. The limits below list the exceptions.

Limits:

- It reads CI from GitHub only. On any other host the answer is `not yet` at best,
  whatever CI files the repository has. The one way past this is for the agent to
  state how it knows that the project has no CI. That appears under `Not proven` as
  the agent's statement. A CI file Ship recognizes overrules it, unless the agent
  also states why that file is not used.
- On GitHub, an outside CI service that Ship does not recognize, and that never
  reports, goes unnoticed. If nothing passed on GitHub at all, `Not proven` says so.
- A deploy workflow that the push started but GitHub skipped does not prevent
  `Live: yes`. It is listed under `Not proven`. A chained deploy that was only
  skipped gives `not yet`.
- A workflow disabled on GitHub does not prevent `Live: yes` either. It is listed
  under `Not proven`.
- Jobs skipped, or allowed to fail, inside a workflow that passed are not reported.
  Dependabot and Copilot runs are ignored.
- It cannot judge whether your check is a good one. It shows the command so you can.
- An outside service without a CI file Ship recognizes can be missed if it reports
  more than a minute after everything else has finished. So can a workflow that
  something other than the release starts that late.
- A workflow limited to certain files or tags looks missing until Ship gives the
  reason it should not run. So does an outside service that will not report. The
  reason appears under `Not proven`, as the agent's.

## Works with CTO

CTO owns the full plan and final acceptance. Ship handles its authorized release
step. Ship can also run independently.

## Moving from claude-commands

This is the portable successor to the
[original Ship command](https://github.com/GregStarling/claude-commands/blob/d5babaa934f80fe00a5dad7ccc88f708c67f5ca9/plugins/starling-commands/commands/ship.md).
Install it using the command above and start a fresh session. Confirm that the
loaded Ship instructions come from this skill before using it for a release.

You can keep the old plugin for its other commands. If you copied `ship.md`
manually into a Claude commands folder or a Codex prompts folder, back it up
outside that folder when switching. Installing this skill does not uninstall the old plugin or migrate
its other commands. The old repository has not been retired by this migration.

[Canonical instructions](SKILL.md)
