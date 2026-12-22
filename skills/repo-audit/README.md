# Repo Audit

## Run It. Break It. Then Say “Fix All.”

Repo Audit lists the promises your software makes, then tests them in a
throwaway copy. It interrupts the program, runs it twice, feeds it bad data and
breaks the code on purpose to see whether your tests notice.

You get three separate lists: bugs proven by running them, promises no test
protects, and suspicions. Your project isn't edited until you reply
`fix all`. You can also name findings to drop.

After `fix all`, the findings go into your project's plan file or
`docs/AUDIT.md`. Each fix leaves a test behind, and the repairs get one review.
`fix all` doesn't authorise commits, publishing, touching real data or changing
what your product promises.

## Install and use

```sh
npx skills add GregStarling/ai-skills --skill repo-audit --agent codex claude-code --copy
```

Run from your project; add `--global` for personal installation. Or copy this
complete folder into your agent's skill directory. Repo Audit is instructions
only.

- Codex: `$repo-audit Audit the billing code.`
- Claude Code: `/repo-audit`
- Natural language: “What could go wrong here while tests stay green?”

An audit samples; it can't promise there are no other bugs. Code that can't run
safely in a copy is listed as not covered. Expect it to take longer than an
audit that only reads.

## Composition and credit

It works alone. CTO, when installed, runs the repairs, and Ship handles a
separately authorised release. Use Debug for one known bug.

Adapted from Dietrich Gebert's Ponytail Audit under the [MIT licence](LICENSE).
[Canonical instructions](SKILL.md)
