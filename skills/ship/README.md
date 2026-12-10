# Ship

## Close the Gap Between Done and Live.

The code works locally. The release still needs a review, a commit, passing CI,
and proof that the published result works. Ship takes responsibility for that
last stretch. You hand off the release and get back the evidence.

It checks the scoped changes, updates existing project records, follows the
repository's release process, and tracks the revision that actually ships.
Failed checks lead to diagnosis and bounded repairs. A required approval or
unavailable service gets a precise blocker report.

## Install

```sh
npx skills add GregStarling/ai-skills --skill ship --agent codex claude-code --copy
```

Run from your project; add `--global` for personal installation. Or copy this
complete folder into your agent's skill directory. Ship uses the existing Git, hosting, CI, and deployment tools. Node.js runs its bundled release scan and proof formatter.

## Use

- Codex: `$ship`
- Claude Code: `/ship`
- Natural language: “Ship the current changes and verify the release.”

Ship applies when you ask to publish completed work. Asking how deployment works,
requesting a preview, or editing this skill does not authorize a release.
Your explicit limits still apply, including “open a PR only” or “do not deploy.”

For an application, Ship checks the deployed behavior. For a package, it checks
the published version and an install or smoke test. For a repository of skills
or documentation, it checks the published files and their use. The final proof
includes the released revision, check results, publication evidence, and time.
The bundled formatter can produce the proof directly from release observations:

```sh
node "<installed-skill-directory>/scripts/validate-proof.mjs" --evidence release.json
```

It compares the released revision, required CI runs and observed destination behavior. A failed assertion, wrong revision or missing required stage produces a blocked result. The proof carries the time the destination check ran. The formatter accepts historical observations of any age. [Release evidence format](references/release-evidence.md)

## Works with CTO and Delegate

CTO owns the full plan and final acceptance. Ship handles its authorized release
step. Delegate supplies routing and required review when installed. Ship can
also run independently.

## Moving from claude-commands

This is the portable successor to the
[original Ship command](https://github.com/GregStarling/claude-commands/blob/d5babaa934f80fe00a5dad7ccc88f708c67f5ca9/plugins/starling-commands/commands/ship.md).
Install it using the command above and start a fresh session. Confirm that the
loaded Ship instructions come from this skill before using it for a release.

You can keep the old plugin for its other commands. If you copied `ship.md`
manually into a Claude commands folder, back it up outside that folder when
switching. Installing this skill does not uninstall the old plugin or migrate
its other commands. The old repository has not been retired by this migration.

[Canonical instructions](SKILL.md)
