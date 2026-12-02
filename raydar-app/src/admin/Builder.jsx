/* RAYDAR 2.8 study admin: the question builder. Drag blocks in from the left, drag cards to reorder or into another
   section, drop onto a section tab to move a question there. Edits are made to the eSource JSON itself. */
import { useEffect, useRef, useState } from 'react';
import { W, edit, notify, say, saveSetting, undo, setPanel } from './ws.js';
import { QSETS, SCRIPT_SETS, presetElements } from './presets.js';
import { TextBox } from './TextBox.jsx';
import { SETTINGS } from '../esource/studies.js';
import { sanitize } from '../esource/html.js';
import { plain } from '../esource/convert.js';
import {
  clone, isNotesPage, pageName, listAt, elAt, removeAt, insertAt, move, newElement, renameBlock, PALETTE, OUTCOMES, outcomeKey, bareText,
  withOutcome, choicesOf, setChoices, newValue, CHOICE_TYPES, parseWhen, buildWhen, whenWords, whenError, short, ageRange, setAgeRange, walk,
} from './ops.js';

const Ic = ({ n }) => <i className={'ti ' + n} aria-hidden="true" />;
const MIME = 'application/x-raydar';
const OC = { c: 'ok', d: 'warn', delay: 'delay', x: 'bad', i: 'info' };
const sameC = (a, b) => a && b && a.length === b.length && a.every((x, i) => x === b[i]);

function payload(e) {
  let p = null;
  try { p = JSON.parse(e.dataTransfer.getData(MIME) || 'null'); } catch (err) { return null; }
  return p && p.kind === 'preset' && p.ask ? presetPayload(p.key) : p;
}
function dropInto(p, cpath, index) {
  if (!p) return;
  edit((b) => {
    const j = b.esource;
    if (p.kind === 'new') {
      const el = newElement(p.type, j);
      if (!el) return;
      insertAt(j, cpath, index, el);
      W.sel = cpath.concat(Math.min(index, listAt(j, cpath).length - 1));
    } else if (p.kind === 'block') {
      const els = renameBlock(j, ((SETTINGS.blocks || {})[p.name] || []));
      els.forEach((el, k) => insertAt(j, cpath, index + k, el));
      W.sel = null;
    } else if (p.kind === 'move') {
      W.sel = move(j, p.path, cpath, index);
    } else if (p.kind === 'preset') {
      // 2.14: a ready-made set or call script template, copied from the eSource files
      const { els, note } = presetElements(p.key, j, p.opts || {});
      els.forEach((el, k) => insertAt(j, cpath, index + k, el));
      W.sel = els.length === 1 ? cpath.concat(Math.min(index, listAt(j, cpath).length - 1)) : null;
      if (note) setTimeout(() => say(note), 0);
    }
    W.multi = [];
  }, 'esource');
}
/** 2.14: the study protocol opening asks for protocol, sponsor and phase first */
function presetPayload(key) {
  if (key !== 'opening') return { kind: 'preset', key };
  const b = W.drafts[W.file], code = b ? (b.file.split(' - ')[1] || '') : '';
  const protocol = window.prompt('Protocol (as on the protocol):', code); if (protocol == null) return null;
  const sponsor = window.prompt('Sponsor:', ''); if (sponsor == null) return null;
  const phase = window.prompt('Phase:', ''); if (phase == null) return null;
  return { kind: 'preset', key, opts: { protocol, sponsor, phase } };
}
const keyOf = (path) => path.join('.');
const isSel = (path) => W.multi.some((x) => keyOf(x) === keyOf(path));
function toggleMulti(path) { W.multi = isSel(path) ? W.multi.filter((x) => keyOf(x) !== keyOf(path)) : W.multi.concat([path]); notify(); }
const cmpPath = (a, b) => { for (let k = 0; k < Math.min(a.length, b.length); k++) if (a[k] !== b[k]) return a[k] - b[k]; return a.length - b.length; };
/** 2.14: delete one card straight from the canvas; Undo brings it back */
function delOne(path, what) {
  edit((b) => { removeAt(b.esource, path); W.sel = null; W.multi = []; }, 'esource');
  say((what || 'Question') + ' deleted.', 'ok', [{ label: 'Undo', fn: undo }]);
}
/* ---- 2.14: several questions at once ---- */
function bulkDelete() {
  const n = W.multi.length;
  edit((b) => { W.multi.slice().sort(cmpPath).reverse().forEach((p) => removeAt(b.esource, p)); W.multi = []; W.sel = null; }, 'esource');
  say(n + ' deleted.', 'ok', [{ label: 'Undo', fn: undo }]);
}
function bulkMoveTo(page) {
  const n = W.multi.length;
  edit((b) => {
    const j = b.esource, ps = W.multi.slice().sort(cmpPath), els = ps.map((p) => elAt(j, p));
    ps.slice().reverse().forEach((p) => removeAt(j, p));
    els.forEach((el) => listAt(j, [page]).push(el));
    W.multi = []; W.sel = null;
  }, 'esource');
  say(n + ' moved to ' + pageName(W.drafts[W.file].esource.pages[page], page) + '.', 'ok', [{ label: 'Undo', fn: undo }, { label: 'Go there', fn: () => { W.page = page; notify(); } }]);
}
const sameParent = () => W.multi.length && W.multi.every((p) => keyOf(p.slice(0, -1)) === keyOf(W.multi[0].slice(0, -1)));
function bulkShift(d) {
  if (!sameParent()) return say('Move up and down work on questions in the same section or group.', 'warn');
  edit((b) => {
    const par = W.multi[0].slice(0, -1), list = listAt(b.esource, par), idx = W.multi.map((p) => p[p.length - 1]).sort((x, y) => x - y);
    const lo = idx[0], hi = idx[idx.length - 1];
    if (d < 0 && lo > 0) { const [x] = list.splice(lo - 1, 1); list.splice(hi, 0, x); }
    else if (d > 0 && hi < list.length - 1) { const [x] = list.splice(hi + 1, 1); list.splice(lo, 0, x); }
    else return;
    W.multi = W.multi.map((p) => par.concat(p[p.length - 1] + d)); W.sel = null;
  }, 'esource');
}
async function bulkBlock() {
  const j = W.drafts[W.file].esource, els = W.multi.slice().sort(cmpPath).map((p) => clone(elAt(j, p)));
  const n = window.prompt('Name for this saved block (others can drag it into any study):', plain(els[0].title || els[0].name || '').slice(0, 40));
  if (!n) return;
  try { await saveSetting('blocks', { ...(SETTINGS.blocks || {}), [n]: els }); say('Saved "' + n + '" as a block (' + els.length + ' items).'); } catch (e) { say('Couldn\'t save the block: ' + e.message, 'warn'); }
}
function BulkBar({ notes }) {
  const b = W.drafts[W.file], n = W.multi.length;
  if (!n) return null;
  const pages = (b.esource.pages || []).map((p, i) => ({ p, i })).filter((x) => isNotesPage(x.p) === !!notes && x.i !== W.page);
  return (
    <div className="ad-bulk" role="toolbar" aria-label={n + ' selected'}>
      <b>{n} selected</b>
      <span style={{ flex: 1 }} />
      {pages.length ? (
        <select aria-label="Move to section" value="" onChange={(e) => { if (e.target.value !== '') bulkMoveTo(+e.target.value); }}>
          <option value="">Move to section…</option>
          {pages.map(({ p, i }) => <option key={i} value={i}>{pageName(p, i)}</option>)}
        </select>
      ) : null}
      <button className="ad-btn sm" onClick={() => bulkShift(-1)}><Ic n="ti-arrow-up" /> Move up</button>
      <button className="ad-btn sm" onClick={() => bulkShift(1)}><Ic n="ti-arrow-down" /> Move down</button>
      <button className="ad-btn sm" onClick={bulkBlock}><Ic n="ti-bookmark" /> Save as a block</button>
      <button className="ad-btn sm danger" onClick={bulkDelete}><Ic n="ti-trash" /> Delete {n}</button>
      <button className="ad-btn sm ghost" onClick={() => { W.multi = []; notify(); }}>Clear</button>
    </div>
  );
}

/** One builder: the questions (notes=false) or the study notes pages (notes=true) */
export function Builder({ notes }) {
  const b = W.drafts[W.file];
  const pages = (b.esource.pages || []).map((p, i) => ({ p, i })).filter((x) => isNotesPage(x.p) === !!notes);
  if (!pages.find((x) => x.i === W.page)) W.page = pages.length ? pages[0].i : 0;
  const page = b.esource.pages[W.page];
  const sel = W.sel && W.sel[0] === W.page ? W.sel : null;
  return (
    <div className={'ad-builder' + (W.palShut ? ' palshut' : '') + (W.insShut ? ' insshut' : '')}>
      {W.palShut ? <button className="ad-fold" onClick={() => setPanel('palShut', false)} aria-label="Show the blocks panel">Blocks ›</button> : <Palette notes={notes} />}
      <section className="ad-canvas" aria-label="Questions">
        <SectionTabs pages={pages} notes={notes} />
        <BulkBar notes={notes} />
        {page ? <Cards json={b.esource} cpath={[W.page]} list={page.elements || []} sel={sel} notesPage={!!notes} /> : <p className="ad-mut">No sections yet. Drag "New section" in, or use "+ Section".</p>}
        <p className="ad-mut ad-small">Drag a block from the left to add it, drag a card's handle to reorder, or drop it on a section tab to move it there. Ctrl+Z undoes.</p>
      </section>
      {W.insShut ? <button className="ad-fold" onClick={() => setPanel('insShut', false)} aria-label="Show the settings panel">‹ Settings</button> : <Inspector json={b.esource} sel={sel} />}
    </div>
  );
}

function Palette({ notes }) {
  const blocks = Object.keys(SETTINGS.blocks || {});
  const items = notes ? PALETTE.filter((p) => ['note', 'section'].includes(p[0])).map((p) => (p[0] === 'note' ? ['note', 'Text', 'Study notes or call script'] : p)) : PALETTE;
  return (
    <aside className="ad-pal" aria-label="Blocks">
      <div className="ad-cap ad-caprow">DRAG ONTO THE PAGE <button className="ad-x" onClick={() => setPanel('palShut', true)} aria-label="Hide the blocks panel" title="Hide this panel"><Ic n="ti-chevron-left" /></button></div>
      {items.map(([k, l, d]) => (
        <div key={k} className={'ad-blk' + (k === 'note' ? ' note' : k === 'section' ? ' sec' : '')} draggable
          onDragStart={(e) => { e.dataTransfer.setData(MIME, JSON.stringify(k === 'section' ? { kind: 'section' } : { kind: 'new', type: k })); e.dataTransfer.effectAllowed = 'copy'; }}
          tabIndex={0} role="button" aria-label={'Add ' + l} onKeyDown={(e) => { if (e.key === 'Enter') addToEnd(k); }} onDoubleClick={() => addToEnd(k)}>
          <b>{l}</b>{d ? <span>{d}</span> : null}
        </div>
      ))}
      {/* 2.14: ready-made sets (questions) and call script templates, copied from the eSource files */}
      <div className="ad-cap" style={{ marginTop: 8 }}>{notes ? 'CALL SCRIPT TEMPLATES' : 'READY-MADE SETS'}</div>
      {(notes ? SCRIPT_SETS : QSETS).map(([k, l, d]) => (
        <div key={k} className="ad-blk set" draggable
          onDragStart={(e) => { e.dataTransfer.setData(MIME, JSON.stringify({ kind: 'preset', key: k, ask: k === 'opening' })); e.dataTransfer.effectAllowed = 'copy'; }}
          tabIndex={0} role="button" aria-label={'Add ' + l} onKeyDown={(e) => { if (e.key === 'Enter') addPreset(k); }} onDoubleClick={() => addPreset(k)}>
          <b>{l}</b>{d ? <span>{d}</span> : null}
        </div>
      ))}
      <div className="ad-cap" style={{ marginTop: 8 }}>SAVED BLOCKS</div>
      {blocks.length ? blocks.map((n) => (
        <div key={n} className="ad-blk saved" draggable onDragStart={(e) => { e.dataTransfer.setData(MIME, JSON.stringify({ kind: 'block', name: n })); }} tabIndex={0} role="button" onKeyDown={(e) => { if (e.key === 'Enter') dropInto({ kind: 'block', name: n }, [W.page], listAt(W.drafts[W.file].esource, [W.page]).length); }}>
          <b>{n}</b><span>{(SETTINGS.blocks[n] || []).length} item(s)</span>
        </div>
      )) : <p className="ad-mut ad-small">Select a question (or a group) and use "Save as a block" to reuse it in other studies.</p>}
      <p className="ad-mut ad-small">Double-click or press Enter on a block to add it at the end.</p>
    </aside>
  );
}
function addPreset(k) {
  const pl = presetPayload(k);
  if (pl) dropInto(pl, [W.page], listAt(W.drafts[W.file].esource, [W.page]).length);
}
function addToEnd(k) {
  if (k === 'section') return addSection();
  dropInto({ kind: 'new', type: k }, [W.page], listAt(W.drafts[W.file].esource, [W.page]).length);
}
function addSection(at) {
  edit((b) => {
    const pages = b.esource.pages;
    const i = at == null ? pages.length : at;
    pages.splice(i, 0, { name: 'New section ' + (pages.length + 1), title: 'New section', elements: [] });
    W.page = i; W.sel = null;
  }, 'esource');
}

function SectionTabs({ pages, notes }) {
  const [over, setOver] = useState(null), [ren, setRen] = useState(null);
  const b = W.drafts[W.file];
  const counts = (p) => { let n = 0; const go = (l) => (l || []).forEach((el) => { if (el.type === 'panel') go(el.elements); else if (el.type !== 'html' && el.type !== 'image') n++; }); go(p.elements); return n; };
  return (
    <div className="ad-tabs" role="tablist" aria-label="Sections">
      {pages.map(({ p, i }) => (
        <span key={i} className={'ad-tab' + (i === W.page ? ' on' : '') + (over === i ? ' over' : '')}
          onDragOver={(e) => { e.preventDefault(); setOver(i); }} onDragLeave={() => setOver(null)}
          onDrop={(e) => { e.preventDefault(); setOver(null); const pl = payload(e); if (pl && pl.kind === 'section') return addSection(i + 1); dropInto(pl, [i], (p.elements || []).length); W.page = i; notify(); }}>
          {ren === i ? (
            <input autoFocus defaultValue={pageName(p, i)} aria-label="Section name" onBlur={(e) => { const v = e.target.value.trim(); setRen(null); if (v) edit((bb) => { bb.esource.pages[i].title = v; if (!bb.esource.pages[i].name || /^New section/.test(bb.esource.pages[i].name)) bb.esource.pages[i].name = v; }, 'esource'); }} onKeyDown={(e) => { if (e.key === 'Enter') e.target.blur(); if (e.key === 'Escape') setRen(null); }} />
          ) : (
            <button role="tab" aria-selected={i === W.page} onClick={() => { W.page = i; W.sel = null; W.multi = []; notify(); }} onDoubleClick={() => setRen(i)} title="Double-click to rename">{pageName(p, i)} <span className="ad-mut">{counts(p)}</span></button>
          )}
        </span>
      ))}
      <button className="ad-tab add" onClick={() => addSection()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); if ((payload(e) || {}).kind === 'section') addSection(); }}>+ Section</button>
      {pages.length && !(b.esource.pages[W.page].elements || []).length ? <button className="ad-link" onClick={() => edit((bb) => { bb.esource.pages.splice(W.page, 1); W.page = 0; }, 'esource')}>Remove this empty section</button> : null}
      {notes ? null : <span className="ad-mut ad-small" style={{ marginLeft: 'auto' }}>Double-click a section to rename it</span>}
    </div>
  );
}

function Zone({ cpath, index }) {
  const [on, setOn] = useState(false);
  return (
    <div className={'ad-zone' + (on ? ' on' : '')} onDragOver={(e) => { e.preventDefault(); setOn(true); }} onDragLeave={() => setOn(false)}
      onDrop={(e) => { e.preventDefault(); setOn(false); const p = payload(e); if (p && p.kind === 'section') return addSection(W.page + 1); dropInto(p, cpath, index); }}>
      {on ? <span>Drop here</span> : null}
    </div>
  );
}

function Cards({ json, cpath, list, sel, notesPage }) {
  return (
    <div className="ad-cards">
      <Zone cpath={cpath} index={0} />
      {groups(list, notesPage).map(([i, n]) => {
        const el = list[i], path = cpath.concat(i);
        // 2.14: a question's recruiter notes (the notes straight after it) sit beside it, so it's clear which question
        // they belong to, the way recruiters see them
        return (
          <div key={(el.name || el.type) + i}>
            {n ? (
              <div className="ad-pair">
                <Card json={json} el={el} path={path} on={sameC(sel, path)} sel={sel} notesPage={notesPage} />
                <div className="ad-pairnotes">
                  {list.slice(i + 1, i + 1 + n).map((nt, k) => <Card key={(nt.name || 'n') + k} json={json} el={nt} path={cpath.concat(i + 1 + k)} on={sameC(sel, cpath.concat(i + 1 + k))} sel={sel} notesPage={notesPage} beside />)}
                </div>
              </div>
            ) : <Card json={json} el={el} path={path} on={sameC(sel, path)} sel={sel} notesPage={notesPage} />}
            <Zone cpath={cpath} index={i + 1 + n} />
          </div>
        );
      })}
      {!list.length ? <p className="ad-mut ad-small" style={{ padding: '6px 10px' }}>Empty. Drag a block here.</p> : null}
    </div>
  );
}

const isNoteEl = (el) => el && el.type === 'html';
const isQuestion = (el) => el && !['html', 'image', 'expression', 'panel'].includes(el.type);
/** [index, how many notes follow it] for each card shown at this level */
function groups(list, notesPage) {
  const out = [];
  for (let i = 0; i < list.length; i++) {
    let n = 0;
    if (!notesPage && isQuestion(list[i])) while (isNoteEl(list[i + 1 + n])) n++;
    out.push([i, n]); i += n;
  }
  return out;
}

function Card({ json, el, path, on, sel, notesPage, beside }) {
  const pick = () => { W.sel = path; W.multi = []; notify(); };
  const ticked = isSel(path), what = el.type === 'html' ? 'Note' : el.type === 'panel' ? 'Group' : 'Question';
  const when = whenWords(json, el.visibleIf);
  const handle = (
    <span className="ad-handle" draggable title="Drag to move" onDragStart={(e) => { e.dataTransfer.setData(MIME, JSON.stringify({ kind: 'move', path })); e.dataTransfer.effectAllowed = 'move'; e.stopPropagation(); }} aria-hidden="true">⋮⋮</span>
  );
  let body;
  if (el.type === 'panel') {
    body = (
      <div className="ad-grp">
        <div className="ad-grph">Group{el.title ? ': ' + plain(el.title) : ''} <span className="ad-mut">{el.name}</span></div>
        <Cards json={json} cpath={path} list={el.elements || []} sel={sel} notesPage={notesPage} />
      </div>
    );
  } else if (el.type === 'html' || el.type === 'image' || el.type === 'expression') {
    body = el.type === 'html'
      ? <div className={'ad-note' + (notesPage ? ' plain' : '')} dangerouslySetInnerHTML={{ __html: sanitize(el.html || '') }} />
      : <div className="ad-note plain"><em>{el.type === 'image' ? 'Picture (edit it in the eSource tool)' : plain(el.title || el.name)}</em></div>;
  } else {
    const ch = CHOICE_TYPES.has(el.type) ? choicesOf(el) : [];
    const kind = el.type === 'dobandage' ? 'Date of birth and age' : el.type === 'bmi' ? 'Height, weight and BMI' : el.type === 'paneldynamic' ? 'Log of ' + ((el.templateElements || []).map((t) => plain(t.title || t.name)).join(' ').match(/condition|history|diagnos/i) ? 'conditions' : 'medications') : el.type === 'text' || el.type === 'comment' ? 'Typed answer' : el.type === 'checkbox' || el.type === 'tagbox' ? 'Tick all that apply' : '';
    body = (
      <>
        <div className="ad-qt">{plain(el.title || el.name) || <span className="ad-mut">No wording yet</span>}</div>
        {el.description ? <div className="ad-hint"><b>Recruiter hint</b> {plain(el.description)}</div> : null}
        {kind ? <div className="ad-kind">{kind}{el.type === 'bmi' && (el.bmiRangeMin != null || el.bmiRangeMax != null) ? ' · BMI ' + (el.bmiRangeMin ?? '?') + ' to ' + (el.bmiRangeMax ?? '?') : ''}</div> : null}
        {ch.length ? <div className="ad-chips">{ch.map((c, k) => { const o = outcomeKey(c.text), t = bareText(plain(c.text)), w = OUTCOMES.find((x) => x[0] === o)[1].replace(' (no marker)', ''); return <span key={k} className={'ad-chip ' + OC[o]} title={'Outcome: ' + w}>{t}{new RegExp(w.split(' ')[0], 'i').test(t) ? '' : ' · ' + w}</span>; })}</div> : null}
      </>
    );
  }
  return (
    <div className={'ad-card2' + (on ? ' on' : '') + (ticked ? ' ticked' : '') + (el.type === 'panel' ? ' panel' : '') + (beside ? ' beside' : '')} onClick={(e) => { e.stopPropagation(); pick(); }}>
      <input type="checkbox" className="ad-tick" checked={ticked} aria-label={'Select this ' + what.toLowerCase()} onClick={(e) => e.stopPropagation()} onChange={() => toggleMulti(path)} />
      {handle}
      <div className="ad-cbody">
        {beside ? <div className="ad-pairlab">Recruiter note · for the question on the left</div> : null}
        {when ? <div className="ad-when"><Ic n="ti-corner-down-right" /> {when}</div> : null}
        {body}
      </div>
      <span className="ad-cacts">
        <button className="ad-sel" aria-label={'Edit ' + (plain(el.title || '') || el.name)} onClick={(e) => { e.stopPropagation(); pick(); }}><Ic n="ti-pencil" /></button>
        <button className="ad-sel del" aria-label={'Delete this ' + what.toLowerCase()} title={'Delete this ' + what.toLowerCase() + ' (Undo brings it back)'} onClick={(e) => { e.stopPropagation(); delOne(path, what); }}><Ic n="ti-trash" /></button>
      </span>
    </div>
  );
}

/* ---------------- the settings panel for the selected card ---------------- */
function Inspector({ json, sel }) {
  const fold = <button className="ad-x" onClick={() => setPanel('insShut', true)} aria-label="Hide the settings panel" title="Hide this panel"><Ic n="ti-chevron-right" /></button>;
  if (W.multi.length) return <MultiInspector json={json} fold={fold} />;
  const el = sel ? (() => { try { return elAt(json, sel); } catch (e) { return null; } })() : null;
  if (!el) return <aside className="ad-insp"><div className="ad-cap ad-caprow">QUESTION SETTINGS {fold}</div><p className="ad-mut">Click a card to edit it, or tick several to change them together.</p></aside>;
  const up = (fn) => edit((b) => fn(elAt(b.esource, W.sel)), 'esource');
  const upT = (fn) => edit((b) => fn(elAt(b.esource, W.sel)), 'typing');
  const isQ = !['html', 'image', 'expression', 'panel'].includes(el.type);
  return (
    <aside className="ad-insp" aria-label="Question settings" key={W.file + ':' + W.sel.join('.')}>
      <div className="ad-cap ad-caprow"><span>{el.type === 'html' ? 'NOTE' : el.type === 'panel' ? 'GROUP' : 'QUESTION'} SETTINGS <span className="ad-mut mono">{el.name}</span></span>{fold}</div>
      {isQ || el.type === 'panel' ? (
        <label className="ad-field">{el.type === 'panel' ? 'Group title' : 'Say (read aloud)'}
          <TextBox multiline className={el.type === 'panel' ? '' : 'say'} rows={3} value={plain(el.title || '')} onChange={(v) => upT((x) => { x.title = v; })} />
        </label>
      ) : null}
      {isQ ? (
        <label className="ad-field">Recruiter hint (shown beside the question)
          <TextBox multiline rows={2} value={plain(el.description || '')} onChange={(v) => upT((x) => { if (v) x.description = v; else delete x.description; })} />
        </label>
      ) : null}
      {el.type === 'html' ? <RichText key={W.file + el.name} html={el.html || ''} onChange={(h) => edit((b) => { elAt(b.esource, W.sel).html = h; })} onFirst={() => edit(() => {}, 'esource')} /> : null}
      {CHOICE_TYPES.has(el.type) && el.type !== 'boolean' ? <Answers el={el} up={up} upT={upT} /> : null}
      {el.type === 'text' || el.type === 'comment' ? <label className="ad-check"><input type="checkbox" checked={el.type === 'comment'} onChange={(e) => up((x) => { x.type = e.target.checked ? 'comment' : 'text'; })} /> Long answer (several lines)</label> : null}
      {el.type === 'dobandage' ? <AgeRange json={json} el={el} /> : null}
      {el.type === 'bmi' ? (
        <div className="ad-row">
          <label className="ad-field sm">BMI from <input type="number" step="0.1" value={el.bmiRangeMin ?? ''} onChange={(e) => up((x) => { x.bmiRangeMin = e.target.value === '' ? undefined : +e.target.value; })} /></label>
          <label className="ad-field sm">to <input type="number" step="0.1" value={el.bmiRangeMax ?? ''} onChange={(e) => up((x) => { x.bmiRangeMax = e.target.value === '' ? undefined : +e.target.value; })} /></label>
        </div>
      ) : null}
      {el.type === 'paneldynamic' ? (
        <label className="ad-field">Logs
          <select value={(el.templateElements || []).map((t) => plain(t.title || t.name)).join(' ').match(/condition|history|diagnos/i) ? 'hx' : 'med'} onChange={(e) => up((x) => { const fresh = newElement(e.target.value === 'hx' ? 'hxlog' : 'medlog', json); x.templateElements = fresh.templateElements.map((t) => ({ ...t, name: x.name + t.name.slice(fresh.name.length) })); })}>
            <option value="med">Medications, supplements and OTC</option><option value="hx">Medical conditions and history</option>
          </select>
        </label>
      ) : null}
      {el.type !== 'panel' ? <WhenEditor json={json} el={el} up={up} /> : null}
      {CHOICE_TYPES.has(el.type) && el.type !== 'boolean' ? <FollowUp el={el} /> : null}
      <div className="ad-insp-acts">
        <button className="ad-btn sm" onClick={() => moveBy(-1)} aria-label="Move up"><Ic n="ti-arrow-up" /></button>
        <button className="ad-btn sm" onClick={() => moveBy(1)} aria-label="Move down"><Ic n="ti-arrow-down" /></button>
        <button className="ad-btn sm" onClick={() => edit((b) => { const j = b.esource, c = clone(elAt(j, W.sel)); const [copy] = renameBlock(j, [c]); insertAt(j, W.sel.slice(0, -1), W.sel[W.sel.length - 1] + 1, copy); W.sel = W.sel.slice(0, -1).concat(W.sel[W.sel.length - 1] + 1); }, 'esource')}><Ic n="ti-copy" /> Duplicate</button>
        <button className="ad-btn sm" onClick={async () => { const n = window.prompt('Name for this saved block (others can drag it into any study):', plain(el.title || el.name || '').slice(0, 40)); if (!n) return; const blocks = { ...(SETTINGS.blocks || {}), [n]: [clone(el)] }; try { await saveSetting('blocks', blocks); say('Saved "' + n + '" as a block.'); } catch (e) { say('Couldn\'t save the block: ' + e.message, 'warn'); } }}><Ic n="ti-bookmark" /> Save as a block</button>
        <button className="ad-btn sm danger" onClick={() => delOne(W.sel, isQ ? 'Question' : el.type === 'html' ? 'Note' : 'Group')}><Ic n="ti-trash" /> Delete</button>
      </div>
      <p className="ad-mut ad-small">Saved in the eSource format TST's tool uses, so the study opens there too.</p>
    </aside>
  );
}
/** 2.14: several cards ticked: change when they show, all at once */
function MultiInspector({ json, fold }) {
  const ps = W.multi.slice().sort(cmpPath), els = ps.map((p) => { try { return elAt(json, p); } catch (e) { return null; } }).filter(Boolean);
  if (!els.length) return null;
  const up = (fn) => edit((b) => { ps.forEach((p) => { const x = elAt(b.esource, p); if (x) fn(x); }); }, 'esource');
  return (
    <aside className="ad-insp" aria-label="Edit several together">
      <div className="ad-cap ad-caprow"><span>{els.length} SELECTED</span>{fold}</div>
      <ul className="ad-small" style={{ margin: 0, paddingLeft: 18 }}>{els.slice(0, 8).map((x, k) => <li key={k}>{short(plain(x.title || x.name || '') || (x.type === 'html' ? 'Note' : x.type), 60)}</li>)}{els.length > 8 ? <li>and {els.length - 8} more</li> : null}</ul>
      <WhenEditor json={json} el={els[0]} up={up} />
      <span className="ad-mut ad-small">"Show this question" here is set on all {els.length}, e.g. to make them follow-ups to one answer. Move, delete or save them with the bar above the questions.</span>
    </aside>
  );
}

/** 2.14: add a question that shows only for one answer of this one */
function FollowUp({ el }) {
  const ch = choicesOf(el);
  const [v, setV] = useState(String((ch.find((c) => /^yes/i.test(bareText(plain(c.text)))) || ch[0] || {}).value));
  if (!ch.length || !el.name) return null;
  const add = () => edit((b) => {
    const j = b.esource, at = W.sel, list = listAt(j, at.slice(0, -1));
    let i = at[at.length - 1] + 1;
    while (list[i] && (list[i].type === 'html' || String(list[i].visibleIf || '').includes('{' + el.name + '}'))) i++; // after its notes and earlier follow-ups
    const q = newElement('yesno', j); q.title = 'Follow-up question'; q.visibleIf = '{' + el.name + "} = '" + v.replace(/'/g, "\\'") + "'";
    insertAt(j, at.slice(0, -1), i, q); W.sel = at.slice(0, -1).concat(i);
  }, 'esource');
  return (
    <div className="ad-field"><span>Follow-up questions</span>
      <div className="ad-row">
        <select aria-label="For the answer" value={v} onChange={(e) => setV(e.target.value)} style={{ flex: 1, minWidth: 0 }}>
          {ch.map((c) => <option key={String(c.value)} value={String(c.value)}>When "{short(bareText(plain(c.text)), 40)}"</option>)}
        </select>
        <button className="ad-btn sm" onClick={add}><Ic n="ti-corner-down-right" /> Add a follow-up</button>
      </div>
      <span className="ad-mut ad-small">Adds a question under this one that shows only for that answer. Change its wording and answers like any question.</span>
    </div>
  );
}

function moveBy(d) {
  edit((b) => {
    const p = W.sel, list = listAt(b.esource, p.slice(0, -1)), i = p[p.length - 1], j = i + d;
    if (j < 0 || j >= list.length) return;
    const [x] = list.splice(i, 1); list.splice(j, 0, x);
    W.sel = p.slice(0, -1).concat(j);
  }, 'esource');
}

function Answers({ el, up, upT }) {
  const ch = choicesOf(el);
  const set = (fn) => up((x) => { const l = choicesOf(x); fn(l); setChoices(x, l); });
  const setT = (fn) => upT((x) => { const l = choicesOf(x); fn(l); setChoices(x, l); });
  return (
    <div className="ad-field">
      <span>Answers and outcomes</span>
      {ch.map((c, k) => (
        <div key={k} className="ad-ans">
          <TextBox aria-label={'Answer ' + (k + 1)} value={bareText(plain(c.text))} onChange={(v) => setT((l) => { l[k].text = withOutcome(v, outcomeKey(l[k].text)); })} />
          <select aria-label={'Outcome for answer ' + (k + 1)} className={'oc ' + OC[outcomeKey(c.text)]} value={outcomeKey(c.text)} onChange={(e) => set((l) => { l[k].text = withOutcome(swapWord(bareText(l[k].text), e.target.value), e.target.value); })}>
            {OUTCOMES.map((o) => <option key={o[0]} value={o[0]}>{o[1]}</option>)}
          </select>
          <button className="ad-x" aria-label={'Move answer ' + (k + 1) + ' up'} disabled={!k} onClick={() => set((l) => { const [x] = l.splice(k, 1); l.splice(k - 1, 0, x); })}><Ic n="ti-arrow-up" /></button>
          <button className="ad-x" aria-label={'Remove answer ' + (k + 1)} disabled={ch.length < 2} onClick={() => set((l) => l.splice(k, 1))}><Ic n="ti-x" /></button>
        </div>
      ))}
      <button className="ad-link" onClick={() => up((x) => { const l = choicesOf(x); l.push({ value: newValue(x), text: 'New answer ✅' }); setChoices(x, l); })}>+ Add an answer</button>
      <span className="ad-mut ad-small">Saved as the eSource's ✅ ⚠️ 🛑 markers, so nobody types them by hand. "Delay" is a ⚠️ answer that says delay.</span>
    </div>
  );
}

/** "Yes - continue" → "Yes - delay screening" when the outcome changes; text without an outcome word is left alone */
const WORDS = { c: 'continue', d: 'check with doctor', delay: 'delay screening', x: 'exclude' };
function swapWord(t, k) {
  const re = /\s*-\s*(please\s+)?(continue( to( the)? next question| to screen| screening)?|delay( screening)?|exclude|check with (the )?doctors?|raise a medical query|dr enquiry)\b.*$/i;
  if (re.test(t)) return k === 'i' ? t.replace(re, '') : t.replace(re, ' - ' + WORDS[k]);
  return k === 'delay' ? t + ' - delay screening' : t;
}

function AgeRange({ json, el }) {
  const r = ageRange(json, el.name) || [];
  const [lo, setLo] = useState(r[0] || ''), [hi, setHi] = useState(r[1] || '');
  const apply = (a, b2) => edit((b) => setAgeRange(b.esource, W.sel, +a, +b2), 'esource');
  return (
    <div className="ad-field">
      <span>Age range</span>
      <div className="ad-row">
        <label className="ad-field sm">From <input type="number" value={lo} onChange={(e) => setLo(e.target.value)} onBlur={() => apply(lo, hi)} /></label>
        <label className="ad-field sm">to <input type="number" value={hi} onChange={(e) => setHi(e.target.value)} onBlur={() => apply(lo, hi)} /></label>
      </div>
      <span className="ad-mut ad-small">Adds a red "Outside the age range. Please exclude" note under the question, shown only when the age is outside it; RAYDAR reads the range from it for Quick check.{!r.length ? ' If the eSource already sets the range another way, leave this empty.' : ''}</span>
    </div>
  );
}

function WhenEditor({ json, el, up }) {
  const src = el.visibleIf || '';
  const w = parseWhen(src);
  const qs = [];
  walk(json, (x) => { if (x !== el && x.name && CHOICE_TYPES.has(x.type)) qs.push(x); });
  const save = (nw) => up((x) => { const s = buildWhen(nw); if (s) x.visibleIf = s; else delete x.visibleIf; });
  if (!w) {
    const err = whenError(src);
    return (
      <div className="ad-field"><span>Only when</span>
        <textarea rows={2} className="mono" value={src} onChange={(e) => up((x) => { x.visibleIf = e.target.value; })} />
        <span className={err ? 'ad-err' : 'ad-mut ad-small'}>{err ? 'RAYDAR can\'t read this condition: ' + err : 'This condition is more complex than the picker shows, so it\'s shown as written.'}</span>
        <button className="ad-link" onClick={() => up((x) => { delete x.visibleIf; })}>Clear it and show always</button>
      </div>
    );
  }
  return (
    <div className="ad-field"><span>Show this question</span>
      <span className="ad-seg"><button className={!w.rows.length ? 'on' : ''} onClick={() => save({ join: 'or', rows: [] })}>Always</button><button className={w.rows.length ? 'on' : ''} onClick={() => { if (!w.rows.length && qs[0]) save({ join: 'or', rows: [{ q: qs[0].name, vals: [choicesOf(qs[0])[0].value] }] }); }}>Only when…</button></span>
      {w.rows.map((r, k) => {
        const q = qs.find((x) => x.name === r.q);
        return (
          <div key={k} className="ad-whenrow">
            {k ? <select aria-label="And or or" value={w.join} onChange={(e) => save({ ...w, join: e.target.value })}><option value="or">or</option><option value="and">and</option></select> : null}
            <select aria-label="Question" value={r.q} onChange={(e) => { const nq = qs.find((x) => x.name === e.target.value); const rows = w.rows.slice(); rows[k] = { q: e.target.value, vals: nq ? [choicesOf(nq)[0].value] : [] }; save({ ...w, rows }); }}>
              {!q ? <option value={r.q}>{r.q} (not in this study)</option> : null}
              {qs.map((x) => <option key={x.name} value={x.name}>{short(plain(x.title || x.name), 60)}</option>)}
            </select>
            <span className="ad-mut ad-small">is any of</span>
            <div className="ad-whenvals">
              {(q ? choicesOf(q) : []).map((c) => (
                <label key={String(c.value)} className="ad-check"><input type="checkbox" checked={r.vals.map(String).includes(String(c.value))} onChange={(e) => { const rows = w.rows.slice(); const vals = e.target.checked ? r.vals.concat(c.value) : r.vals.filter((v) => String(v) !== String(c.value)); rows[k] = { ...r, vals }; save({ ...w, rows }); }} /> {short(bareText(plain(c.text)), 50)}</label>
              ))}
            </div>
            <button className="ad-x" aria-label="Remove this condition" onClick={() => save({ ...w, rows: w.rows.filter((_, i) => i !== k) })}><Ic n="ti-x" /></button>
          </div>
        );
      })}
      {w.rows.length ? <button className="ad-link" onClick={() => qs[0] && save({ ...w, rows: w.rows.concat({ q: qs[0].name, vals: [choicesOf(qs[0])[0].value] }) })}>+ Another condition</button> : null}
      <span className="ad-mut ad-small">Picked from lists, so it can't point at a question that isn't there.</span>
    </div>
  );
}

/** Notes: formatted text (bold, red, bullets), saved as the eSource's HTML */
function RichText({ html, onChange, onFirst }) {
  const ref = useRef(null), first = useRef(true);
  useEffect(() => { if (ref.current) ref.current.innerHTML = sanitize(html); }, []); // the editor owns its text after the first render
  const cmd = (c, v) => { document.execCommand('styleWithCSS', false, true); document.execCommand(c, false, v); ref.current.focus(); changed(); };
  const changed = () => { if (first.current) { first.current = false; onFirst(); } onChange(sanitize(ref.current.innerHTML)); };
  return (
    <div className="ad-field"><span>Text</span>
      <div className="ad-rtbar" role="toolbar" aria-label="Formatting">
        <button onMouseDown={(e) => e.preventDefault()} onClick={() => cmd('bold')} aria-label="Bold"><b>B</b></button>
        <button onMouseDown={(e) => e.preventDefault()} onClick={() => cmd('foreColor', '#ff0000')} aria-label="Red (exclusions)"><span style={{ color: '#e05a59', fontWeight: 700 }}>A</span></button>
        <button onMouseDown={(e) => e.preventDefault()} onClick={() => cmd('insertUnorderedList')} aria-label="Bullet list"><Ic n="ti-list" /></button>
        <button onMouseDown={(e) => e.preventDefault()} onClick={() => cmd('removeFormat')} aria-label="Plain text"><Ic n="ti-clear-formatting" /></button>
      </div>
      <div ref={ref} className="ad-rt" contentEditable suppressContentEditableWarning role="textbox" aria-multiline="true" aria-label="Note text" onInput={changed} />
      <span className="ad-mut ad-small">Red text reads as an exclusion. Bulleted notes under a "please exclude" line become RAYDAR's prohibited lists.</span>
    </div>
  );
}
