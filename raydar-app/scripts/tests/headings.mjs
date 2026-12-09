// Headings, text size, Tools (RAYDAR 2.15) and the question panel (2.16, B1 and L3): the two text size sliders reach every part of the page and are kept
// for next time; the steps say what a click does; the sections jump; Tools drops down wherever you've scrolled to.
// npm run test:headings
import { playwright, startRaydar, openPage } from './lib.mjs';

const { chromium } = playwright();
const srv = await startRaydar();
const browser = await chromium.launch();
const { page, errors } = await openPage(browser, srv.url, { viewport: { width: 1440, height: 900 } });
let failed = 0;
const check = (ok, what, got) => { if (!ok) failed++; console.log((ok ? 'ok   ' : 'FAIL ') + what + (ok ? '' : ' · got ' + JSON.stringify(got))); };
const px = (sel) => page.evaluate((sel) => { const e = document.querySelector(sel); return e ? parseFloat(getComputedStyle(e).fontSize) : null; }, sel);

await page.evaluate(() => localStorage.removeItem('raydar.text.v1'));
await page.reload(); await page.waitForTimeout(800);
const toQuestions = () => page.evaluate(() => { const R = window.raydar, S = R.S;
  S.pid = 'p123456_0000'; S.dob = '1970-06-15'; S.match = true; R.act('confirm');
  S.sex = 'f'; S.wt = '75'; S.ht = '172'; S.preg = 'n'; R.act('norest'); S.meds = 'n'; S.smoke = 'n';
  R.act('start:' + R.ranked(true).map((x) => x.s.c).find((c) => /D7260/.test(c))); const s = R.S.study;
  if (s.cohorts) { const c = s.cohorts.find((c) => R.cStat(c) === 'open'); if (c) R.act('avail:' + s.c + ':' + c.id); R.act('dok'); }
  R.act('read'); R.act('startq'); R.commit(); });
await toQuestions();
await page.waitForTimeout(500);

// 1. steps: each says what a click does
const steps = await page.$$eval('.stepsrow .step', (b) => b.map((x) => x.innerText.replace(/\s+/g, ' ').trim()));
check(steps.length === 4 && /Go back/.test(steps[0]) && /You're here/.test(steps[2]) && /Go to outcome and PDF/.test(steps[3]), 'steps: Go back, You\'re here, Go to', steps);
await page.click('.stepsrow .step:nth-child(2)'); await page.waitForTimeout(300);
check(await page.evaluate(() => window.raydar.S.stage) === 'qc', 'clicking a finished step goes back to it', await page.evaluate(() => window.raydar.S.stage));
await page.click('.stepsrow .step:nth-child(3)'); await page.waitForTimeout(400);

// 2. side panels: coloured heading bands
const tones = await page.$$eval('#rail .pnl.tone', (p) => p.map((x) => x.className.match(/tone-(\w+)/)[1]));
check(tones.join() === 'stud,log,pro', 'side panels have their colours: studies, meds, prohibited list', tones);

// 3. sections: heading, Next section, and every section as a button
const sec = await page.evaluate(() => ({ head: document.querySelector('.sec-name')?.textContent, n: document.querySelectorAll('.sec-grid .secb').length, cur: document.querySelectorAll('.sec-grid .secb.cur').length, secs: [...new Set(window.raydar.qset().map((z) => z.sec))] }));
check(sec.head === sec.secs[0] && sec.n === sec.secs.length && sec.cur === 1, 'the section you\'re in is the heading; every section has a button', sec);
await page.click('.sec-grid button.secb >> nth=1'); await page.waitForTimeout(300);
const curSec = () => page.evaluate(() => window.raydar.curQ().q.sec);
let at = await curSec();
check(at === sec.secs[2], 'a section button jumps to that section', at);
await page.click('.secnext'); await page.waitForTimeout(300);
at = await curSec();
check(at === sec.secs[3], 'Next section goes to the section after', at);

// 4. text size: body text and headings apart, everywhere, and kept for next time
const before = { q: await px('.say-t.big'), pro: await px('#rail .tone-pro .pnl-b input'), stud: await px('#rail .tone-stud .pnl-b .mono'), head: await px('#rail .pnl-t'), step: await px('.st-name'), ans: await px('.ans') };
await page.evaluate(() => window.scrollTo(0, 0));
await page.click('[data-toolbtn="menu"]'); await page.waitForTimeout(300);
await page.fill('#tsz-body', '18'); await page.fill('#tsz-head', '24'); await page.waitForTimeout(300);
const after = { q: await px('.say-t.big'), pro: await px('#rail .tone-pro .pnl-b input'), stud: await px('#rail .tone-stud .pnl-b .mono'), head: await px('#rail .pnl-t'), step: await px('.st-name'), ans: await px('.ans') };
check(after.ans > before.ans && after.pro > before.pro && after.stud > before.stud, 'Body text reaches answers, the prohibited list and studies', { before, after });
check(after.head === 24 && after.step === 24 && after.q === 27, 'Headings reach panel headings, steps and the Say question', { before, after });
await page.reload(); await page.waitForTimeout(800);
const kept = await page.evaluate(() => [window.raydar.S.fs, window.raydar.S.fh]);
check(kept[0] === 18 && kept[1] === 24, 'the sizes are kept after reopening', kept);
await page.evaluate(() => { window.raydar.act('fsreset'); window.raydar.commit(); });

// 5. Tools drops down from the header wherever you've scrolled to, and closes on Esc or a click outside
await toQuestions(); await page.waitForTimeout(300);
await page.evaluate(() => { const R = window.raydar; R.act('mode:list'); R.commit(); }); await page.waitForTimeout(300);
await page.mouse.move(500, 600); await page.mouse.wheel(0, 1200); await page.waitForTimeout(500);
await page.click('[data-toolbtn="menu"]'); await page.waitForTimeout(400);
const sy = await page.evaluate(() => scrollY);
const pop = await page.evaluate(() => { const p = document.querySelector('.toolpop'); if (!p) return null; const r = p.getBoundingClientRect(), b = document.querySelector('[data-toolbtn="menu"]').getBoundingClientRect(); return { top: Math.round(r.top), btn: Math.round(b.bottom), inView: r.top >= 0 && r.top < innerHeight, rail: !!document.querySelector('#rail .toolpop') }; });
check(sy > 300 && pop && pop.inView && pop.top >= pop.btn && !pop.rail, 'scrolled down, Tools opens under its button, on screen, not in the side panel', { sy, pop });
await page.keyboard.press('Escape'); await page.waitForTimeout(300);
check(await page.evaluate(() => !window.raydar.S.tool && !document.querySelector('.toolpop')), 'Esc closes Tools', null);

// 6. the toolbar is the same height at the top and scrolled down, and searching leaves no blank space under it
await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(400);
const hTop = await page.evaluate(() => [document.querySelector('.qbar').offsetHeight, document.getElementById('rd').classList.contains('slim')]);
await page.fill('#qSearch', 'skin'); await page.waitForTimeout(300);
await page.mouse.move(500, 600); await page.mouse.wheel(0, 400); await page.waitForTimeout(500);
const hDown = await page.evaluate(() => { const q = document.querySelector('.qbar'), n = q.nextElementSibling; return [q.offsetHeight, document.getElementById('rd').classList.contains('slim'), n && !n.classList.contains('xp') && n.offsetHeight > 0 && !n.textContent.trim() ? n.offsetHeight : 0]; });
check(hTop[0] === hDown[0] && !hTop[1] && hDown[1] && hDown[2] === 0, 'the toolbar keeps its height when the header slims, with no blank space after a search', { hTop, hDown });
await page.fill('#qSearch', ''); await page.waitForTimeout(200);
await page.click('[data-toolbtn="guide"]'); await page.waitForTimeout(300);
await page.mouse.click(300, 700); await page.waitForTimeout(300);
check(await page.evaluate(() => !window.raydar.S.tool), 'a click outside closes Guide', await page.evaluate(() => window.raydar.S.tool));

// 7. the question panel (2.16, B1 and L3): Say and the question number on one line, the question in Lexend, answers
//    side by side with their key first, your note under the buttons, the amber "For you only" column beside, and a
//    long eSource list moved under the answers into columns
await page.evaluate(() => { const R = window.raydar; R.act('mode:one'); const z = R.qset().find((z) => z.r && z.kind !== 'note' && !z.ro && z.a.length > 1 && z.a.length <= 3); R.act('goq:' + z.id); R.commit(); });
await page.waitForTimeout(500);
const qb = await page.evaluate(async () => { await document.fonts.ready; const t = document.querySelector('.qb .say-t.big'), side = document.querySelector('.qb.has-info .qb-side'), main = document.querySelector('.qb-main');
  const ans = [...document.querySelectorAll('.qb .ansrow.side .ans')].map((a) => a.getBoundingClientRect());
  return { line: document.querySelector('.qline')?.textContent.replace(/\s+/g, ' ').trim(), font: getComputedStyle(t).fontFamily, lexend: document.fonts.check('500 20px Lexend'),
    side: !!side, sideRight: side && main ? side.getBoundingClientRect().left > main.getBoundingClientRect().right - 1 : false, note: !!document.querySelector('.qb-main > .qnote textarea'),
    sideBySide: ans.length > 1 && ans.every((r) => Math.abs(r.top - ans[0].top) < 2), keyFirst: !!document.querySelector('.qb .ansrow.side .ans > .k:first-child') }; });
check(/^Say ?· Question \d+ of \d+/.test(qb.line), 'Say and the question number share one line', qb.line);
check(/Lexend/.test(qb.font) && qb.lexend, 'the question is in Lexend, built into the file', qb);
check(qb.side && qb.sideRight && qb.note, 'a recruiter note puts the "For you only" column to the right; your note box sits under the buttons', qb);
check(qb.sideBySide && qb.keyFirst, 'answers sit side by side with their key first', qb);
await page.evaluate(() => { const R = window.raydar; const z = R.qset().find((z) => !z.r && !z.before && !z.after && z.kind !== 'note'); R.act('goq:' + z.id); R.commit(); });
await page.waitForTimeout(400);
check(await page.evaluate(() => !document.querySelector('.qb.has-info') && !!document.querySelector('.qb-main > .qnote textarea')), 'without a recruiter note the question takes the full width', null);
// a long list (SELENE 1, "other significant medical history") moves under the answers, in columns
await page.evaluate(() => { const R = window.raydar, S = R.S; S.tm = true; R.act('start:' + R.ranked(true).map((x) => x.s.c).find((c) => /SELENE 1/.test(c))); R.act('read'); R.act('startq');
  const z = R.qset().find((z) => /other significant medical history/.test(z.t)); R.act('goq:' + z.id); R.commit(); });
await page.waitForTimeout(600);
const lg = await page.evaluate(() => { const band = document.querySelector('.qb-band'), side = document.querySelector('.qb-side'), main = document.querySelector('.qb-main');
  return { band: !!band, cols: band ? getComputedStyle(band.querySelector('.qb-cols')).columnCount : null, below: band && main ? band.getBoundingClientRect().top > main.getBoundingClientRect().bottom - 1 : false,
    side: side ? side.offsetHeight : 0, main: main ? main.offsetHeight : 0, ptr: !!document.querySelector('.qb-side .qb-ptr'), text: band ? band.textContent.includes('Exclusionary conditions include') : false }; });
check(lg.band && lg.cols === '3' && lg.below && lg.text && lg.ptr && lg.side <= lg.main, 'a long eSource list moves under the answers into three columns, and the amber column stays short', lg);
check(!errors.length, 'no page errors', errors);

await browser.close();
await srv.close();
console.log(failed ? '\n' + failed + ' failed' : '\nHeadings, text size and Tools work as expected.');
process.exit(failed ? 1 : 0);
