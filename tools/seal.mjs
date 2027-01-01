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

const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?([+-]\d{2}:\d{2}|Z)$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const iso = (v, where, { optional = false } = {}) => { if (optional && (v === undefined || v === '')) return; if (typeof v !== 'string' || !ISO.test(v) || isNaN(new Date(v))) bad(where, 'must be an ISO time with offset, like 2026-12-21T17:30:00+10:30'); };
const STATES = ['SA', 'QLD', 'NSW', 'ACT', 'VIC', 'TAS', 'NT', 'WA'];

if (!isObj(b)) bad('brief', 'must be an object');
else {
  if (b.v !== 2) bad('v', 'must be 2');
  if (!DATE.test(b.date || '')) bad('date', 'must be YYYY-MM-DD');
  if (typeof b.tz !== 'string' || !/^[A-Za-z_]+\/[A-Za-z_]+$/.test(b.tz)) bad('tz', 'must be an IANA time zone like Australia/Adelaide');
  iso(b.prepared, 'prepared');
  text(b.summary, 'summary', 200);
  // verse, thought, gratitude and tasks are retired (Jan 2027); older briefs may still carry them
  text(b.thought, 'thought', 200, { optional: true });
  text(b.gratitude, 'gratitude', 120, { optional: true });

  if (b.verse !== null && b.verse !== undefined) {
    if (!isObj(b.verse)) bad('verse', 'must be an object or null');
    else { text(b.verse.text, 'verse.text', 240); text(b.verse.ref, 'verse.ref', 40); text(b.verse.version, 'verse.version', 10); }
  }

  if (b.tasks !== undefined) list(b.tasks, 'tasks', 10, (t, w) => {
    text(t.text, w + '.text', 90); iso(t.at, w + '.at', { optional: true });
    text(t.note, w + '.note', 200, { optional: true }); url(t.url, w + '.url');
    if (!['calendar', 'mail', 'job', 'prep', 'other'].includes(t.kind)) bad(w + '.kind', 'must be calendar, mail, job, prep or other');
  });

  if (b.due !== undefined) list(b.due, 'due', 12, (d, w) => {   // retired Jan 2027
    if (!DATE.test(d.date || '')) bad(w + '.date', 'must be YYYY-MM-DD');
    text(d.what, w + '.what', 90); text(d.where, w + '.where', 160, { optional: true }); url(d.url, w + '.url');
  });

  list(b.holidays, 'holidays', 16, (h, w) => {
    if (!DATE.test(h.date || '')) bad(w + '.date', 'must be YYYY-MM-DD');
    text(h.name, w + '.name', 60);
    if (!Array.isArray(h.states) || !h.states.length || h.states.some(s => !STATES.includes(s))) bad(w + '.states', 'must list states like ["SA"]');
  });

  const c = b.calendar;
  if (!isObj(c)) bad('calendar', 'must be an object');
  else {
    text(c.source, 'calendar.source', 80);
    list(c.events, 'calendar.events', 40, (e, w) => {
      if (typeof e.allDay !== 'boolean') bad(w + '.allDay', 'must be true or false');
      if (e.allDay) { if (!DATE.test(e.start || '')) bad(w + '.start', 'all-day events use YYYY-MM-DD'); }
      else { iso(e.start, w + '.start'); iso(e.end, w + '.end', { optional: true }); }
      text(e.title, w + '.title', 90); text(e.where, w + '.where', 90, { optional: true }); url(e.url, w + '.url');
    });
  }

  const m = b.mail;
  if (!isObj(m)) bad('mail', 'must be an object');
  else {
    text(m.since, 'mail.since', 40);
    if (!Number.isInteger(m.total) || m.total < 0) bad('mail.total', 'must be a whole number');
    const item = (x, w) => { text(x.from, w + '.from', 60); text(x.summary, w + '.summary', 200); url(x.url, w + '.url'); if (x.flagged !== undefined && typeof x.flagged !== 'boolean') bad(w + '.flagged', 'must be true or false'); };
    list(m.starred, 'mail.starred', 10, item);
    list(m.look, 'mail.look', 10, item);
    if (m.routine !== undefined) list(m.routine, 'mail.routine', 5, (r, w) => {   // no longer shown (Jan 2027)
      text(r.group, w + '.group', 50);
      if (!Number.isInteger(r.count) || r.count < 1) bad(w + '.count', 'must be a whole number above 0');
      if (!Array.isArray(r.from)) bad(w + '.from', 'must be a list'); else r.from.forEach((f, i) => text(f, `${w}.from[${i}]`, 60));
    });
    if (m.filed !== undefined) {
      if (!isObj(m.filed) || !Number.isInteger(m.filed.count) || m.filed.count < 0) bad('mail.filed', 'must be { count, labels }');
      else if (m.filed.labels !== undefined) list(m.filed.labels, 'mail.filed.labels', 8, (l, w) => { text(l.name, w + '.name', 40); if (!Number.isInteger(l.count) || l.count < 1) bad(w + '.count', 'must be a whole number above 0'); });
    }
  }

  const n = b.news;
  if (!isObj(n)) bad('news', 'must be an object');
  else {
    text(n.src, 'news.src', 120); iso(n.at, 'news.at');
    for (const k of ['au', 'world', 'light']) list(n[k], 'news.' + k, 8, (x, w) => {
      text(x.h, w + '.h', 90); text(x.s, w + '.s', 200); url(x.u, w + '.u'); text(x.src, w + '.src', 40, { optional: true });
      if (x.angles !== undefined) list(x.angles, w + '.angles', 3, (g, w2) => { text(g.who, w2 + '.who', 40); text(g.s, w2 + '.s', 160); });
      if (x.more !== undefined) list(x.more, w + '.more', 3, (m, w2) => { text(m.src, w2 + '.src', 40); if (!m.u) bad(w2 + '.u', 'missing'); url(m.u, w2 + '.u'); });
    });
  }

  list(b.extras, 'extras', 4, (x, w) => { text(x.title, w + '.title', 80); text(x.text, w + '.text', 240); url(x.url, w + '.url'); });

  // Ezra: optional parts
  text(b.signoff, 'signoff', 120, { optional: true });
  if (b.answersTo !== undefined && !(typeof b.answersTo === 'string' && /^[^\s@<>"']+@[^\s@<>"']+\.[a-z]{2,}$/i.test(b.answersTo))) bad('answersTo', 'must be an email address');
  if (b.ask !== undefined) list(b.ask, 'ask', 3, (q, w) => {
    if (typeof q.id !== 'string' || !/^[a-z0-9-]{3,60}$/.test(q.id)) bad(w + '.id', 'must be a short lower-case id like trip-nights-2027-01-09');
    text(q.q, w + '.q', 140); text(q.why, w + '.why', 120, { optional: true });
    if (q.opts !== undefined) { if (!Array.isArray(q.opts) || q.opts.length > 3) bad(w + '.opts', 'must be a list of up to 3'); else q.opts.forEach((o, i) => text(o, `${w}.opts[${i}]`, 30)); }
  });
  if (b.evening !== undefined) {
    const e = b.evening;
    if (!isObj(e)) bad('evening', 'must be an object');
    else {
      text(e.summary, 'evening.summary', 200);
      if (e.tonight !== undefined) list(e.tonight, 'evening.tonight', 4, (t, w) => { text(t.text, w + '.text', 90); text(t.note, w + '.note', 200, { optional: true }); });
      if (e.verse !== undefined && e.verse !== null) { if (!isObj(e.verse)) bad('evening.verse', 'must be an object or null'); else { text(e.verse.text, 'evening.verse.text', 240); text(e.verse.ref, 'evening.verse.ref', 40); text(e.verse.version, 'evening.verse.version', 10); } }
      text(e.rest, 'evening.rest', 200, { optional: true });
    }
  }
  if (b.week !== undefined) {
    if (!isObj(b.week)) bad('week', 'must be an object');
    else { list(b.week.ahead, 'week.ahead', 6, (x, w) => { text(x.t, w + '.t', 60); text(x.s, w + '.s', 200); }); text(b.week.focus, 'week.focus', 200, { optional: true }); }
  }
  if (b.trips !== undefined) list(b.trips, 'trips', 3, (t, w) => {
    text(t.place, w + '.place', 80);
    if (!DATE.test(t.date || '')) bad(w + '.date', 'must be YYYY-MM-DD');
    text(t.what, w + '.what', 60, { optional: true }); text(t.district, w + '.district', 60, { optional: true });
    if (!['', 'No rating', 'Moderate', 'High', 'Extreme', 'Catastrophic'].includes(t.rating ?? '')) bad(w + '.rating', 'must be "", No rating, Moderate, High, Extreme or Catastrophic');
    if (!(t.ban === true || t.ban === false || t.ban === null || t.ban === undefined)) bad(w + '.ban', 'must be true, false or null');
    if (t.alerts !== undefined) list(t.alerts, w + '.alerts', 4, (a, w2) => { text(a.t, w2 + '.t', 200); url(a.url, w2 + '.url'); });
    text(t.src, w + '.src', 120, { optional: true }); url(t.url, w + '.url');
  });
}

if (errors.length) {
  console.error('brief.json was not sealed:\n- ' + errors.join('\n- '));
  process.exit(1);
}

const key = JSON.parse(fs.readFileSync(path.join(root, 'key.json'), 'utf8'));
const box = seal(JSON.stringify(b), key, b.date);
fs.writeFileSync(outFile, JSON.stringify(box) + '\n');
console.log(`Sealed ${path.basename(inFile)} for ${b.date} -> ${path.relative(process.cwd(), outFile) || outFile}`);
