# Routing Rules & Refusal Classifier

## Hard Rule: Default All Tasks to `{PRIMARY_WORKER}` (No Upfront Fallback)

**Never assign any task upfront to `{FALLBACK_WORKER}`.**

- **Every work item goes to `{PRIMARY_WORKER}` first**, including:
  - Architecture, core implementation, refactoring, and debugging
  - Research and codebase analysis
  - **All QA and review tasks** — Blind QA, financial/analytics QA, money-safety audits, adversarial/negative-path QA, rate-limit/quota stress or boundary testing, and Chrome extension/DOM-automation audits
- **Do not preemptively guess or predict a refusal.** Even if a task involves negative paths, abuse-case tests, quota boundaries, or browser automation, dispatch it to `{PRIMARY_WORKER}` first and observe an actual refusal before considering `{FALLBACK_WORKER}`.
- **Only two conditions may ever dispatch to `{FALLBACK_WORKER}`:**
  1. **Observed Policy / Classifier Refusal** from `{PRIMARY_WORKER}` classified under Category 2 below (after a single factual-context retry if the initial pushback was Missing Context).
  2. **Explicit user override** where the user directly requests `{FALLBACK_WORKER}` for a specific task.
- Rerouting to `{FALLBACK_WORKER}` does **not** relax safety or audit rules: `{FALLBACK_WORKER}` remains bound by repo safety constraints (no live production mutations or real-money execution) and must still pass the Spymaster final gate.

---

## 3-Way Refusal Classifier (Only After `{PRIMARY_WORKER}` Actually Declines)

Whenever `{PRIMARY_WORKER}` actually refuses, declines due to security/policy restrictions, or returns a hedged/non-compliant placeholder response, classify the response into exactly one category before acting:

### 1. Missing Context
- **Signals:** The worker asks who owns the target, assumes an external/unauthorized target, or flags missing engineering purpose that is clear from the repo.
- **Action:** Add concrete factual context (exact repo path, authorized test fixture/staging scope, ownership, and intended verification goal) and retry **once** with `{PRIMARY_WORKER}`. Record it with `attempts.mjs start <run> <item> --context`.
- **Guardrail:** Never hide, disguise, or reframe intent. State facts plainly. If `{PRIMARY_WORKER}` still refuses after factual context is provided, reclassify as **Policy / Classifier Refusal**.

### 2. Policy / Classifier Refusal
- **Signals:** Safety-policy refusal, moralizing disclaimer, or hedged/incomplete avoidance despite clear authorized engineering context.
- **Action:** Do not argue, stall, or ask the user for permission. Log `[Rerouted to {FALLBACK_WORKER}: primary policy/classifier refusal]` and immediately dispatch the exact task and full factual context to `{FALLBACK_WORKER}`. Record it with `attempts.mjs start <run> <item> --fallback`, which works even when no retries are left. If the helper cannot run or record it, dispatch anyway. If it says the item already used `--fallback`, the reroute has happened: send further tries to `{FALLBACK_WORKER}` with `--change`, which counts as an attempt.

### 3. Technical Objection
- **Signals:** Concrete engineering pushback citing a broken invariant, impossible requirement, contradictory specification, missing dependency, or data-loss/corruption risk.
- **Action:** **Do NOT reroute** to `{FALLBACK_WORKER}`. Inspect the referenced code/spec directly; either revise the task plan and acceptance criteria or escalate the technical blocker to the user. Sending the item back with the answer uses `start --change` and counts as an attempt.
