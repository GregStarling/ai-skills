# CTO

## Describe It Once. Get Something People Can Use.

Describe what you want to build, or hand your agent a plan. CTO builds all of it
and, before calling it done, has a fresh agent try to use it as the first real
person would: from empty, through the screens or commands alone.

**You hear from it once before it starts.** The message walks through that first
person's day one in a few lines, asks for the decisions that are yours, each with
a recommendation, and lists what only you can do. CTO does not make up prices,
margins or thresholds, or pick between options you left open. Work that doesn't
depend on your answer starts right away. A small, clear edit skips all of this.

**It doesn't stop at every milestone.** Milestones are reported and the work goes
on, unless you limited the request to one. It does wait for you before building a
new look, after showing you rendered options.

**It doesn't keep patching.** The second failure of the same kind gets one fix for
the whole kind. After three failed attempts at one problem, it stops trying and
tells you.

## Install

```sh
npx skills add GregStarling/ai-skills --skill cto --agent codex claude-code --copy
```

Run from your project; add `--global` for personal installation. Or copy this
complete folder into your agent's skill directory. CTO is instructions only and
needs no build or runtime helper.

## Use

- Codex: `$cto Implement the plan in PLAN.md`
- Claude Code: `/cto Implement the plan in PLAN.md`
- Natural language: “This is what I want to build: a tool that lists open orders from my CSV.”

If the CSV already defines an open order, CTO can start building. If two
definitions fit the data and give different results, it asks which one you want
and continues in the same conversation once you answer.

The report says whether the result is usable, where, and what people still can't
do. It ends with `You need to do:` and `Not proven:`. Unrelated problems are
listed for you, not fixed.

CTO cannot run after its host closes, get around permissions or usage limits, or
publish, spend or delete without your authorization. If you required an
independent review and no reviewer is available, CTO leaves the work open. Invoke it again to resume.
The first-use pass is an agent's attempt. It doesn't replace a real person's.

## Combine with other skills

CTO works alone and uses other skills when they are installed. Checklist holds the
acceptance items on long work, Design Director shows the look before it is built,
and Ship handles an authorized release. Without Checklist, CTO keeps a plain list.

## Upgrading

Earlier versions kept a ledger in `.cto/ledger.md`, checked it with a script and
ended with a `CTO SHIPPED`, `CTO BLOCKED EXTERNALLY` or `CTO INTERRUPTED` line.
All three are gone. Decisions, failed attempts and a short resume note now go in
your project's plan or notes file, the note under a `Resume here` heading so
Catchup can find it. CTO can still resume from an old ledger: it
carries over the release limits, unmet criteria, open rows and notes, and leaves
the file in place.

[Canonical instructions](SKILL.md)
