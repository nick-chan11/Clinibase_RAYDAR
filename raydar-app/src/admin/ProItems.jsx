/* Prohibited lists in the study admin (Quick check and lists tab).
   Each medication bullet from the eSource becomes a structured item: the medicines and drug groups it covers, the
   outcome, the time window, the forms it applies to and any allowed doses. RAYDAR pre-fills it from the bullet's
   words; TST confirms or corrects it. Saved in the study's settings as proItems[key]. Publishing asks for every
   item to be confirmed (or "publish anyway"). Conditions stay a "possible match" on their words. */
import { useState } from 'react';
import { W, edit, say, undo, saveSetting, draftFor, studyRows } from './ws.js';
import { SETTINGS } from '../esource/studies.js';
import { isNotesPage } from './ops.js';
import { TextBox } from './TextBox.jsx';
import { itemKey, itemFor, prefill, windowWords, itemMatches, checkMed, checkHx, hxWords, UNIT_WORDS, coverWords } from '../medicines/items.js';
import { suggest, groupName, dictionary, cap, routeWords, dictVersion, isCommon } from '../medicines/dict.js';

const Ic = ({ n }) => <i className={'ti ' + n} aria-hidden="true" />;
const FORMS = [['', 'Any form'], ['ios', 'Taken by mouth or injected (systemic)'], ['o', 'By mouth only'], ['t', 'On the skin only'], ['n', 'Nasal only']];

/** Medication items still to confirm (not counting notes marked "not a prohibited list") */
export function unconfirmed(s, b) {
  const set = (b && b.settings) || {}, items = set.proItems || {};
  return ((s.pro && s.pro.med) || []).filter((p) => !(items[itemKey(p)] && items[itemKey(p)].conf));
}

export function Prohibited({ b, s }) {
  const [kind, setKind] = useState('med'), [sel, setSel] = useState(null), [mode, setMode] = useState('table');
  const set = b.settings || {};
  const all = (s.proAll || {})[kind] || [];
  const skip = set.proSkip || [];
  const srcs = [...new Set(all.map((p) => p.src))];
  // items read from a question are labelled with the question; the rest with the note they came from
  const title = (src) => { const n = ((s.proNotes || {})[kind] || []).find((x) => x.name === src); if (n) return n.title; const q = all.find((p) => p.src === src && p.from === 'q'); return q ? 'From the question' : src; };
  const hide = set.proHide || [];
  const shown = all.filter((p) => !skip.includes(p.src) && !hide.includes(itemKey(p)));
  const hidden = all.filter((p) => !skip.includes(p.src) && hide.includes(itemKey(p)));
  const left = kind === 'med' ? unconfirmed(s, b).length : 0;
  const cur = shown.find((p) => itemKey(p) === sel) || (kind === 'med' ? shown.find((p) => !((set.proItems || {})[itemKey(p)] || {}).conf) : null) || shown[0];
  const v = dictVersion();
  return (
    <section className="ad-card ad-pro-card">
      <h2>Prohibited lists</h2>
      <p className="ad-mut ad-small">Read from the eSource's bulleted exclusion notes. For each medication item, check what RAYDAR thinks it covers, then confirm it. Recruiters see a brand name (Lipitor), an ingredient (atorvastatin) or a misspelling matched to the right item. Medicines dictionary: AMT {v.amt || '?'}, PBS schedule {v.pbs || '?'}.</p>
      <div className="ad-row" style={{ marginBottom: 8 }}>
        <span className="ad-seg"><button className={kind === 'med' ? 'on' : ''} onClick={() => setKind('med')}>Medications ({((s.proAll || {}).med || []).length})</button><button className={kind === 'hx' ? 'on' : ''} onClick={() => setKind('hx')}>Conditions ({((s.proAll || {}).hx || []).length})</button></span>
        {kind === 'med' && shown.length ? <span className={left ? 'ad-err' : 'ad-ok'}>{left ? left + ' of ' + shown.length + ' still to confirm' : 'All ' + shown.length + ' confirmed'}</span> : null}
        {kind === 'med' ? <span className="ad-seg" style={{ marginLeft: 'auto' }}><button className={mode === 'table' ? 'on' : ''} onClick={() => setMode('table')}>All in one table</button><button className={mode === 'one' ? 'on' : ''} onClick={() => setMode('one')}>One at a time</button></span> : null}
      </div>
      <Faster key={kind} b={b} s={s} shown={kind === 'med' ? shown : []} kind={kind} />
      {!srcs.length ? <p className="ad-mut">None found.</p> : kind === 'med' && mode === 'table' ? <><ProTable b={b} s={s} shown={shown} open={(k) => { setSel(k); setMode('one'); }} /><Removed hidden={hidden} /></> : kind === 'hx' ? <Conditions b={b} s={s} srcs={srcs} all={all} skip={skip} title={title} /> : (
        <div className="ad-pro2">
          <div className="ad-pro2-list">
            {srcs.map((src) => (
              <div key={src} className="ad-pro2-src">
                <div className="ad-small ad-mut" title={String(title(src))}>{String(title(src)).slice(0, 60)}</div>
                <label className="ad-check ad-small"><input type="checkbox" checked={skip.includes(src)} onChange={(e) => edit((x) => { x.settings = x.settings || {}; const l = new Set(x.settings.proSkip || []); if (e.target.checked) l.add(src); else l.delete(src); x.settings.proSkip = [...l]; if (!x.settings.proSkip.length) delete x.settings.proSkip; })} /> Not a prohibited list</label>
                {skip.includes(src) ? null : all.filter((p) => p.src === src).map((p) => {
                  const k = itemKey(p), it = itemFor(s, p);
                  return (
                    <button key={k} className={'ad-pro2-i' + (cur && itemKey(cur) === k ? ' on' : '')} onClick={() => setSel(k)}>
                      <span>{p.n.slice(0, 70)}</span>
                      <span className={'ad-tag ' + (it.conf ? 'ok' : 'warn')}>{it.conf ? 'Done' : it.ask ? 'Ask only?' : 'Check'}</span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
          {cur ? <ItemEditor key={itemKey(cur)} b={b} s={s} p={cur} /> : <p className="ad-mut">Every list here is marked "not a prohibited list".</p>}
        </div>
      )}
    </section>
  );
}

/* ===================== 2.14: faster prohibited lists ===================== */
const norm = (t) => String(t || '').toLowerCase().replace(/\s+/g, ' ').trim();
const plainItem = (it) => ({ cov: it.cov, o: it.o, win: it.win, rt: it.rt || '', ex: it.ex || [], ask: !!it.ask });
/** RAYDAR is "sure" when every word matched the dictionary, nothing was read by a close spelling, and no group is only a suggestion */
function sureOf(s, p) {
  const it = itemFor(s, p), pre = prefill(p);
  return !it.ask && ((it.cov.i || []).length || (it.cov.g || []).length) && !(pre.guess || []).length && !(pre.sug || []).length;
}
function setItems(keys, fn, s, shown) {
  edit((x) => {
    x.settings = x.settings || {};
    x.settings.proItems = { ...(x.settings.proItems || {}) };
    shown.filter((p) => keys.includes(itemKey(p))).forEach((p) => { x.settings.proItems[itemKey(p)] = fn(JSON.parse(JSON.stringify(itemFor(s, p))), p); });
  }, 'esource');
}

/** Example brands: the common (original) brand first, then single medicines, then combinations */
function examples(brands, n) {
  const d = dictionary(), parts = (b) => ((d.names[b] || [[]])[0] || []).length || 9;
  return brands.slice().sort((a, b) => (isCommon(b) - isCommon(a)) || (parts(a) > 1) - (parts(b) > 1) || a.length - b.length).slice(0, n).map(cap);
}
/** 2.14: items removed from the study's lists; any can come back */
function Removed({ hidden }) {
  const [open, setOpen] = useState(false);
  if (!hidden.length) return null;
  const back = (keys) => edit((x) => { x.settings.proHide = (x.settings.proHide || []).filter((k) => !keys.includes(k)); if (!x.settings.proHide.length) delete x.settings.proHide; }, 'esource');
  return (
    <div className="ad-small" style={{ marginTop: 6 }}>
      <button className="ad-link" onClick={() => setOpen(!open)}>{open ? 'Hide' : 'Show'} the {hidden.length} removed item{hidden.length > 1 ? 's' : ''}</button>
      {open ? <ul style={{ margin: '4px 0', paddingLeft: 18 }}>{hidden.map((p) => <li key={itemKey(p)}>{p.n} <button className="ad-link" onClick={() => back([itemKey(p)])}>Put it back</button></li>)}</ul> : null}
    </div>
  );
}

/** Every item on one screen: RAYDAR's reading, the outcome and window, and whether it's sure. Tick many, change once. */
function ProTable({ b, s, shown, open }) {
  const [tick, setTick] = useState([]), [wn, setWn] = useState(90), [wu, setWu] = useState('d');
  const rows = shown.map((p) => ({ p, k: itemKey(p), it: itemFor(s, p), sure: sureOf(s, p) }));
  const all = (f) => setTick(rows.filter(f).map((r) => r.k));
  const ticked = rows.filter((r) => tick.includes(r.k));
  const apply = (fn, what) => { setItems(tick, (it) => ({ ...plainItem(it), ...fn(it), conf: false }), s, shown); say(what + ' for ' + tick.length + '. Confirm them when they look right.', 'ok', [{ label: 'Undo', fn: undo }]); };
  // 2.14: remove ticked items from the study's lists (the eSource wording stays; RAYDAR stops using them)
  const removeT = () => { const n = tick.length; edit((x) => { x.settings = x.settings || {}; x.settings.proHide = [...new Set([...(x.settings.proHide || []), ...tick])]; }, 'esource'); setTick([]); say('Removed ' + n + ' from the prohibited list. Recruiters won\'t be checked against ' + (n > 1 ? 'them' : 'it') + '.', 'ok', [{ label: 'Undo', fn: undo }]); };
  const flip = (k) => setTick(tick.includes(k) ? tick.filter((x) => x !== k) : tick.concat(k));
  const confirmT = () => { const n = tick.length; setItems(tick, (it) => ({ ...plainItem(it), conf: true, by: W.name || '', at: new Date().toISOString().slice(0, 10) }), s, shown); setTick([]); say(n + ' confirmed.', 'ok', [{ label: 'Undo', fn: undo }]); };
  const sureLeft = rows.filter((r) => r.sure && !r.it.conf).length, lookLeft = rows.filter((r) => !r.sure && !r.it.conf).length;
  return (
    <div className="ad-protable">
      <div className="ad-row ad-small">
        <span className="ad-ok" style={{ margin: 0 }}>{sureLeft} RAYDAR is sure about</span>
        <span className="ad-warn">{lookLeft} to look at</span>
        <span style={{ flex: 1 }} />
        <button className="ad-btn sm" onClick={() => all((r) => r.sure && !r.it.conf)}>Tick the {sureLeft} sure ones</button>
        <button className="ad-btn sm ghost" onClick={() => all((r) => !r.it.conf)}>Tick all not confirmed</button>
      </div>
      {ticked.length ? (
        <div className="ad-bulk" role="toolbar" aria-label={ticked.length + ' ticked'}>
          <b>{ticked.length} ticked</b><span style={{ flex: 1 }} />
          <button className="ad-btn sm" onClick={() => apply(() => ({ o: 'x', ask: false }), 'Set to Exclude')}>Exclude</button>
          <button className="ad-btn sm" onClick={() => apply(() => ({ o: 'd' }), 'Set to Doctor check')}>Doctor check</button>
          <span className="ad-row" style={{ gap: 4 }}>
            <button className="ad-btn sm" onClick={() => apply(() => ({ win: { k: 'in', n: Math.max(1, +wn || 1), u: wu } }), 'Window set to within ' + wn + ' ' + UNIT_WORDS[wu])}>Within</button>
            <input type="number" min="1" value={wn} onChange={(e) => setWn(e.target.value)} aria-label="How many" style={{ width: 60 }} />
            <select value={wu} onChange={(e) => setWu(e.target.value)} aria-label="Days, weeks, months or years">{Object.entries(UNIT_WORDS).map(([u, w]) => <option key={u} value={u}>{w}</option>)}</select>
          </span>
          <button className="ad-btn sm" onClick={() => apply(() => ({ win: { k: 'cur' } }), 'Window set to current use')}>Current</button>
          <button className="ad-btn sm" onClick={() => apply(() => ({ win: { k: 'ever' } }), 'Window set to ever used')}>Ever</button>
          <button className="ad-btn sm pri" onClick={confirmT}><Ic n="ti-check" /> Confirm {ticked.length}</button>
          <button className="ad-btn sm danger" onClick={removeT}><Ic n="ti-trash" /> Remove {ticked.length}</button>
          <button className="ad-btn sm ghost" onClick={() => setTick([])}>Clear</button>
        </div>
      ) : null}
      <div className="ad-tablewrap">
        <table className="ad-ptab">
          <thead><tr><th><input type="checkbox" aria-label="Tick all" checked={rows.length > 0 && tick.length === rows.length} onChange={(e) => setTick(e.target.checked ? rows.map((r) => r.k) : [])} /></th><th>eSource item</th><th>RAYDAR's reading</th><th>Outcome</th><th>Window</th><th>Status</th><th /></tr></thead>
          <tbody>
            {rows.map(({ p, k, it, sure }, idx) => {
              const m = it.ask ? { brands: [] } : itemMatches(it);
              const ex = examples(m.brands, 3);
              return (
                <tr key={k + '#' + idx} className={tick.includes(k) ? 'on' : ''} onClick={(e) => { if (!e.target.closest('button,input,a,select')) flip(k); }}>
                  <td><input type="checkbox" aria-label={'Tick ' + p.n} checked={tick.includes(k)} onChange={() => flip(k)} /></td>
                  <td>{p.n}{p.w ? <div className="ad-mut ad-small">under "{String(p.w).slice(0, 60)}"</div> : null}</td>
                  <td>{it.ask ? <span className="ad-mut">Recruiters ask about it</span> : coverWords(it) || <span className="ad-err">Nothing matched</span>}{ex.length ? <div className="ad-mut ad-small">e.g. {ex.join(', ')}</div> : null}</td>
                  <td><span className={'ad-tag ' + (it.o === 'x' ? 'bad' : 'warn')}>{it.o === 'x' ? 'Exclude' : 'Doctor check'}</span></td>
                  <td className="ad-small">{windowWords(it.win)}</td>
                  <td>{it.conf ? <span className="ad-tag ok">Confirmed</span> : sure ? <span className="ad-tag acc">Sure</span> : <span className="ad-tag warn">Look at</span>}</td>
                  <td><button className="ad-btn sm ghost" onClick={() => open(k)}>Open</button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="ad-mut ad-small">"Sure" means every word matched the medicines dictionary and nothing was only a guess. RAYDAR still never decides: an item counts once someone confirms it.</p>
    </div>
  );
}

/** Paste a list, copy from a similar study, or use the shared library */
function Faster({ b, s, shown, kind }) {
  const [open, setOpen] = useState(null), [txt, setTxt] = useState(''), [head, setHead] = useState(''), [from, setFrom] = useState(''), [pk, setPk] = useState(kind || 'med');
  // lists are read from the question sections (not the study notes); default to the one with the medication log
  const secs = (b.esource.pages || []).map((pg, i) => ({ pg, i })).filter((x) => !isNotesPage(x.pg));
  const logSec = secs.find((x) => JSON.stringify(x.pg.elements || []).includes('paneldynamic'));
  const [sec, setSec] = useState(String((logSec || secs[0] || { i: 0 }).i));
  const lib = SETTINGS.proLibrary || {};
  const libHits = shown.filter((p) => lib[norm(p.n)] && !itemFor(s, p).conf);
  const others = studyRows().filter((r) => r.file !== b.file);
  const paste = () => {
    const lines = txt.split(/\r?\n/).map((l) => l.replace(/^\s*([-•*·]|\d+[.)])\s*/, '').trim()).filter(Boolean);
    if (!lines.length) return;
    const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const word = pk === 'med' ? 'medications' : 'conditions';
    const html = '<p><span style="color:red;"><strong>' + esc(head.trim() || 'Prohibited ' + word) + ' - please exclude 🛑</strong></span></p><ul>' + lines.map((l) => '<li>' + esc(l) + '</li>').join('') + '</ul>';
    edit((x) => {
      const pg = x.esource.pages[+sec];
      (pg.elements = pg.elements || []).push({ type: 'html', name: 'Prohibited ' + word + ' list ' + (pg.elements.length + 1), html });
    }, 'esource');
    say('Added ' + lines.length + ' ' + word + ' as a red "please exclude" list at the end of ' + (b.esource.pages[+sec].title || b.esource.pages[+sec].name) + '. RAYDAR has read them' + (pk === 'med' ? ' into the table below; check and confirm.' : ' into Conditions.'), 'ok', [{ label: 'Undo', fn: undo }]);
    setTxt(''); setOpen(null);
  };
  const copyFrom = () => {
    const o = draftFor(from); const items = (o && o.settings && o.settings.proItems) || {};
    const byWords = {}; Object.entries(items).forEach(([k, v]) => { if (v && v.conf) byWords[norm(k.split(' | ').slice(1).join(' | '))] = v; });
    const hits = shown.filter((p) => byWords[norm(p.n)]);
    if (!hits.length) return say('No items in ' + from.replace(/ - pre-screening\.json$/, '') + ' have the same wording as this study\'s.', 'warn');
    setItems(hits.map(itemKey), (it, p) => ({ ...plainItem(byWords[norm(p.n)]), conf: false }), s, shown);
    say('Copied ' + hits.length + ' items from ' + from.replace(/ - pre-screening\.json$/, '') + '. They\'re marked to confirm here too.', 'ok', [{ label: 'Undo', fn: undo }]);
  };
  const useLib = () => { setItems(libHits.map(itemKey), (it, p) => ({ ...plainItem(lib[norm(p.n)]), conf: false }), s, shown); say('Filled ' + libHits.length + ' items from the shared library. Confirm them when they look right.', 'ok', [{ label: 'Undo', fn: undo }]); };
  const addLib = async () => {
    const conf = shown.filter((p) => itemFor(s, p).conf);
    if (!conf.length) return say('Confirm some items first; only confirmed items go in the library.', 'warn');
    const next = { ...lib }; conf.forEach((p) => { next[norm(p.n)] = { ...plainItem(itemFor(s, p)), from: b.file, by: W.name || '', at: new Date().toISOString().slice(0, 10) }; });
    try { await saveSetting('proLibrary', next); say('Added ' + conf.length + ' confirmed items to the shared library. Other studies with the same wording can use them.'); } catch (e) { say('Couldn\'t save the library: ' + e.message, 'warn'); }
  };
  return (
    <div className="ad-faster">
      <div className="ad-row">
        <span className="ad-small" style={{ fontWeight: 600 }}>Faster:</span>
        <button className={'ad-btn sm' + (open === 'paste' ? ' on' : '')} onClick={() => setOpen(open === 'paste' ? null : 'paste')}><Ic n="ti-clipboard-text" /> Paste a list</button>
        {kind === 'hx' ? null : <>
        <button className={'ad-btn sm' + (open === 'copy' ? ' on' : '')} onClick={() => setOpen(open === 'copy' ? null : 'copy')}><Ic n="ti-copy" /> Copy from another study</button>
        <button className="ad-btn sm" disabled={!libHits.length} onClick={useLib} title="Items the team has confirmed before, with the same wording"><Ic n="ti-books" /> Use the shared library{libHits.length ? ' (' + libHits.length + ')' : ''}</button>
        <button className="ad-btn sm ghost" onClick={addLib}><Ic n="ti-bookmark-plus" /> Add confirmed items to the library</button>
        </>}
      </div>
      {open === 'paste' ? (
        <div className="ad-field">
          <div className="ad-row">
            <span className="ad-seg"><button className={pk === 'med' ? 'on' : ''} onClick={() => setPk('med')}>Medications</button><button className={pk === 'hx' ? 'on' : ''} onClick={() => setPk('hx')}>Conditions</button></span>
            <label className="ad-row ad-small">Add it to the section <select value={sec} onChange={(e) => setSec(e.target.value)}>{secs.map(({ pg, i }) => <option key={i} value={i}>{pg.title || pg.name}</option>)}</select></label>
          </div>
          <label className="ad-field">List heading, as in the protocol <input value={head} onChange={(e) => setHead(e.target.value)} placeholder={pk === 'med' ? 'e.g. Prohibited medications within 30 days of screening' : 'e.g. Exclusionary medical conditions'} /></label>
          <label className="ad-field">The items, one per line (straight from the protocol or a spreadsheet)
            <textarea rows={6} value={txt} onChange={(e) => setTxt(e.target.value)} placeholder={'Incretins (GLP-1 or GIP drugs)\nOrlistat\nPhentermine/topiramate'} /></label>
          <div className="ad-row"><button className="ad-btn pri sm" disabled={!txt.trim()} onClick={paste}>Add {txt.split(/\n/).filter((l) => l.trim()).length || ''} items</button><span className="ad-mut ad-small">They go in as a red "please exclude" list, the way TST writes them, and RAYDAR reads them like any other list.</span></div>
        </div>
      ) : null}
      {open === 'copy' ? (
        <div className="ad-row">
          <select value={from} onChange={(e) => setFrom(e.target.value)} aria-label="Study to copy from"><option value="">Pick a study…</option>{others.map((r) => <option key={r.file} value={r.file}>{r.file.replace(/ - pre-screening\.json$/, '')}</option>)}</select>
          <button className="ad-btn sm pri" disabled={!from} onClick={copyFrom}>Copy its confirmed items</button>
          <span className="ad-mut ad-small">Items with the same wording take that study's confirmed reading.</span>
        </div>
      ) : null}
    </div>
  );
}

function ItemEditor({ b, s, p }) {
  const key = itemKey(p);
  const it = itemFor(s, p), pre = prefill(p);
  const [add, setAdd] = useState(''), [test, setTest] = useState(''), [exI, setExI] = useState(''), [exMg, setExMg] = useState('');
  // every change saves the whole item, marked not confirmed until the button is pressed again
  const save = (fn) => edit((x) => {
    x.settings = x.settings || {};
    x.settings.proItems = { ...(x.settings.proItems || {}) };
    const cur = JSON.parse(JSON.stringify({ cov: it.cov, o: it.o, win: it.win, rt: it.rt, ex: it.ex || [], ask: !!it.ask }));
    fn(cur);
    cur.conf = false;
    x.settings.proItems[key] = cur;
  }, 'typing');
  const confirm = (yes) => edit((x) => {
    x.settings = x.settings || {};
    x.settings.proItems = { ...(x.settings.proItems || {}) };
    const cur = JSON.parse(JSON.stringify({ cov: it.cov, o: it.o, win: it.win, rt: it.rt, ex: it.ex || [], ask: !!it.ask }));
    x.settings.proItems[key] = yes ? { ...cur, conf: true, by: W.name || '', at: new Date().toISOString().slice(0, 10) } : { ...cur, conf: false };
  });
  const m = itemMatches(it);
  const groupHits = add.trim().length >= 3 ? Object.entries(dictionary().groups).filter(([c, n]) => (c.length >= 4 || c.startsWith('x-')) && n.toLowerCase().includes(add.trim().toLowerCase())).slice(0, 5) : [];
  const medHits = add.trim().length >= 2 ? suggest(add, 5).filter((x) => x.ings.length === 1) : [];
  const t = test.trim() ? checkMed({ t: 'med', n: test, dose: test, route: test }, { ...s, pro: { med: [p] }, proItems: { [key]: it } }) : null;
  const win = it.win || { k: 'none' };
  return (
    <div className="ad-pro2-ed">
      <div className="ad-row" style={{ justifyContent: 'space-between' }}>
        <b style={{ fontSize: 15, minWidth: 0, overflowWrap: 'anywhere' }}>{p.n}</b>
        <span className={'ad-tag ' + (it.conf ? 'ok' : 'acc')}>{it.conf ? 'Confirmed' + (it.by ? ' by ' + it.by : '') + (it.at ? ', ' + it.at : '') : 'Pre-filled by RAYDAR'}</span>
      </div>
      <div className="ad-quote ad-small"><span className="ad-mut">From the eSource:</span> <i>"{p.n}"</i>{p.w ? <> · under <i>"{p.w}"</i></> : null}</div>

      <label className="ad-check" style={{ marginTop: 8 }}><input type="checkbox" checked={!!it.ask} onChange={(e) => save((c) => { c.ask = e.target.checked; })} /> Not something RAYDAR can match by medicine (a treatment, device, dose change or study drug): recruiters ask about it</label>

      {it.ask ? (
        <label className="ad-field">Words that flag it in the med log (optional)
          <TextBox value={((b.settings || {}).proKeys || {})[p.n] ? b.settings.proKeys[p.n].join(', ') : (p.k || []).join(', ')} placeholder="words, comma separated" onChange={(v2) => edit((x) => { x.settings = x.settings || {}; x.settings.proKeys = { ...(x.settings.proKeys || {}), [p.n]: v2.split(',').map((w) => w.trim().toLowerCase()).filter(Boolean) }; })} />
        </label>
      ) : (
        <>
          <div className="ad-fl">Covers</div>
          <div className="ad-chips" style={{ marginTop: 0 }}>
            {(it.cov.g || []).map((g) => <span key={g} className="ad-chip">Group: {groupName(g)} <span className="ad-mut">{g.startsWith('x-') ? 'RAYDAR' : g}</span> <button className="ad-x" aria-label={'Remove ' + groupName(g)} onClick={() => save((c) => { c.cov.g = c.cov.g.filter((x) => x !== g); })}><Ic n="ti-x" /></button></span>)}
            {(it.cov.i || []).map((i) => <span key={i} className="ad-chip">{i} <button className="ad-x" aria-label={'Remove ' + i} onClick={() => save((c) => { c.cov.i = c.cov.i.filter((x) => x !== i); })}><Ic n="ti-x" /></button></span>)}
            {!(it.cov.g || []).length && !(it.cov.i || []).length ? <span className="ad-err ad-small">Nothing yet: add the medicines or groups this item covers, or tick the box above</span> : null}
          </div>
          {pre.sug && pre.sug.filter((g) => !(it.cov.g || []).includes(g)).length ? (
            <div className="ad-small" style={{ marginTop: 4 }}>The bullet also names a group. Only add it if the whole group is prohibited, not just the medicines listed: {pre.sug.filter((g) => !(it.cov.g || []).includes(g)).map((g) => <button key={g} className="ad-btn sm ghost" onClick={() => save((c) => { c.cov.g = [...(c.cov.g || []), g]; })}><Ic n="ti-plus" /> {groupName(g)}</button>)}</div>
          ) : null}
          {pre.guess && pre.guess.length ? <div className="ad-msg warn ad-small" style={{ marginTop: 6 }}>Read by a close spelling, check: {pre.guess.join('; ')}</div> : null}
          <div className="ad-sugg-wrap">
            <input value={add} onChange={(e) => setAdd(e.target.value)} placeholder="Add a medicine or group, e.g. sertraline or SSRI" aria-label="Add a medicine or group" />
            {groupHits.length || medHits.length ? (
              <div className="ad-sugg-list">
                {groupHits.map(([c, n]) => <button key={c} onClick={() => { save((x) => { x.cov.g = [...new Set([...(x.cov.g || []), c])]; }); setAdd(''); }}>Group: <b>{n}</b> <span className="ad-mut">{c.startsWith('x-') ? 'RAYDAR' : c}</span></button>)}
                {medHits.map((x) => <button key={x.name} onClick={() => { save((c) => { c.cov.i = [...new Set([...(c.cov.i || []), x.ings[0]])]; }); setAdd(''); }}><b>{x.ings[0]}</b>{x.type === 'b' ? <span className="ad-mut"> (from {x.label})</span> : null}</button>)}
              </div>
            ) : null}
          </div>
          <div className="ad-small ad-mut" style={{ marginTop: 4 }}>
            {m.ings.length ? <>Matches {m.ings.length} ingredient{m.ings.length > 1 ? 's' : ''} and {m.brands.length} brand{m.brands.length === 1 ? '' : 's'}: {m.brands.slice(0, 8).map(cap).join(', ')}{m.brands.length > 8 ? '…' : ''}</> : 'Matches no medicines yet.'}
            {m.ings.length > 1 ? <details><summary>Show the ingredients</summary>{m.ings.join(', ')}</details> : null}
          </div>

          <div className="ad-pro2-grid">
            <div>
              <div className="ad-fl">Outcome</div>
              <span className="ad-seg"><button className={it.o === 'x' ? 'on' : ''} onClick={() => save((c) => { c.o = 'x'; })}>Exclude</button><button className={it.o === 'd' ? 'on' : ''} onClick={() => save((c) => { c.o = 'd'; })}>Doctor check</button></span>
            </div>
            <div>
              <div className="ad-fl">Time window</div>
              <span className="ad-seg">
                {[['cur', 'Current'], ['in', 'Within'], ['ever', 'Ever'], ['none', 'Not stated']].map(([k2, l]) => <button key={k2} className={win.k === k2 ? 'on' : ''} onClick={() => save((c) => { c.win = k2 === 'in' ? { k: 'in', n: win.n || 30, u: win.u || 'd' } : { k: k2 }; })}>{l}</button>)}
              </span>
              {win.k === 'in' ? (
                <span className="ad-row" style={{ marginTop: 6 }}>
                  <input type="number" min="1" style={{ width: 70 }} value={win.n} aria-label="How many" onChange={(e) => save((c) => { c.win = { ...c.win, n: Math.max(1, +e.target.value || 1) }; })} />
                  <select value={win.u} aria-label="Days, weeks, months or years" onChange={(e) => save((c) => { c.win = { ...c.win, u: e.target.value }; })}>{Object.entries(UNIT_WORDS).map(([u, w]) => <option key={u} value={u}>{w}</option>)}</select>
                  <span className="ad-mut ad-small">before screening</span>
                </span>
              ) : null}
            </div>
            <div>
              <div className="ad-fl">Forms it applies to</div>
              <select value={it.rt || ''} onChange={(e) => save((c) => { c.rt = e.target.value; })}>{FORMS.map(([k2, l]) => <option key={k2} value={k2}>{l}</option>)}</select>
              {it.rt ? <div className="ad-mut ad-small">Other forms ({routeWords('oihnetvs'.replace(new RegExp('[' + it.rt + ']', 'g'), ''))}) show as a doctor check.</div> : null}
            </div>
          </div>

          <div className="ad-fl">Allowed doses</div>
          {(it.ex || []).map((ex, i) => <div key={i} className="ad-row ad-small">{ex.i} up to {ex.mg} mg a day: allowed <button className="ad-x" aria-label="Remove" onClick={() => save((c) => { c.ex.splice(i, 1); })}><Ic n="ti-x" /></button></div>)}
          <div className="ad-row">
            <select value={exI} onChange={(e) => setExI(e.target.value)} aria-label="Ingredient"><option value="">Ingredient…</option>{m.ings.slice(0, 200).map((i) => <option key={i}>{i}</option>)}</select>
            <input type="number" min="0" style={{ width: 80 }} value={exMg} onChange={(e) => setExMg(e.target.value)} placeholder="mg/day" aria-label="Most mg a day" />
            <button className="ad-btn sm" disabled={!exI || !(+exMg > 0)} onClick={() => { save((c) => { c.ex = [...(c.ex || []), { i: exI, mg: +exMg }]; }); setExI(''); setExMg(''); }}><Ic n="ti-plus" /> Add an allowed dose</button>
          </div>
        </>
      )}

      <div className="ad-row" style={{ marginTop: 12, justifyContent: 'space-between' }}>
        <label className="ad-row ad-small" style={{ flex: 1 }}>Test it <input value={test} onChange={(e) => setTest(e.target.value)} placeholder="e.g. Lipitor 40 mg" style={{ maxWidth: 220 }} />
          {test.trim() ? <span className={!t ? 'ad-ok' : t.o === 'x' ? 'ad-err' : t.o === 'd' ? 'ad-warn' : 'ad-ok'}>{!t ? 'No match on this item' : (t.o === 'x' ? 'Excluded' : t.o === 'd' ? 'Doctor check' : 'OK') + (t.why ? ': ' + t.why : '')}</span> : null}
        </label>
        {it.conf ? <button className="ad-btn sm ghost" onClick={() => confirm(false)}>Edit again</button> : <button className="ad-btn pri" onClick={() => confirm(true)}><Ic n="ti-check" /> Confirm item</button>}
      </div>
      <p className="ad-mut ad-small">{windowWords(win)}{it.rt ? ' · ' + FORMS.find((f) => f[0] === it.rt)[1].toLowerCase() : ''} · {it.o === 'x' ? 'excludes' : 'doctor check'}</p>
    </div>
  );
}

function Conditions({ b, s, srcs, all, skip, title }) {
  const set = b.settings || {};
  const [test, setTest] = useState('');
  const hit = test.trim() ? checkHx({ t: 'hx', n: test }, s) : null;
  return (
    <>
      <p className="ad-mut ad-small">A logged condition that shares a word with an item shows as "Possible match, check". RAYDAR never decides a diagnosis. Adjust the words if an item flags the wrong things.</p>
      {srcs.map((src) => (
        <div key={src} className="ad-prosrc">
          <div className="ad-row"><span className="ad-small"><b>From:</b> {String(title(src)).slice(0, 80)}</span><span style={{ flex: 1 }} />
            <label className="ad-check ad-small"><input type="checkbox" checked={skip.includes(src)} onChange={(e) => edit((x) => { x.settings = x.settings || {}; const l = new Set(x.settings.proSkip || []); if (e.target.checked) l.add(src); else l.delete(src); x.settings.proSkip = [...l]; if (!x.settings.proSkip.length) delete x.settings.proSkip; })} /> Not a prohibited list</label></div>
          {skip.includes(src) ? null : all.filter((p) => p.src === src).slice(0, 60).map((p, i) => (
            <div key={i} className="ad-proitem">
              <span className={p.o === 'x' ? 'bad' : 'warn'}>{p.n.slice(0, 90)}</span>
              <label className="ad-small">Words <TextBox value={((set.proKeys || {})[p.n] || hxWords(p)).join(', ')} placeholder="words, comma separated" onChange={(v) => edit((x) => { x.settings = x.settings || {}; x.settings.proKeys = { ...(x.settings.proKeys || {}), [p.n]: v.split(',').map((w) => w.trim().toLowerCase()).filter(Boolean) }; })} /></label>
            </div>
          ))}
        </div>
      ))}
      <label className="ad-field">Try a condition <input value={test} onChange={(e) => setTest(e.target.value)} placeholder="e.g. hypothyroidism" />
        {test.trim() ? <span className={hit ? 'ad-warn' : 'ad-ok'}>{hit ? 'Possible match: "' + hit.n.slice(0, 60) + '"' : 'No match on this study\'s list'}</span> : null}
      </label>
    </>
  );
}
