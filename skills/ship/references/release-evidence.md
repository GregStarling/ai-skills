# Release evidence

Use this format when a release job or agent already has machine-readable measurements. Pipe JSON to `validate-proof.mjs --evidence -`, or pass the path to the receipt. It performs no publication, provider requests, or writes. A project can adapt existing output with its own tools. Keep original evidence links or file paths. For browser or manual checks, record the actual observation and its source.

A release receipt names the intended `kind` (`repository`, `package`, or `application`), full released Git `revision`, and `target`. Use the same unambiguous target for readback and behavior verification, such as the remote ref, registry/package@version, or deployment URL. Set `observedAt` to the recorded UTC time the destination verification completed, with seconds, an optional 1–3 fractional digits and a final `Z`. The comparison's expected values come from the release requirements.

This example describes a repository release. The SHA and evidence filenames illustrate the shape.

```json
{
  "kind": "repository",
  "revision": "a72ad6282fb799ce22a48e6ed7d560636d7b1930",
  "target": "origin/main",
  "observedAt": "2026-10-29T14:05:00Z",
  "checks": "local-checks.json",
  "ci": { "required": ["test"], "runs": "ci-runs.json" },
  "publish": "remote-readback.json",
  "live": "published-cli.json"
}
```

Each stage may be embedded directly or supplied as a JSON filename relative to the receipt. With standard input, paths are relative to the working directory. An external file serves as its own evidence reference. Inline entries need an `evidence` path or link. CI also accepts the provider's `url` or `html_url`.

| Input | Observations |
| --- | --- |
| checks | Array of required local results, each with a specific `name`, tested `revision`, and numeric `exitCode`. A clean committed-tree check can set `scope` to `git-tree` when its result depends solely on repository contents. Run the formatter in the release checkout so it can compare both Git trees after a squash. |
| ci | `required` names the checks required by release configuration. `runs` supplies the final provider results, each with `name` or `workflowName`, `headSha` or `head_sha`, `status`, `conclusion`, and evidence. For example, the result of `gh run view --json workflowName,headSha,status,conclusion,url` can be placed in the array. Supply one unambiguous result per required name and commit. If CI is genuinely absent, use an object with a `notConfigured` reason and configuration evidence. |
| publish | Release target readback containing the observed `target`, full `revision`, and evidence. When including a publication `status`, its successful value is `published`. |
| deploy | Application deployment receipt with observed `target`, serving `revision`, `status` of `success`, and evidence. For repository or package targets whose configuration requires a separate deployment, set `deploymentRequired` to `true` in the release receipt and supply the deployment result. |
| live | Destination check with observed `target`, `revision`, evidence, and a nonempty array of named `assertions` holding `expected` and `observed` JSON values. An available process `exitCode` must be zero as well. For a package install, the same observed SHA-256/SHA-512 digest in `publish.digest` and `live.digest` can establish the artifact identity when the installed package exposes no Git revision. |

If CI ran on a separate provider merge result, include `ci.mergeResult` with the observed `releasedRevision`, `checkedRevision`, and provider mapping `evidence`. The formatter also checks that the two commits have the same Git tree. Reserve this for a provider-confirmed association with the required release checks.

A local check and a destination result might contain these measurements:

```json
[{"name":"npm test","revision":"a72ad6282fb799ce22a48e6ed7d560636d7b1930","exitCode":0}]
```

```json
{
  "target": "origin/main",
  "revision": "a72ad6282fb799ce22a48e6ed7d560636d7b1930",
  "exitCode": 0,
  "assertions": [{"name":"installed CLI counts unread items","expected":2,"observed":2}]
}
```

The helper copies `observedAt` into the proof's `at=` field. Missing, invalid or future observation times block success. A historical receipt remains evidence as of its original time. There is no fixed expiration period. Recheck a mutable destination when the release task calls for its current state.

Incomplete observations produce `SHIP BLOCKED` and exit 2. To report a known interruption before all stage receipts exist, supply `blocked` with `stage`, `reason`, `evidence` and `next`, plus the known `revision` or null before a commit exists. Unreadable or malformed top-level input exits 1. The original line-validation invocation continues to accept existing proof and blocked lines.
