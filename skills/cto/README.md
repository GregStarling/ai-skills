# CTO

Describe what you want to build or hand your agent a plan. CTO owns implementation,
verification, and the authorized shipping outcome. It records acceptance criteria,
work items, decisions, failures, and evidence in a persistent project ledger so
another session can resume.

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
and performs an adversarial final review. It continues useful work around external
blockers and reports precisely what remains. It cannot run after its host closes
or bypass permissions or execution limits; invoke it again to resume.

## Combine with other skills

CTO chooses from the skills installed in your agent as the build unfolds. A
teammate who needs a handoff can get a Spec. A failing import can bring in
Debug. If the fix changes how older files open, CTO can use Impact to check
that assumption. It uses each result to decide what to do next. For a small,
clear build, the ledger and a direct check can be enough.

When CTO uses Checklist, the ledger links to its acceptance items. CTO asks
you about decisions that change the product and handles the choice of helper.

Install Delegate separately for routing, risk classification, and required
independent review. If ponytail is available, CTO uses it to simplify the
implementation while preserving approved scope. Neither is required to use CTO.

[Canonical instructions](SKILL.md) · [Ledger template](references/ledger-template.md)
