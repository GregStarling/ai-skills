# Collection audit

One manual pass that audits either one skill, typically one skill-creator just
made, or the whole collection. It checks how skills are written and whether they
compete, not whether they load. Either way the scope is checked against every
installed skill, so a single new skill cannot quietly take another skill's
requests or shadow its name. Anthropic's skill-authoring guidance is the standard;
where skill-creator's advice differs, the guidance wins and the report names
the rule. Mechanical fixes happen during the pass. Everything that changes how
a skill triggers or what it tells the agent waits for the user's approval.

`<skill-folder>` below is the installed skill-audit folder, which holds
`scripts/`. The review rules and the audit template named below are linked from
SKILL.md.

## Contents

- [1. Set the scope and protect the originals](#1-set-the-scope-and-protect-the-originals)
- [2. Inspect the relevant guidance](#2-inspect-the-relevant-guidance)
- [3. Fix the mechanical problems now](#3-fix-the-mechanical-problems-now)
- [4. Write AUDIT.md and stop](#4-write-auditmd-and-stop)
- [5. Apply approved changes and measure](#5-apply-approved-changes-and-measure)
- [6. Report](#6-report)

## 1. Set the scope and protect the originals

1. Use the named skill folders, or everything installed when the user asked for the collection.
2. Run `node <skill-folder>/scripts/inventory.mjs --lint [folders...]`. It checks scope, neighbours, duplicates, name clashes, trigger overlap and lint across the discovered collection. Keep fixes within the requested editable sources. For a generated file, report to its generator; for a synced or plugin-managed file, report upstream. Fix installed repository copies in their source. When names match but ownership is ambiguous, establish the source before changing it. Namespaced skills can coexist. Protect any user-designated read-only file.
3. Before the first edit, copy every editable skill into a fresh snapshot
   folder, `~/.agents/skill-backups/skill-audit-<YYYY-MM-DD>/<root>/<skill>`,
   where `<root>` is a short label for the folder it came from (add a suffix to
   the date folder if it exists). It is the backup and the source of the
   "before" copies for trigger tests. In a Git repository, also work on a new
   branch (`skill-audit/<YYYY-MM-DD>`) and leave unrelated changes alone.

## 2. Inspect the relevant guidance

1. Use the inventory’s lint findings. FAIL identifies a rule violation and WARN calls for judgment. The standalone `lint-skills.mjs` command can recheck a changed folder.
2. Read each in-scope SKILL.md. Open a linked reference when a proposed instruction change, a lint finding, or a potential collision depends on its contents. Consult the review rules for the authoring guidance behind a finding.
3. Check the scope against the collection. Read both descriptions of each
   collision candidate. Then scan the neighbours' descriptions for overlaps the
   word-based candidates miss. A collision is real when one plausible request
   fits both skills and neither description excludes it. Every same-name line is
   a finding, handled as its effect says. A rename of an editable skill in scope
   is a proposal like any other.
4. Look for procedures the agent re-derives each time (candidates for a
   script) and fixed outputs written freehand (candidates for a template).

## 3. Fix the mechanical problems now

On editable skills only, and nothing beyond these:

- add a contents list to any reference over 100 lines;
- add a when-to-read condition where SKILL.md names a reference without one,
  worded from what the reference actually covers;
- replace a reference-to-reference link by naming the second file in SKILL.md
  with its own condition;
- name an orphaned reference in SKILL.md with its condition, or list it in
  the report if it looks unused.

Rerun the lint. Descriptions, names, instructions and scripts are not
mechanical, even when the lint flags them.

## 4. Write AUDIT.md and stop

Write AUDIT.md in the audited repository's root, or next to the snapshot when
no repository is in scope. Follow the audit template; it fixes the sections,
numbering and trigger-test plan. Each proposed change is numbered with its
before and after text and the rule or evidence behind it.

End the turn in plain words: how many skills were audited of those found, lint
failures before and now, what was fixed, how many changes are proposed or
report-only, and the AUDIT.md path. Then `You need to do:` approve the proposals
by number, or nothing if there are none, and `Not proven:` what was not checked.
Apply nothing else until the user answers.

## 5. Apply approved changes and measure

1. Apply exactly the approved items. Rerun the lint; every editable skill
   passes or the report explains the remaining FAIL.
2. Write a trigger-test plan from the template's format. Cover each skill whose
   description changed, every skill in a named scope, and their collision
   neighbours: a prompt that should fire it, and a near miss that should fire
   the neighbour or nothing. Use real phrasing, not the skill's own name. Build
   flat folders that differ only in the changed skills:
   - `before`: the snapshot copies of the changed skills, plus current copies of
     the chosen neighbours;
   - `after`: the edited skills, plus the same neighbours;
   - `without`, always for a named scope: the neighbours alone. A neighbour case
     that scores lower in `before` or `after` than in `without` means the
     scoped skill is taking that neighbour's requests.
3. Run `node <skill-folder>/scripts/trigger-eval.mjs <plan.json> --dry-run`,
   tell the user the session count, then start the full run as a background
   command. It can outlast a foreground command limit. When it finishes, read
   its summary lines; `<plan>.results.json` keeps every finished session even
   if the run is interrupted. Sessions use the Claude Code login, so they count
   against the subscription's usage limits rather than an API bill.
   - If `claude` is unavailable (for example on Codex), report triggering as
     NOT RUN with the reason; never estimate it.
   - A `TRIGGER EVAL PARTIAL` line (usage limit, interruption, or errored
     sessions, which are listed but not scored) is reported as partial.
4. A change that lowers a skill's correct-trigger rate gets revised once and
   retested. If it still loses, restore the original text and report both
   results.

## 6. Report

Report what changed, the before/after scorecard (and without, for new skills),
collisions and same-name clashes with the rest of the collection, report-only
findings grouped by owner (generator, upstream source, repository), and
installed copies that need reinstalling. Put the outcome first, then
`You need to do: <what, or nothing>` and `Not proven: <what, or nothing>`. If
triggering was not measured, say so there with the reason.
