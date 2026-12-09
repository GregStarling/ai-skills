# Parallel work

Use one worker by default. Swarm only when all of these hold: at least two necessary independent workstreams, settled interfaces, disjoint ownership or isolated workspaces, less expected total model usage than sequential execution, and a coordinator who integrates the result and obtains required fresh frontier review. Time saved alone is insufficient.

Do not swarm a small task, unsettled architecture, repeatedly overlapping edits, a sequential dependency chain or one subtle bug needing a coherent mental model. Separate API endpoints may run in parallel. Frontend and backend may run together after agreeing on their interface. A full project usually needs several dependency-ordered waves.

Generating alternative solutions is a separate choice from dividing implementation work.
Use an additional candidate only when two plausible approaches differ on a material tradeoff
and the comparison could change the decision. Give each the same constraints and observable
success check. Record what would select one approach, and stop when the evidence settles it.
A settled edit or demonstrated repair can go directly to implementation under its existing
routing rule. Read the intake check for the review obligation, including sampled audits.
Comparing candidates still leaves any required fresh review of the final work.

Start with at most **three concurrent workers**. The normal ceiling is **five**, further limited by the host's available slots and any stricter project rule. Do not change host settings to reach these numbers. These are coordination defaults, not measured model-performance claims.

Finish prerequisite decisions before starting dependent work. Give each writer a concrete scope and acceptance check. Use new waves as capacity frees up; do not start idle workers, recursively delegate orchestration or create user-visible tasks as an implementation detail. Integrate the outputs and apply the shared review rule: economical checks/audits for research, fresh frontier review for implemented behavior. Parallel completion alone does not establish integration correctness.
