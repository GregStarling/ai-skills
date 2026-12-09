"""Keep only fixture task evidence; archive native raw captures outside the checkout."""
from pathlib import Path
import hashlib,json,os,shutil,tempfile
root=Path(__file__).resolve().parent
private=Path(tempfile.mkdtemp(prefix='spec-impact-private-traces-'));private.chmod(0o700)
def capture_artifacts(folder, result):
 req=json.loads((folder/'request.json').read_text());proj=Path(req['cwd'])
 for name in ['answer.txt','second.txt','first.txt','.cto/ledger.md']:
  expected=result['after'].get(name);out=folder/'artifacts'/name
  if out.is_file() and hashlib.sha256(out.read_bytes()).hexdigest()!=expected:
   out.unlink()
  source=proj/name
  if expected and source.is_file() and hashlib.sha256(source.read_bytes()).hexdigest()==expected:
   out.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(source,out)
for result_path in sorted(root.glob('*/result.json')):
 folder=result_path.parent;r=json.loads(result_path.read_text())
 capture_artifacts(folder,r)
 if r.get('capture_scope'):continue
 raw=(folder/'stdout.jsonl').read_text();err=(folder/'stderr.txt').read_text()
 target=private/folder.name;target.mkdir();(target/'stdout.jsonl').write_text(raw);(target/'stderr.txt').write_text(err)
 events=[]
 for line in raw.splitlines():
  try:e=json.loads(line)
  except ValueError:continue
  kind=e.get('type')
  if kind=='stream_event':continue
  if kind=='system':
   if e.get('subtype')!='init':continue
   e={k:v for k,v in e.items() if k in ['type','subtype','cwd','session_id','tools','mcp_servers','model','permissionMode','slash_commands','apiKeySource','claude_code_version','skills']}
  elif kind in ['assistant','user']:
   e={k:v for k,v in e.items() if k in ['type','session_id','message']}
   if isinstance(e.get('message'),dict):
    m=e['message'];e['message']={k:v for k,v in m.items() if k in ['role','content','model','usage']}
    if isinstance(m.get('content'),list):e['message']['content']=[b for b in m['content'] if b.get('type')!='thinking']
  elif kind=='result':e={k:v for k,v in e.items() if k in ['type','session_id','result','is_error','usage','total_cost_usd','modelUsage','num_turns','duration_ms','permission_denials','subtype']}
  elif kind not in ['thread.started','turn.started','turn.completed','turn.failed','error','item.started','item.completed']:continue
  if isinstance(e.get('item'),dict) and '/Users/gregpro/.agents/' in e['item'].get('command',''):e['item']['aggregated_output']='[Non-fixture installed-skill content omitted; path and execution retained.]'
  events.append(e)
 compact=''.join(json.dumps(e,separators=(',',':'))+'\n' for e in events)
 (folder/'stdout.jsonl').write_text(compact)
 if err:
  if 'Not inside a trusted directory' in err:compact_err=err
  else:
   labels=[]
   if '429 Too Many Requests' in err:labels.append('Native runtime observed HTTP 429 Too Many Requests and sampling retry; raw stderr digest retained.')
   if 'sandbox violation' in err:labels.append('Native runtime recorded filesystem sandbox violation.')
   if 'Auth required' in err:labels.append('Initial host/plugin discovery emitted MCP authentication warnings; not model credential failure.')
   if 'failed to parse plugin' in err:labels.append('Initial host/plugin discovery emitted a plugin schema warning.')
   compact_err='\n'.join(labels or ['Native runtime warning; raw stderr digest retained.'])+'\n'
 else:compact_err=''
 (folder/'stderr.txt').write_text(compact_err)
 r.update(capture_scope='sanitized native fixture-task events; thinking, duplicate stream events, unrelated init metadata and non-fixture skill contents omitted',raw_stdout_sha256=r.pop('stdout_sha256'),raw_stderr_sha256=r.pop('stderr_sha256'),stdout_sha256=hashlib.sha256(compact.encode()).hexdigest(),stderr_sha256=hashlib.sha256(compact_err.encode()).hexdigest())
 result_path.write_text(json.dumps(r,indent=2)+'\n')
print(json.dumps({'raw_capture_directory':str(private),'scope':'private temporary native traces; contains only evaluated synthetic conversations and local discovery, no copied auth file'}))
