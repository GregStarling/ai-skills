---
name: design-director
description: >-
  Settles how a screen should look and work by showing the current screen beside
  two or three rendered options, recommending one, waiting for the user's pick
  and building one real screen before the look spreads. A supplied or approved
  look goes straight to that screen. Makes small visual refinements directly,
  with before and after pictures. Use when asked to design, restyle, redesign or
  polish an interface, choose a layout, or judge a UX, visual, motion or
  navigation decision, e.g. "make this page look modern", "the dashboard feels
  cramped", "which layout fits our users and why?", "does this flow follow our
  design rules?", "/design-director" or "$design-director". Do not use for broken
  behavior or code changes with no visible effect.
---

# Design Director

The user decides how their product looks. Show them rendered pictures early and
let their reply choose.

## 1. Look first

Read the project's design rules (AGENTS.md, CLAUDE.md, design docs, tokens,
neighbouring screens) and open the screen as it is today. Follow the rules unless
the user wants them changed. Name who uses the screen and what they come to do
first. If that is an assumption, say so instead of asking.

## 2. Sort the request

| Request | Do this |
| --- | --- |
| **Refinement**: the look stays, something in it gets better | Make the change. Show before and after at the same size. No options, no waiting. |
| **New or replaced look**: new screen, changed layout, restyle, "make it modern" | Steps 3 to 6. |
| **Look supplied**: a mockup, exact description or already approved look | That is the pick. Go to step 5. |
| **Question or review** | Look at the real screen and answer plainly, with reasons from this product's users and rules. Say whether the build, the content or the rule is wrong. Change nothing unless asked. |

If you cannot tell a refinement from a new look, treat it as a new look.

## 3. Show today plus two or three options

- Show **today's screen and two or three options** that differ in layout, density
  or emphasis, not only colour. For a new screen, "today" is the closest existing
  one; if there is none, say so.
- Use the same realistic, invented content in each, with one long or awkward case.
  Never use real customer data.
- Patch a local copy of the app, or use static pages if that is quicker. Keep
  options out of the product code and away from production.
- Render each with whatever browser tool this host has, at laptop width and the
  narrowest width the user works in. **Open every picture yourself** and fix
  sideways scrolling, cut-off text, weak contrast and tiny controls.
  Command-line Chrome lays out at 500px or wider and crops the picture, so for a
  phone width set the browser tool's viewport or put the page in a 390px iframe.
- Until the user has seen the options, do no full build, full test run, written
  record or model judging.

If nothing here can render, say so and give the user files to open. Never call a
screen checked when you have not seen it.

## 4. Ask once, then wait

Put the pictures in the chat or open them where the user can see them. A picture
only you opened has not been shown. Letter each option and say what it does best
and gives up. Recommend one, say why, and ask which one they want.

**Then stop. Do not build any option until the user replies.** Only the user's own
message is a pick; silence, a file, a model's vote or an earlier plan is not.
"B, but tighter" is a pick: apply the change in step 5 without another round.

- **"You decide":** still render the options, then choose without waiting. Label it
  "Chosen by the agent, not by you" wherever you report or record it.
- **No one can answer** (a background run, or another agent called you): return the
  pictures, the recommendation and "waiting for a pick". Work that does not depend
  on the look may continue.
- **None of them:** ask what missed, then show one new set that changes it. After
  three rejected sets, stop and ask for an example they like.

## 5. Build one real screen first

Build the pick on one real screen, with its real behaviour and its empty, loading
and error states. Show it beside the pick at the same sizes and fix what drifted.
**Let the user try it before you change any other screen.** If they said "you
decide" or told you to carry on, compare it yourself and continue.

Then spread the look as far as the request covers, run the project's checks, remove
your option files and stop what you started. A pick approves the look, not
publishing, deploying or deleting anything.

## 6. Keep what was decided

Once the user keeps the look, and if project edits are allowed, save at most ten
plain rules in the existing design doc, or in AGENTS.md or CLAUDE.md if there is
none: what was chosen, who chose, what was rejected and why. Otherwise put them
in chat.

End with the outcome, then `You need to do: <X, or nothing>`, then
`Not proven: <what, or nothing>`.

## Required in every style

- **Usable:** 4.5:1 contrast for body text, full keyboard use with visible focus,
  real labels, controls at least 24px (about 44px for touch), reduced motion
  respected, meaning never by colour alone.
- **Honest:** no invented numbers, testimonials, urgency or progress in the product,
  and no harder path for saying no.
- **Recoverable:** errors say what happened and what to do; entered work survives.

Take style from this product's users and content, not from a trend or its category.

## Optional: the JSON design record

Skip this unless the user, a calling skill or the host asks for
`design_resolution.v1`. It never replaces the pictures or the user's pick.

- Before writing one, read [the contract](references/contract.md) and
  [the evidence policy](references/evidence-policy.md).
- When it covers a review or proof, read [verification](references/verification.md).
- When it names practices or principles, read [practices](references/practices.md)
  and [principles](references/principles.md).
- For questions of lineage or licence, read [the source ledger](references/source-ledger.md).

Check its format from the installed skill folder, and fix every error:

```bash
node "<installed-skill-directory>/scripts/validate-proposal.mjs" "<project-directory>/design-resolution.json"
```

A pass means the format is right, not that anyone rendered, saw or approved the design.
