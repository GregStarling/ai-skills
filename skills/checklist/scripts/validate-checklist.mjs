#!/usr/bin/env node
// Completion gate for a Checklist record. It checks the record's structure and
// recorded state; it cannot prove that the work itself behaves correctly.
// The format is deliberately strict: anything that could hide or disguise an
// entry is rejected rather than interpreted.
import { existsSync, linkSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { basename, dirname, join } from 'node:path';

const USAGE = 'usage: validate-checklist.mjs <checklist.md> [--baseline <earlier-copy.md>] [--status-line] [--read-only]\n' +
  '       validate-checklist.mjs <checklist.md> --init-baseline';
const SECTIONS = ['Request', 'Definition of Complete', 'Items', 'Decisions', 'Pre-Mortem',
  'Exclusions', 'Change Log', 'Verification', 'Close-Out', 'Resume'];
const ENTRY_SECTIONS = ['Items', 'Close-Out'];
const ITEM_FIELDS = ['Source', 'Accept', 'Verify', 'Evidence', 'Depends on', 'Status', 'Reason', 'Authority'];
const STATUSES = new Map([['blocked', 'BLOCKED'], ['waived', 'WAIVED'], ['notapplicable', 'NOT APPLICABLE']]);
const ITEM = /^[-*+][ \t]+\[([ xX])\][ \t]+(C-\d+)[ \t]+\[(build|release)\][ \t]+(\S.*)$/i;
const FINDING = /^[-*+][ \t]+\[([ xX])\][ \t]+(F-\d+)[ \t]+(\S.*)$/i;
const FIELD = /^[-*+][ \t]+([A-Za-z][A-Za-z -]{0,30}?)[ \t]*:[ \t]*(.*)$/;
// A task checkbox as GitHub renders it: [ ], [x] or [X] followed by whitespace.
const BOX = /^([-*+]|\d+[.)])[ \t]+\[[ xX]\](?=[ \t]|$)/;
const LIST = /^([-*+]|\d+[.)])[ \t]/;
// What a reader would take for an entry: a checkbox-like bracket directly before an item or finding ID.
const ENTRY_LIKE = /\[[^\]]?\][ \t]*[CF]-\d+/i;
// Raw HTML as a renderer sees it: a processing instruction, declaration, closing tag, or well-formed opening tag.
const HTML = /<(?:[?!]|\/[A-Za-z]|[A-Za-z][A-Za-z0-9-]{0,30}(?:\s+[A-Za-z_:][\w.:-]{0,30}(?:\s*=\s*(?:"[^"\n]{0,200}"|'[^'\n]{0,200}'|[^\s"'=<>`]{1,200}))?){0,20}\s*\/?>)/;
const ISO_EVENT =/^(?:(?:between|from|at|around|ran at|run at)\s+)?(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2}))/i;
ITEM.example = '- [ ] C-001 [build] Outcome';
FINDING.example = '- [ ] F-001 Finding';

// Words that, on their own, say nothing was recorded.
const PLACEHOLDER_WORDS = new Set(('pending tbd tba todo to be determined decided confirmed added add will later n a ' +
  'na none nothing unknown not no yet run ran tested verified checked started done skipped skip untested unverified ' +
  'see above below still waiting wait for now needed required recorded written created provided given available ' +
  'applicable it this that the is was been has have evidence result results data here there').split(' '));
// Words that only assert success; evidence made of nothing else names no check or artifact.
const ASSERTIONS = new Set(('all every everything test tests check checks build builds suite are were and ok okay ' +
  'pass passes passed passing works work worked working verify complete completed fixed implemented yes true green ' +
  'success successful successfully confirmed looks good lgtm fine as expected correctly correct manually manual ' +
  'locally visually by hand me i we myself my should would seems appears probably on at').split(' '));
// Dates and clock times in common written forms; they say when, not what was checked.
const MONTH = '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\b\\.?';
const TEMPORAL = new RegExp([
  '\\b\\d{4}-\\d{2}-\\d{2}(?:[T ]\\d{1,2}:\\d{2}(?::\\d{2}(?:\\.\\d+)?)?)?(?:z|utc|gmt|[+-]\\d{2}:?\\d{2})?\\b',
  '\\b\\d{1,2}:\\d{2}(?::\\d{2}(?:\\.\\d+)?)?(?:\\s?(?:z|utc|gmt)\\b(?:\\s{1,3}\\d{4}\\b)?|\\s?(?:am|pm)\\b)?',
  '\\b\\d{1,2}\\s?(?:am|pm)\\b',
  `\\b${MONTH}\\s{1,3}\\d{1,2}(?:st|nd|rd|th)?\\b(?:,?\\s{1,3}\\d{4}\\b)?`,
  `\\b\\d{1,2}(?:st|nd|rd|th)?\\s{1,3}${MONTH}(?:,?\\s{1,3}\\d{4}\\b)?`,
  `\\b${MONTH}\\s{1,3}\\d{4}\\b`,
  '\\b\\d{1,2}(?:st|nd|rd|th)\\b',
  '\\b\\d{1,2}/\\d{1,2}/\\d{2,4}\\b',
  // A year that ends a phrase ("in 2026") is a date; one followed by a word ("2000 requests") is a count.
  '\\b(?:19|20)\\d{2}\\b(?!\\s*[a-z-])',
  '\\b(?:in|since|during|until|by)\\s+(?:19|20)\\d{2}\\b',
].join('|'), 'gi');
// A lead a reader skips before the first real word: dates, times, time zones, brackets, quotes and separators.
const LEAD = new RegExp(`^(?:(?:utc|gmt|z)\\b|[\\s\\[\\](){}"'\\p{Pi}\\p{Pf}:,/\\p{Pd}]+|(?:${TEMPORAL.source}))+`, 'iu');
// Something inspectable besides a date or time: a digit (count, revision), code span, URL, path or file name.
const ANCHOR = /\d|`[^`]+`|https?:\/\/|\w\/\w|\w\.[a-z]{2,4}\b/i;
// Evidence that opens by saying the check has not happened. When in doubt this rejects: an ordinary noun such as
// "Queued messages" must follow the check instead of leading the evidence. Hyphenated words ("Will-call") pass.
const UNRECORDED = /^(?:(?:todo|to do|tbd|tba|pending|skipped|untested|unverified|n\/a)(?=$|\s*[:,.;(]|\s+\p{Pd}|\s+(?:for|on|until|to)\b)|(?:not (?:yet )?(?:tested|run|verified|checked|done|started|recorded|executed)|not yet|to be \w+|none yet|no evidence|will|awaiting|waiting|queued|planned|scheduled|unable)\b(?!-))/iu;
const NOT_DONE = /\b(?:not yet|tbd|tba|to be \w+|will (?:be|re-?run|run|re-?test|test|check|verify|confirm)|awaiting|pending|planned|scheduled|outstanding)\b/i;
// Only a negation directly before the not-done word, with at most three words and no conjunction between, cancels
// it ("no findings pending", "no delivery step is outstanding"); it applies to Result only.
const NEGATED_NOT_DONE = /\b(?:no|nothing|none)\b(?:\s+(?!(?:and|but|or|yet|though|although|while|except|so|then|with|without|besides|beyond|only|other|apart|aside|save)\b)[\w-]+){0,3}?\s+(?:pending|awaiting|outstanding|planned|scheduled)\b(?!\s+(?:except|but|besides|beyond|other than|apart from|save)\b)/gi;
// Whitespace other than spaces, tabs and line ends can make a renderer and this validator disagree.
const ODD_SPACE = /[\f\v\p{Zl}\p{Zp}]|(?! )\p{Zs}/u;
const CORRECTION = /\b(?:correct(?:ed|ion)?|remov(?:ed|al)|replac(?:ed|ement)|supersed(?:ed|es)|split|merged|reworded|renamed|narrowed|broadened|duplicat(?:e|ed)|erroneous|withdr(?:ew|awn)|deleted|dropped|weakened|tightened|loosened|clarified)\b/i;
const FIELD_CHANGE = /\b(?:accept|acceptance|verify|verification|outcome|stage)\b[^.;]{0,80}\bchanged\b|\bchanged\b[^.;]{0,80}\b(?:accept|acceptance|verify|verification|outcome|stage)\b/i;
const NEGATED_CHANGE = /\bnot (?:changed|corrected|removed|replaced|a duplicate)\b|\bunchanged\b|\bno (?:changes?|corrections?)\b|\bnothing\b[^.;]{0,40}\b(?:changed|corrected)\b/i;
const LOG_PREFIX = String.raw`^[-*+]\s+(?:\d{4}-\d\d-\d\d(?:T\S+)?\s+)?`;
const LOG_IDS = String.raw`([CF]-\d+(?:(?:,\s*(?:and\s+)?|\s+and\s+)[CF]-\d+)*)\b`;
const REMOVAL_WORDS = 'removed|deleted|dropped|withdrew|withdrawn|superseded|merged|replaced|split';
const ADDED_IDS = new RegExp(LOG_PREFIX + 'Added\\s+' + LOG_IDS, 'i');
const REMOVED_IDS = new RegExp('\\b(?:' + REMOVAL_WORDS + ')\\s+' + LOG_IDS, 'i');
const CORRECTED_SUBJECT = new RegExp('(?:\\bcorrected\\s+|' + LOG_PREFIX + ')' + LOG_IDS, 'i');
const REMOVAL_REASON = new RegExp('\\b(?:' + REMOVAL_WORDS + '|duplicate)\\b', 'i');

const key = (text) => text.toLowerCase().replace(/[^a-z]/g, '');
const words = (text = '') => text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
// Strikethrough as GitHub renders it: the delimiters must hug the text ("~~a b~~", not "~~ a b ~~").
const unstrike = (text = '') => text.replace(/~~(?=\S)[^~\n]{0,500}?[^\s~]~~|~(?=\S)[^~\n]{0,500}?[^\s~]~|~~\S~~|~\S~/g, ' ');
const plain = (text = '') => unstrike(text).replace(/[*_~`\\]/g, '').replace(/\s+/g, ' ').trim();
// The text a reader sees: no code spans, escapes, link targets, emphasis, or look-alike dashes.
const rendered = (text) => text.replace(/`[^`\n]{0,500}`/g, ' ').replace(/\\(.)/g, '$1')
  .replace(/\[([^\][\s][^\][\n]{0,200})\]\([^)(\n]{0,500}\)/g, '$1').replace(/[*_~]/g, '').replace(/\p{Pd}/gu, '-');
const placeholder = (text) => words(plain(text)).every((word) => PLACEHOLDER_WORDS.has(word));
const assertionOnly = (text) => words(plain(text)).filter((word) => /\p{L}/u.test(word))
  .every((word) => ASSERTIONS.has(word) || PLACEHOLDER_WORDS.has(word));
const anchored = (text) => ANCHOR.test(unstrike(text).replace(TEMPORAL, ' '));
// A reopened item's old evidence starts with a marker, possibly after a leading date or time.
const marked = (text) => {
  const value = unstrike(text).replace(/[*_`]/g, '').trim()
    .replace(/^\d{4}-\d{2}-\d{2}(?:T[\d:.]+(?:Z|[+-]\d{2}:?\d{2})?)?[\s:,\p{Pd}]*/u, '').replace(/^[[(]+/, '');
  return /^(?:STALE|FAILED|FAILING|OUTDATED|INVALIDATED|SUPERSEDED)(?![A-Za-z])/.test(value) || /^stale\b/i.test(value)
    || /^(?:failed|failing|outdated|invalidated)\s*(?:[:.)\]]|\p{Pd})/iu.test(value);
};
const negated = (text = '') => {
  const value = plain(text).replace(/^[\s"'([{<\p{Pd}]+/u, '');
  return /^(?:none|no|not|n\/a|nil|nobody|unknown)\b/i.test(value) || /\b(?:none given|no authority|not given|not authori[sz]ed)\b/i.test(value);
};
const list = (values) => (values.length ? values.join(',') : 'none');
const idPattern = (id) => new RegExp(`\\b${id}\\b`);

// Returns the non-fenced lines with their section, keeping line numbers.
function scan(text, errors) {
  const lines = [];
  const seen = new Set();
  let section = null;
  let fence = null;
  const source = text.charCodeAt(0) === 0xFEFF ? text.slice(1) : text;
  source.split(/\r\n|\r|\n/).forEach((raw, index) => {
    const n = index + 1;
    if (/\p{Cf}/u.test(raw)) errors.push(`line ${n}: invisible formatting characters are not allowed; they can disguise entries`);
    if (ODD_SPACE.test(raw)) errors.push(`line ${n}: unusual whitespace (such as a no-break space or form feed) is not allowed; use ordinary spaces`);
    const line = raw.replace(/\t/g, '    ');
    const indent = line.length - line.trimStart().length;
    // Code fences live only at column 0, where every renderer agrees on where they start and end.
    const marker = /^( *)(`{3,}|~{3,})(.*)$/.exec(line);
    if (fence) {
      if (!marker || marker[1].length > 3) return;
      if (marker[1].length > 0) { errors.push(`line ${n}: code fence lines must start at column 0`); return; }
      if (marker[2][0] === fence.char && marker[2].length >= fence.length && !/[^ ]/.test(marker[3])) fence = null;
      return;
    }
    if (marker && !(marker[2][0] === '`' && marker[3].includes('`'))) {
      if (indent > 0) errors.push(`line ${n}: code fences must start at column 0, outside items; put command output in a top-level fence`);
      fence = { char: marker[2][0], length: marker[2].length, line: n };
      return;
    }
    const visible = line.replace(/`[^`\n]{0,500}`/g, ' ').replace(/<(?:https?|mailto|ftp):[^\s<>]{0,500}>/gi, ' ');
    if (visible.includes('<!--')) errors.push(`line ${n}: HTML comments are not allowed; they can hide entries`);
    else if (HTML.test(visible)) {
      const at = visible.search(HTML);
      errors.push(`line ${n}: raw HTML ${visible.slice(at, at + 40).split('>')[0]}> is not allowed because it does not render as written; put it in a code span`);
    }
    if (/&(?:#\d{1,7}|#x[0-9a-f]{1,6}|[a-z][a-z0-9]{1,31});/i.test(visible)) errors.push(`line ${n}: character references are not allowed; write the character itself`);
    const heading = /^ {0,3}(#{1,6})[ \t]+(.*)$/.exec(line);
    if (heading && heading[1].length <= 2) {
      section = SECTIONS.find((name) => key(name) === key(heading[2])) ?? null;
      if (section && seen.has(section)) errors.push(`line ${n}: duplicate section "## ${section}"`);
      if (section) seen.add(section);
      return;
    }
    lines.push({ n, line, section });
  });
  if (fence) errors.push(`line ${fence.line}: code fence is never closed`);
  return { lines, sections: seen };
}

// Parses top-level checkbox entries and their indented "- Field: value" children.
function entries(lines, { head, fields, top = [], strict }, errors, parsed) {
  const result = [];
  const topValues = {};
  let entry = null;
  let child = null;
  let last = null;
  let lastTop = null;
  let continues = false;
  const known = (body) => { const field = FIELD.exec(body); return field && fields.find((candidate) => key(candidate) === key(field[1])); };
  const append = (text) => {
    if (lastTop) topValues[lastTop] += ` ${text}`;
    else if (last) entry.fields[last] += ` ${text}`;
    else entry.outcome += ` ${text}`;
  };
  for (const { n, line } of lines) {
    if (!line.trim()) { continues = false; continue; }
    const indent = line.length - line.trimStart().length;
    const body = line.trim();
    if (indent === 0) {
      const entryLike = !BOX.test(body) && ENTRY_LIKE.test(rendered(body));
      // A wrapped line at column 0 directly after entry text is a lazy continuation, as in CommonMark.
      if (continues && (entry || lastTop) && !entryLike && !LIST.test(body) && !body.startsWith('#') && !body.startsWith('|')) { append(body); continue; }
      entry = null; child = null; last = null; lastTop = null; continues = false;
      if (entryLike) {
        parsed.add(n);
        errors.push(`line ${n}: cannot parse "${body}"; expected "${head.example}"`);
      } else if (BOX.test(body)) {
        const match = head.exec(body);
        parsed.add(n);
        if (!match) { errors.push(`line ${n}: cannot parse "${body}"; expected "${head.example}"`); continue; }
        entry = { line: n, checked: match[1] !== ' ', id: match[2].toUpperCase(), outcome: match.at(-1).trim(), fields: {}, match };
        result.push(entry); continues = true;
      } else if (LIST.test(body)) {
        const field = FIELD.exec(body);
        const name = field && top.find((candidate) => key(candidate) === key(field[1]));
        if (name) {
          if (name in topValues) errors.push(`line ${n}: duplicate ${name}`);
          topValues[name] = field[2].trim(); lastTop = name; continues = true;
        } else if (strict) {
          errors.push(`line ${n}: list entry without a checkbox; write "${head.example}" or move prose out of the list`);
        } else if (/\b[CF]-\d+\b/.test(rendered(body))) {
          errors.push(`line ${n}: an entry naming an ID must be a checkbox entry such as "${head.example}"`);
        }
      } else if (strict && body.startsWith('|') && /\bC-\d+\b/.test(rendered(body))) {
        errors.push(`line ${n}: items cannot be table rows; write "${head.example}"`);
      }
      continue;
    }
    if (BOX.test(body)) { parsed.add(n); errors.push(`line ${n}: checkbox entries must start at the beginning of the line`); continue; }
    if (lastTop) { append(body); continue; }
    if (!entry) {
      if (strict && FIELD.test(body)) errors.push(`line ${n}: field outside an item; fields belong directly under "${head.example}"`);
      continue;
    }
    continues = true;
    if (child === null) child = indent;
    if (indent === child) {
      const name = known(body);
      last = null;
      if (!name) { errors.push(`line ${n}: ${entry.id}: expected "- Field: value" using ${fields.join(', ')}`); continue; }
      if (name in entry.fields) errors.push(`line ${n}: ${entry.id}: duplicate ${name}`);
      entry.fields[name] = FIELD.exec(body)[2].trim(); last = name;
    } else if (indent > child && last && !known(body)) {
      entry.fields[last] += ` ${body}`;
    } else {
      errors.push(`line ${n}: ${entry.id}: inconsistent indentation; fields must line up under the item`);
    }
  }
  return { result, top: topValues };
}

function parse(text, errors, now) {
  const { lines, sections } = scan(text, errors);
  const parsed = new Set();
  const inSection = (name) => lines.filter((line) => line.section === name);
  const { result: items } = entries(inSection('Items'), { head: ITEM, fields: ITEM_FIELDS, strict: true }, errors, parsed);
  for (const item of items) item.stage = item.match[3].toLowerCase();
  const closeOut = entries(inSection('Close-Out'), { head: FINDING, fields: ['Resolution'], top: ['Review', 'Inventory', 'Result'] }, errors, parsed);
  for (const { n, line, section } of lines) {
    const text = rendered(line).replace(/^[\s>]+/, '');
    if (parsed.has(n)) continue;
    if (!ENTRY_SECTIONS.includes(section) && BOX.test(line.replace(/^[\s>]+/, ''))) {
      errors.push(`line ${n}: task checkboxes belong only under "## Items" and "## Close-Out"; write a plain bullet here`);
    } else if (ENTRY_LIKE.test(text)) {
      errors.push(`line ${n}: looks like a checklist entry but is not one; items go at the start of a line under "## Items" and findings under "## Close-Out"`);
    }
  }
  // Event times are read from the clock, so none can be later than now. Only a time that leads an
  // entry or evidence value is an event time; a later one may be a deadline or an expiry being verified.
  const lead = (text) => ISO_EVENT.exec(plain(text).replace(/^(?:[-*+]|\d+[.)])\s+/, ''))?.[1];
  const events = [...lines.filter((line) => ['Change Log', 'Verification'].includes(line.section) && LIST.test(line.line.trim()))
    .map(({ n, line }) => [n, lead(line.trim())]), ...items.map((item) => [item.line, lead(item.fields.Evidence ?? '')])];
  for (const [n, stamp] of events) {
    const time = stamp && Date.parse(stamp.replace(/([+-]\d{2})(\d{2})$/, '$1:$2'));
    if (time && now !== null && time > now + 10 * 60 * 1000) errors.push(`line ${n}: event time ${stamp} is in the future; take event times from the clock`);
  }
  const changeLog = inSection('Change Log').map(({ line }) => line.trim()).filter(Boolean);
  const filled = (name) => inSection(name).some(({ line }) => line.trim());
  const resume = inSection('Resume').map(({ line }) => line.trim());
  return { sections, filled, items, findings: closeOut.result, review: closeOut.top, changeLog, resume };
}

function validate(record, errors, notes) {
  const { sections, filled, items, findings, review, changeLog } = record;
  for (const name of SECTIONS) if (!sections.has(name)) errors.push(`missing section "## ${name}"`);
  for (const name of ['Request', 'Definition of Complete']) if (sections.has(name) && !filled(name)) errors.push(`section "## ${name}" is empty`);
  if (sections.has('Items') && !items.length) errors.push('no checklist items found under "## Items"');
  const byId = new Map();
  for (const item of items) {
    if (byId.has(item.id)) errors.push(`line ${item.line}: duplicate item ID ${item.id}`);
    else byId.set(item.id, item);
  }
  // A waiver or non-applicability needs an entry naming both the item and the exception, not merely the ID.
  const exceptionWord = { WAIVED: /\bwaive/i, 'NOT APPLICABLE': /not.?applicable|\bn\/a\b|inapplicable|does ?n[o']t apply/i };
  const logged = (id, status) => changeLog.some((line) => idPattern(id).test(line) && exceptionWord[status].test(line));
  for (const item of items) {
    const at = `line ${item.line}: ${item.id}`;
    const { fields } = item;
    for (const name of ['Source', 'Accept', 'Verify']) if (placeholder(fields[name])) errors.push(`${at}: needs ${name}`);
    if (!('Evidence' in fields)) errors.push(`${at}: needs an Evidence field ("Pending." until verified)`);
    if ('Status' in fields) {
      item.status = STATUSES.get(key(fields.Status));
      if (!item.status) errors.push(`${at}: Status must be BLOCKED, WAIVED or NOT APPLICABLE`);
      if (item.checked) errors.push(`${at}: an exception keeps its box unchecked; only [x] means verified`);
      const label = item.status ?? fields.Status;
      if (placeholder(fields.Reason)) errors.push(`${at}: ${label} needs a Reason`);
      if (placeholder(fields.Evidence)) errors.push(`${at}: ${label} needs Evidence for the exception`);
      if (placeholder(fields.Authority) || negated(fields.Authority)) errors.push(`${at}: ${label} needs the Authority that established it`);
      if (item.status && item.status !== 'BLOCKED' && !logged(item.id, item.status)) {
        errors.push(`${at}: ${item.status} must be recorded in a Change Log entry naming ${item.id}`);
      }
    } else if (item.checked) {
      const evidence = fields.Evidence ?? '';
      // Look past a leading date or time and opening brackets or quotes, as a reader would.
      const opening = plain(evidence).replace(LEAD, '');
      if (UNRECORDED.test(opening)) {
        errors.push(`${at}: checked item's evidence starts by saying the check has not happened, found "${evidence}". Lead with the check that ran, for example "\`npm test\`: queued messages survive a restart"`);
      } else if (placeholder(evidence) || assertionOnly(evidence) || !anchored(evidence)) {
        errors.push(`${at}: checked item needs evidence naming a check, observation or artifact (a command, path, URL, revision or count other than a date), found "${evidence}"`);
      } else if (marked(evidence)) {
        errors.push(`${at}: evidence is marked stale or failed; uncheck the item until it is verified again`);
      }
    }
    if ('Depends on' in fields) {
      const value = plain(fields['Depends on']);
      const ids = /^none\b/i.test(value) ? [] : value.match(/\bC-\d+\b/gi)?.map((id) => id.toUpperCase());
      if (!ids) errors.push(`${at}: Depends on must list item IDs or None`);
      for (const id of ids ?? []) {
        const dependency = byId.get(id);
        if (id === item.id) errors.push(`${at}: depends on itself`);
        else if (!dependency) errors.push(`${at}: depends on unknown item ${id}`);
        else if (item.checked && !dependency.checked && !['WAIVED', 'NOT APPLICABLE'].includes(STATUSES.get(key(dependency.fields.Status ?? '')))) {
          errors.push(`${at}: checked but depends on open ${id}; verify ${id} or reopen ${item.id}`);
        }
      }
    }
  }
  if (items.length && items.every((item) => item.status === 'NOT APPLICABLE')) errors.push('every item is NOT APPLICABLE; a checklist needs at least one required item');
  // Waivers cannot make up the whole delivery: once nothing is open, something must have been verified.
  if (items.some((item) => item.status === 'WAIVED') && items.every((item) => ['WAIVED', 'NOT APPLICABLE'].includes(item.status))) errors.push('every item is waived or not applicable; nothing was verified');
  const seen = new Set();
  for (const finding of findings) {
    if (seen.has(finding.id)) errors.push(`line ${finding.line}: duplicate finding ID ${finding.id}`);
    seen.add(finding.id);
    if (finding.checked && placeholder(finding.fields.Resolution)) errors.push(`line ${finding.line}: ${finding.id}: resolved finding needs a Resolution`);
  }
  const [reviewText, inventory, result] = [plain(review.Review), plain(review.Inventory), plain(review.Result)];
  const reviewer = /^(independent|self)\b/i.exec(reviewText)?.[1].toLowerCase();
  if (reviewer === 'self' && !/not independent/i.test(reviewText)) errors.push('Close-Out: a self review must say it was not independent');
  // The review counts only when it happened, its inventory was recorded, and its result passed outright.
  const passed = /^pass(?:ed|es)?\b/i.test(result)
    && !/^pass(?:ed|es)?(?:\s*[/|?]|[\s,:;()\p{Pd}]+(?:or|expected|if|unless|except|once|provided|assuming|when|until)\b|\s*\p{Pd}\s*ish\b)/iu.test(result)
    && !/\b(?:FAIL(?:ED|S)?|BLOCKED)\b|\b(?:for now|tentative(?:ly)?|conditional(?:ly)?|provisional(?:ly)?)\b/i.test(result.replace(/\bfail(?:ed|s|ing)?\b/g, ''));
  // "Not done" wording counts unless a negation sits directly before it ("no findings pending").
  const unfinished = [reviewText, inventory, result]
    .flatMap((value) => value.split(/[;,.?!]\s*/).map((clause) => (value === result ? clause.replace(NEGATED_NOT_DONE, ' ') : clause)))
    .find((clause) => NOT_DONE.test(clause));
  const noInventory = /^(?:none|no|not|n\/a|nil)\b/i.test(inventory);
  if (reviewer && !placeholder(inventory) && !noInventory && passed && !unfinished) return reviewer;
  // Explain every reason a recorded review does not count yet.
  if (Object.keys(review).length && [reviewText, inventory, result].some((value) => !placeholder(value))) {
    if (!reviewer) notes.push('Close-Out Review must start with "independent" or "self"');
    if (placeholder(inventory)) notes.push('Close-Out Inventory must say where the blind inventory was recorded');
    else if (noInventory) notes.push('Close-Out Inventory says no inventory was recorded; name the file where the blind inventory was recorded');
    if (!passed) notes.push('Close-Out Result does not start with an unqualified PASS, so the review does not count yet');
    if (unfinished) notes.push(`Close-Out says the review is not finished ("${unfinished.trim()}"), so it does not count yet`);
  }
  return 'pending';
}

// Recognize explicit historical additions when a pre-history checklist has
// only its original baseline and Change Log. Planned or merely mentioned IDs
// are not accepted obligations.
function checkLoggedAdditions(record, errors) {
  const present = new Set([...record.items, ...record.findings].map(entry => entry.id));
  const additions = new Map();
  for (const [index, line] of record.changeLog.entries()) {
    const event = ADDED_IDS.exec(line);
    for (const id of event?.[1].toUpperCase().match(/[CF]-\d+/g) ?? []) additions.set(id, index);
  }
  for (const [id, index] of additions) {
    if (!present.has(id) && !record.changeLog.slice(index + 1).some(line => explainsRemoval(line, id))) {
      errors.push(id + ' was removed after a recorded addition without a recorded removal');
    }
  }
}

function explainsRemoval(line, id) {
  const identifies = idPattern(id);
  for (const clause of line.split(/[;.]\s/)) {
    if (NEGATED_CHANGE.test(clause)) continue;
    const direct = REMOVED_IDS.exec(clause);
    if (direct && identifies.test(direct[1].toUpperCase())) return true;
    const subject = CORRECTED_SUBJECT.exec(clause);
    if (subject && identifies.test(subject[1].toUpperCase())) {
      const explanation = clause.slice(subject.index + subject[0].length);
      if (REMOVAL_REASON.test(explanation)) return true;
    }
  }
  return false;
}

function ratchet(record, baseline, errors) {
  const current = record.changeLog;
  const earlier = baseline.changeLog;
  const kept = earlier.every((line, index) => current[index] === line);
  if (!kept) errors.push('Change Log is append-only: the baseline entries must stay unchanged, in order, before any new entry');
  const added = kept ? current.slice(earlier.length) : current.filter((line) => !earlier.includes(line));
  // The correction word must apply to the item: it has to share a clause with the ID.
  const corrected = (id) => added.some((line) => line.split(/[;,.]\s/).some((clause) => idPattern(id).test(clause)
    && (CORRECTION.test(clause) || FIELD_CHANGE.test(clause)) && !NEGATED_CHANGE.test(clause)));
  const same = (a = '', b = '') => a.replace(/\s+/g, ' ').trim() === b.replace(/\s+/g, ' ').trim();
  const now = new Map(record.items.map((item) => [item.id, item]));
  for (const old of baseline.items) {
    const item = now.get(old.id);
    if (!item) {
      if (!added.some(line => explainsRemoval(line, old.id))) errors.push(`${old.id} was removed without a new Change Log entry explaining its removal`);
      continue;
    }
    const changed = [['stage', old.stage, item.stage], ['outcome', old.outcome, item.outcome],
      ['Accept', old.fields.Accept, item.fields.Accept], ['Verify', old.fields.Verify, item.fields.Verify]]
      .filter(([, before, after]) => !same(before, after)).map(([name]) => name);
    if (changed.length && !corrected(old.id)) errors.push(`${old.id}: ${changed.join(', ')} changed without a new Change Log entry recording the correction (name the ID in the same clause, e.g. "Corrected C-001 and C-002 Accept: ...")`);
  }
  const findings = new Map(record.findings.map((finding) => [finding.id, finding]));
  for (const old of baseline.findings) {
    if (!findings.has(old.id) && !added.some(line => explainsRemoval(line, old.id))) errors.push(`${old.id} was removed without a new Change Log entry explaining its removal`);
    else if (findings.has(old.id) && !same(old.outcome, findings.get(old.id).outcome) && !corrected(old.id)) errors.push(`${old.id}: outcome changed without a recorded correction`);
  }
  // An ID whose removal the baseline log records stays retired.
  const present = new Set(baseline.items.map((item) => item.id));
  const mentioned = new Set(earlier.flatMap((line) => line.match(/\bC-\d+\b/g) ?? []));
  const retired = new Set([...mentioned].filter((id) => !present.has(id) && earlier.some((line) => explainsRemoval(line, id))));
  for (const item of record.items) if (retired.has(item.id)) errors.push(`line ${item.line}: ${item.id} was removed earlier; IDs are never reused`);
}

// Publish a complete file at a new name. Concurrent writers cannot replace
// an accepted revision, and interrupted writes are never read as history.
function publishNew(path, contents) {
  const temporary = join(dirname(path), '.' + randomUUID() + '.tmp');
  try {
    writeFileSync(temporary, contents, { flag: 'wx', mode: 0o600 });
    linkSync(temporary, path);
  } finally {
    rmSync(temporary, { force: true });
  }
}

function checkHistory(directory, record, baseline, readOnly, errors) {
  let revisions = [];
  try {
    revisions = readdirSync(directory).filter(name => /^\d+\.json$/.test(name))
      .map(name => Number.parseInt(name, 10)).sort((a, b) => a - b);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  if (revisions.some((revision, index) => revision !== index + 1)) {
    throw new Error('missing checklist history revision in ' + directory);
  }
  const last = revisions.length;
  const previous = last ? JSON.parse(readFileSync(join(directory, last + '.json'), 'utf8')) : baseline;
  if (last && !['items', 'findings', 'changeLog', 'retired'].every(key => Array.isArray(previous?.[key]))) {
    throw new Error('invalid checklist history revision ' + last);
  }
  const retired = new Set(previous?.retired ?? []);
  const ids = new Set([...record.items, ...record.findings].map(entry => entry.id));
  if (previous) {
    if (last) ratchet(record, previous, errors);
    for (const id of ids) if (retired.has(id)) errors.push(id + ' was removed earlier; IDs are never reused');
    for (const entry of [...previous.items, ...previous.findings]) {
      if (!ids.has(entry.id)) retired.add(entry.id);
    }
  }
  if (errors.length || readOnly) return;
  const snapshot = {
    items: record.items.map(({ id, stage, outcome, fields }) => ({
      id, stage, outcome, fields: { Accept: fields.Accept, Verify: fields.Verify },
    })),
    findings: record.findings.map(({ id, outcome }) => ({ id, outcome })),
    changeLog: record.changeLog,
    retired: [...retired],
  };
  const contents = JSON.stringify(snapshot);
  if (last && JSON.stringify(previous) === contents) return;
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  try { publishNew(join(directory, (last + 1) + '.json'), contents + '\n'); }
  catch (error) {
    if (error.code === 'EEXIST') throw new Error('checklist history advanced concurrently; re-read the checklist and retry');
    throw error;
  }
}

function main(argv) {
  let file = null;
  let baselineFile = null;
  let statusLine = false;
  let initBaseline = false;
  let readOnly = false;
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '-h' || arg === '--help') { console.log(USAGE); return 0; }
    if (arg === '--baseline' && argv[index + 1] && !baselineFile) baselineFile = argv[++index];
    else if (arg === '--status-line' && !statusLine) statusLine = true;
    else if (arg === '--init-baseline' && !initBaseline) initBaseline = true;
    else if (arg === '--read-only' && !readOnly) readOnly = true;
    else if (!arg.startsWith('-') && !file) file = arg;
    else { console.error(`unexpected argument: ${arg}\n${USAGE}`); return 1; }
  }
  if (!file || (initBaseline && (baselineFile || statusLine || readOnly))) { console.error(USAGE); return 1; }
  const read = (path) => {
    try { return readFileSync(path, 'utf8'); } catch (error) { console.error(`cannot read ${path}: ${error.message}\n${USAGE}`); return null; }
  };
  const text = read(file);
  const original = file.replace(/(\.md)?$/i, '.baseline.md');
  const history = file + '.history';
  if (initBaseline) {
    if (text === null) return 1;
    if (!parse(text, [], null).items.length) { console.error(`${file} has no parseable items yet; write the first items before saving a baseline`); return 1; }
    const target = original;
    try { publishNew(target, text); } catch (error) {
      console.error(error.code === 'EEXIST' ? `${target} already exists; a baseline is never overwritten` : `cannot write ${target}: ${error.message}`);
      return 1;
    }
    console.log(`BASELINE SAVED | file=${target}`);
    return 0;
  }
  baselineFile ??= existsSync(original) ? original : null;
  const earlier = baselineFile === null ? '' : read(baselineFile);
  if (text === null || earlier === null) return 1;

  const errors = [];
  const notes = [];
  const record = parse(text, errors, Date.now());
  const review = validate(record, errors, notes);
  let baseline = null;
  if (baselineFile !== null) {
    baseline = parse(earlier, [], null);
    if (!baseline.items.length) errors.push(`baseline ${baselineFile} has no parseable items`);
    else ratchet(record, baseline, errors);
  }
  const tracked = baselineFile || existsSync(history) || (basename(dirname(file)) === '.checklists' && !file.endsWith('.baseline.md'));
  if (tracked && !errors.length) checkLoggedAdditions(record, errors);
  if (tracked && !errors.length) {
    try { checkHistory(history, record, baseline, readOnly, errors); }
    catch (error) { errors.push('cannot validate checklist history: ' + error.message); }
  }
  if (errors.length) {
    console.log(`CHECKLIST INVALID | errors=${errors.length} | file=${file}`);
    for (const error of errors) console.error(`- ${error}`);
    return 1;
  }

  const state = (item) => (item.checked ? 'verified' : item.status ?? 'open');
  const ids = (wanted) => record.items.filter((item) => state(item) === wanted).map((item) => item.id);
  const required = record.items.filter((item) => item.status !== 'NOT APPLICABLE');
  const verified = required.filter((item) => item.checked);
  const [open, blocked, waived] = [ids('open'), ids('BLOCKED'), ids('WAIVED')];
  const findingsOpen = record.findings.filter((finding) => !finding.checked).map((finding) => finding.id);
  const stage = (name) => {
    const inStage = required.filter((item) => item.stage === name);
    return `${inStage.filter((item) => item.checked).length}/${inStage.length}`;
  };
  // A pending review is actionable work, so it keeps the record OPEN even when other items are blocked.
  let status = 'CHECKLIST OPEN';
  if (!open.length && !findingsOpen.length && review !== 'pending') {
    if (blocked.length) status = 'CHECKLIST BLOCKED';
    else status = waived.length ? 'CHECKLIST ACCEPTED WITH EXCEPTIONS' : 'CHECKLIST VERIFIED COMPLETE';
  }
  if (statusLine) {
    // The final report line (SKILL.md §9): counts, IDs, file and time come from the record and clock;
    // only judgment fields the record cannot hold are left as <fill: …> for the reporter.
    const counts = `verified=${verified.length}/${required.length}`;
    const recorded = /^[-*+]\s+Next:\s*(.+)$/i.exec(record.resume.find((line) => /^[-*+]\s+Next:/i.test(line)) ?? '')?.[1];
    const next = `next=${recorded && !/^\{.*\}$/.test(recorded) ? recorded : '<fill: specific action>'}`;
    const reasons = record.items.filter((item) => item.status === 'BLOCKED').map((item) => `${item.id}: ${item.fields.Reason}`);
    const passed = `review=${review}; PASS`;
    const line = {
      'CHECKLIST VERIFIED COMPLETE': [counts, passed, 'evidence=<fill: location>', `file=${file}`, `at=${new Date().toISOString()}`],
      'CHECKLIST ACCEPTED WITH EXCEPTIONS': [counts, `waived=${list(waived)}`, passed, `file=${file}`],
      'CHECKLIST OPEN': [counts, `open=${list([...open, ...findingsOpen, ...(review === 'pending' ? ['close-out review'] : [])])}`, next, `file=${file}`],
      'CHECKLIST BLOCKED': [counts, `blocked=${list(blocked)}`, `reason=${reasons.join('; ')}`, next, `file=${file}`],
    }[status];
    console.log([status, ...line].join(' | '));
  } else {
    console.log([status, `verified=${verified.length}/${required.length}`, `open=${list(open)}`, `blocked=${list(blocked)}`,
      `waived=${list(waived)}`, `not_applicable=${list(ids('NOT APPLICABLE'))}`, `findings_open=${list(findingsOpen)}`,
      `review=${review}`, `build=${stage('build')}`, `release=${stage('release')}`, `file=${file}`].join(' | '));
  }
  for (const note of notes) console.error(`note: ${note}`);
  return status === 'CHECKLIST VERIFIED COMPLETE' || status === 'CHECKLIST ACCEPTED WITH EXCEPTIONS' ? 0 : 2;
}

process.exitCode = main(process.argv.slice(2));
