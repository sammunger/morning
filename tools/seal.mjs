// Check brief.json against tools/FORMAT.md, then encrypt it to key.json.
// Usage: node tools/seal.mjs [brief.json] [brief.enc.json]
// Exits non-zero (and writes nothing) if the brief breaks a rule.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { seal } from './brief-crypto.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const inFile = path.resolve(process.argv[2] || path.join(root, 'brief.json'));
const outFile = path.resolve(process.argv[3] || path.join(root, 'brief.enc.json'));

const errors = [];
const bad = (where, msg) => errors.push(`${where}: ${msg}`);

const isObj = x => x && typeof x === 'object' && !Array.isArray(x);
const URL_RE = /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(?::\d+)?(\/[^\s"'<>\\]*)?$/i;

function text(v, where, max, { optional = false } = {}) {
  if (v === undefined || v === null) { if (!optional) bad(where, 'missing'); return; }
  if (typeof v !== 'string') return bad(where, 'must be text');
  if (!optional && !v.trim()) bad(where, 'is empty');
  if (v.length > max) bad(where, `longer than ${max} characters`);
  if (/\u2014/.test(v)) bad(where, 'contains an em-dash');
  if (/[<>]/.test(v)) bad(where, 'contains < or >');
  if (/\d{6,}/.test(v.replace(/\s/g, ''))) bad(where, 'contains a run of 6+ digits (codes, numbers)');
}
function url(v, where) {
  if (v === undefined || v === '') return;
  if (typeof v !== 'string' || !URL_RE.test(v)) bad(where, 'must be "" or a full https:// address');
}
function list(v, where, max, each) {
  if (!Array.isArray(v)) return bad(where, 'must be a list');
  if (v.length > max) bad(where, `more than ${max} items`);
  v.forEach((x, i) => isObj(x) ? each(x, `${where}[${i}]`) : bad(`${where}[${i}]`, 'must be an object'));
}

let b;
try { b = JSON.parse(fs.readFileSync(inFile, 'utf8')); }
catch (e) { console.error(`Can't read ${inFile}: ${e.message}`); process.exit(1); }

if (!isObj(b)) bad('brief', 'must be an object');
else {
  if (b.v !== 1) bad('v', 'must be 1');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date || '')) bad('date', 'must be YYYY-MM-DD');
  text(b.prepared, 'prepared', 60);
  text(b.summary, 'summary', 200);

  if (b.verse !== null) {
    if (!isObj(b.verse)) bad('verse', 'must be an object or null');
    else { text(b.verse.text, 'verse.text', 240); text(b.verse.ref, 'verse.ref', 40); text(b.verse.version, 'verse.version', 10); }
  }

  list(b.tasks, 'tasks', 10, (t, w) => {
    text(t.text, w + '.text', 90); text(t.when, w + '.when', 30, { optional: true });
    text(t.note, w + '.note', 200, { optional: true }); url(t.url, w + '.url');
    if (!['calendar', 'mail', 'job', 'prep', 'other'].includes(t.kind)) bad(w + '.kind', 'must be calendar, mail, job, prep or other');
  });

  list(b.due, 'due', 12, (d, w) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d.date || '')) bad(w + '.date', 'must be YYYY-MM-DD');
    text(d.what, w + '.what', 90); text(d.where, w + '.where', 160, { optional: true }); url(d.url, w + '.url');
  });

  const c = b.calendar;
  if (!isObj(c)) bad('calendar', 'must be an object');
  else {
    text(c.source, 'calendar.source', 80);
    if (c.next !== null) {
      if (!isObj(c.next)) bad('calendar.next', 'must be an object or null');
      else { text(c.next.title, 'calendar.next.title', 90); text(c.next.when, 'calendar.next.when', 50); text(c.next.where, 'calendar.next.where', 90, { optional: true }); url(c.next.url, 'calendar.next.url'); }
    }
    list(c.days, 'calendar.days', 3, (d, w) => {
      text(d.label, w + '.label', 40);
      list(d.items, w + '.items', 15, (e, w2) => { text(e.time, w2 + '.time', 30); text(e.title, w2 + '.title', 90); text(e.where, w2 + '.where', 90, { optional: true }); url(e.url, w2 + '.url'); });
    });
  }

  const m = b.mail;
  if (!isObj(m)) bad('mail', 'must be an object');
  else {
    text(m.since, 'mail.since', 40);
    if (!Number.isInteger(m.total) || m.total < 0) bad('mail.total', 'must be a whole number');
    const item = (x, w) => { text(x.from, w + '.from', 60); text(x.summary, w + '.summary', 200); url(x.url, w + '.url'); };
    list(m.starred, 'mail.starred', 10, item);
    list(m.look, 'mail.look', 10, item);
    list(m.routine, 'mail.routine', 5, (r, w) => {
      text(r.group, w + '.group', 50);
      if (!Number.isInteger(r.count) || r.count < 1) bad(w + '.count', 'must be a whole number above 0');
      if (!Array.isArray(r.from)) bad(w + '.from', 'must be a list'); else r.from.forEach((f, i) => text(f, `${w}.from[${i}]`, 60));
    });
  }

  const n = b.news;
  if (!isObj(n)) bad('news', 'must be an object');
  else {
    text(n.src, 'news.src', 40); text(n.at, 'news.at', 60);
    for (const k of ['au', 'world', 'light']) list(n[k], 'news.' + k, 8, (x, w) => { text(x.h, w + '.h', 90); text(x.s, w + '.s', 200); url(x.u, w + '.u'); });
  }

  list(b.extras, 'extras', 4, (x, w) => { text(x.title, w + '.title', 80); text(x.text, w + '.text', 240); url(x.url, w + '.url'); });
}

if (errors.length) {
  console.error('brief.json was not sealed:\n- ' + errors.join('\n- '));
  process.exit(1);
}

const key = JSON.parse(fs.readFileSync(path.join(root, 'key.json'), 'utf8'));
const box = seal(JSON.stringify(b), key, b.date);
fs.writeFileSync(outFile, JSON.stringify(box) + '\n');
console.log(`Sealed ${path.basename(inFile)} for ${b.date} -> ${path.relative(process.cwd(), outFile) || outFile}`);
