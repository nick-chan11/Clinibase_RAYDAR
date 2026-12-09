import { useRef, useEffect, useLayoutEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { S, act, upd, ranked, nextOpen, fmt, COL, RAYDAR_VERSION, setText, TEXT_DEF, TEXT_LIM } from '../engine/store.js';
import { KEY_ACTIONS, isDefault, keyName } from '../engine/keys.js';
import { ST, SOURCE, loadFiles } from '../esource/studies.js';
import { A, Ic, B } from './ui.jsx';
import { Legend } from './Header.jsx';
import { Expander } from '../motion/components.jsx';
import { DUR, tr } from '../motion/tokens.js';
import { ImportButton } from './Import.jsx';
import { FolderTool } from './Folder.jsx';
import { ADMIN_MODE } from '../admin/gate.js';
import { fz, fh } from './fz.js';

function H({ title }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
      <h2 style={{ margin: 0, fontWeight: 600, fontSize: fh(-1), color: 'var(--text-heading, var(--text-primary))' }}>{title}</h2>
      <button className="pill ib" {...A('close')} aria-label="Close"><Ic n="ti-x" /></button>
    </div>
  );
}
const Card = ({ children }) => <div className="card" style={{ padding: '10px 12px', marginBottom: 10 }}>{children}</div>;

function Menu() {
  const items = [['plan', 'ti-calendar-stats', 'Compare dates'], ['dre:open', 'ti-stethoscope', 'Create Dr enquiry'], ['tool:files', 'ti-files', 'Study files and file check'], ['tool:snap', 'ti-list-search', 'Study snapshot'], ['tool:guide', 'ti-help-circle', 'How to use RAYDAR'], ['tool:help', 'ti-keyboard', 'Keyboard shortcuts (change keys)'], ['tool:folder', 'ti-folder', 'Studies folder (Dropbox)'], S.tm ? ['tmoff', 'ti-arrow-back-up', 'Back to normal mode (leave test mode)'] : ['tmon', 'ti-ghost', 'Test mode: explore any study, no checks']].concat(ADMIN_MODE === 'combined' ? [['admin:open', 'ti-settings', 'Study admin']] : []);
  const row = (l, ctl) => <div className="row"><span>{l}</span>{ctl}</div>;
  return (
    <Card>
      <H title="Tools" />
      {items.map((x) => (
        <button key={x[0]} className="pill wide" {...A(x[0])} style={{ width: '100%', textAlign: 'left', marginBottom: 6 }}><Ic n={x[1]} /> {x[2]}</button>
      ))}
      <ImportButton label="Import callback PDF" className="pill wide" style={{ width: '100%', textAlign: 'left', marginBottom: 6 }} />
      <div style={{ fontSize: fz(12), fontWeight: 600, margin: '10px 0 2px' }}>Layout</div>
      <TextSize />
      {row('Collapse all panels', <button className="pill" {...A('colall')}>Collapse</button>)}
      {row('Reset sizes and panels', <button className="pill" {...A('layoutreset')}>Reset</button>)}
      {row('Tips and guides', <button className="pill" {...A('tips')}>{S.tips ? 'Turn off' : 'Turn on'}</button>)}
      {row('Focus mode', <button className="pill" {...A('focus')}>{S.focusMode ? 'Exit' : 'Turn on'}</button>)}
      {row('Theme', <button className="pill" {...A('theme')}>{S.dark ? 'Light mode' : 'Dark mode'}</button>)}
      <p style={{ fontSize: fz(12), margin: '8px 0 0' }} className="mut">{RAYDAR_VERSION}</p>
      {S.toast ? <p className="mut" style={{ fontSize: fz(12) }} role="status">{S.toast}</p> : null}
    </Card>
  );
}

function Guide() {
  const st = (n, h, d) => <div key={n}><b>{n} {h}</b>{d}</div>;
  const ar = (k) => <i key={k} className="ti ti-chevron-right ar" aria-hidden="true" />;
  const W = (ic, h, d) => (
    <div className="row" style={{ fontSize: fz(12), alignItems: 'flex-start' }}>
      <span style={{ display: 'flex', gap: 6 }}>
        <Ic n={ic} style={{ color: 'var(--text-accent)', marginTop: 2 }} />
        <span><B>{h}</B><br /><span className="mut">{d}</span></span>
      </span>
    </div>
  );
  return (
    <Card>
      <H title="How to use RAYDAR" />
      <div className="flow">
        {st(1, 'Identity', 'Confirm PID and DOB')}{ar('a')}{st(2, 'Quick check', 'Rule studies out fast')}{ar('b')}
        {st(3, 'Pre-screen', 'Read the script, record answers')}{ar('c')}{st(4, 'Finish', 'Save the outcome file')}
      </div>
      <div style={{ fontSize: fz(12), fontWeight: 500, margin: '4px 0 2px' }}>Where to find things</div>
      {W('ti-calendar-stats', 'Compare dates (top bar)', 'Add away dates. Cohorts sort into Available, Caution and Clash. Hover bars for dates.')}
      {W('ti-pill', 'Meds and history (side panel)', 'Log medications and conditions. They follow you through the call and are checked against the prohibited list.')}
      {W('ti-stethoscope', 'Dr enquiry', 'In the Meds and history panel, or Tools.')}
      {W('ti-search', 'Search questions', 'Press / and type, e.g. tyramine. Click a result to preview it.')}
      {W('ti-list', 'One at a time or Section list', 'Switch above the questions. Section list keeps the next question centred.')}
      {W('ti-keyboard', 'Answer with the keyboard', 'Press 1 for the suggested answer, or the one that moves on. 2, 3 and 4 pick the others. Change any key in Tools.')}
      {W('ti-arrow-back-up', 'Undo and Clear answer', 'Undo appears after each answer (or press U). Clear answer sits next to any recorded answer.')}
      {W('ti-focus-2', 'Focus mode', 'Hides the side panels and extras so only the script shows.')}
      <div style={{ fontSize: fz(12), fontWeight: 500, margin: '8px 0 4px' }}>Answer colours</div>
      <Legend />
      <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
        <button className="pill wide" {...A('tips')} style={{ flex: 1 }}>{S.tips ? 'Hide tips' : 'Show tips'}</button>
        <button className="pill wide" {...A('tool:help')} style={{ flex: 1 }}><Ic n="ti-keyboard" /> Shortcuts</button>
      </div>
    </Card>
  );
}

/* Shortcuts you can rebind (RAYDAR 2.4). Click a key, press the new one; Esc cancels.
   A key already in use swaps with the action that had it, so nothing is left without a key. */
let boundAt = 0;
export const markBound = () => { boundAt = performance.now(); };

function Help() {
  const fixed = [['Ctrl Z', 'Undo, as well as the key above'], ['Esc', 'Close preview or clear search'], ['Enter', 'Add to list, in a log field']];
  return (
    <Card>
      <H title="Keyboard shortcuts" />
      <p className="mut" style={{ fontSize: fz(12), margin: '0 0 6px' }}>Click a key to change it, then press the new key. <B>Esc</B> cancels. Saved in this browser.</p>
      {KEY_ACTIONS.map(([id, label]) => {
        const on = S.rebind === id;
        return (
          <div key={id} className="row" style={{ fontSize: fz(12), padding: '4px 0' }}>
            <span>{label}</span>
            <button
              className={'pill keycap' + (on ? ' on' : '')}
              aria-label={'Change the key for ' + label + '. Now ' + keyName(id)}
              aria-pressed={on}
              onClick={(e) => { e.preventDefault(); if (performance.now() - boundAt < 300) return; act('rebind:' + id); }}
            >
              {on ? <span className="mut">Press a key…</span> : keyName(id)}
            </button>
          </div>
        );
      })}
      {fixed.map((x) => (
        <div key={x[0]} className="row" style={{ fontSize: fz(12), padding: '4px 0' }}>
          <span className="mut">{x[1]}</span><span className="k" style={{ margin: 0 }}>{x[0]}</span>
        </div>
      ))}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginTop: 8 }}>
        <span className="mut" style={{ fontSize: fz(12) }} role="status" aria-live="polite">{S.keyMsg}</span>
        <button className="pill" {...A('keyreset')} disabled={isDefault()} style={isDefault() ? { opacity: 0.5, cursor: 'default' } : null}>Reset to defaults</button>
      </div>
    </Card>
  );
}

function Switch() {
  return (
    <Card>
      <H title="Switch study" />
      {ranked().map((x) => (
        <button key={x.s.c} className="pill wide" {...A('start:' + x.s.c)} style={{ width: '100%', textAlign: 'left', marginBottom: 4 }}>
          <span className="dot" style={{ background: COL[x.r[0]] }} /><span className="mono">{x.s.c}</span> <span className="mut" style={{ fontSize: fz(12) }}>{x.s.site}</span>
        </button>
      ))}
      <p className="mut" style={{ fontSize: fz(12), margin: '4px 0 0' }}>Meds, history and away dates carry over.</p>
    </Card>
  );
}

function Snap() {
  const q = S.snapQ.toLowerCase();
  const L = ST.filter((s) => (s.c + ' ' + s.d + ' ' + s.site).toLowerCase().includes(q));
  return (
    <Card>
      <H title="Study snapshot" />
      <input type="search" aria-label="Search code or condition" placeholder="Search code or condition" value={S.snapQ} style={{ height: 30, fontSize: fz(12), width: '100%', boxSizing: 'border-box' }} onChange={(e) => upd(() => (S.snapQ = e.target.value))} />
      <div style={{ marginTop: 6 }}>
        {L.length ? L.map((s) => {
          const no = nextOpen(s);
          return (
            <div key={s.c} className="row" style={{ fontSize: fz(12), alignItems: 'flex-start' }}>
              <div><div className="mono">{s.c}</div><div className="mut" style={{ fontSize: fz(12) }}>{s.d}{no ? ' · next ' + fmt(no.in) : ''}</div></div>
              <span className="mut" style={{ fontSize: fz(12), textAlign: 'right' }}>
                {s.age ? 'Age ' + s.age.join('-') : 'Any age'}
                {s.bmi ? <><br />BMI {s.bmi.join('-')}</> : s.bmiMin ? <><br />BMI {s.bmiMin}+</> : null}
              </span>
            </div>
          );
        }) : <p className="mut" style={{ fontSize: fz(12) }}>No studies match.</p>}
      </div>
    </Card>
  );
}

/* 2.5: where the studies come from, loading new or updated eSource files, and the file check */
function Files() {
  const inp = useRef(null);
  const pick = async (e) => {
    const res = await loadFiles(e.target.files);
    e.target.value = '';
    upd(() => {
      S.fileMsg = res;
      if (S.study) { const now = ST.find((x) => x.file === S.study.file); if (now) S.study = now; } // keep the call on the newer version
    });
  };
  const withIssues = ST.filter((s) => s.issues.length);
  return (
    <Card>
      <H title="Study files" />
      <p style={{ fontSize: fz(12), margin: '0 0 8px' }}>
        <B>{ST.length} studies</B> from the TST eSource files{SOURCE.builtAt ? ', built into this RAYDAR on ' + SOURCE.builtAt : ''}. Questions, scripts and notes are used exactly as written in each eSource. Cohort dates come from RAYDAR cohort dates.json.
      </p>
      <input ref={inp} type="file" accept=".json,application/json" multiple onChange={pick} style={{ display: 'none' }} />
      <button className="pill wide" onClick={() => inp.current && inp.current.click()} style={{ width: '100%' }}><Ic n="ti-file-upload" /> Load eSource or Quick check files (.json)</button>
      <p className="mut" style={{ fontSize: fz(12), margin: '4px 0 0' }}>A file with the same name as a built-in study replaces it until this tab closes; a new name adds a study. Quick check rules are read from each study's questions; RAYDAR quick check.json lists the conditions and any extra rules.</p>
      {S.fileMsg ? (
        <div role="status" style={{ marginTop: 8 }}>
          {S.fileMsg.map((r, i) => <div key={i} style={{ fontSize: fz(12), color: r.ok ? 'var(--text-success)' : 'var(--text-danger)' }}><Ic n={r.ok ? 'ti-check' : 'ti-alert-triangle'} /> {r.file}: {r.msg}</div>)}
        </div>
      ) : null}
      <div style={{ fontSize: fz(12), fontWeight: 500, margin: '12px 0 2px' }}>File check {withIssues.length ? <span className="mut" style={{ fontWeight: 400 }}>· {withIssues.reduce((n, s) => n + s.issues.length, 0)} things to check across {withIssues.length} files</span> : null}</div>
      <p className="mut" style={{ fontSize: fz(12), margin: '0 0 4px' }}>Things in an eSource that stop a question showing, or leave an answer without an outcome (worth passing to TST), and the Quick check rules read from each study. Hover a rule for its question.</p>
      <div style={{ maxHeight: 340, overflowY: 'auto' }}>
        {ST.map((s) => (
          <div key={s.file} className="row" style={{ fontSize: fz(12), alignItems: 'flex-start', padding: '5px 0' }}>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div><span className="mono">{s.c}</span> <span className="mut">{s.site}{s.version ? ' · ' + s.version : ''}{s.loaded ? ' · loaded file' : ''}</span></div>
              <div className="mut" style={{ fontSize: fz(12) }}>{s.Q.length} steps{s.cohorts ? ' · ' + s.cohorts.length + ' cohorts with dates' : ''}{s.age ? ' · age ' + s.age[0] + (s.age[1] < 120 ? '-' + s.age[1] : '+') : ''}{s.bmi ? ' · BMI ' + s.bmi[0] + (s.bmi[1] < 100 ? '-' + s.bmi[1] : '+') : ''}</div>
              {s.issues.map((x, i) => <div key={i} style={{ fontSize: fz(12), color: 'var(--text-warning)', marginTop: 2 }}><Ic n="ti-alert-triangle" /> {x.q ? <B>{x.q}: </B> : null}{x.msg}</div>)}
              {(s.qc || []).map((r, i) => (
                <div key={'qc' + i} style={{ fontSize: fz(12), marginTop: 2 }} title={r.qt ? 'From the eSource: ' + r.qt + (r.a ? '\nAnswer: ' + r.a : '') : ''}>
                  <span style={{ color: r.result === 'no' ? 'var(--text-danger)' : 'var(--text-warning)' }}>Quick check: {r.why}</span>
                  <span className="mut"> · {r.auto ? 'read from "' + (r.qt.length > 70 ? r.qt.slice(0, 69) + '…' : r.qt) + '"' : 'from RAYDAR quick check.json'}</span>
                </div>
              ))}
              {(s.qcMissing || []).map((m, i) => (
                <div key={'qm' + i} style={{ fontSize: fz(12), color: 'var(--text-warning)', marginTop: 2 }}><Ic n="ti-alert-triangle" /> Needs <B>{m.name}</B>, which Quick check doesn't ask about yet. Add it to RAYDAR quick check.json.</div>
              ))}
            </div>
            {s.issues.length ? null : <Ic n="ti-check" style={{ color: 'var(--text-success)' }} label="No problems found" />}
          </div>
        ))}
      </div>
    </Card>
  );
}

/** 2.15: two sliders, body text and headings. Every piece of text follows one of them; kept on this computer. */
function TextSize() {
  const one = (k, label, id) => (
    <div className="tsz">
      <label htmlFor={id}><span>{label}</span><span className="mut">{S[k]} px</span></label>
      <input id={id} type="range" min={TEXT_LIM[k][0]} max={TEXT_LIM[k][1]} step={1} value={S[k]}
        onChange={(e) => upd(() => setText(k, e.target.value))} aria-valuetext={S[k] + ' pixels'} />
    </div>
  );
  const usual = S.fs === TEXT_DEF.fs && S.fh === TEXT_DEF.fh;
  return (
    <div className="tszbox">
      <div style={{ fontSize: fz(12), fontWeight: 600, marginBottom: 4 }}>Text size</div>
      {one('fs', 'Body text', 'tsz-body')}
      {one('fh', 'Headings', 'tsz-head')}
      {usual ? null : <button className="pill" {...A('fsreset')} style={{ marginTop: 4 }}>Back to the usual sizes</button>}
    </div>
  );
}

const TOOLS = { menu: Menu, guide: Guide, help: Help, switch: Switch, snap: Snap, files: Files, folder: FolderTool };

const WIDE = { files: 1, snap: 1, help: 1, switch: 1, folder: 1 };

/**
 * 2.15: Tools and Guide drop down from their header button and float over the page, wherever you have scrolled to
 * (the header is always on screen). Esc, a click outside, or picking a tool closes it.
 */
export function ToolsPop() {
  const box = useRef(null), last = useRef(S.tool), back = useRef(null);
  const [pos, setPos] = useState(null);
  if (S.tool) last.current = S.tool;
  const open = !!S.tool && !!TOOLS[S.tool];
  const btnFor = (t) => document.querySelector('[data-toolbtn="' + t + '"]') || document.querySelector('[data-toolbtn="menu"]');
  useLayoutEffect(() => {
    if (!open) return undefined;
    const place = () => {
      const b = btnFor(S.tool), hin = document.getElementById('hin');
      const r = b && b.getBoundingClientRect(), h = hin && hin.getBoundingClientRect();
      const top = Math.max(r ? r.bottom + 6 : 0, h ? h.bottom + 4 : 0, 8);
      setPos({ top, right: Math.max(8, window.innerWidth - (r ? r.right : window.innerWidth - 12)) });
    };
    place();
    const hin = document.getElementById('hin'), ro = hin && window.ResizeObserver ? new ResizeObserver(place) : null;
    if (ro) ro.observe(hin);
    window.addEventListener('resize', place); window.addEventListener('scroll', place, { passive: true });
    return () => { if (ro) ro.disconnect(); window.removeEventListener('resize', place); window.removeEventListener('scroll', place); };
  }, [open, S.tool]);
  useEffect(() => {
    if (!open) return undefined;
    back.current = back.current || document.activeElement;
    const down = (e) => {
      const t = e.target;
      if (box.current && box.current.contains(t)) return;
      if (t && t.closest && t.closest('[data-toolbtn]')) return; // its own button toggles it
      act('close');
    };
    const key = (e) => {
      if (e.key !== 'Escape') return;
      e.preventDefault(); e.stopPropagation(); act('close');
      const b = btnFor(last.current); if (b && b.focus) b.focus();
    };
    document.addEventListener('pointerdown', down, true); document.addEventListener('keydown', key, true);
    return () => { document.removeEventListener('pointerdown', down, true); document.removeEventListener('keydown', key, true); };
  }, [open]);
  useEffect(() => { if (!open) back.current = null; }, [open]);
  const T = TOOLS[last.current];
  return (
    <AnimatePresence>
      {open && T ? (
        <motion.div key="toolpop" ref={box} className={'toolpop' + (WIDE[last.current] ? ' wide' : '')} role="dialog"
          aria-label={last.current === 'guide' ? 'Guide' : 'Tools'}
          style={pos ? { top: pos.top, right: pos.right, maxHeight: 'calc(100vh - ' + Math.round(pos.top + 12) + 'px)' } : { visibility: 'hidden' }}
          initial={{ opacity: 0, y: -6, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -4, scale: 0.98, transition: tr(DUR.popOut, 'out') }}
          transition={tr(DUR.popIn, 'out')}>
          <T />
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
