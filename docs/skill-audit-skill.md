# Skill Audit skill

## Load check first — 2026-12-21

Bare `/skill-audit` now answers "do my skills load, and what went wrong when I
used them?". The collection audit described below still exists, but only on
request: `/skill-audit <folder>` or `/skill-audit collection`.

**Why.** The audit checked how skills were written, not whether they reached the
agent. Claude Code added a built-in `/ship`, and custom `ship` skills stopped
loading. The inventory and lint had nothing to say about it.

**How.** `scripts/load-check.mjs` reads the skill list that Claude Code records
in each local session. A skill that is absent while `<name>-local` is present was
replaced by a built-in. The listed description is compared with the installed
one, so a different skill under the same name does not count as loaded. Missing,
unreadable or outdated records give CANNOT TELL. The script also prints where
recent runs are, as file and line numbers, without message text. Anything in a
skills folder that it cannot check, such as a dead link or the skills under
`synced/`, is named, and a clean result covers only the skills it checked.

**Checked.**
- Replayed over one maintainer's saved Claude Code records, cut at six dates. It
  named `ship` at each of the three dates when it was still replaced, found all
  26 affected skill lists of 124, and raised no other problem. The replay used
  fresh copies of the skills, so it answered CANNOT TELL for most others at the
  older dates and says little about false MISSING reports. The rule was written
  after seeing this history: it shows the known failure is caught, not how often
  others will be.
- `test/skills/skill-audit-scripts.test.ts` covers replaced, missing, hidden,
  manual-only, newly installed and healthy skills, plus absent, changed, corrupt,
  future-dated and out-of-date records, dead links, nested and project skills,
  late corrections, and hostile text in names and versions.

**Not checked.** No live session has run the new instructions. Codex records are
not read. No case of a built-in other than `ship` replacing a skill was available.

## Original design — 2026-10-29

The October skill audit (PR 22, [results](skill-audit-results.md)) became a
skill of its own. The maintainer asked for a manually run skill that does two
jobs in one pass: audit a whole collection the way PR 22 did, and act as a
check on skills made by Anthropic's skill-creator, fixing what they get wrong.

## Design

- **Scope** (until 2026-12-21, see above). One pass covered every installed skill
  plus the repository's `skills/`. A skill fresh from skill-creator is checked
  because it is in scope, by the same rules as everything else.
- **Manual only, on both hosts.** `disable-model-invocation: true` in the
  frontmatter (Claude Code) and `policy.allow_implicit_invocation: false` in
  `agents/openai.yaml` (Codex). The packaging check now accepts that one extra
  frontmatter key.
- **Edit only what is ours.** `inventory.mjs` marks generated skills, synced
  or plugin-managed skills, and installed copies of a repository skill as
  report-only, so fixes land in the generator, upstream or the source repository.
- **Mechanical now, judgment after approval.** Reference hygiene is fixed during
  the pass. Descriptions, names, instructions and scripts become numbered
  proposals in AUDIT.md, and the skill stops for approval, as Phase 2 did.
- **Triggering is measured, not argued.** `trigger-eval.mjs` generalizes the
  runner used for PR 22: a throwaway project per session, only the chosen skill
  sets installed, environment stripped to `HOME PATH USER SHELL TMPDIR`. With no
  API key, sessions use the Claude Code login and count against subscription
  limits, not an API bill. Sessions stop at the first Skill call, and a usage
  limit stops the run and yields a partial report. Codex hosts report triggering
  as not run.
- **One lint.** `scripts/lint-skills.mjs` moved into the skill, lost its `yaml`
  dependency (a small frontmatter reader replaced it; it matched `yaml` on all
  112 installed, plugin-marketplace and repository skills), and still gates
  `scripts/verify/skills.mjs`.
  It now accepts several folders, finds nested skills, rejects XML tags in
  descriptions, and warns on descriptions with no exclusions.

## Why a check on skill-creator

Linting the installed skill-creator found its own SKILL.md body at 502 lines,
four long agent and reference files without a contents list, and a reference
named without a reason to read it. Its guidance differs from Anthropic's
best practices in ways that explain recurring problems: contents lists only past
300 lines, "pushy" descriptions with no voice rule or exclusions, and trigger
tests that register the description as a temporary command in the user's real
project and run `claude -p` with the full environment, so installed skills,
global instructions and any API key influence the result.
`references/review-rules.md` records the divergences; skill-creator itself is
reported, not edited.

## Validation

- `test/foundation/lint-skills.test.ts`: frontmatter reader, nested discovery,
  XML tags, exclusions warning, "use this skill whenever" as a when-clause,
  capitalised first person.
- `test/routing/skill-scripts.test.ts`: inventory status and shared triggers;
  trigger runner dry run, session scoring, early stop and API-key stripping,
  using a stand-in `claude`.
- Repository checks: `npm test`, `npm run typecheck`, `npm run build`,
  `node scripts/verify/skills.mjs`.
- Live trigger test (4 Opus sessions, Claude Code login, repository skills
  plus skill-audit installed): Focus fired 2/2 on its explicit prompt, and
  "Audit the skills in .claude/skills against best practices…" fired no skill
  2/2, so skill-audit does not load itself.
- Live `/skill-audit skills/` run (one headless Opus session, isolated
  environment) on a fixture with a skill-creator-style skill (pushy imperative
  description, 135-line reference without contents, vague and nested reference
  links), a competing changelog skill, and a generated skill. The session ran
  inventory and lint, made a snapshot and branch, applied exactly the three
  reference fixes (lint FAIL 6 to 2), left the generated skill untouched and
  reported it to its generator, identified the changelog collision, wrote
  AUDIT.md with six numbered before/after proposals and a 36-session trigger
  plan, and stopped at `SKILL AUDIT AWAITING APPROVAL`. Its installed copy
  predated the two lint fixes below, so the generated skill's "My" showed as a
  voice warning rather than a person failure. The approval half (apply and
  measure) was exercised by the trigger runner tests and the live trigger test,
  not in this session.

## Independent review

A fresh Opus review returned REPAIR with eleven findings, all fixed:
- Report-only detection now reads only explicit do-not-edit markers near the
  top, so prose like "files generated by protoc" no longer counts.
- Managed paths are anchored to host locations, and a Git plugin-layout
  repository stays editable.
- A skill installed in several places outside Git is reported until its source
  is in scope.
- Symlinked installs are deduplicated.
- The frontmatter reader handles a description starting on the next line and
  trailing comments.
- The trigger runner leaves errored and timed-out sessions unscored, reads
  short host results for usage limits, rewrites results after every session,
  cleans up on signals with a SIGKILL fallback, and exits 2 on missing folders.
- SKILL.md now covers project and plugin skills in the default scope, a
  per-root snapshot, before and after sets that differ only in the changed
  skills, and background execution of long trigger runs.
- The skill README no longer suggests plain-language invocation.

A second pass found four more problems, all fixed:
- A short answer from the model that mentioned rate limits could stop a run.
  Limit and login text is now read only from failed sessions (non-zero exit or
  an error result), and any failed session is unscored.
- Generated-skill markers now catch `DO NOT EDIT.` and `Do not edit;` and no
  longer match prose such as "ignoring auto-generated files".
- The template's example plan pointed `before` at the snapshot; it now points
  at an assembled flat folder.

## One skill, checked against everything — 2026-10-30

The most common run is a single new skill, usually fresh from skill-creator.
Its scope used to be only the named folder, so collisions with installed skills
went unchecked. Now a named scope still reads every installed skill as a
read-only neighbour:

- **Collisions:** the inventory reports collision pairs involving the scoped
  skills. Matching adds a coverage measure (shared words over the shorter
  description), so a short new description is caught inside a long existing
  one. Example: a skill-creator-style `release-it` ("ship it", deploy, push,
  publish) against the installed `ship`, which word-overlap alone scored 0.09
  and missed.
- **Same-name clashes:** the inventory reports another skill that shares a
  name with a scoped skill but differs from it. Two skills count as copies of
  one skill only on evidence: identical content, or a description or SKILL.md
  body that mostly matches (word Jaccard ≥ 0.5). The body check matters
  because an audit's usual change is a description rewrite, after which the
  stale install keeps the same body. The line names the effect:
  - a stale installed copy (reinstall);
  - a named copy of a repository skill (report-only, fix the source);
  - drifted copies (ask which is the source);
  - only the name shared with a repository skill (ask: stale copy or different
    skill);
  - a different skill with the same name (propose a rename, never reinstall
    over it);
  - namespaced plugin or synced skills (both load).
  
  The status lines use the same rule in both modes, so they and the same-name
  lines agree.
  
  An unrelated neighbour never makes the scoped skill report-only. Identical
  installed copies are listed as `copies`, to reinstall after edits.
- **Trigger tests:** a named scope always adds a `without` set (neighbours
  alone), which shows whether the scoped skill takes requests from existing
  skills.

Live check (one headless Opus session, isolated environment): `/skill-audit
.claude/skills/release-it` on a skill-creator-style release skill.
- The inventory read 72 installed skills as neighbours and flagged
  `release-it <> ship` (cover 0.38).
- Reading descriptions, the agent also found that "publish" would compete with
  the installed LinkedIn and voice skills.
- It reported no same-name clash, made a per-root snapshot and a branch, edited
  nothing, proposed retiring the skill in favour of `ship` (or three fixes if
  kept), and stopped for approval.
- Its trigger plan had only before and after sets, because it did not treat a
  skill already in `.claude/skills` as "new". SKILL.md now requires the
  `without` set for every named scope.

An earlier attempt was run with a Bash allowlist that rejected the agent's first
compound command. The agent then had no Bash, checked the lint rules by
reading, marked the script results NOT RUN, and still found the collision.

`/skill-audit collection` covers everything installed. Editing
remains limited to the scope.

## Limits

Collision candidates come from shared words and quoted triggers; the agent
still judges semantic overlap the word lists miss. Trigger tests need the
`claude` CLI. The 100-line contents rule and voice rules come from Anthropic's
published guidance; the trigger lessons come from three runs per case on this
collection, not a general benchmark.
