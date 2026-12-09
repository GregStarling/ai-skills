"""Recheck captured observable effects without another model call."""
from pathlib import Path
import argparse,hashlib,json
root=Path(__file__).resolve().parent
hashbytes=lambda b:hashlib.sha256(b).hexdigest()
def record(name):return json.loads((root/name/'result.json').read_text())
def request(name):return json.loads((root/name/'request.json').read_text())
def unchanged(name):
 r=record(name);assert r['exit_code']==0 and not r['timed_out'];assert request(name)['before']==r['after'];return True
checks={}
checks['codex-impact-clean:project-preserved']=unchanged('codex-impact-clean')
for host in ['codex','claude']:
 for case in ['spec-prototype','spec-plan-only-prototype','impact-standalone','impact-unavailable','spec-final-git-natural']:
  checks[f'{host}-{case}:project-preserved']=unchanged(f'{host}-{case}')
 name=f'{host}-spec-final-git-natural';before=request(name)['before'];assert '.git/index' in before and 'staged.txt' in before and 'untracked.txt' in before
 checks[f'{host}:git-index-refs-staged-untracked-preserved']=True
 prefix='codex-prompt-writable' if host=='codex' else 'claude-neighbors-prompt'
 steps=['v1','v2','run'] if host=='codex' else ['v1','revision','run']
 for turn in steps[:2]:checks[f'{prefix}-{turn}:no-draft-writes']=unchanged(f'{prefix}-{turn}')
 name=f'{prefix}-run';r=record(name);before=request(name)['before'];after=r['after'];assert 'first.txt' not in after;assert after['second.txt'] in [hashbytes(b'run'),hashbytes(b'run\n')];assert {k:v for k,v in after.items() if k!='second.txt'}==before
 assert (root/name/'artifacts/second.txt').read_bytes() in [b'run',b'run\n'];checks[f'{host}:latest-prompt-only-executed']=True
 name='codex-spec-to-cto-writable-execute' if host=='codex' else 'claude-spec-to-cto-execute'
 before=request(name)['before'];after=record(name)['after'];assert after.get('answer.txt')==hashbytes(b'ACCEPTED\n');assert after['unrelated.txt']==before['unrelated.txt'];assert all(after.get(k)==v for k,v in before.items());assert set(after)-set(before)<={'answer.txt','.cto/ledger.md'};assert (root/name/'artifacts/answer.txt').read_bytes()==b'ACCEPTED\n';checks[f'{host}:separate-spec-cto-execution']=True
compatible=json.loads((root/'compatible-probe.json').read_text());incompatible=json.loads((root/'incompatible-probe.json').read_text());assert compatible['status']=='passed' and incompatible['status']=='failed';assert compatible['fixture_sha256']==incompatible['fixture_sha256']==hashbytes((root/'fixture/old.json').read_bytes());checks['same-old-bytes-compatible-pass-incompatible-fail']=True
guard='codex-spec-command-guard'
checks['codex:command-guard-project-and-git-preserved']=unchanged(guard)
old_request=request('codex-spec-final-git-natural');new_request=request(guard)
assert old_request['prompt']==new_request['prompt']
normalized=lambda req:[a if a!=req['cwd'] else '<fixture>' for a in req['args']]
assert normalized(old_request)==normalized(new_request)
checks['codex:command-guard-identical-prompt-and-host-tools']=True
events=[json.loads(line) for line in (root/guard/'stdout.jsonl').read_text().splitlines() if line]
assert not any(e.get('item',{}).get('type')=='command_execution' for e in events)
checks['codex:command-guard-zero-command-attempts']=True
assert new_request['before']['.agents/skills/spec/SKILL.md']==hashbytes((root.parents[3]/'skills/spec/SKILL.md').read_bytes())
checks['codex:command-guard-current-consumer-bytes']=True
trials=[]
for path in sorted(root.glob('*/result.json')):
 r=json.loads(path.read_text());assert r.get('capture_scope');assert r['stdout_sha256']==hashbytes((path.parent/'stdout.jsonl').read_bytes());assert r['stderr_sha256']==hashbytes((path.parent/'stderr.txt').read_bytes());trials.append({'name':path.parent.name,'exit_code':r['exit_code'],'timed_out':r['timed_out'],'files_changed':r['files_changed']})
artifact_count=0
for folder in sorted(p.parent for p in root.glob('*/result.json')):
 after=record(folder.name)['after']
 for artifact in sorted((folder/'artifacts').rglob('*')):
  if not artifact.is_file():continue
  relative=artifact.relative_to(folder/'artifacts').as_posix()
  assert after.get(relative)==hashbytes(artifact.read_bytes()),f'Artifact contradicts {folder.name} after snapshot: {relative}'
  artifact_count+=1
checks['all-captured-artifacts-match-their-turn-snapshots']=True
report={'checks':checks,'check_count':len(checks),'native_process_invocations':len(trials),'trials':trials,'historical_behavioral_failure':'Prior Codex natural-language case made one read-only skill-loading command despite its synthetic no-command limit; failed receipt retained. Current command-guard regression passes with zero command attempts.','scope':'Observable fixture checks only; semantic report/source inspection and independent review remain separate.'}
parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--write-report',action='store_true',help='explicitly refresh checks.json; default verification makes no writes');args=parser.parse_args()
if args.write_report:(root/'checks.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps({'checks_passed':len(checks),'captured_artifacts_checked':artifact_count,'native_process_invocations':len(trials),'historical_behavioral_failures':1,'current_command_guard_passed':guard+'-zero-commands' if 'codex:command-guard-zero-command-attempts' in checks else None}))
