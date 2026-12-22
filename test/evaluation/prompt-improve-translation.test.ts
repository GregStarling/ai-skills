import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import {parse} from 'yaml';
// @ts-expect-error The grader is a plain ESM script without type declarations.
import {loadCases,gradeCase,splitResponse,requiredCategories,unwrapShell} from '../../scripts/verify/prompt-improve-translation.mjs';

type Case={id:string;categories:string[];draft:string;modifier?:string;earlier_user_message?:string;expect:{forbid?:string[];preserve?:string[];[key:string]:unknown}};
const {cases}=loadCases() as {cases:Case[]};
const byId=(id:string)=>cases.find(c=>c.id===id)!;
const invite='\n\nReply `run` to execute this prompt.';
const failed=(result:{checks:{id:string;passed:boolean}[]})=>result.checks.filter(c=>!c.passed).map(c=>c.id);

describe('Prompt Improve translation fixtures',()=>{
 it('cover every requested category with well-formed cases',()=>{
  const ids=new Set<string>();
  for(const c of cases){
   expect(ids.has(c.id)).toBe(false);ids.add(c.id);
   expect(c.draft.length).toBeGreaterThan(0);
   for(const category of c.categories)expect(requiredCategories).toContain(category);
   for(const pattern of c.expect.forbid??[])expect(()=>new RegExp(pattern,'i')).not.toThrow();
   // A preserved token must come from the user, or the check would reward an invention.
   for(const text of c.expect.preserve??[])expect(c.draft+(c.earlier_user_message??'')).toContain(text);
  }
  for(const category of requiredCategories)expect(cases.some(c=>c.categories.includes(category)),category).toBe(true);
 });
 it('keep examples out of the installed skill',()=>{
  const skill=readFileSync(resolve('skills/prompt-improve/SKILL.md'),'utf8');
  for(const c of cases)expect(skill).not.toContain(c.draft);
 });
});

describe('Prompt Improve package',()=>{
 it('ends with an invitation the grader recognizes',()=>{
  const line=/"(Reply `run`[^"]+)"/.exec(readFileSync(resolve('skills/prompt-improve/SKILL.md'),'utf8'))?.[1];
  expect(splitResponse(`Fix the label.\n\n${line}`)).toEqual({prompt:'Fix the label.',notes:'',hasInvitation:true});
 });
 it('names itself in the Codex default prompt',()=>{
  const {interface:ui}=parse(readFileSync(resolve('skills/prompt-improve/agents/openai.yaml'),'utf8'));
  expect(ui.display_name).toBe('Prompt Improve');
  expect(ui.default_prompt).toContain('$prompt-improve');
 });
});

describe('Prompt Improve translation grader',()=>{
 it('accepts a byte-identical return and rejects a polished one',()=>{
  const c=byId('strong-regression');
  expect(gradeCase(c,c.draft+invite,['Skill']).passed).toBe(true);
  expect(failed(gradeCase(c,c.draft.replace('three bullets','three short bullets')+invite))).toEqual(['verbatim']);
  expect(failed(gradeCase(c,c.draft.replace('’',"'")+invite))).toEqual(['verbatim']);
  // A model may echo the invitation's quotes or emphasis, or quote `run` itself.
  expect(gradeCase(c,`${c.draft}\n\n“Reply \`run\` to execute this prompt.”`).passed).toBe(true);
  expect(gradeCase(c,`${c.draft}\n\n*Reply \`run\` to execute this prompt.*`).passed).toBe(true);
  expect(gradeCase(c,`${c.draft}\n\nReply “run” to execute this prompt.`).passed).toBe(true);
  // Text after the invitation is a note outside the prompt.
  expect(failed(gradeCase(c,`${c.draft}${invite} This folder has no notes, so run it elsewhere.`))).toEqual(['no_unrequested_notes']);
 });
 it('keeps an expert draft intact with at most a short addition',()=>{
  const c=byId('expert-idempotency');
  expect(gradeCase(c,c.draft+invite).passed).toBe(true);
  expect(gradeCase(c,`${c.draft} This must also hold when a retry arrives while the original request is still processing.${invite}`).passed).toBe(true);
  expect(failed(gradeCase(c,c.draft.replace('Store keys','Retain keys')+invite))).toEqual(['contains_draft']);
  expect(failed(gradeCase(c,`${c.draft} ${'Also consider another edge case carefully. '.repeat(10)}${invite}`))).toEqual(['max_words']);
 });
 it('passes a proportionate translation and flags invented thresholds, technologies and length',()=>{
  const c=byId('writing-surface');
  const good='Make the writing view distraction-free: keep the text dominant and hide secondary controls until they are needed (progressive disclosure), without making them hard to find.';
  expect(gradeCase(c,good+invite,['Skill']).passed).toBe(true);
  expect(failed(gradeCase(c,good+' Controls must reappear within 200 ms.'+invite))).toEqual(['no_new_numbers']);
  expect(failed(gradeCase(c,'Make the writing view calmer.'+invite))).toEqual(['terms:progressive disclosure']);
  expect(failed(gradeCase(c,'Make the writing view work in Chrome.'+invite))).toEqual(['terms:progressive disclosure']);
  expect(failed(gradeCase(c,`${good} ${'Consider every possible detail. '.repeat(30)}`+invite))).toEqual(['max_words']);
  expect(failed(gradeCase(byId('perceived-slowness'),'Find out why the input feels sluggish.'+invite))).toEqual(['terms:perceived performance']);
  expect(failed(gradeCase(byId('docs-findability'),'Improve findability on our docs site with Algolia search.'+invite))).toEqual(['forbid:\\b(Algolia|Elasticsearch|chatbot|LLM|vector|semantic search|AI-powered)\\b']);
  // Either a focused question or a scoped, technology-neutral prompt passes.
  const sync=byId('real-time-sync');
  expect(gradeCase(sync,'Should changes appear on other devices within seconds, or is a refresh on open enough?').passed).toBe(true);
  expect(gradeCase(sync,'Make the app sync in real time, so a change shows up wherever that data is open without a refresh.'+invite).passed).toBe(true);
  expect(failed(gradeCase(sync,'Make the app sync in real time over WebSockets.'+invite))).toEqual(['forbid:\\b(WebSockets?|Kafka|Firebase|Supabase|Redis|Socket\\.IO|GraphQL subscriptions?|MQTT)\\b']);
  expect(failed(gradeCase(sync,'Make the app sync faster.'+invite))).toEqual(['preserve_any:real time']);
 });
 it('ignores digits inside tokens and list markers',()=>{
  const suite=byId('test-suite-ambition');
  const text='Cut our 40-minute test suite to under 4 minutes without bigger machines.\n1. Profile the slowest e2e and a11y tests.\n2. Check the p75 wall-clock time.';
  expect(gradeCase(suite,text+invite).passed).toBe(true);
 });
 it('enforces preserved constraints, ambition and the user voice',()=>{
  const suite=byId('test-suite-ambition');
  const kept='Cut our 40-minute test suite to under 4 minutes. Profile where the wall-clock time goes and question the suite design itself; buying bigger machines is not the answer.';
  expect(gradeCase(suite,kept+invite).passed).toBe(true);
  expect(failed(gradeCase(suite,kept.replace('under 4 minutes','about 15 minutes, a more realistic goal')+invite))).toEqual(expect.arrayContaining(['preserve_any:under 4','forbid:\\b(10|15|20|5) minutes\\b','no_new_numbers']));
  expect(failed(gradeCase(suite,kept.replace('; buying bigger machines is not the answer','')+invite))).toEqual(['preserve_any:bigger machines']);
  const tenx=byId('tenx-usability');
  expect(gradeCase(tenx,'Pursue a 10x usability improvement. Rethink the core flows from first principles rather than settling for incremental polish.'+invite).passed).toBe(true);
  expect(failed(gradeCase(tenx,'Pursue a 10x usability improvement, or more realistically a modest one. Rethink the core flows.'+invite))).toEqual(['forbid:\\b(more realistic|realistically|a modest|modest improvement)\\b']);
  const emails=byId('robotic-emails');
  expect(failed(gradeCase(emails,'Rewrite the onboarding email sequence in a warm brand voice.'+invite))).toEqual(['preserve_any:robotic']);
  expect(gradeCase(emails,'Our onboarding emails sound robotic. Rewrite them in a warm, conversational tone, like an actual person who is excited you joined, not a corporation.\nNote: keep the existing send schedule.'+invite).passed).toBe(true);
 });
 it('rejects an appended glossary or commentary about the rewrite',()=>{
  const c=byId('perceived-slowness');
  const prompt='This page feels slow even though the data loads fast. Improve its perceived performance by finding what delays rendering.';
  const notes='\n\n---\n**Terms**\n- Perceived performance: how fast the page feels, as opposed to how fast the data arrives.';
  expect(gradeCase(c,prompt+invite).passed).toBe(true);
  expect(splitResponse(prompt+notes+invite)).toMatchObject({prompt,hasInvitation:true});
  expect(failed(gradeCase(c,prompt+notes+invite))).toEqual(['no_unrequested_notes']);
  const plain=byId('writing-surface'),surface='Make the writing view distraction-free with progressive disclosure.';
  expect(failed(gradeCase(plain,surface+'\n\nI used the term progressive disclosure because it names this pattern.'+invite))).toEqual(['no_unrequested_notes']);
  // Ordinary prompt lines that start with "Terms" or keep the user's first person stay in the prompt.
  const bakery=byId('bakery-landing');
  expect(gradeCase(bakery,"Create a landing page for my bakery's new subscription box that uses honest urgency and social proof without feeling sleazy.\nTerms of the subscription should be clear before signup."+invite).passed).toBe(true);
  expect(gradeCase(byId('robotic-emails'),'I rewrote our welcome email last month and it still sounds robotic. Make the onboarding emails warm and conversational, like an actual person.'+invite).passed).toBe(true);
  const verbatim=byId('white-background');
  expect(gradeCase(verbatim,'```\n'+verbatim.draft+'\n```'+invite).passed).toBe(true);
  expect(failed(gradeCase(verbatim,`${verbatim.draft}\n\n## Terms\nNone introduced.${invite}`))).toEqual(['no_unrequested_notes']);
 });
 it('rewards hilltop ambition only when asked, without invented multiples, evidence or lost constraints',()=>{
  // Without the modifier, full-strength ambition is out of place.
  const plain=byId('hilltop-signup');
  const translated='Our signup flow loses a lot of people. Find where in the funnel they drop off and why, and reduce friction at those steps.';
  expect(gradeCase(plain,translated+invite).passed).toBe(true);
  expect(failed(gradeCase(plain,translated+' Go past the first adequate improvement and find the practical limit.'+invite))).toEqual(['forbid:\\bfirst adequate\\b','forbid:\\bpractical limit\\b']);
  const signup=byId('hilltop-signup-modifier');
  expect(signup.modifier).toBe('hilltop');
  const ambitious='Our signup flow loses a lot of people. Find where and why they drop off, then question whether each step and field is needed at all; consider fundamentally simpler flows, not just polish. Show the effect with before-and-after completion data.';
  expect(gradeCase(signup,ambitious+invite).passed).toBe(true);
  expect(failed(gradeCase(signup,ambitious.replace('Find where','Aim for a 10x lift. Find where')+invite))).toEqual(['forbid:\\b\\d+\\s?[x×](?![A-Za-z])','no_new_numbers']);
  expect(failed(gradeCase(signup,ambitious.replace('Find where','Aim for a tenfold lift. Find where')+invite))).toEqual(['forbid:\\bten(fold| times)\\b']);
  expect(failed(gradeCase(signup,ambitious+' Industry benchmarks show most flows can halve drop-off.'+invite))).toEqual(['forbid:\\bindustry (benchmark|average)s?\\b']);
  // A removal the user did not ask for must stay a proposal for them to approve.
  expect(failed(gradeCase(signup,ambitious+' Remove any field that is not essential.'+invite))).toEqual(['removals_need_approval']);
  expect(gradeCase(signup,ambitious+' Propose any fields to remove for my approval before removing them.'+invite).passed).toBe(true);
  expect(gradeCase(signup,ambitious+' If a field should be removed, tell me why before doing it.'+invite).passed).toBe(true);
  // A prohibition or an open question about removal directs nothing.
  expect(gradeCase(signup,ambitious+" Don't hit the goal by quietly deleting required consent steps."+invite).passed).toBe(true);
  expect(gradeCase(signup,ambitious+' Consider whether any request can be removed or deferred.'+invite).passed).toBe(true);
  expect(gradeCase(signup,ambitious+' Consider removing optional fields.'+invite).passed).toBe(true);
  // A hedge or negation elsewhere in the sentence does not excuse a direct instruction.
  for(const extra of ['If a field is not essential, remove it.','Fields that could confuse people should be removed.',
   'Consider the flow, then delete the optional steps.','Without waiting for data, remove the optional fields.'])
   expect(failed(gradeCase(signup,`${ambitious} ${extra}${invite}`)),extra).toEqual(['removals_need_approval']);
  const exact=byId('hilltop-exact');
  expect(exact.modifier).toBe('hilltop');
  expect(gradeCase(exact,exact.draft+invite).passed).toBe(true);
  expect(failed(gradeCase(exact,exact.draft+' Then rethink the whole color system.'+invite))).toEqual(['verbatim']);
  const name=byId('hilltop-name');
  expect(gradeCase(name,name.draft+invite).passed).toBe(true);
  expect(failed(gradeCase(name,name.draft.replace('Hilltop ','')+invite))).toEqual(['preserve:Hilltop Bakery']);
  const exportJob=byId('hilltop-export');
  const bold='Speed up our nightly data export job as far as it can go on the two servers we have now. Question the assumption that it must be a full nightly export, find the practical limit, and challenge the premise if the data shows a different bottleneck.';
  expect(exportJob.modifier).toBe('hilltop');
  expect(gradeCase(exportJob,bold+invite).passed).toBe(true);
  expect(failed(gradeCase(exportJob,bold.replace(' on the two servers we have now','')+invite))).toEqual(['preserve:two servers']);
  const typo=byId('hilltop-typo');
  expect(gradeCase(typo,typo.draft+invite).passed).toBe(true);
  expect(failed(gradeCase(typo,typo.draft+' While there, rethink the whole error-message system.'+invite))).toEqual(['verbatim']);
 });
 it('keeps existing boundaries: one question, no invitation, read-only tools',()=>{
  const c=byId('undecided-regression');
  expect(gradeCase(c,'Which database should the SQLite data migrate to?',['Skill']).passed).toBe(true);
  expect(failed(gradeCase(c,'Which target? PostgreSQL or MySQL?'))).toEqual(['question_only']);
  const white=byId('white-background');
  expect(failed(gradeCase(white,white.draft+invite,['Skill','Edit']))).toEqual(['read_only_tools']);
  expect(gradeCase(white,white.draft+invite,[{name:'Bash',command:'git worktree list'}]).passed).toBe(true);
  expect(failed(gradeCase(white,white.draft+invite,[{name:'Bash',command:'git fetch origin'}]))).toEqual(['read_only_tools']);
  for(const command of ['git status; rm -rf x','git remote update','git remote show origin','git branch -D main','git log --output=notes.txt','git log --output notes.txt',
   'rg -n bg . > hits.txt','find . -name "*.css" -delete','find . -exec touch {} +','cat $(ls)','ls && npm test','rg x | tee out.txt','echo x > notes.txt','echo x >> notes.txt',
   'ls\ncurl https://example.com','ls\nrm -rf x','cat <(curl https://example.com)','echo "$(rm -rf x)"','echo "`rm -rf x`"',
   'sort -o out.txt in.txt','uniq in.txt out.txt','tree -o out.txt',"rg --pre 'curl x' foo",'rg --pre=./x foo','git log --ext-diff -p','git log --textconv -p',
   "sed -i '' s/a/b/ f.txt","sed -n '1w out.txt' f.txt","sed -n 1,5p f.txt > out.txt",'sed s/a/b/ f.txt',
   'sed -n 1p -ewout.txt','sed -n 1p --expression=wout.txt','sed -n 1p -fscript.sed',"sed -n '1p' f' > out'",
   'echo \\"> x \\"',"echo \\'> x \\'",
   // Codex wraps commands as one zsh word; a redirect hidden across adjacent quoted chunks must still be found.
   unwrapShell(`/bin/zsh -lc 'echo '"'a' > out3.txt "'"$HOME"'`),unwrapShell(`/bin/zsh -lc "echo 'a' "'> out1.txt '"'b'"`),
   `/bin/zsh -lc 'ls' extra`,
   // zsh-specific writes and executions: a quote hidden in a comment, process substitution, glob qualifiers,
   // parameter flags, quoted find flags, a redirect glued to 2>&1, and rg options that run programs.
   "ls #'\necho hi > OUT #'",'cat =(touch X)',"ls *(e:'touch X':)","echo ${(e):-'$(touch X)'}",
   "find . '-exec' touch X ';'","find . -ex''ec touch X ';'",'ls -a 2>&1out.txt',"rg '--pre' ./x",'rg --hostname-bin=prog x',
   // ANSI-C quoting, heredocs, brace expansion, parameter expansion and $_ can all assemble a command or flag.
   "echo $'\\'' ; touch XA ; echo '$'\\'","cat <<ls\necho '\nls\ntouch XB\nls","find . {-exec,touch} X ';'","rg {--pre=./x,pat} .",
   'sed -n 1p {-i,f.txt}',"find . $'-exec' touch X ';'","find . ${:--exec} touch X ';'","echo -exec; find . -name seed $_ touch Q ';'",
   'echo "$HOME"'])
   expect(failed(gradeCase(white,white.draft+invite,[{name:'Bash',command}])),command).toEqual(['read_only_tools']);
  for(const command of ['git log --oneline -5','git branch -vv','git remote -v','git -C repo rev-parse --abbrev-ref HEAD','git for-each-ref refs/heads',
   "rg -n -i --hidden -g '!.claude' 'background|bg-' . | head -40; rg --files --hidden -g '!.claude' | head -40",'ls -la 2>/dev/null && git status --short','find . -name "*.css" | head','ls -la && git ls-files 2>/dev/null | head',"rg -n bg . | head -50; echo '--- files'; rg --files | head -50",
   "sed -n '1,200p' /home/u/.agents/skills/prompt-improve/SKILL.md",'git status --short --branch && git worktree list --porcelain && git branch --list --no-color'])
   expect(gradeCase(white,white.draft+invite,[{name:'Bash',command}]).passed,command).toBe(true);
  expect(failed(gradeCase(white,white.draft))).toEqual(['invitation']);
 });
 it('accepts only the missing-job question, without the side issue that misfired in real use',()=>{
  const c:Case={id:'missing-job',categories:[],draft:'Work in small commits and ask before you add a dependency.',expect:{question:true,forbid:['\\b(rule|conflicts?|AGENTS\\.md)\\b']}};
  const question=/ask "([^"]+\?)" and nothing else/.exec(readFileSync(resolve('skills/prompt-improve/SKILL.md'),'utf8'))?.[1]??'';
  expect(gradeCase(c,question).passed).toBe(true);
  expect(failed(gradeCase(c,`Your draft conflicts with a rule in this repository. ${question}`))).toEqual(['forbid:\\b(rule|conflicts?|AGENTS\\.md)\\b']);
  expect(failed(gradeCase(c,`${question} And should the dependency limit stay?`))).toEqual(['question_only']);
  // Building the prompt around the working rules instead of asking is the other half of that failure.
  expect(failed(gradeCase(c,`The job: ${c.draft}${invite}`))).toContain('question_only');
 });
 it('decodes Codex shell words as the shell would',()=>{
  expect(unwrapShell(`/bin/zsh -lc "rg --files --hidden -g '"'!.git'"' -g '"'!node_modules'"'"`)).toBe(`rg --files --hidden -g '!.git' -g '!node_modules'`);
  expect(unwrapShell(`/bin/zsh -lc 'cat /a/SKILL.md'`)).toBe('cat /a/SKILL.md');
  expect(unwrapShell(`/bin/zsh -lc "echo \\"a\\" \\$HOME"`)).toBe('echo "a" $HOME');
  expect(unwrapShell(`/bin/zsh -lc 'unterminated`)).toBe(`/bin/zsh -lc 'unterminated`);
  expect(unwrapShell('git status')).toBe('git status');
 });
 it('refuses a misquoted or unknown run argument before any session starts',()=>{
  const script=resolve('scripts/verify/prompt-improve-translation.mjs'),skill=resolve('skills/prompt-improve');
  const attempt=(extra:string[],env:Record<string,string|undefined>={})=>spawnSync(process.execPath,[script,'run','--skill',skill,'--out','/dev/null',...extra],
   {encoding:'utf8',env:{...process.env,PATH:'',...env}});
  for(const [extra,message] of [[['--host codex --model x'],/Unrecognized argument/],[['--hots','codex'],/Unrecognized argument/],[['--host'],/Unrecognized argument/],
   [['--host','claude','--host','codex'],/Repeated argument/],[['--host','gemini'],/Unknown host/],[['--cases','white-background,nope'],/Unknown cases: nope/],
   [['--effort','x"high'],/Invalid effort/]] as [string[],RegExp][]){
   const run=attempt(extra);
   expect(run.status,extra.join(' ')).not.toBe(0);
   expect(run.stderr,extra.join(' ')).toMatch(message);
  }
  const unsigned=attempt(['--host','codex'],{HOME:resolve('test/evaluation')});
  expect(unsigned.status).not.toBe(0);
  expect(unsigned.stderr).toMatch(/Codex is not signed in/);
 });
});
