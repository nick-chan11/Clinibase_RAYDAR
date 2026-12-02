/* RAYDAR 2.14 study admin: ready-made sets (questions) and call script templates.
   The wording is copied from the eSource files (presets.json), never written by RAYDAR. Every set goes in with fresh
   names (renameBlock), so it can be added to any study, more than once. */
import SETS from './presets.json';
import { clone, choicesOf, newElement, renameBlock, walk, CHOICE_TYPES } from './ops.js';
import { plain } from '../esource/convert.js';

/** Question sets, shown under "Ready-made sets" in the questions palette */
export const QSETS = [
  ['followups', 'Question with follow-ups', 'Extra questions that show for one answer'],
  ['holiday', 'Holidays and time away', 'Shows Quick check\'s away dates and the visit calculator'],
  ['contraception', 'Contraception', 'Women and men, as the studies ask it'],
  ['conclusion', 'Conclusion and referral', 'Booking warning, checklist, referral'],
];
/** Call script templates, shown in "Study notes and call script" */
export const SCRIPT_SETS = [
  ['opening', 'Study protocol opening', 'Protocol, sponsor and phase, then the opening'],
  ['drug', 'Study Drug and Design', ''],
  ['duration', 'Study Duration and Scheduling', ''],
  ['reimb', 'Reimbursement', ''],
  ['disclosure', 'Disclosure', 'Filled in: the same in every study'],
];

// the Disclosure script as it stands in 15 of the 20 eSource files that have one
const DISCLOSURE = "<p><strong>Disclosure</strong></p><p>&nbsp;</p><p>Before we go any further, I want to explain exactly how the reimbursement works, so there are no surprises for you later. The reimbursement I just went through is what you'd receive if everything goes ahead as planned. That can look a bit different depending on what happens on the day. For example, if the doctor looks over your information early on and finds you're not eligible before you even get to the consent form, if you decide not to sign the consent form yourself, or if something doesn't line up with what you've told me today, you'd likely only get a partial amount, or in some cases nothing, instead of the full reimbursement.</p><p>&nbsp;</p><p>That's actually a big part of why it matters that you're as accurate as possible with me right now. The doctor's early review is based on exactly what you tell me today, so the more accurate you are, the better your chances of making it all the way through screening and getting the full reimbursement.</p>";
const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const heading = (t, hint) => '<p><strong>' + t + '</strong></p><p>&nbsp;</p><p>' + hint + '</p>';

/** The study's sex question and the values for female and male, or null */
export function sexQuestion(json) {
  let hit = null;
  walk(json, (el) => {
    if (hit || !el.name || !CHOICE_TYPES.has(el.type)) return;
    if (!/\bsex\b|gender/i.test(plain(el.title || el.name))) return;
    const ch = choicesOf(el), f = ch.find((c) => /female|woman/i.test(plain(c.text))), m = ch.find((c) => /^\s*male|^\s*man\b/i.test(plain(c.text)));
    if (f && m) hit = { name: el.name, f: String(f.value), m: String(m.value) };
  });
  return hit;
}

/**
 * The elements a set adds. opts: { protocol, sponsor, phase } for the opening.
 * Returns { els, note } where note is a message for the admin (or '').
 */
export function presetElements(kind, json, opts = {}) {
  let els = [], note = '';
  if (kind === 'followups') {
    const q = newElement('yesno', json);
    const yes = choicesOf(q).find((c) => /^yes/i.test(plain(c.text))) || choicesOf(q)[0];
    els = [q];
    // follow-ups need names that don't clash with the parent's, so each is named after the one before
    const json2 = clone(json); (json2.pages[0].elements = json2.pages[0].elements || []).push(q);
    for (let k = 1; k <= 2; k++) {
      const f = newElement('text', json2);
      f.title = 'Follow-up question ' + k; f.visibleIf = '{' + q.name + "} = '" + yes.value + "'";
      json2.pages[0].elements.push(f); els.push(f);
    }
    note = 'Type the question, then the follow-ups. They show when the answer is "' + plain(yes.text) + '"; change that under "Show this question".';
    return { els, note };
  }
  if (kind === 'holiday') { els = clone(SETS.holiday); note = 'Added the holiday question. Recruiters see the away dates from Quick check under it, with a button to the visit calculator.'; }
  else if (kind === 'conclusion') { els = clone(SETS.conclusion); note = 'Added the conclusion and referral questions, word for word from the eSource. Check the referral amount and checklist for this study.'; }
  else if (kind === 'contraception') {
    els = clone(SETS.contraception);
    const sx = sexQuestion(json);
    els.forEach((el) => {
      if (!el.visibleIf || !/\{SEX\}/.test(el.visibleIf)) return;
      if (sx) el.visibleIf = el.visibleIf.replace('{SEX}', '{' + sx.name + '}').replace("'{F}'", "'" + sx.f + "'").replace("'{M}'", "'" + sx.m + "'");
      else el.visibleIf = el.visibleIf.replace(/\{SEX\} = '\{[FM]\}' and /, '');
    });
    note = sx ? 'Women\'s and men\'s questions follow the study\'s sex question. Check the methods allowed, the double barrier and sperm donation questions for this study, and delete what it doesn\'t ask.'
      : 'No sex question found in this study, so the women\'s and men\'s groups both show. Add the sex question, then set "Show this question" on each group.';
  } else if (kind === 'opening') {
    const lines = [['Protocol', opts.protocol], ['Sponsor', opts.sponsor], ['Phase', opts.phase]].map(([k, v]) => '<p><strong>' + k + ':</strong> ' + esc(v) + '</p>').join('');
    els = [{ type: 'html', name: 'Opening', html: lines + '<p>&nbsp;</p><p><strong>Opening</strong></p><p>&nbsp;</p><p>[The opening the recruiter reads]</p>' }];
  } else if (kind === 'drug') els = [{ type: 'html', name: 'Study Drug and Design', html: heading('Study Drug and Design', '[What the study drug is, how it\'s given, and how the study is set up]') }];
  else if (kind === 'duration') els = [{ type: 'html', name: 'Study Duration and Scheduling', html: heading('Study Duration and Scheduling', '[How long the study goes for, the visits and stays]') }];
  else if (kind === 'reimb') els = [{ type: 'html', name: 'Reimbursement', html: heading('Reimbursement', '[The amounts per visit]') }];
  else if (kind === 'disclosure') els = [{ type: 'html', name: 'Disclosure', html: DISCLOSURE }];
  if (!note && els.length) note = 'Added "' + ((SCRIPT_SETS.find((x) => x[0] === kind) || [])[1] || 'it') + '". Click it to fill in the text.';
  return { els: renameBlock(json, els), note };
}
