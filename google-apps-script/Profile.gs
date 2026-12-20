/**
 * The Hobby Advantage Assessment: anonymous answers, team codes and team reports.
 *
 * Lives in its OWN Google Sheet, separate from the newsletter sheet, so answers are never
 * stored next to anyone's email address. Setup steps: PROFILE-SETUP.md.
 *
 * What protects the people who answer:
 *   - No name, email, IP address or time is stored with an answer, only the date.
 *   - A team report exists only after the form has closed, and only with enough answers.
 *   - A closed form can never be reopened or extended.
 *   - The team creator only ever receives totals. Single answers never leave this sheet.
 *   - A personal link is marked as used, but never connected to the answers it brought in.
 */

const CONFIG = {
  siteUrl: 'https://thehobbyadvantage.com',
  senderName: 'The Hobby Advantage',
  timeZone: 'Europe/Dublin',   // only used for the date stored with each answer
  smallestGroup: 5,            // creators can choose a higher minimum, never a lower one
  detailFrom: 10,              // agree / neutral / disagree shares appear from this many answers
  maxLinks: 300,
  maxNewFormsPerDay: 40,
};

// The assessment (version 2): 35 statements, seven dimensions. Must match assets/profile-data.js.
const DIMS = ['rec', 'mas', 'cre', 'con', 'soc', 'tra', 'cli'];
const PERSONAL = DIMS.slice(0, 6);     // the Index averages these six; Climate is about the workplace
const ITEM_DIM = ['rec', 'mas', 'cre', 'con', 'soc', 'tra', 'rec', 'mas', 'cre', 'con', 'soc', 'tra', 'rec', 'mas', 'cre', 'con', 'soc', 'tra', 'rec', 'mas', 'cre', 'con', 'soc', 'tra', 'rec', 'mas', 'cre', 'con', 'soc', 'tra', 'cli', 'cli', 'cli', 'cli', 'cli'];
const REVERSED = [12, 19, 20, 21, 22, 23, 33];   // statements where agreeing is scored low (0 = first statement)
const QUESTIONS = ITEM_DIM.length;
const MINUTE = 60000;
const YEAR = 366 * 24 * 60 * MINUTE;

const TABS = {
  // Answers to the first, 20-statement version stay in the tab called "Answers".
  answers: { name: 'Answers v2', headers: ['Date', 'Form ID', 'Recovery', 'Mastery', 'Creativity', 'Confidence', 'Connection', 'Transfer', 'Climate', 'Index', 'Profile']
    .concat(Array.from({ length: QUESTIONS }, (_, i) => 'Q' + (i + 1))) },
  forms: { name: 'Team forms', headers: ['Form ID', 'Code', 'Team', 'Creator email', 'Minimum answers', 'Created', 'Opens', 'Closes',
    'Minutes open', 'Time zone', 'Personal links', 'Private key', 'Final email sent'] },
  links: { name: 'Personal links', headers: ['Form ID', 'Link ID', 'Used'] },
};

/* ---------------------------------------------------------------- setup */

/** Run once from the editor. Creates the tabs and the check that emails finished reports. */
function setup() {
  Object.values(TABS).forEach(sheet_);
  ScriptApp.getProjectTriggers()
    .filter((t) => t.getHandlerFunction() === 'sendFinishedReports')
    .forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('sendFinishedReports').timeBased().everyMinutes(5).create();
  Logger.log('Setup complete.');
}

/* ---------------------------------------------------------------- web app */

function doGet() {
  return json_({ ok: true, service: 'The Hobby Advantage Assessment', version: 4 });
}

/** Note: Google reserves the parameter names "c" and "sid". Requests that use them never reach this script. */
function doPost(e) {
  const p = (e && e.parameter) || {};
  if (p.website) return json_({ ok: true });   // hidden field that only spam bots fill in
  const actions = { answer: answer_, lookup: lookup_, create: create_, manage: manage_, start: start_, close: close_ };
  try {
    if (!Object.prototype.hasOwnProperty.call(actions, p.type)) return json_({ ok: false, error: 'Unknown request.' });
    return json_(Object.assign({ now: Date.now() }, actions[p.type](p)));
  } catch (err) {
    console.error(err);
    return json_({ ok: false, retry: true, error: 'Something went wrong on our side. Please try again in a moment.' });
  }
}

/* ---------------------------------------------------------------- answering */

function answer_(p) {
  const a = String(p.a || '').split(',').map(Number);
  if (a.length !== QUESTIONS || a.some((x) => [1, 2, 3, 4, 5].indexOf(x) < 0)) return { ok: false, error: 'Some answers are missing.' };

  // A retry after a lost connection carries the same random number, so it is not counted twice.
  // The number is kept for six hours in temporary memory and never written to the sheet.
  const cache = CacheService.getScriptCache();
  const nonce = /^[\w-]{8,64}$/.test(p.n || '') ? 'n:' + p.n : '';
  if (nonce && cache.get(nonce)) return { ok: true };

  let form = null;
  if (p.code) {
    form = findForm_('code', cleanCode_(p.code));
    if (!form) return { ok: false, reason: 'unknown', error: 'We could not find that code.' };
    const state = state_(form);
    if (state !== 'open') return { ok: false, reason: state, error: 'This form is not open.' };
  }

  // One at a time: answers that arrive in the same second would otherwise overwrite each other.
  const lock = LockService.getScriptLock();
  lock.waitLock(28000);
  try {
    if (nonce && cache.get(nonce)) return { ok: true };
    if (form && form.links) {
      const link = findLink_(form.id, p.t);
      if (!link) return { ok: false, reason: 'badlink', error: 'This personal link is not valid.' };
      if (link.used) return { ok: false, reason: 'used', error: 'This personal link has already been used.' };
      sheet_(TABS.links).getRange(link.row, 3).setValue('Yes');
    }
    saveAnswer_(form ? form.id : '', a);
    SpreadsheetApp.flush();   // written for good before the next answer gets its turn
    if (nonce) cache.put(nonce, '1', 21600);
  } finally {
    lock.releaseLock();
  }
  return { ok: true };
}

function saveAnswer_(formId, a) {
  const s = scores_(a);
  const day = Utilities.formatDate(new Date(), CONFIG.timeZone, 'yyyy-MM-dd');
  sheet_(TABS.answers).appendRow([text_(day), text_(formId)].concat(DIMS.map((k) => s[k]), [index_(s), profile_(s)], a));
}

/** What someone opening a team link may know: the team name and whether the form is open. */
function lookup_(p) {
  const form = findForm_('code', cleanCode_(p.code));
  if (!form) return { ok: false, reason: 'unknown', error: 'We could not find that code.' };
  const out = { ok: true, team: form.team, code: form.code, min: form.min, state: state_(form), opens: form.opens, closes: form.closes, personal: !!form.links };
  if (form.links) {
    const link = findLink_(form.id, p.t);
    out.link = !link ? 'bad' : link.used ? 'used' : 'ok';
  }
  return out;
}

/* ---------------------------------------------------------------- creating and managing a team form */

function create_(p) {
  const now = Date.now();
  const fail = (error) => ({ ok: false, error: error });
  const team = String(p.team || '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim();
  if (team.length < 2 || team.length > 60) return fail('Enter a company or team name of 2 to 60 characters.');
  if (/https?:|www\.|\/\//i.test(team)) return fail('Use a name, without a web address.');
  const email = String(p.email || '').trim().toLowerCase();
  if (email.length > 120 || !/^[^\s@,;:<>="'()]+@[^\s@,;:<>="'()]+\.[^\s@,;:<>="'()]{2,}$/.test(email)) return fail('Enter a valid email address.');
  const min = Number(p.min);
  if (!(min % 1 === 0) || min < CONFIG.smallestGroup || min > 1000) return fail('The minimum number of answers must be ' + CONFIG.smallestGroup + ' or more.');

  // When it opens: now, at a set time, or when the creator presses Start.
  const manual = p.open === 'manual';
  const opens = manual ? null : p.open === 'at' ? Number(p.opens) : now;
  if (!manual && (!opens || opens < now - 5 * MINUTE || opens > now + YEAR)) return fail('Choose an opening time in the future, within the next year.');

  // When it closes: after a number of minutes, or at a set time.
  let closes = null;
  let minutes = '';
  if (p.close === 'at') {
    closes = Number(p.closes);
    if (!closes || closes <= Math.max(now, opens || 0) + MINUTE) return fail('The closing time must be later than the opening time.');
    if (closes > now + YEAR) return fail('Choose a closing time within the next year.');
  } else {
    minutes = Number(p.minutes);
    if (!(minutes % 1 === 0) || minutes < 5 || minutes > 366 * 24 * 60) return fail('Keep the form open for at least 5 minutes and at most a year.');
    if (!manual) closes = opens + minutes * MINUTE;
  }

  const links = Number(p.links || 0);
  if (!(links % 1 === 0) || links < 0 || links > CONFIG.maxLinks) return fail('You can create up to ' + CONFIG.maxLinks + ' personal links.');
  if (links && links < min) return fail('Create at least as many personal links as your minimum number of answers.');
  const zone = /^[A-Za-z_]+(\/[A-Za-z0-9_+-]+)*$/.test(p.zone || '') ? p.zone : CONFIG.timeZone;

  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  let form;
  try {
    const all = forms_();
    if (all.filter((f) => f.created > now - 24 * 60 * MINUTE).length >= CONFIG.maxNewFormsPerDay) return fail('Too many forms were created today. Please try again tomorrow.');
    let code = cleanCode_(p.code);
    if (p.code) {
      if (!/^[A-Z0-9]{4,16}$/.test(code)) return fail('A code has 4 to 16 letters and numbers, without spaces.');
      if (all.some((f) => f.code === code)) return fail('That code is already taken. Please choose another one.');
    } else {
      do { code = randomCode_(); } while (all.some((f) => f.code === code));
    }
    form = { id: 'f' + Utilities.getUuid().slice(0, 13), code: code, team: team, email: email, min: min, created: now, opens: opens, closes: closes,
      minutes: minutes, zone: zone, links: links, key: (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''), sent: '' };
    if (links) {
      const rows = Array.from({ length: links }, () => [text_(form.id), text_(Utilities.getUuid().replace(/-/g, '').slice(0, 20)), 'No']);
      const sh = sheet_(TABS.links);
      sh.getRange(sh.getLastRow() + 1, 1, rows.length, 3).setValues(rows);
    }
    sheet_(TABS.forms).appendRow([text_(form.id), text_(code), text_(team), text_(email), min, new Date(now), opens ? new Date(opens) : '',
      closes ? new Date(closes) : '', minutes, text_(zone), links, text_(form.key), '']);
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }

  let emailed = true;
  try {
    mail_(form, 'Your team form is ready: ' + team,
      'Your Hobby Advantage Assessment form for <strong>' + escape_(team) + '</strong> is ready. The code for your team is <strong>' + form.code + '</strong>.',
      'Use the private link below to see how many people have answered, get the links to share, or close the form. Your report will appear there when the form closes. Please keep this link to yourself.',
      'Open my team form');
  } catch (err) {
    console.error(err);
    emailed = false;
  }
  return Object.assign(describe_(form), { key: form.key, emailed: emailed });
}

function manage_(p) {
  const form = findForm_('key', String(p.k || ''));
  return form ? describe_(form) : { ok: false, reason: 'unknown', error: 'This private link is not valid.' };
}

function start_(p) {
  return change_(p, (form) => {
    if (state_(form) !== 'waiting') return 'This form has already started.';
    const now = Date.now();
    form.opens = now;
    if (form.minutes) form.closes = now + form.minutes * MINUTE;
    sheet_(TABS.forms).getRange(form.row, 7, 1, 2).setValues([[new Date(form.opens), new Date(form.closes)]]);
  });
}

function close_(p) {
  return change_(p, (form) => {
    if (state_(form) === 'closed') return 'This form is already closed.';
    const now = Date.now();
    if (!form.opens || form.opens > now) form.opens = now;
    form.closes = now;
    sheet_(TABS.forms).getRange(form.row, 7, 1, 2).setValues([[new Date(form.opens), new Date(form.closes)]]);
  });
}

function change_(p, edit) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    const form = findForm_('key', String(p.k || ''));
    if (!form) return { ok: false, error: 'This private link is not valid.' };
    const error = edit(form);
    SpreadsheetApp.flush();
    return error ? { ok: false, error: error } : describe_(form);
  } finally {
    lock.releaseLock();
  }
}

/** Everything the creator may see. The report is added only when the form is closed and large enough. */
function describe_(form) {
  const state = state_(form);
  const count = countAnswers_(form.id);
  const out = { ok: true, team: form.team, code: form.code, min: form.min, state: state, opens: form.opens, closes: form.closes,
    minutes: form.minutes, count: count, links: form.links, detailFrom: CONFIG.detailFrom };
  if (form.links && state !== 'closed') {
    out.tokens = rows_(TABS.links).filter((r) => String(r[0]) === form.id).map((r) => String(r[1]));
  }
  if (state === 'closed' && count >= form.min) out.report = report_(form);
  return out;
}

/* ---------------------------------------------------------------- the report: totals only */

function report_(form) {
  const rows = rows_(TABS.answers).filter((r) => String(r[1]) === form.id);
  const n = rows.length;
  if (state_(form) !== 'closed' || n < Math.max(form.min, CONFIG.smallestGroup)) return null;
  const stats = (v) => {
    const avg = v.reduce((s, x) => s + x, 0) / v.length;
    return { avg: avg, sd: Math.sqrt(v.reduce((s, x) => s + (x - avg) * (x - avg), 0) / v.length) };
  };
  const round = (x, d) => Math.round(x * d) / d;

  // Columns: 0 date, 1 form, 2-8 the seven dimensions, 9 Index, 10 profile, 11+ statements.
  const dims = {};
  DIMS.forEach((k, i) => {
    const s = stats(rows.map((r) => Number(r[2 + i])));
    dims[k] = { avg: Math.round(s.avg), sd: Math.round(s.sd) };
  });
  const ix = stats(rows.map((r) => Number(r[9])));
  const index = { avg: Math.round(ix.avg), sd: Math.round(ix.sd) };

  // A profile that only one person has is not named.
  const tally = {};
  rows.forEach((r) => { tally[r[10]] = (tally[r[10]] || 0) + 1; });
  const profiles = [];
  let other = 0;
  ['int'].concat(DIMS).forEach((k) => {
    if (tally[k] >= 2) profiles.push({ k: k, n: tally[k] });
    else other += tally[k] || 0;
  });
  if (other) profiles.push({ k: 'other', n: other });

  const statements = Array.from({ length: QUESTIONS }, (_, i) => {
    const v = rows.map((r) => Number(r[11 + i]));
    const s = stats(v);
    const out = { avg: round(s.avg, 10), sd: round(s.sd, 100) };
    if (n >= CONFIG.detailFrom) {
      const share = (f) => Math.round((v.filter(f).length / n) * 100);
      out.dis = share((x) => x < 3);
      out.agr = share((x) => x > 3);
      out.neu = Math.max(0, 100 - out.dis - out.agr);
    }
    return out;
  });
  return { n: n, dims: dims, index: index, profiles: profiles, statements: statements };
}

/** Runs every 5 minutes: emails each creator once when their form has closed. */
function sendFinishedReports() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return;
  try {
    forms_().filter((f) => !f.sent && state_(f) === 'closed').forEach((form) => {
      const n = countAnswers_(form.id);
      const enough = n >= form.min;
      try {
        mail_(form, (enough ? 'Your team report is ready: ' : 'Your team form has closed: ') + form.team,
          enough
            ? 'The Hobby Advantage Assessment form for <strong>' + escape_(form.team) + '</strong> has closed with <strong>' + n + ' answers</strong>, and your report is ready.'
            : 'The Hobby Advantage Assessment form for <strong>' + escape_(form.team) + '</strong> has closed with ' + n + (n === 1 ? ' answer' : ' answers') +
              '. That is below your minimum of ' + form.min + ', so there is no report. This protects the people who answered.',
          enough ? 'Open it with your private link to read it or download it as a PDF. It shows totals only, never one person\u2019s answers.' : '',
          enough ? 'Open my team report' : 'Open my team form');
        sheet_(TABS.forms).getRange(form.row, 13).setValue('Yes');
      } catch (err) {
        console.error(err);   // for example, today's email limit: tried again in 5 minutes
      }
    });
  } finally {
    lock.releaseLock();
  }
}

function mail_(form, subject, line1, line2, button) {
  const link = CONFIG.siteUrl + '/profile/teams/#' + form.key;
  MailApp.sendEmail({
    to: form.email,
    name: CONFIG.senderName,
    subject: subject,
    htmlBody: '<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.6;color:#0D1832;max-width:560px">' +
      '<p>' + line1 + '</p>' + (line2 ? '<p>' + line2 + '</p>' : '') +
      '<p style="margin:28px 0"><a href="' + link + '" style="background:#0D1832;color:#ffffff;padding:14px 22px;text-decoration:none;border-radius:2px">' + button + '</a></p>' +
      '<p style="font-size:13px;color:#4E5A72">You receive this because this address was used to create a team form at ' +
      CONFIG.siteUrl.replace(/^https?:\/\//, '') + '. If that was not you, you can ignore this email.</p></div>',
  });
}

/* ---------------------------------------------------------------- scoring (same rules as the website) */

function scores_(a) {
  const out = {};
  DIMS.forEach((k) => {
    const v = a.map((x, i) => (ITEM_DIM[i] === k ? (REVERSED.indexOf(i) >= 0 ? 6 - x : x) : null)).filter((x) => x !== null);
    out[k] = Math.round((v.reduce((s, x) => s + x, 0) / v.length - 1) / 4 * 100);
  });
  return out;
}

function index_(s) {
  return Math.round(PERSONAL.reduce((t, k) => t + s[k], 0) / PERSONAL.length);
}

function profile_(s) {
  if (PERSONAL.every((k) => s[k] >= 65)) return s.cli < 45 ? 'cli' : 'int';
  const low = PERSONAL.slice().sort((a, b) => s[b] - s[a]).pop();
  if (s.cli < 45 && s.cli < s[low]) return 'cli';
  return low;
}

/* ---------------------------------------------------------------- helpers */

function state_(form) {
  const now = Date.now();
  if (form.closes && now >= form.closes) return 'closed';
  if (!form.opens) return 'waiting';
  return now < form.opens ? 'soon' : 'open';
}

function forms_() {
  const ms = (x) => (x instanceof Date ? x.getTime() : null);
  return rows_(TABS.forms).map((r, i) => ({ row: i + 2, id: String(r[0]), code: String(r[1]), team: String(r[2]), email: String(r[3]), min: Number(r[4]),
    created: ms(r[5]), opens: ms(r[6]), closes: ms(r[7]), minutes: r[8] === '' ? '' : Number(r[8]), zone: String(r[9]), links: Number(r[10]), key: String(r[11]), sent: String(r[12]) }));
}

function findForm_(field, value) {
  return value ? forms_().find((f) => f[field] === value) || null : null;
}

function findLink_(formId, token) {
  if (!token) return null;
  const rows = rows_(TABS.links);
  for (let i = 0; i < rows.length; i++) {
    if (String(rows[i][0]) === formId && String(rows[i][1]) === String(token)) return { row: i + 2, used: rows[i][2] === 'Yes' };
  }
  return null;
}

function countAnswers_(formId) {
  const sh = sheet_(TABS.answers);
  const last = sh.getLastRow();
  if (last < 2) return 0;
  return sh.getRange(2, 2, last - 1, 1).getValues().filter((r) => String(r[0]) === formId).length;
}

function rows_(tab) {
  const sh = sheet_(tab);
  const last = sh.getLastRow();
  return last < 2 ? [] : sh.getRange(2, 1, last - 1, tab.headers.length).getValues();
}

function sheet_(tab) {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(tab.name);
  if (!sh) {
    sh = ss.insertSheet(tab.name);
    sh.appendRow(tab.headers);
    sh.setFrozenRows(1);
  }
  return sh;
}

/** Stores a value as plain text, so Sheets never reads it as a formula, number or date. */
function text_(s) {
  return "'" + String(s);
}

function cleanCode_(s) {
  return String(s || '').toUpperCase().replace(/[\s-]/g, '');
}

function randomCode_() {
  const letters = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';   // without look-alikes such as O and 0
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid());
  return Array.from({ length: 6 }, (_, i) => letters[(bytes[i] + 256) % letters.length]).join('');
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function escape_(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
