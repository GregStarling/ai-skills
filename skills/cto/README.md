# CTO

Describe what you want to build or hand your agent a plan. CTO owns implementation,
verification, and the authorized shipping outcome. For a small change, its handoff gives you the acceptance criteria and actual check results. Longer or shared builds have a durable record another session can resume.

## Install

```sh
npx skills add GregStarling/ai-skills --skill cto --agent codex claude-code --copy
```

Run from your project; add `--global` for personal installation. Or copy this
complete folder into your agent's skill directory. No build or runtime dependency
is needed for CTO itself.

## Use

- Codex: `$cto Implement the plan in PLAN.md`
- Claude Code: `/cto Implement the plan in PLAN.md`
- Natural language: “This is what I want to build: a tool that lists open orders from my CSV.”

If the CSV already defines an open order, CTO can start building. If two
definitions fit the data and give different results, it asks which one you want.
Your answer lets it continue the build in the same conversation.

CTO defines what shipped means, verifies each item, escalates technical blockers,
and checks the delivered behavior against the request. It continues useful work around external
blockers and reports precisely what remains. It cannot run after its host closes
or bypass permissions or execution limits; invoke it again to resume.

## Combine with other skills

CTO chooses from the skills installed in your agent as the build unfolds. A
teammate who needs a handoff can get a Spec. A failing import can bring in
Debug. If the fix changes how older files open, CTO can use Impact to check
that assumption. It uses each result to decide what to do next. For a small, clear build, it can report a direct check in the conversation.

When CTO uses Checklist, the checklist owns the item rows and completion counts. A qualifying independent close-out supplies the review to both skills.

CTO reviews its own changes for simplifications and checks the behavior callers
rely on. Install Delegate separately for routing, risk classification, and
required independent review.

[Canonical instructions](SKILL.md) · [Ledger template](references/ledger-template.md)
