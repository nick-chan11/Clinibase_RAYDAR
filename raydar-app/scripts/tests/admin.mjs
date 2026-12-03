// The study admin, end to end: set up a studies folder, drag a question into V175-001, give an answer an outcome,
// publish with a second check, and check the eSource file, the history copy and the recruiter note in the folder.
// Then preview a draft as a recruiter and come back. The "Dropbox folder" is the browser's private file system,
// offered by a stand-in folder picker, so nothing on disk is touched.  npm run test:admin
import { playwright, startRaydar, openPage } from './lib.mjs';

const { chromium } = playwright();
const srv = await startRaydar();
const browser = await chromium.launch();
const { page: p, errors } = await openPage(browser, null, { viewport: { width: 1440, height: 1000 } });
await p.addInitScript(() => { window.showDirectoryPicker = async () => (await navigator.storage.getDirectory()).getDirectoryHandle('RAYDAR studies', { create: true }); });
await p.goto(srv.url); await p.waitForTimeout(900);
let failed = 0;
const check = (ok, what) => { if (!ok) failed++; console.log((ok ? 'ok   ' : 'FAIL ') + what); };

await p.evaluate(() => window.raydar.act('admin:open')); await p.waitForTimeout(700);
// 2.14: a 4-digit passcode (1234 until one is saved) guards the admin
check(await p.locator('.ad-pin').count() === 1 && await p.locator('.ad-navi').count() === 0, 'the study admin asks for its passcode');
await p.fill('.ad-pin input', '0000'); await p.click('.ad-pin button'); await p.waitForTimeout(200);
check(await p.locator('.ad-pin .ad-err').count() === 1, 'a wrong passcode is refused');
await p.fill('.ad-pin input', '1234'); await p.click('.ad-pin button'); await p.waitForTimeout(300);
check(await p.locator('.ad-badge').count() === 1 && await p.locator('.ad-navi').count() > 0, 'the study admin opens with 1234');
await p.fill('.ad-namebox input', 'Test Admin'); await p.click('.ad-namebox button');
await p.click('button.ad-navi:has-text("Studies folder")');
await p.click('button:has-text("Connect the studies folder")'); await p.waitForTimeout(1200);
await p.click('button:has-text("Fill the folder with the built-in studies")'); await p.waitForTimeout(5000);
check(/set up/.test(await p.locator('.ad-msg').first().innerText()), 'an empty folder is filled with the built-in studies');

await p.click('button.ad-navi:has-text("Studies")');
await p.fill('.ad-search', 'V175');
await p.locator('.ad-tr', { hasText: 'Emeritus Melbourne' }).locator('button:has-text("Open")').click(); await p.waitForTimeout(400);
await p.locator('.ad-blk', { hasText: 'Yes / No question' }).dragTo(p.locator('.ad-zone').nth(1)); await p.waitForTimeout(400);
check(await p.locator('.ad-card2.on').count() === 1, 'a dragged-in question is added and selected');
await p.fill('.ad-insp textarea.say', 'Have you donated blood in the past 3 months?');
await p.locator('.ad-ans').nth(1).locator('select').selectOption('delay'); await p.waitForTimeout(200);
const chips = await p.locator('.ad-card2.on .ad-chip').allTextContents();
check(chips.some((c) => /delay screening/.test(c)), 'changing an outcome rewords the answer (' + chips.join(' / ') + ')');

await p.click('.ad-etabs button:has-text("Preview and publish")');
check(/Added/.test(await p.locator('.ad-chg').first().innerText()), '"What changes" lists the new question');
await p.fill('input[placeholder="e.g. your team lead"]', 'Test Lead');
await p.fill('input[placeholder^="e.g. V175"]', 'V175: new blood donation question');
// V175-001's prohibited medication items aren't confirmed yet, so publishing waits until this is ticked
check(await p.locator('label:has-text("Publish with RAYDAR\'s reading")').count() === 1, 'unconfirmed prohibited items hold publishing until confirmed or ticked');
await p.check('label:has-text("Publish with RAYDAR\'s reading") input');
await p.click('button:has-text("Publish V175-001")'); await p.waitForTimeout(3000);
const inFolder = await p.evaluate(async () => {
  const root = await (await navigator.storage.getDirectory()).getDirectoryHandle('RAYDAR studies');
  const j = JSON.parse(await (await (await (await root.getDirectoryHandle('Pre-screening eSource JSONs')).getFileHandle('Emeritus Melbourne - V175-001 - pre-screening.json')).getFile()).text());
  let q = null; const go = (l) => (l || []).forEach((x) => { if (x.title === 'Have you donated blood in the past 3 months?') q = x; if (x.elements) go(x.elements); }); j.pages.forEach((pg) => go(pg.elements));
  const hist = []; for await (const [n] of (await (await root.getDirectoryHandle('_history')).getDirectoryHandle('Emeritus Melbourne - V175-001 - pre-screening')).entries()) hist.push(n);
  const st = JSON.parse(await (await (await root.getFileHandle('RAYDAR study settings.json')).getFile()).text());
  // 2.8: the studies file recruiters read, rewritten by the publish
  let bundle = null;
  try { const sys = await root.getDirectoryHandle('_system'); const t = await (await (await sys.getFileHandle('raydar_studies.js')).getFile()).text(); const v = await (await (await sys.getFileHandle('raydar_studies_version.js')).getFile()).text(); const w = {}; new Function('window', t + v)(w); bundle = { by: w.RAYDAR_STUDIES.by, same: w.RAYDAR_STUDIES.version === w.RAYDAR_STUDIES_VERSION.version, has: JSON.stringify(w.RAYDAR_STUDIES.data.esource['Emeritus Melbourne - V175-001 - pre-screening.json']).includes('donated blood'), n: Object.keys(w.RAYDAR_STUDIES.data.esource).length }; } catch (e) { bundle = { err: e.message }; }
  return { q, hist, news: st.news || [], bundle };
});
check(inFolder.q && /⚠️/.test(inFolder.q.choices[1].text), 'the published eSource has the question with its ⚠️ marker');
check(inFolder.hist.length === 1 && /by Test Admin/.test(inFolder.hist[0]), 'a history copy is kept (' + inFolder.hist[0] + ')');
check(inFolder.news.some((n) => /blood donation/.test(n.text)), 'the note for recruiters is saved');
check(inFolder.bundle && inFolder.bundle.has && inFolder.bundle.same && inFolder.bundle.by === 'Test Admin', 'the studies file in _system is rewritten with the change (' + JSON.stringify(inFolder.bundle) + ')');
check(await p.evaluate(() => window.raydar.ranked(true).some((x) => x.s.file === 'Emeritus Melbourne - V175-001 - pre-screening.json' && x.s.Q.some((q) => /donated blood/.test(q.t)))), 'RAYDAR uses the published version straight away');

await p.fill('.ad-search', 'SRSD'); await p.locator('.ad-tr', { hasText: 'SRSD' }).locator('button:has-text("Open")').click();
await p.click('.ad-etabs button:has-text("Preview and publish")'); await p.click('button:has-text("Preview as a recruiter")'); await p.waitForTimeout(800);
check(await p.locator('text=Previewing a draft').count() === 1 && (await p.evaluate(() => window.raydar.S.stage)) === 'ps', 'a draft previews in the call screens');
await p.click('button:has-text("Back to editing")'); await p.waitForTimeout(500);
check(await p.locator('.ad-badge').count() === 1 && await p.locator('.ad-editor').count() === 1, 'and comes back to the study admin, on the draft being edited');

/* 2.14: ready-made sets, delete on the card with Undo, ticking several, the prohibited-list table */
await p.click('.ad-etabs button:has-text("Questions")'); await p.waitForTimeout(200);
let n = await p.locator('.ad-card2').count();
for (const k of ['Question with follow-ups', 'Holidays and time away', 'Contraception', 'Conclusion and referral']) { await p.locator('.ad-blk.set', { hasText: k }).dblclick(); await p.waitForTimeout(200); }
const n2 = await p.locator('.ad-card2').count();
check(n2 > n + 25, 'the ready-made sets add their questions (' + n + ' → ' + n2 + ' cards)');
const hasSets = await p.evaluate(() => { const t = document.querySelector('.ad-canvas').innerText; return /does not guarantee your participation/.test(t) && /referral program/.test(t) && /holidays planned/.test(t) && /contraception/i.test(t); });
check(hasSets, 'with the eSource wording (booking warning, referral, holidays, contraception)');
await p.locator('.ad-card2:not(.panel)').last().locator('> .ad-cacts button.del').click(); await p.waitForTimeout(150);
check(await p.locator('.ad-card2').count() === n2 - 1, 'a card deletes from the card itself');
await p.click('.ad-msg button:has-text("Undo")'); await p.waitForTimeout(150);
check(await p.locator('.ad-card2').count() === n2, 'and Undo brings it back');
await p.locator('.ad-tick').nth(0).check(); await p.locator('.ad-tick').nth(1).check(); await p.waitForTimeout(150);
check(/2 selected/.test(await p.locator('.ad-bulk').innerText()), 'ticking two shows the bar for both');
await p.click('.ad-bulk button:has-text("Delete 2")'); await p.waitForTimeout(150);
check(await p.locator('.ad-card2').count() < n2, 'and deletes them together');
await p.click('.ad-msg button:has-text("Undo")'); await p.waitForTimeout(150);
await p.locator('.ad-pal .ad-caprow button').click(); await p.waitForTimeout(100);
check(await p.locator('.ad-pal').count() === 0 && await p.locator('.ad-fold').count() === 1, 'the blocks panel folds away');
await p.click('.ad-fold'); await p.waitForTimeout(100);
await p.click('button:has-text("Save draft")'); await p.waitForTimeout(400);
check(/Draft saved/.test(await p.locator('.ad-ehead').innerText()), 'Save draft says when it saved');
await p.click('.ad-etabs button:has-text("Quick check and lists")'); await p.waitForTimeout(300);
const rows = await p.locator('.ad-ptab tbody tr').count();
await p.click('button:has-text("Paste a list")'); await p.fill('.ad-faster textarea', 'Orlistat\nPhentermine'); await p.waitForTimeout(150);
check(await p.locator('.ad-faster .ad-ptab tbody tr').count() === 2, 'a pasted list is previewed before it is added');
await p.click('.ad-faster button:has-text("Add 2 to the prohibited")'); await p.waitForTimeout(300);
const pasted = await p.locator('.ad-protable .ad-ptab tbody tr', { hasText: 'under "Prohibited medications"' }).allInnerTexts();
check(pasted.length === 2 && /Orlistat/.test(pasted[0]) && /Phentermine/.test(pasted[1]), 'a pasted list goes straight onto the prohibited list (' + pasted.length + ' rows)');
await p.click('button:has-text("Rule out a drug class")'); await p.fill('.ad-classpick input', 'statin'); await p.waitForTimeout(150);
await p.locator('.ad-classr').first().click(); await p.waitForTimeout(150);
const meds = await p.locator('.ad-classm').count();
check(meds >= 5 && /atorvastatin/.test(await p.locator('.ad-classmeds').innerText()) && /Lipitor/.test(await p.locator('.ad-classmeds').innerText()), 'ruling out a drug class lists its medicines with their common brands (' + meds + ')');
await p.locator('.ad-classm', { hasText: 'pravastatin' }).locator('input').uncheck();
await p.click('.ad-classpick button:has-text("to the prohibited list")'); await p.waitForTimeout(300);
check(/pravastatin allowed/.test(await p.locator('.ad-msg[role=status]').innerText()) && await p.locator('.ad-protable .ad-ptab tbody tr', { hasText: 'HMG CoA reductase inhibitors' }).count() >= 1, 'and adds it to the list, with the unticked one as an exception');
await p.click('button:has-text("sure ones")'); const nt = +(await p.locator('.ad-protable .ad-bulk b').innerText()).split(' ')[0];
await p.click('.ad-protable .ad-bulk button:has-text("Confirm")'); await p.waitForTimeout(200);
check(nt > 0 && (await p.locator('.ad-ptab .ad-tag.ok').count()) >= nt, 'the items RAYDAR is sure about confirm together (' + nt + ')');
// 2.14: click anywhere on a row to tick it; remove ticked items, and Undo
const before = await p.locator('.ad-ptab tbody tr').count();
await p.locator('.ad-ptab tbody tr').nth(0).locator('td').nth(1).click(); await p.locator('.ad-ptab tbody tr').nth(1).locator('td').nth(2).click(); await p.waitForTimeout(100);
check(/^2 ticked/.test(await p.locator('.ad-protable .ad-bulk b').innerText()), 'clicking a row ticks it');
await p.click('.ad-protable .ad-bulk button:has-text("Remove 2")'); await p.waitForTimeout(200);
const after = await p.locator('.ad-ptab tbody tr').count(), rmText = ((await p.locator('.ad-pro-card').innerText()).match(/Show the \d+ removed items?/) || [''])[0];
check(after === before - 2 && /2 removed/.test(rmText), 'ticked items are removed from the list, and listed as removed (' + before + ' → ' + after + ', "' + rmText + '")');
await p.click('.ad-msg[role=status] button:has-text("Undo")'); await p.waitForTimeout(200);
check(await p.locator('.ad-ptab tbody tr').count() === before, 'and Undo puts them back');

if (errors.length) { failed++; console.log('Page errors: ' + errors.slice(0, 3).join(' | ')); }
await browser.close(); await srv.close();
console.log(failed ? '\n' + failed + ' failed' : '\nThe study admin works end to end.');
process.exit(failed ? 1 : 0);
