/**
 * The Hobby Advantage — newsletter and inquiry backend.
 *
 * Lives inside a Google Sheet (Extensions → Apps Script) and is deployed as a web app.
 * It does four jobs:
 *   1. Newsletter sign-up from the website  → "Subscribers" tab + welcome email
 *   2. Unsubscribe link in every email       → moves the person to the "Unsubscribed" tab
 *   3. Consulting inquiry from the website   → "Inquiries" tab + an email to you
 *   4. Sending your newsletter from a Gmail draft, with a personal unsubscribe link for everyone
 *
 * Setup steps are in SETUP.md. Edit only the CONFIG block below.
 */

const CONFIG = {
  // Name shown as the sender of every email.
  senderName: 'Welton Barbosa',

  // Your website address, used for links in emails and on the unsubscribe page.
  siteUrl: 'https://thehobbyadvantage.com',

  // Required by anti-spam law (CAN-SPAM) at the bottom of every newsletter. A PO box is fine.
  mailingAddress: 'REPLACE WITH YOUR MAILING ADDRESS',

  // Where inquiry notifications go. Leave empty to use the Google account that owns this script.
  notifyEmail: '',

  // Gmail drafts whose subject starts with this are treated as newsletters.
  newsletterPrefix: 'NEWSLETTER:',
};

const TABS = {
  subscribers: { name: 'Subscribers', headers: ['Email', 'Subscribed at', 'Consent', 'Source', 'Unsubscribe ID', 'Last newsletter sent'] },
  unsubscribed: { name: 'Unsubscribed', headers: ['Email', 'Subscribed at', 'Unsubscribed at', 'Unsubscribe ID'] },
  inquiries: { name: 'Inquiries', headers: ['Received at', 'First name', 'Last name', 'Email', 'Company', 'Interested in', 'Project details'] },
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/* ------------------------------------------------------------------ */
/* Setup and sheet menu                                                */
/* ------------------------------------------------------------------ */

/** Run once from the editor. Creates the three tabs and asks Google for permission. */
function setup() {
  const ss = SpreadsheetApp.getActive();
  Object.values(TABS).forEach((t) => {
    let sh = ss.getSheetByName(t.name);
    if (!sh) sh = ss.insertSheet(t.name);
    if (sh.getLastRow() === 0) {
      sh.appendRow(t.headers);
      sh.getRange(1, 1, 1, t.headers.length).setFontWeight('bold');
      sh.setFrozenRows(1);
    }
  });
  const blank = ss.getSheetByName('Sheet1');
  if (blank && blank.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(blank);
  Logger.log('Setup complete. Remaining email quota today: ' + MailApp.getRemainingDailyQuota());
}

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Newsletter')
    .addItem('Send a test to myself', 'sendTestNewsletter')
    .addItem('Send newsletter to all subscribers', 'sendNewsletter')
    .addSeparator()
    .addItem('Check today\'s email allowance', 'showQuota')
    .addToUi();
}

function showQuota() {
  SpreadsheetApp.getUi().alert('You can send ' + MailApp.getRemainingDailyQuota() + ' more emails today.');
}

/* ------------------------------------------------------------------ */
/* Web app: the website posts here, unsubscribe links open here        */
/* ------------------------------------------------------------------ */

function doPost(e) {
  const p = (e && e.parameter) || {};
  // Honeypot: real people never see or fill the "website" field.
  if (p.website) return json_({ ok: true });
  try {
    if (p.type === 'subscribe') return json_(subscribe_(p));
    if (p.type === 'inquiry') return json_(inquiry_(p));
    return json_({ ok: false, error: 'Unknown request.' });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'Something went wrong on our side. Please try again in a moment.' });
  }
}

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.action === 'unsubscribe' && p.id) {
    const done = unsubscribe_(String(p.id));
    return page_(
      done ? "You've been unsubscribed" : 'This link has already been used',
      done
        ? "You won't receive any more newsletters about The Hobby Advantage. If this was a mistake, you can sign up again on the website."
        : "This address isn't on the list anymore, so there's nothing else to do."
    );
  }
  return page_('The Hobby Advantage', 'Nothing to see here. Version 2.');
}

/* ------------------------------------------------------------------ */
/* Sign-up, unsubscribe, inquiry                                       */
/* ------------------------------------------------------------------ */

function subscribe_(p) {
  const email = String(p.email || '').trim().toLowerCase();
  if (!EMAIL_RE.test(email)) return { ok: false, error: 'Enter a valid email address.' };
  if (p.consent !== 'yes') return { ok: false, error: 'Tick the box to agree to receive emails.' };

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const subs = sheet_(TABS.subscribers);
    if (findRow_(subs, 1, email)) return { ok: true, already: true };

    // Someone who unsubscribed and signs up again is moved back.
    const unsubs = sheet_(TABS.unsubscribed);
    const old = findRow_(unsubs, 1, email);
    if (old) unsubs.deleteRow(old);

    const id = Utilities.getUuid();
    subs.appendRow([text_(email), new Date(), 'Yes', text_(p.source || 'Website'), id, '']);
    SpreadsheetApp.flush();
    sendWelcome_(email, id);
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

function unsubscribe_(id) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const subs = sheet_(TABS.subscribers);
    const row = findRow_(subs, 5, id);
    if (!row) return false;
    const [email, subscribedAt] = subs.getRange(row, 1, 1, 2).getValues()[0];
    sheet_(TABS.unsubscribed).appendRow([text_(email), subscribedAt, new Date(), id]);
    subs.deleteRow(row);
    return true;
  } finally {
    lock.releaseLock();
  }
}

function inquiry_(p) {
  const v = (k, max) => String(p[k] || '').trim().slice(0, max || 200);
  const first = v('first'), last = v('last'), email = v('email').toLowerCase(), company = v('company');
  const service = v('service'), details = v('details', 5000);
  if (!first || !last) return { ok: false, error: 'Enter your first and last name.' };
  if (!EMAIL_RE.test(email)) return { ok: false, error: 'Enter a valid work email.' };
  if (!details) return { ok: false, error: 'Tell Welton a little about your project.' };

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    sheet_(TABS.inquiries).appendRow([new Date()].concat([first, last, email, company, service, details].map(text_)));
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }

  const to = CONFIG.notifyEmail || Session.getEffectiveUser().getEmail();
  MailApp.sendEmail({
    to: to,
    replyTo: email,
    name: 'Website inquiries',
    subject: 'New inquiry: ' + service + ' (' + first + ' ' + last + ')',
    body:
      'Name: ' + first + ' ' + last + '\n' +
      'Email: ' + email + '\n' +
      'Company: ' + (company || '-') + '\n' +
      'Interested in: ' + service + '\n\n' +
      details + '\n\n' +
      'Reply to this email to answer them directly. All inquiries are in the "Inquiries" tab of your sheet.',
  });
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Emails                                                              */
/* ------------------------------------------------------------------ */

function sendWelcome_(email, id) {
  const html =
    '<p>Hi,</p>' +
    '<p>Thank you for joining the launch list for <strong>The Hobby Advantage: Why the Best Leaders Are Made Somewhere Else</strong>.</p>' +
    "<p>You'll be among the first to hear the release date, read early chapters and get new ideas on leading creative teams.</p>" +
    '<p>Welton</p>';
  MailApp.sendEmail({
    to: email,
    name: CONFIG.senderName,
    subject: "You're on the list for The Hobby Advantage",
    htmlBody: wrap_(html, id),
  });
}

/** Menu: sends the newest NEWSLETTER: draft to you only, with a sample unsubscribe link. */
function sendTestNewsletter() {
  const d = newsletterDraft_();
  if (!d) return alert_('Create a Gmail draft whose subject starts with "' + CONFIG.newsletterPrefix + '" first.');
  const me = Session.getEffectiveUser().getEmail();
  MailApp.sendEmail({ to: me, name: CONFIG.senderName, subject: '[TEST] ' + d.subject, htmlBody: wrap_(d.html, 'test') });
  alert_('Test sent to ' + me + '. Check your inbox.');
}

/**
 * Menu: sends the newest NEWSLETTER: draft to every subscriber.
 * Safe to run again: anyone who already got this subject is skipped, so if you hit
 * Gmail's daily limit, run it again tomorrow to finish the rest.
 */
function sendNewsletter() {
  const d = newsletterDraft_();
  if (!d) return alert_('Create a Gmail draft whose subject starts with "' + CONFIG.newsletterPrefix + '" first.');
  if (/REPLACE WITH/.test(CONFIG.mailingAddress)) return alert_('Add your mailing address in CONFIG (Apps Script editor) before sending.');

  const ui = SpreadsheetApp.getUi();
  const subs = sheet_(TABS.subscribers);
  const rows = subs.getLastRow() > 1 ? subs.getRange(2, 1, subs.getLastRow() - 1, 6).getValues() : [];
  const pending = rows.map((r, i) => ({ email: r[0], id: r[4], last: r[5], row: i + 2 })).filter((r) => r.email && r.last !== d.subject);
  if (!pending.length) return alert_('Everyone on the list has already received "' + d.subject + '".');

  const quota = MailApp.getRemainingDailyQuota();
  const ok = ui.alert(
    'Send "' + d.subject + '"?',
    'Recipients waiting: ' + pending.length + '\nEmails you can send today: ' + quota +
      (pending.length > quota ? '\n\nThe rest will need another run tomorrow.' : ''),
    ui.ButtonSet.OK_CANCEL
  );
  if (ok !== ui.Button.OK) return;

  let sent = 0;
  for (const r of pending.slice(0, quota)) {
    MailApp.sendEmail({ to: r.email, name: CONFIG.senderName, subject: d.subject, htmlBody: wrap_(d.html, r.id) });
    subs.getRange(r.row, 6).setValue(d.subject);
    sent++;
  }
  alert_('Sent to ' + sent + ' subscriber(s).' + (pending.length > sent ? ' ' + (pending.length - sent) + ' left for tomorrow.' : ''));
}

function newsletterDraft_() {
  const draft = GmailApp.getDrafts()
    .map((dr) => dr.getMessage())
    .filter((m) => m.getSubject().indexOf(CONFIG.newsletterPrefix) === 0)
    .sort((a, b) => b.getDate() - a.getDate())[0];
  if (!draft) return null;
  return { subject: draft.getSubject().slice(CONFIG.newsletterPrefix.length).trim(), html: draft.getBody() };
}

/** Adds the footer with the personal unsubscribe link to any email body. */
function wrap_(innerHtml, id) {
  const unsub = ScriptApp.getService().getUrl() + '?action=unsubscribe&id=' + encodeURIComponent(id);
  return (
    '<div style="font-family:Georgia,serif;font-size:16px;line-height:1.6;color:#0D1832;max-width:600px">' +
    innerHtml +
    '<hr style="border:none;border-top:1px solid #D9DEE7;margin:32px 0 16px">' +
    '<p style="font-family:Arial,sans-serif;font-size:12px;color:#4E5A72;line-height:1.5">' +
    'You are receiving this because you joined the launch list at <a href="' + CONFIG.siteUrl + '" style="color:#4E5A72">' +
    CONFIG.siteUrl.replace(/^https?:\/\//, '') + '</a>.<br>' +
    escape_(CONFIG.senderName) + ' · ' + escape_(CONFIG.mailingAddress) + '<br>' +
    '<a href="' + unsub + '" style="color:#B8862A">Unsubscribe</a> with one click.</p></div>'
  );
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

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

/** Row number (1-based) whose column `col` equals `value` (case-insensitive), or 0. */
function findRow_(sh, col, value) {
  const last = sh.getLastRow();
  if (last < 2) return 0;
  const want = String(value).toLowerCase();
  const vals = sh.getRange(2, col, last - 1, 1).getValues();
  for (let i = 0; i < vals.length; i++) if (String(vals[i][0]).toLowerCase() === want) return i + 2;
  return 0;
}

/** Stores what a visitor typed as plain text, so Sheets never runs it as a formula. */
function text_(s) {
  return "'" + String(s);
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function page_(title, text) {
  const html =
    '<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + escape_(title) + '</title></head>' +
    '<body style="margin:0;background:#0D1832;color:#EEF1F6;font-family:Georgia,serif;display:grid;place-items:center;min-height:100vh">' +
    '<div style="max-width:520px;padding:32px;text-align:center">' +
    '<p style="font-family:Arial,sans-serif;letter-spacing:.16em;text-transform:uppercase;font-size:12px;color:#D9AE55">The Hobby Advantage</p>' +
    '<h1 style="font-weight:600;font-size:34px;line-height:1.15;margin:8px 0 16px">' + escape_(title) + '</h1>' +
    '<p style="font-family:Arial,sans-serif;font-size:16px;line-height:1.6;color:#AEB8CB">' + escape_(text) + '</p>' +
    '<p style="margin-top:28px"><a href="' + CONFIG.siteUrl + '" target="_top" style="color:#D9AE55;font-family:Arial,sans-serif">Back to the website</a></p>' +
    '</div></body></html>';
  return HtmlService.createHtmlOutput(html).setTitle(title).addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function escape_(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function alert_(msg) {
  SpreadsheetApp.getUi().alert(msg);
}
