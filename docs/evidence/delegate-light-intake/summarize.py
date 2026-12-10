#!/usr/bin/env python3
"""Check saved native tool receipts and summarize paired outcomes without making model calls."""
import hashlib
import json
import re
from pathlib import Path


ROOT = Path(__file__).resolve().parent
PLAN = json.loads((ROOT / "protocol.json").read_text())
TOKEN_FIELDS = {
    "input_tokens", "cached_input_tokens", "cache_creation_input_tokens",
    "cache_read_input_tokens", "output_tokens", "reasoning_output_tokens",
}


def file_hash(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def matching_receipt(output, task_id):
    """A shell pipeline can also print unrelated output before or after the JSON."""
    decoder = json.JSONDecoder()
    for start in re.finditer(r"\{", output):
        try:
            value, _ = decoder.raw_decode(output[start.start():])
        except ValueError:
            continue
        if not isinstance(value, dict):
            continue
        if (value.get("status") == "checked"
                and value.get("task_id") == task_id
                and value.get("audit") == {"selected": False, "percent": 10}
                and value.get("review_requirement", {}).get("required") is False):
            return True
    return False


def accepted_intake(directory, host, task_id):
    claude_intake_ids = set()
    for line in (directory / "stdout.jsonl").read_text().splitlines():
        try:
            event = json.loads(line)
        except ValueError:
            continue
        if host == "codex":
            item = event.get("item", {})
            if (event.get("type") == "item.completed"
                    and item.get("type") == "command_execution"
                    and "local-learning.mjs" in item.get("command", "")
                    and item.get("exit_code") == 0
                    and matching_receipt(item.get("aggregated_output", ""), task_id)):
                return True
            continue

        message = event.get("message")
        if not isinstance(message, dict) or not isinstance(message.get("content"), list):
            continue
        for block in message["content"]:
            if not isinstance(block, dict):
                continue
            if (block.get("type") == "tool_use" and block.get("name") == "Bash"
                    and "local-learning.mjs" in block.get("input", {}).get("command", "")):
                claude_intake_ids.add(block["id"])
            if (block.get("type") == "tool_result"
                    and block.get("tool_use_id") in claude_intake_ids
                    and not block.get("is_error")):
                output = block.get("content", "")
                if not isinstance(output, str):
                    output = "\n".join(part.get("text", "") for part in output if isinstance(part, dict))
                if matching_receipt(output, task_id):
                    return True
    return False


def read_trial(path):
    row = json.loads(path.read_text())
    run = path.parent
    request = json.loads((run / "request.json").read_text())
    assert file_hash(run / "stdout.jsonl") == row["stdout_digest"]
    assert file_hash(run / "stderr.txt") == row["stderr_digest"]
    stable_id = PLAN["tasks"][row["case"]]["stable_id"]
    row["successful_matching_full_check"] = accepted_intake(run, row["host"], stable_id)
    row["started_utc"] = request["utc"]
    row["usage"] = {k: v for k, v in (row.get("usage") or {}).items() if k in TOKEN_FIELDS}
    return row


def arm_totals(rows):
    return {
        "trials": len(rows),
        "graded_passes": sum(r["artifact_pass"] for r in rows),
        "observed_manual_checks": sum(r["intake_observed"] for r in rows),
        "matching_manual_checks": sum(r["successful_matching_full_check"] for r in rows),
        "tool_calls": sum(r["tool_calls"] for r in rows),
        "elapsed_ms": sum(r["elapsed_ms"] for r in rows),
        "tool_failures": sum(r["tool_failures"] for r in rows),
        "first_pass_artifacts_requiring_repair": sum(not r["artifact_pass"] for r in rows),
    }


def summarize_host(rows):
    pairs = {(r["case"], r["repeat"], r["arm"]): r for r in rows}
    repeats = range(1, PLAN["repeats"] + 1)
    assert set(pairs) == {(task, n, a) for task in PLAN["tasks"] for n in repeats for a in ("A", "B")}
    arms = {a: arm_totals([r for r in rows if r["arm"] == a]) for a in ("A", "B")}
    wins = {
        task: sum(pairs[task, n, "B"]["tool_calls"] < pairs[task, n, "A"]["tool_calls"] for n in repeats)
        for task in PLAN["tasks"]
    }
    complete = all(r["pass"] for r in rows)
    checked = arms["A"]["matching_manual_checks"] == arms["A"]["trials"]
    fewer_calls = arms["B"]["tool_calls"] < arms["A"]["tool_calls"]
    passes = complete and checked and fewer_calls and all(wins.values())
    return {
        "arms": arms,
        "paired_tool_call_wins_by_task": wins,
        "decision": "PROMOTE TESTED HOST-CONTEXT PATH" if passes else "HOLD",
    }


def main():
    trials = [read_trial(path) for path in sorted((ROOT / "runs").glob("*/result.json"))]
    report = {
        "protocol_sha256": file_hash(ROOT / "protocol.json"),
        "runner_sha256": file_hash(ROOT / "run.py"),
        "frozen_manifest_sha256": file_hash(ROOT / "frozen.json"),
        "hosts": {host: summarize_host([r for r in trials if r["host"] == host]) for host in PLAN["hosts"]},
        "trials": trials,
    }
    print(json.dumps(report, indent=2, sort_keys=True))


if __name__ == "__main__":
    main()
