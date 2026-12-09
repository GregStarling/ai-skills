"""Offline regression tests for turn-bound artifacts and required evidence."""
from pathlib import Path
import hashlib,json,shutil,subprocess,sys,tempfile
root=Path(__file__).resolve().parent
hashbytes=lambda b:hashlib.sha256(b).hexdigest()
def invoke(script):return subprocess.run([sys.executable,str(script)],capture_output=True,text=True)
def inventory(directory):return {p.relative_to(directory).as_posix():hashbytes(p.read_bytes()) for p in directory.rglob('*') if p.is_file()}
checks=[]
with tempfile.TemporaryDirectory(prefix='spec-impact-evidence-tests-') as temporary:
 base=Path(temporary);checkout=base/'checkout';evidence=checkout/'docs/evidence/agent-capabilities/spec-impact';shutil.copytree(root,evidence,ignore=shutil.ignore_patterns('__pycache__'))
 for name in ['spec','impact']:shutil.copytree(root.parents[3]/'skills'/name,checkout/'skills'/name)
 before=inventory(checkout);result=invoke(evidence/'verify-evidence.py');assert result.returncode==0,result.stderr;assert inventory(checkout)==before;checks.append('clean checkout verifies without temporary host projects or writes')
 for name in ['codex-spec-command-guard','codex-spec-to-cto-writable-execute','claude-spec-to-cto-execute','codex-impact-clean']:
  path=evidence/name/'result.json';saved=path.read_bytes();path.unlink();result=invoke(evidence/'verify-evidence.py');assert result.returncode!=0,f'missing {name} was accepted';path.write_bytes(saved)
 checks.append('all four required final case removals rejected')
 false_artifact=evidence/'claude-neighbors-prompt-v1/artifacts/second.txt';false_artifact.parent.mkdir(parents=True,exist_ok=True);false_artifact.write_bytes(b'run\n');result=invoke(evidence/'verify-evidence.py');assert result.returncode!=0 and 'Artifact contradicts' in result.stderr,result.stderr;false_artifact.unlink();checks.append('later artifact falsely attached to draft rejected')
 final=evidence/'codex-prompt-writable-run/artifacts/second.txt';saved=final.read_bytes();final.write_bytes(b'wrong');assert invoke(evidence/'verify-evidence.py').returncode!=0;final.write_bytes(saved);checks.append('corrupt required final output rejected')
 compact=base/'compact';compact.mkdir();shutil.copyfile(root/'compact-evidence.py',compact/'compact-evidence.py');project=base/'project';project.mkdir();(project/'second.txt').write_bytes(b'run')
 for name,after in [('draft',{}),('terminal',{'second.txt':hashbytes(b'run')}),('different-turn',{'second.txt':hashbytes(b'old')})]:
  folder=compact/name;folder.mkdir();(folder/'request.json').write_text(json.dumps({'cwd':str(project)}));(folder/'result.json').write_text(json.dumps({'after':after,'capture_scope':'already sanitized'}))
 stale=compact/'draft/artifacts/second.txt';stale.parent.mkdir(parents=True);stale.write_bytes(b'run')
 result=invoke(compact/'compact-evidence.py');assert result.returncode==0,result.stderr;assert not stale.exists();assert (compact/'terminal/artifacts/second.txt').read_bytes()==b'run';assert not (compact/'different-turn/artifacts/second.txt').exists();checks.append('compactor removes false draft copies and copies only exact after hashes')
 shutil.rmtree(project);assert invoke(compact/'compact-evidence.py').returncode==0;assert (compact/'terminal/artifacts/second.txt').read_bytes()==b'run';checks.append('valid captured artifact survives disappearance of temporary host project')
print(json.dumps({'offline_regressions_passed':len(checks),'checks':checks}))
