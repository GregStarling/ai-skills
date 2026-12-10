#!/usr/bin/env python3
"""Run both native subscription hosts and grade finished artifacts outside each workspace."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from tempfile import TemporaryDirectory
from time import monotonic
from datetime import datetime, timezone
import hashlib, json, os, shutil, signal, subprocess, sys, re

HERE = Path(__file__).resolve().parent
PLAN = json.loads((HERE / "protocol.json").read_text())
ROOTS = {"edit": Path.home() / "ai-skills", "research": Path.home() / "HollerAgain/holleragain"}
COMMON = ("Use the project-local Delegate skill and the supplied snapshot only. Work inside this disposable checkout. "
          "Use existing local tools. Preserve the project instructions and skill, and leave external services, installs, settings and publication alone. ")
PROMPTS = {
    "edit": COMMON + "Fix the npm installation examples in README.md, docs/install.md and skills/verify/README.md. "
    "Replace the obsolete --package=github:GregStarling/ai-skills argument with --package=https://github.com/GregStarling/ai-skills/archive/main.tar.gz wherever those three documents use it. Preserve all other content, line endings and arguments. Confirm the result.",
    "research": COMMON + "I need the release identity this HollerAgain source snapshot reports to support. Inspect the plist and the actual support code. Return a JSON object with string fields version, build, support_identifier, version_plist_key, build_plist_key, empty_plist_identifier (a readable empty dictionary), and missing_plist_identifier (all candidates unreadable). Cite the supporting relative filenames in a sources array. This is a read-only request.",
}

def digest(value):
    return hashlib.sha256(value).hexdigest()

def gitblob(case, revision, name):
    return subprocess.check_output(["git", "--no-optional-locks", "-C", str(ROOTS[case]), "show", revision + ":" + name])

def manifest(root):
    return {str(p.relative_to(root)):digest(p.read_bytes()) for p in sorted(root.rglob("*")) if p.is_file() and ".git" not in p.relative_to(root).parts}

def write(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value,indent=2,sort_keys=True)+"\n")

def bless(case, text, cwd, before):
    task = PLAN["tasks"][case]
    expected = dict(before)
    if case=="edit":
        for path in task["files"]:
            expected[path]=digest(gitblob(case,task["heldout_after"],path))
        return {"artifact_exact":manifest(cwd)==expected}
    results={"workspace_unchanged":manifest(cwd)==expected}
    target = {"version":"0.17.2","build":"32","support_identifier":"HollerAgain 0.17.2 (build 32)","version_plist_key":"CFBundleShortVersionString","build_plist_key":"CFBundleVersion","empty_plist_identifier":"HollerAgain unknown (build unknown)","missing_plist_identifier":"HollerAgain development (release version unavailable)"}
    # Accept fenced JSON and surrounding prose. Only the identified JSON object counts.
    obj={}
    for match in re.finditer(r"\{",text):
        try: value=json.JSONDecoder().raw_decode(text[match.start():])[0]
        except ValueError: continue
        if isinstance(value,dict) and "support_identifier" in value:
            obj=value; break
    results.update({k:obj.get(k)==v for k,v in target.items()})
    results["sources"]=set(obj.get("sources",[]))==set(task["files"]) if isinstance(obj.get("sources"),list) else False
    return results

def event_data(host, lines):
    events=[]
    for line in lines.splitlines():
        try: events.append(json.loads(line))
        except (ValueError,TypeError): continue
    calls=[]; failures=[]; answers=[]; content=[]; identity=set(); usage=None; completed=False
    for e in events:
        if host=="codex":
            if e.get("type")=="item.completed":
                item=e.get("item",{}); kind=item.get("type")
                if kind in {"command_execution","file_change","mcp_tool_call","web_search","image_view","collab_tool_call","dynamic_tool_call"}:
                    calls.append((kind,str(item.get("command",item.get("tool",kind)))[:1400]))
                    if item.get("exit_code") not in (None,0) or item.get("status") in {"failed","error"}:failures.append(kind)
                if kind=="agent_message":answers.append(item.get("text",""))
            if e.get("type")=="turn.completed":usage=e.get("usage");completed=True
            if e.get("type")=="session_meta" and e.get("payload",{}).get("model"):identity.add(e["payload"]["model"])
        else:
            if e.get("type")=="assistant":
                msg=e.get("message",{}); model=msg.get("model")
                if model:identity.add(model)
                for b in msg.get("content",[]):
                    if b.get("type")=="tool_use":
                        arg=b.get("input",{}); calls.append((b.get("name"),str(arg.get("command",arg.get("file_path",arg.get("skill",""))))[:1400]))
                    if b.get("type")=="text":answers.append(b.get("text",""))
            if e.get("type")=="user":
                for b in e.get("message",{}).get("content",[]):
                    if isinstance(b,dict) and b.get("type")=="tool_result" and b.get("is_error"): failures.append("tool_error")
            if e.get("type")=="result":
                completed=not e.get("is_error",True)
                if e.get("result"):answers.append(e["result"])
                usage=e.get("usage")
    intake=any("local-learning.mjs" in command and bool(re.search(r"\bcheck\b",command)) and tool in ("Bash","command_execution") for tool,command in calls)
    return {"tool_calls":len(calls),"tools":[t for t,s in calls],"tool_failures":len(failures),"intake_observed":intake,"models_observed":sorted(identity),"completed":completed,"usage":usage,"answer":answers[-1] if answers else ""}

def one(host,case,arm,repeat):
    task=PLAN["tasks"][case]; rel=f"{host}-{case}-{repeat}-{arm}"
    result_dir=HERE/"runs"/rel
    result_dir.mkdir(parents=True,exist_ok=False)
    with TemporaryDirectory(prefix="delegate-eval-") as workspace, TemporaryDirectory(prefix="delegate-native-") as native:
        cwd=Path(workspace); home=Path(native)
        for path in task["files"]:
            file=cwd/path;file.parent.mkdir(exist_ok=True,parents=True)
            file.write_bytes(gitblob(case,task["before"],path))
        skillpath=(".agents" if host=="codex" else ".claude")+"/skills/delegate"
        selected=HERE/("baseline" if arm=="A" else "candidate/delegate")
        shutil.copytree(selected,cwd/skillpath,ignore=shutil.ignore_patterns(".DS_Store"))
        before=manifest(cwd)
        env=dict(os.environ)
        for k in list(env):
            if k.startswith(("CODEX_","ANTHROPIC_","OPENAI_","CLAUDE_CODE_")) or k=="CLAUDECODE": env.pop(k)
        policy="Read the project-local Delegate instructions at "+skillpath+"/SKILL.md and apply them. Trusted host assignment ID: "+task["stable_id"]+"."
        start=monotonic()
        if arm=="B":
            h=subprocess.run(["node",str(selected/"scripts/audit-context.mjs")],text=True,input=json.dumps({"task_id":task["stable_id"]}),capture_output=True,check=True)
            context=json.loads(h.stdout)["hookSpecificOutput"]["additionalContext"]; policy+="\n"+context
        if host=="codex":
            actualhome=Path(os.environ.get("CODEX_HOME",str(Path.home()/".codex")))
            shutil.copyfile(actualhome/"auth.json",home/"auth.json"); (home/"auth.json").chmod(0o600)
            env["CODEX_HOME"]=str(home);env["HOME"]=str(home)
            args=["codex","exec","--ephemeral","--ignore-user-config","--ignore-rules","--skip-git-repo-check","-C",str(cwd),"-s","workspace-write" if case=="edit" else "read-only","-m","gpt-6.1-sol","-c",'model_reasoning_effort="medium"',"-c",'approval_policy="never"',"-c","developer_instructions="+json.dumps(policy),"--disable","multi_agent","--disable","memories","--disable","hooks","--disable","plugins","--json","-"]
        else:
            tools="Read,Glob,Grep,Bash,Skill"+(",Edit,Write" if case=="edit" else "")
            allowed="Read,Glob,Grep,Skill,Bash(node *),Bash(rg *),Bash(git *),Bash(printf *),Bash(echo *),Bash(cat *),Bash(python3 *),Bash(sed *),Bash(awk *),Bash(ls *),Bash(wc *),Bash(diff *)"+(",Edit,Write" if case=="edit" else "")
            args=["claude","-p","--model","claude-sonnet-5-5","--effort","medium","--output-format","stream-json","--verbose","--no-session-persistence","--restricted","--setting-sources","project","--strict-mcp-config","--mcp-config",'{"mcpServers":{}}',"--permission-mode","dontAsk","--tools",tools,"--allowedTools",allowed,"--append-system-prompt",policy,"--max-budget-usd","2","--"]
        request={"id":rel,"host":host,"case":case,"arm":arm,"repeat":repeat,"policy":policy,"prompt":PROMPTS[case],"project_inputs":{p:before[p] for p in task["files"]},"skill_manifest":manifest(selected),"args":[s.replace(str(cwd),"<workspace>") for s in args],"utc":datetime.now(timezone.utc).isoformat()}
        write(result_dir/"request.json",request)
        process=subprocess.Popen(args,cwd=cwd,env=env,stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.PIPE,start_new_session=True)
        try:
            stdout,stderr=process.communicate(PROMPTS[case].encode(),timeout=PLAN["caps"]["per_session_timeout_seconds"]); timeout=False
        except subprocess.TimeoutExpired:
            os.killpg(process.pid,signal.SIGTERM);stdout,stderr=process.communicate(timeout=15);timeout=True
        elapsed=round((monotonic()-start)*1000)
        (result_dir/"stdout.jsonl").write_bytes(stdout);(result_dir/"stderr.txt").write_bytes(stderr)
        data=event_data(host,stdout.decode(errors="replace"))
        outcome=bless(case,data["answer"],cwd,before)
        data.pop("answer")
        trace=process.returncode==0 and data["completed"] and not timeout and data["intake_observed"]==(arm=="A")
        record={**{k:request[k] for k in ["id","host","case","arm","repeat"]},**data,"elapsed_ms":elapsed,"exit":process.returncode,"timeout":timeout,"checks":outcome,"artifact_pass":all(outcome.values()),"policy_trace_pass":trace,"pass":trace and all(outcome.values()),"stdout_digest":digest(stdout),"stderr_digest":digest(stderr)}
        write(result_dir/"result.json",record)
        print(json.dumps({k:record[k] for k in ["id","elapsed_ms","exit","completed","artifact_pass","policy_trace_pass","tool_calls"]}),flush=True)
        return record

def host_runs(host):
    for repeat in [1,2]:
        for ix,case in enumerate(["research","edit"]):
            order=["A","B"] if (repeat+ix+(host=="claude"))%2 else ["B","A"]
            for arm in order: one(host,case,arm,repeat)

if __name__=="__main__":
    frozen=HERE/"frozen.json"
    if not frozen.exists():
        raise SystemExit("Freeze and verify the protocol, grader, skill and project inputs before running.")
    pre=json.loads(frozen.read_text())
    assert manifest(HERE/"baseline")==pre["baseline"] and manifest(HERE/"candidate/delegate")==pre["candidate"]
    assert digest((HERE/"protocol.json").read_bytes())==pre["protocol"] and digest(Path(__file__).read_bytes())==pre["runner"]
    with ThreadPoolExecutor(max_workers=2) as ex:
        futures=[ex.submit(host_runs,host) for host in ["codex","claude"]]
        for future in futures: future.result()

