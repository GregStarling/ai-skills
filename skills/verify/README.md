# Verify

Verify a named flow through its real user entrypoint and observable effects.
Reuse the project's command; add a small local command only for a recurring
flow when edits are authorized. Check prerequisites, isolation and cleanup,
and retain failed or unavailable results.

Install the complete folder independently:

```sh
npx --yes --package=https://github.com/GregStarling/ai-skills/archive/main.tar.gz install-ai-skills verify
```

For Claude Code, the installer adds the Verify instruction to your personal `~/.claude/CLAUDE.md` once.

Codex: `$verify <flow>`. Claude Code: `/verify <flow>`.
No companion skill, script runtime or test framework is required by the skill;
the flow itself uses the project's tools. Local proof stays local. Debug,
Checklist and Ship can reuse current evidence while retaining their own gates.
