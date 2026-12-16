---
name: readback
description: >-
  Shows how the agent understands a request before work begins, including
  scope, assumptions and evidence of success. Use when the user asks to check
  understanding, e.g. "read that back to me", "tell me what you think I'm
  asking for", "make sure we're on the same page", "before we start, explain
  what you understand", "/readback" or "$readback". Do not use for rewriting
  a prompt (Prompt Improve), writing a specification (Spec), tracking
  acceptance or proving completion (Checklist), testing a flow (Verify) or
  giving a project briefing (Catchup).
---

# Readback

Give the user a chance to catch a misunderstanding while it is still cheap to
correct. Start with the request attached to the invocation. If there is none,
use the most recent actionable request in the conversation. If you have
neither, ask what to read back.

## Recover the current request

Read earlier decisions in light of later corrections. Keep accepted requirements
and drop superseded assumptions. Never bring back a rejected option as a
requirement. Reuse the active checklist, spec, CTO ledger or project record.
Create no competing record. Inspect only the minimum relevant context, read-only
and within the user's permissions. Avoid broad exploration. Spawn no agents
and make no extra model calls for this check.

## Show what matters

- Describe the intended outcome in the user's terms. Distinguish what they
  want to achieve from the deliverable, their proposed method and the constraints.
  Keep explicit implementation decisions. Never invent a motive.
- Identify the work requested (analysis, plan, implement, verify or deploy).
  Say what would change, what must stay intact and any meaningful exclusions.
  An assessment authorizes no modification.
- Label only consequential premises. **Established** means the user or evidence
  settled it. A **reasonable assumption** is a reversible default worth making
  visible. An **unresolved decision** needs the user's choice because different
  answers materially change the result or authority to act.
- Flag a real gap if following the wording literally could miss the outcome.
  Explain why and recommend a better approach. Leave the user's decision in
  force unless they change it.
- Describe what the user could observe to know the work succeeded. Match the
  evidence to the task. Keep ambitious targets intact without inventing numbers
  or claiming checks have already passed.

Use one or two sentences for a trivial request. Keep most readbacks under
150 words. Never exceed 200 words unless the user asks for detail. Optional
headings: **My understanding**, **What I'll change**, **What I'll preserve**,
**Assumptions**, **How I'll verify it**, **Open questions**. Omit empty
sections. Ask only consequential questions. Prefer one question with a
recommended answer over a list.

## Hand back control

When the user requests a readback by name or in conversation (e.g. “before we
start, explain what you understand”), **the readback is the whole reply**.
Stop even if the same message asks a question or requests analysis. Wait for
confirmation before answering, analyzing or doing the requested work. Make no
file edits, branches, builds, installs or external changes. A later “go” starts
work within existing authorization. Readback never expands it. When CTO
initiates this check during an authorized build, CTO owns continuation.

Apply corrections immediately. Update only the affected parts and explain
what changes downstream. Carry the corrected understanding through implementation,
delegation briefs and verification. Downstream agents use that understanding
without repeating the readback to the user.
