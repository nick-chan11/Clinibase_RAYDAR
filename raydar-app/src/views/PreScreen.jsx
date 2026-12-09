import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  S, upd, quiet, curQ, srcQ, selC, selTypes, avl, cStat, cKey, rk, fmt, fmtR, age, bmi, sugQ, ocls, oc,
  needsReview, frontier, short, primaryIdx, ansSlot, preqDone, subscribe, getVersion, noteShows, ranked, cn, isHiddenQ,
} from '../engine/store.js';
import { VisitTimeline } from './Timeline.jsx';
import { keyName } from '../engine/keys.js';
import { NextStep } from './NextStep.jsx';
import { A, Ic, B, Emph, Hl, FuHint, PanelHead, Resizable, HtmlBlocks } from './ui.jsx';
import { MedLog } from './MedLog.jsx';
import { QuestionTravel } from './Travel.jsx';
import { Err, Expander, Piece, QSlide, useDirection } from '../motion/components.jsx';
import { DUR, tr } from '../motion/tokens.js';
import { fz } from './fz.js';

/** Keep showing the last real value while something closes. */
function useLatest(v) {
  const r = useRef(v);
  if (v) r.current = v;
  return v || r.current;
}

/* ---------------- Before questions: dates and study information ---------------- */
const Say = () => <div style={{ fontSize: fz(12), fontWeight: 500, color: 'var(--text-accent)' }}><Ic n="ti-microphone" /> Say</div>;
const voice = { fontFamily: 'var(--font-voice)', fontSize: fz(15), lineHeight: 1.55, margin: '0 0 8px' };
const h3 = { fontSize: fz(14), fontWeight: 500, margin: '8px 0 2px' };

export function InfoBlock({ s }) {
  const T = selTypes(s), all = s.types ? Object.keys(s.types) : [], show = T.length ? T : all;
  const td = { verticalAlign: 'top', padding: '1px 0' };
  return (
    <>
      {/* 2.5: the eSource's Study Notes pages, as TST wrote them */}
      {(s.notes || []).map((n) => (
        <div key={n.page} style={{ marginBottom: 8 }}>
          {s.notes.length > 1 ? <h3 style={{ fontSize: fz(14), fontWeight: 500, margin: '8px 0 4px' }}>{n.page}</h3> : null}
          <HtmlBlocks blocks={n.blocks} />
        </div>
      ))}
      {!(s.notes || []).length ? <p className="mut" style={{ fontSize: fz(12), fontStyle: 'italic' }}>This eSource has no Study Notes page.</p> : null}
      {show.length ? (
        <>
          <h3 style={{ fontSize: fz(14), fontWeight: 500, margin: '10px 0 4px' }}>{T.length ? 'Selected cohort details' : 'Cohort details'}</h3>
          {show.map((k) => {
            const t = s.types[k];
            return (
              <div className="soft" key={k} style={{ marginBottom: 6 }}>
                <div style={{ fontWeight: 500, fontSize: fz(13), marginBottom: 2 }}>{t.l}</div>
                <table style={{ fontSize: fz(12), width: '100%', borderCollapse: 'collapse' }}>
                  <tbody>
                    <tr><td className="mut" style={{ ...td, width: 92 }}>In clinic</td><td><Emph t={t.stay} /></td></tr>
                    <tr><td className="mut" style={td}>Follow-up</td><td><Emph t={t.fu} /></td></tr>
                    <tr><td className="mut" style={td}>Reimbursement</td><td><B>{t.pay}</B> if dosed{t.alt ? ', ' + t.alt + ' if an alternate' : ''}</td></tr>
                    {t.note ? <tr><td className="mut" style={td}>Note</td><td style={{ color: 'var(--text-warning)', fontStyle: 'italic' }}>{t.note}</td></tr> : null}
                  </tbody>
                </table>
              </div>
            );
          })}
        </>
      ) : null}
    </>
  );
}

function CohortCompare({ s }) {
  const cs = s.cohorts.filter((c) => cStat(c) === 'open' || avl(s.c)[c.id]);
  const F = [
    ['Type', (c) => s.types[c.t].l],
    ['Nights', (c) => (s.types[c.t].nights ? String(s.types[c.t].nights) : 'Day visit')],
    ['Follow-up', (c) => (!c.v.length ? 'Not dated' : c.v.length === 1 ? fmt(c.v[0].d) + (c.v[0].w ? ' ±' + c.v[0].w : '') : c.v.length + ' visits to ' + fmt(c.v[c.v.length - 1].d))],
    ['Pays', (c) => s.types[c.t].pay],
    ['Note', (c) => (s.types[c.t].note ? 'Yes' : '-')],
  ];
  const dif = F.map((f) => new Set(cs.map(f[1])).size > 1);
  const line = { fontSize: fz(12), display: 'flex', justifyContent: 'space-between', gap: 4 };
  return (
    <>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(130px,1fr))', gap: 8 }}>
        {cs.map((c) => {
          const on = avl(s.c)[c.id], k = cKey(c), K = rk(k);
          return (
            <div key={c.id} style={{ border: on ? '2px solid var(--border-accent)' : '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '8px 10px', background: 'var(--surface-2)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 4, alignItems: 'baseline' }}>
                <span style={{ fontWeight: 500, fontSize: fz(12) }}>{c.n}</span>
                {S.away.length ? <span className={'pill bdg ' + K[1]}>{K[0]}</span> : null}
              </div>
              <div style={line}><span className="mut">In clinic</span><button className="lnk dif" style={{ fontSize: fz(12) }} {...A('jump:' + s.c + ':' + c.id)}>{fmtR(c.in, c.out)}</button></div>
              {F.map((f, i) => (
                <div key={f[0]} style={line}><span className="mut">{f[0]}</span><span className={dif[i] ? 'dif' : ''} style={{ textAlign: 'right' }}>{f[1](c)}</span></div>
              ))}
              {k === 'clash' ? <div style={{ fontSize: fz(12), color: 'var(--text-danger)' }}>Clashes with away dates</div> : k === 'caution' ? <div style={{ fontSize: fz(12), color: 'var(--text-warning)' }}>Follow-up window partly overlaps away dates</div> : null}
              <button className={'pill wide ' + (on ? 'tag' : '')} {...A('avail:' + s.c + ':' + c.id)} aria-pressed={!!on} style={{ width: '100%', marginTop: 6, cursor: 'pointer' }}>
                {on ? <><Ic n="ti-check" /> Selected</> : 'Select'}
              </button>
            </div>
          );
        })}
      </div>
      <p className="mut" style={{ fontSize: fz(12), margin: '6px 0 0' }}>Values in blue differ between cohorts. Click a date to see it on the timeline. Dates were read from the study notes{s.cohorts.some((c) => c.closed) ? '; filled cohorts are hidden' : ''}.</p>
    </>
  );
}

function PreQ({ s }) {
  const has = !!s.cohorts, dOk = !has || S.datesOk[s.c], iOk = S.read[s.c], sc = selC(s);
  const tab = (k, l, done) => (
    <button className="pill wide" role="tab" aria-selected={S.sub === k} {...A('sub:' + k)}
      style={{ flex: 1, border: 0, borderBottom: '2px solid ' + (S.sub === k ? 'var(--border-accent)' : 'var(--border)'), borderRadius: 0, color: S.sub === k ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
      {done ? <><Ic n="ti-check" style={{ color: 'var(--text-success)' }} /> </> : null}{l}
    </button>
  );
  return (
    <div className="card">
      {S.tm ? (
        <Piece className="tmstrip">
          <span><b>Test mode:</b> the dates and study information are here to read. Nothing to tick off: go to the questions whenever you like, and come back here from the questions.</span>
          <button className="pill pri" {...A('startq')}>Go to questions <Ic n="ti-arrow-right" /></button>
        </Piece>
      ) : null}
      <Piece as="p" className="lab">{s.c} · {s.d} · do these in either order</Piece>
      <Piece style={{ display: 'flex', gap: 4 }} role="tablist">{tab('dates', s.sched ? 'Visit timeline' : 'Cohorts and dates', dOk)}{tab('info', 'Study information', iOk)}</Piece>
      <Piece>
        {S.sub === 'dates' ? (
          s.sched ? (
            <>
              <VisitTimeline s={s} />
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 10 }}>
                <button className={'pill ' + (dOk ? 'ok' : 'pri')} {...A('dok')}>{dOk ? 'Timeline checked' : 'Timeline checked with participant'}</button>
              </div>
              <Err msg={S.err.d} />
            </>
          ) : has ? (
            <>
              <p className="mut" style={{ fontSize: fz(12), margin: '8px 0' }}>Read the dates to them and select each cohort they can make.</p>
              <CohortCompare s={s} />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, gap: 8, flexWrap: 'wrap' }}>
                <button className="pill ib" {...A('plan')} style={{ color: 'var(--text-accent)', paddingLeft: 0 }}><Ic n="ti-calendar-stats" /> Compare with other studies</button>
                <button className={'pill ' + (dOk ? 'ok' : 'pri')} {...A('dok')}>{dOk ? 'Dates confirmed' : 'Dates confirmed with participant'}</button>
              </div>
              <Err msg={S.err.d} />
            </>
          ) : <p className="mut" style={{ fontSize: fz(12), margin: '8px 0' }}>This study's notes don't give fixed cohort dates. Check availability as the study notes describe (Study information tab).</p>
        ) : (
          <>
            <InfoBlock s={s} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
              <button className={'pill ' + (iOk ? 'ok' : 'pri')} {...A('read')}>{iOk ? 'Read to participant' : "I've read it to them"}</button>
            </div>
          </>
        )}
      </Piece>
      <Piece style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, borderTop: '1px solid var(--border)', paddingTop: 10 }}>
        <span className="mut" style={{ fontSize: fz(12) }}>{sc.length ? 'Selected: ' + sc.map((c) => c.n).join(', ') : has ? 'No cohorts selected' : ''}</span>
        {preqDone() ? null : <button className="pill" {...A('startq')}>Start questions</button>}
      </Piece>
      <NextStep style={{ marginTop: 10 }} />
      <Err msg={S.err.s} />
    </div>
  );
}

/* ---------------- Question blocks ---------------- */
export function SayBlock({ z, big }) {
  return z.ro ? (
    <>
      {big ? null : <div style={{ fontSize: fz(12), fontWeight: 500, color: 'var(--text-secondary)', margin: '6px 0 2px' }}><Ic n="ti-eye-off" /> Recruiter check, don't read out</div>}
      <p style={{ fontSize: fz(big ? 15 : 13), fontWeight: 500, margin: 0, lineHeight: 1.45 }}><Emph t={z.t} /></p>
    </>
  ) : (
    <div className={'say' + (big ? ' plain' : '')} style={big ? null : { marginTop: 6 }}>
      {big ? null : <div className="say-l"><Ic n="ti-microphone" /> Say</div>}
      <p className={'say-t' + (big ? ' big' : '')} style={big ? null : { fontSize: fz(16), fontWeight: 400, lineHeight: 1.5 }}><Emph t={z.t} nums /></p>
    </div>
  );
}

export function NoteBlock({ r, small }) {
  return (
    <div style={{ marginTop: 8, padding: '6px 10px', borderLeft: '3px solid var(--border-warning)', background: 'var(--surface-1)', borderRadius: 0 }}>
      <div style={{ fontSize: fz(12), fontWeight: 500, color: 'var(--text-warning)' }}>Recruiter only</div>
      <div style={{ fontSize: fz(small ? 12 : 13), fontStyle: 'italic', lineHeight: 1.55, whiteSpace: 'pre-line' }}><Emph t={r} /></div>
    </div>
  );
}

function PeekCard({ L, id }) {
  const z = L.find((x) => x.id === id);
  if (!z) return null;
  const n = L.indexOf(z) + 1;
  return (
    <div style={{ border: '1.5px dashed var(--border-accent)', borderRadius: 'var(--radius)', margin: '8px 0', padding: '10px 12px', background: 'var(--surface-1)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
        <span style={{ fontSize: fz(12) }}>
          <span style={{ color: 'var(--text-accent)', fontWeight: 500 }}><Ic n="ti-eye" /> Preview</span> · <B>Q{n}</B> · {z.sec} · <i>{S.out[z.id] ? 'answered ' + S.ans[z.id] : 'not asked yet'}</i>
        </span>
        <button className="pill ib" {...A('peek:')} aria-label="Close preview"><Ic n="ti-x" /></button>
      </div>
      {z.kind === 'note' ? <HtmlBlocks blocks={z.html} style={{ marginTop: 6 }} /> : <SayBlock z={z} />}
      {z.r ? <NoteBlock r={z.r} small /> : null}
      {z.crit ? <div style={{ fontSize: fz(12), marginTop: 6 }}><span className="mut">Exclusion criteria:</span> {z.crit.join(' · ')}</div> : null}
      <div style={{ fontSize: fz(12), marginTop: 6, display: 'flex', gap: 4, flexWrap: 'wrap', alignItems: 'center' }}>
        <span className="mut">Answers:</span> {z.a.map((b) => <span key={b[0]} className={'pill bdg ' + ocls(b[1])}>{b[0]}</span>)}
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6, marginTop: 8 }}>
        <button className="pill" {...A('peek:')}>Close</button>
        <button className="pill pri" {...A('goq:' + z.id)}>Go to Q{n}</button>
      </div>
    </div>
  );
}

function UpNext({ L, i }) {
  const nx = L.slice(i + 1).filter((z) => !S.out[z.id]).slice(0, 3);
  if (!nx.length) return null;
  return (
    <div style={{ marginTop: 10, borderTop: '1px solid var(--border)', paddingTop: 4 }}>
      <PanelHead id="upnext" title="Up next" right={S.col.upnext ? null : <span className="mut" style={{ fontSize: fz(12) }}>click to preview</span>} />
      <Expander open={!S.col.upnext}>
        {nx.map((z) => (
          <div key={z.id} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '2px 0 2px 22px' }}>
            <span className="mono" style={{ fontSize: fz(12), color: 'var(--text-secondary)', width: 30 }}>Q{L.indexOf(z) + 1}</span>
            <button className="lnk" {...A('peek:' + z.id)} style={{ textDecoration: 'none', color: 'var(--text-primary)', flex: 1, minWidth: 0, textAlign: 'left', fontSize: fz(12), whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              <B>{z.s}</B> <span className="mut">· {short(z.t, 60)}</span>
            </button>
          </div>
        ))}
      </Expander>
    </div>
  );
}

/** 2.6: date of birth, height and weight carried over from Quick check, in boxes the recruiter can correct on the spot.
    A change updates Quick check, the header and the study ranking at once. */
function Reconfirm({ q }) {
  const a = age(), b = bmi(), r = q.range, isAge = q.auto === 'age', v = isAge ? a : b;
  const inR = v != null && (!r || (v >= r[0] && v <= r[1]));
  const rTxt = r ? r[0] + (r[1] >= (isAge ? 120 : 100) ? ' or over' : ' to ' + r[1]) : '';
  const box = { height: 34, fontSize: fz(14), borderRadius: 8 };
  const ftIn = S.ftin, htIn = parseFloat(S.ht) > 0 ? parseFloat(S.ht) / 2.54 : null;
  const setFtIn = (ft, inch) => upd(() => { const t = (parseFloat(ft) || 0) * 12 + (parseFloat(inch) || 0); S.ht = t ? String(Math.round(t * 2.54)) : ''; });
  return (
    <div className="soft" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ fontSize: fz(12), fontWeight: 600, color: 'var(--text-accent)' }}><Ic n="ti-arrow-back-up" /> Carried over from Quick check. Read it back to them and change it if it's wrong.</div>
      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap' }}>
        {isAge ? (
          <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: fz(12), fontWeight: 600 }}>Date of birth
            <input type="date" value={S.dob} style={box} onChange={(e) => upd(() => (S.dob = e.target.value))} />
          </label>
        ) : (
          <>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: fz(12), fontWeight: 600 }}>Weight (kg)
              <input type="number" inputMode="decimal" value={S.wt} style={{ ...box, width: 96 }} onChange={(e) => upd(() => (S.wt = e.target.value))} />
            </label>
            {ftIn ? (
              <span style={{ display: 'flex', gap: 6 }}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: fz(12), fontWeight: 600 }}>Height (ft)
                  <input type="number" defaultValue={htIn != null ? Math.floor(htIn / 12) : ''} style={{ ...box, width: 70 }} onChange={(e) => setFtIn(e.target.value, e.target.parentNode.nextSibling.querySelector('input').value)} />
                </label>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: fz(12), fontWeight: 600 }}>(in)
                  <input type="number" defaultValue={htIn != null ? Math.round(htIn % 12) : ''} style={{ ...box, width: 70 }} onChange={(e) => setFtIn(e.target.parentNode.previousSibling.querySelector('input').value, e.target.value)} />
                </label>
              </span>
            ) : (
              <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: fz(12), fontWeight: 600 }}>Height (cm)
                <input type="number" inputMode="decimal" value={S.ht} style={{ ...box, width: 96 }} onChange={(e) => upd(() => (S.ht = e.target.value))} />
              </label>
            )}
            <button className="pill" onClick={() => upd(() => (S.ftin = !S.ftin))} style={{ height: 34 }}>{ftIn ? 'Use cm' : 'Use ft / in'}</button>
          </>
        )}
        <div style={{ fontSize: fz(14), paddingBottom: 6 }}>
          {isAge ? 'Age' : 'BMI'} <B>{v != null ? v : '–'}</B>
          {v != null && r ? <> · <span style={{ color: inR ? 'var(--text-success)' : 'var(--text-danger)', fontWeight: 600 }}>{inR ? 'within' : 'outside'} {rTxt}</span></> : null}
        </div>
      </div>
    </div>
  );
}

function Extra({ q, s }) {
  const sc = selC(s);
  if (q.dates)
    return (
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
        {sc.length ? sc.map((c) => {
          const k = cKey(c);
          return (
            <span key={c.id} className={'pill ' + (k === 'clash' ? 'bad' : k === 'caution' ? 'warn' : '')} style={{ cursor: 'default' }}>
              <B>{c.n}</B> · <button className="lnk" style={{ color: 'inherit' }} {...A('jump:' + s.c + ':' + c.id)}>{fmtR(c.in, c.out)}</button>, follow-up {c.v.map((v) => fmt(v.d)).join(', ')}
            </span>
          );
        }) : <span style={{ fontSize: fz(12), color: 'var(--text-warning)' }}>No cohorts selected. Tick the ones they can make above.</span>}
      </div>
    );
  if (q.hol) {
    const r = sc.map(cKey);
    return (
      <div style={{ marginTop: 8, fontSize: fz(12) }}>
        {S.away.length ? (
          <>
            {S.away.map((a) => (
              <span key={a[0] + a[1]} className="pill bad bdg" style={{ marginRight: 4 }}>Away <button className="lnk" style={{ color: 'inherit' }} {...A('jumpd:' + a[0])}>{fmtR(a[0], a[1])}</button></span>
            ))}
            {r.includes('clash') ? <B style={{ color: 'var(--text-danger)' }}> Clashes with a selected cohort</B>
              : r.includes('caution') ? <B style={{ color: 'var(--text-warning)' }}> Partly overlaps a follow-up window</B>
                : <span style={{ color: 'var(--text-success)' }}> No clash with selected cohorts</span>}
          </>
        ) : <><span className="mut">No away dates noted in Quick check.</span> <button className="pill" {...A('plan')}><Ic n="ti-calendar-plus" /> Add away dates</button></>}
        {/* 2.14: the study's visit dates, to check a trip against them */}
        <button className="pill" style={{ marginLeft: 6 }} {...A('qoff')} title="This study's dates and visit timeline"><Ic n="ti-calendar-event" /> Visit calculator</button>
      </div>
    );
  }
  if (q.auto === 'age' || q.auto === 'bmi') return <Reconfirm q={q} />;
  if (q.auto) {
    const v = S.sex ? (S.sex === 'f' ? 'Female' : 'Male') : 'not answered';
    return <div className="soft" style={{ marginTop: 8, fontSize: fz(12) }}><Ic n="ti-arrow-back-up" /> <span className="mut">From Quick Check:</span> <B>{v}</B>. <i>Confirm with them.</i></div>;
  }
  if (q.alc)
    return (
      <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 8 }}>
        <input type="number" inputMode="numeric" aria-label="Drinks a week" value={S.alc} placeholder="Drinks a week" style={{ width: 130 }} onChange={(e) => upd(() => (S.alc = e.target.value))} />
        <span className="mut" style={{ fontSize: fz(12) }}>Limit <B>{S.sex === 'm' ? 21 : 14}</B> a week</span>
      </div>
    );
  return null;
}

/** A key badge for answer j of question q, or nothing past the fourth answer. */
function AnsKey({ q, j }) {
  const slot = ansSlot(q, j);
  if (slot < 0 || slot > 3) return null;
  return <span className={'k' + (slot === 0 ? ' k1' : '')}>{keyName('ans' + (slot + 1))}</span>;
}

/** The recruiter's own note for a question (goes into the PDF). */
function QNote({ q, label }) {
  return (
    <label className="qnote">{label}
      <textarea data-f="note" placeholder="Anything the coordinator should know. No names, phone numbers or emails." value={S.note[q.id] || ''} onChange={(e) => upd(() => (S.note[q.id] = e.target.value))} />
    </label>
  );
}

function OneMode({ L, i, q }) {
  useSyncExternalStore(subscribe, getVersion); // keeps the leaving copy current while it slides out
  const s = S.study, o = S.out[q.id], w = S.why[q.id] || [], P = primaryIdx(q);
  const critOpen = !!(S.critOpen || w.length);
  // 2.16 (B1): the question and answers on the left, the recruiter-only information beside them
  const notes = (q.before || []).some(noteShows) || (q.after || []).some(noteShows);
  // 2.16 (L3): when the eSource's notes would make the amber column taller than the question side, they move under
  // the answers into a full-width band with columns. Measured once per question and text size, before it's drawn.
  const mainRef = useRef(null), sideRef = useRef(null);
  const fit = q.id + '|' + S.fs + '|' + S.fh;
  const [long, setLong] = useState({});
  const isLong = notes && long[fit] === true;
  useLayoutEffect(() => {
    if (!notes || long[fit] != null || !mainRef.current || !sideRef.current) return;
    if (innerWidth <= 1000) return; // one column: the notes already sit under the question
    const tall = sideRef.current.offsetHeight > mainRef.current.offsetHeight + 24; // read now, not later in an updater
    setLong((m) => (m[fit] != null ? m : { ...m, [fit]: tall }));
  });
  const info = !!(q.r || (notes && !isLong));
  return (
    <>
      {/* 2.16: what to do with it (Say, a note, a recruiter check) and the question number on one line above the question */}
      <div className="qline">
        <span className={'say-l' + (q.kind === 'note' || q.ro ? ' alt' : '')}>{q.kind === 'note' ? <><Ic n="ti-info-circle" /> Note from the eSource</> : q.ro ? <><Ic n="ti-eye-off" /> Recruiter check, don't read out</> : <><Ic n="ti-microphone" /> Say</>}</span>
        <span style={{ fontSize: fz(12), color: 'var(--text-secondary)', flex: 1 }}>
          · <B style={{ color: 'var(--text-primary)' }}>Question {i + 1}</B> of {L.length}
          {q.only ? <> · <i style={{ color: 'var(--text-accent)' }}>cohort-specific</i></> : null}
          {S.tm && isHiddenQ(q.id) ? <> · <span className="pill bdg tmhid" title="Test mode shows it; in a real call earlier answers hide it">Hidden in a real call</span></> : null}
          {q.when && L.some((z) => z.id === q.when.id) ? <> · <span className="pill bdg tag"><Ic n="ti-corner-down-right" /> Follow-up to Q{L.findIndex((z) => z.id === q.when.id) + 1}{S.ans[q.when.id] ? ' (' + short(S.ans[q.when.id], 30) + ')' : ''}</span></> : null}
        </span>
        {o ? (
          <span style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}>
            <span className={'pill bdg ' + ocls(o)}>Answered: {short(S.ans[q.id], 40)}</span>
            <button className="pill ib clr" {...A('clr:' + q.id)} title="Clear this answer"><Ic n="ti-eraser" /> Clear answer</button>
          </span>
        ) : S.park[q.id] ? <span className="pill bdg warn"><Ic n="ti-bookmark" /> Parked</span> : null}
      </div>
      {/* 2.16 (B1): what you say and what they answer on the left, answers side by side, your note under the
          buttons; what only the recruiter sees (the eSource's recruiter notes, travel) in the amber column on the
          right. Without a recruiter note the left column takes the full width. Long notes: the band below (L3). */}
      <div className={'qb' + (info ? ' has-info' : '')}>
        <div className="qb-main" ref={mainRef}>
          {q.kind === 'note' ? <HtmlBlocks blocks={q.html} /> : <SayBlock z={q} big />}
          <Extra q={q} s={s} />
          {q.carry ? <MedLog c={q.carry} /> : null}
          {q.crit ? (
            <>
              <button className="lnk" {...A('critopen')} aria-expanded={critOpen} style={{ fontSize: fz(12), alignSelf: 'flex-start' }}>
                {critOpen ? 'Hide' : 'Show'} exclusion reasons ({q.crit.length}){w.length ? ' · ' + w.length + ' ticked' : ''}
              </button>
              <Expander open={critOpen}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {q.crit.map((c, j) => (
                    <button key={c} className={'pill ' + (w.includes(c) ? 'bad' : '')} aria-pressed={w.includes(c)} {...A('crit:' + j)}>{w.includes(c) ? <><Ic n="ti-check" /> </> : null}{c}</button>
                  ))}
                </div>
              </Expander>
            </>
          ) : null}
          {S.tips ? <div style={{ fontSize: fz(12) }} className="mut"><i>{q.kind === 'multi' ? <>Tick what applies (keys {keyName('ans1')} to {keyName('ans4')}), then press <b style={{ fontWeight: 500 }}>{keyName('cont')}</b> to record.</> : q.kind === 'text' ? <>Type their answer and press <b style={{ fontWeight: 500 }}>Enter</b>.</> : q.kind === 'note' ? <>Read the note, then press <b style={{ fontWeight: 500 }}>{keyName('ans1')}</b>.</> : <>Tap an answer or press its key. <b style={{ fontWeight: 500 }}>{keyName('ans1')}</b> picks the {P.why === 'suggested' ? 'suggested answer' : 'answer that moves on'}.</>}</i></div> : null}
          {q.kind === 'multi' ? <MultiPick q={q} /> : q.kind === 'text' ? <TextAns q={q} focus /> : (
          <div className="ansrow side" style={{ gridTemplateColumns: 'repeat(' + (q.a.length <= 3 ? q.a.length : 2) + ', minmax(0, 1fr))' }}>
            {q.a.map((b, j) => {
              const isS = P.why === 'suggested' && P.i === j;
              const picked = o && S.ans[q.id] === b[0];
              return (
                <button key={j} {...A('ans:' + j)} className={'ans ' + (picked ? ocls(b[1]) : '')} aria-pressed={!!picked} data-o={b[1]}
                  aria-keyshortcuts={ansSlot(q, j) < 4 ? keyName('ans' + (ansSlot(q, j) + 1)) : undefined}
                  style={isS ? { outline: '2px solid var(--border-' + (b[1] === 'x' ? 'danger' : b[1] === 'd' ? 'warning' : 'success') + ')', outlineOffset: 1 } : null}>
                  {S.tips ? <AnsKey q={q} j={j} /> : null}
                  <span className="ans-t">{picked ? <><Ic n="ti-check pop" /> </> : null}{b[0]}{isS ? <span className="ans-s mut">suggested</span> : null}</span>
                </button>
              );
            })}
          </div>
          )}
          <Err msg={S.err.t} />
          <FuHint q={q} />
          <div className="qnav">
            <button className="navbtn" {...A('prev')} style={i ? null : { visibility: 'hidden' }}><Ic n="ti-chevron-left" /> Back <span className="k">{keyName('prev')}</span></button>
            {o ? null : <button className="navbtn quiet" {...A('park')}><Ic n="ti-bookmark" /> Park for later <span className="k">{keyName('park')}</span></button>}
            <button className="navbtn" {...A('next')} style={i < L.length - 1 ? null : { visibility: 'hidden' }}>Skip to next <span className="k">{keyName('next')}</span> <Ic n="ti-chevron-right" /></button>
          </div>
          <QNote q={q} label="Your note for this question" />
        </div>
        {info ? (
          <aside className="qb-side" aria-label="For you only" ref={sideRef}>
            <div className="qinfo-h">For you only · from the eSource</div>
            {q.r ? <div className="qb-r"><Emph t={q.r} /></div> : null}
            {isLong ? <div className="qb-ptr">The rest of the eSource's notes for this question are under the answers <Ic n="ti-arrow-down" /></div> : <>
              {q.before ? <HtmlBlocks blocks={q.before} /> : null}
              {q.after ? <HtmlBlocks blocks={q.after} style={{ marginTop: q.before ? 6 : 0 }} /> : null}
            </>}
            <QuestionTravel q={q} s={s} />
          </aside>
        ) : null}
      </div>
      {isLong ? (
        <section className="qb-band" aria-label="For you only, from the eSource">
          <div className="qinfo-h">For you only · from the eSource</div>
          {q.r ? null : <QuestionTravel q={q} s={s} />}
          <div className="qb-cols">
            {q.before ? <HtmlBlocks blocks={q.before} /> : null}
            {q.after ? <HtmlBlocks blocks={q.after} /> : null}
          </div>
        </section>
      ) : null}
      {S.focusMode ? null : <UpNext L={L} i={i} />}
    </>
  );
}

/** 2.5: a multi-select question. Tick what applies, then record (Enter). Keys 1 to 4 tick the first four. */
function MultiPick({ q, small }) {
  const p = S.pick[q.id] || (Array.isArray(S.val[q.id]) ? S.val[q.id].map((v) => q.a.findIndex((b) => b[2] === v)).filter((j) => j >= 0) : []);
  const cur = curQ().q === q;
  return (
    <>
      <div className={small ? 'ansrow sm' : 'ansrow'}>
        {q.a.map((b, j) => {
          const on = p.includes(j);
          return (
            <button key={j} className={(small ? 'pill ' : 'ans multi ') + (on ? ocls(b[1]) : '')} aria-pressed={on} {...A('pick:' + q.id + ':' + j)} style={small ? { fontSize: fz(12), textAlign: 'left' } : null}>
              <Ic n={on ? 'ti-square-check' : 'ti-square'} /> {b[0]}{S.tips && cur && j < 4 ? <span className="k">{keyName('ans' + (j + 1))}</span> : null}
            </button>
          );
        })}
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 6 }}>
        <button className={'pill ' + (S.out[q.id] ? '' : 'pri')} {...A('ansm:' + q.id)}>
          {p.length ? 'Record ' + p.length + ' ticked' : 'None of these apply'}{cur ? <> <span className="k">{keyName('cont')}</span></> : null}
        </button>
      </div>
    </>
  );
}

/** 2.5: a typed answer (weight, a score, a list). Enter records it in a one-line box. */
function TextAns({ q, small, focus }) {
  const v = S.txt[q.id] != null ? S.txt[q.id] : S.out[q.id] ? S.ans[q.id] : '';
  const set = (e) => upd(() => (S.txt[q.id] = e.target.value));
  return (
    <>
    <div style={{ display: 'flex', gap: 6, alignItems: 'flex-start', marginTop: small ? 6 : 0 }}>
      {q.long
        ? <textarea data-f="qt" data-q={q.id} aria-label={q.s} value={v} onChange={set} placeholder="Type their answer" autoFocus={!!focus} style={{ flex: 1, minHeight: 56, fontSize: fz(13), boxSizing: 'border-box' }} />
        : <input type="text" data-f="qt" data-q={q.id} aria-label={q.s} value={v} onChange={set} placeholder="Type their answer" autoFocus={!!focus} style={{ flex: 1, height: 34, fontSize: fz(13) }} />}
      <button className={'pill ' + (S.out[q.id] ? '' : 'pri')} {...A('anst:' + q.id)}>{S.out[q.id] ? 'Update' : 'Record'} <span className="k">Enter</span></button>
    </div>
    {q.long && S.tips ? <div className="mut" style={{ fontSize: fz(12), marginTop: 2 }}>Shift+Enter for a new line</div> : null}
    </>
  );
}

/** 2.11: a strip above the question when the questions move into a new section (option F1). Shows for a few
    seconds, then folds away; stays while the mouse is over it. Not at the start, and not on switching study. */
function SectionNote({ L, q }) {
  const last = useRef({ sec: q.sec, study: S.study && S.study.c });
  const [note, setNote] = useState(null), [open, setOpen] = useState(false);
  const timer = useRef(null), hover = useRef(false);
  const later = (ms) => { clearTimeout(timer.current); timer.current = setTimeout(() => { if (!hover.current) setOpen(false); }, ms); };
  useEffect(() => {
    const study = S.study && S.study.c, was = last.current;
    if (q.sec && was.study === study && was.sec !== q.sec) {
      const secs = [...new Set(L.map((z) => z.sec))];
      setNote({ sec: q.sec, k: secs.indexOf(q.sec) + 1, of: secs.length, n: L.filter((z) => z.sec === q.sec).length });
      setOpen(true); later(5000);
    }
    last.current = { sec: q.sec, study };
  }, [q.sec, S.study && S.study.c]);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <Expander open={open && !!note}>
      {note ? (
        <div className="secnote" role="status" onMouseEnter={() => { hover.current = true; clearTimeout(timer.current); }} onMouseLeave={() => { hover.current = false; later(2000); }}>
          <Ic n="ti-layout-list" /><span>New section: <B>{note.sec}</B></span>
          <span className="secnote-n">Section {note.k} of {note.of} · {note.n} question{note.n === 1 ? '' : 's'}</span>
        </div>
      ) : null}
    </Expander>
  );
}

/** One-at-a-time view: the answered question slides out as the next slides in. */
function OneSlide({ L, i, q }) {
  const dir = useDirection(i);
  return <><SectionNote L={L} q={q} /><QSlide k={q.id} dir={dir}><OneMode L={L} i={i} q={q} /></QSlide></>;
}

/** The questions in one section. Subscribes to the store so a leaving section still shows its last answer. */
function SectionRows({ sec }) {
  useSyncExternalStore(subscribe, getVersion);
  const { L, q } = curQ(), Z = L.filter((z) => z.sec === sec), s = S.study;
  return (
    <>
      {Z.map((z) => {
        const n = L.indexOf(z) + 1, cur = z.id === q.id, o = S.out[z.id], noteOpen = !!(cur || S.showNote[z.id]);
        const full = z.carry || z.dates || z.hol || z.alc || z.auto;
        return (
          <div key={z.id} id={'qr-' + z.id} className={'qrow' + (cur ? ' qcur' : '')}
            style={{ padding: '8px 8px 8px 10px', borderTop: '1px solid var(--border)', scrollMarginTop: 120, ...(z.when ? { marginLeft: 22, borderLeft: '2px solid var(--border-accent)' } : null) }}>
            {/* 2.4: the "ask next" highlight glides from row to row */}
            {cur ? <motion.div layoutId={'qcur-' + sec} className="qcur-bg" aria-hidden="true" transition={{ layout: tr(DUR.move, 'io') }} /> : null}
            <div style={{ display: 'flex', gap: 8, position: 'relative' }}>
              <span className="mono" style={{ fontSize: fz(12), color: 'var(--text-secondary)', paddingTop: 3, width: 28, flexShrink: 0 }}>Q{n}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                {cur && !o ? <div className="asknext"><Ic n="ti-arrow-big-right-filled" /> Ask next</div> : null}
                {z.before ? <HtmlBlocks blocks={z.before} style={{ marginBottom: 4 }} /> : null}
                {z.kind === 'note' ? <HtmlBlocks blocks={z.html} /> : z.ro ? <div style={{ fontSize: fz(13), fontWeight: 500 }}><Emph t={z.t} /></div> : <p className="say-t" style={{ fontSize: fz(16), fontWeight: 700, lineHeight: 1.45, margin: 0 }}><Emph t={z.t} nums /></p>}
                {z.r ? (
                  <>
                    {noteOpen ? null : <button className="lnk" {...A('shownote:' + z.id)} style={{ fontSize: fz(12) }}>Recruiter note</button>}
                    <Expander open={noteOpen}><NoteBlock r={z.r} small /></Expander>
                  </>
                ) : null}
                {/* 2.4: what used to sit behind "Open full question" is shown here */}
                {full ? (
                  <div className="qfull">
                    {z.dates || z.hol || z.alc || z.auto ? <Extra q={z} s={s} /> : null}
                    {z.carry ? <MedLog c={z.carry} /> : null}
                  </div>
                ) : null}
                {z.kind === 'multi' ? <MultiPick q={z} small /> : z.kind === 'text' ? <TextAns q={z} small /> : null}
                {z.kind === 'text' && cur ? <Err msg={S.err.t} /> : null}
                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 6 }}>
                  {z.kind === 'multi' || z.kind === 'text' ? (o ? <span className={'pill bdg ' + ocls(o)}>Recorded: {short(S.ans[z.id], 60)}</span> : null) : z.a.map((b, j) => {
                    const picked = o && S.ans[z.id] === b[0];
                    return (
                      <button key={j} className={'pill ' + (picked ? ocls(b[1]) : '')} aria-pressed={!!picked} {...A('ansl:' + z.id + ':' + j)} style={{ fontSize: fz(12) }}>
                        {picked ? <><Ic n="ti-check pop" /> </> : null}{b[0]}{cur && S.tips ? <AnsKey q={z} j={j} /> : null}
                      </button>
                    );
                  })}
                  {o ? <button className="pill ib clr" {...A('clr:' + z.id)} title="Clear this answer"><Ic n="ti-eraser" /> Clear</button> : null}
                  {needsReview(z) ? <span className="pill bdg warn">Review</span> : null}
                </div>
                {o ? null : <FuHint q={z} />}
                {cur ? <label className="qnote">Notes for this question<textarea data-f="note" placeholder="Anything the coordinator should know. No names, phone numbers or emails." value={S.note[z.id] || ''} onChange={(e) => upd(() => (S.note[z.id] = e.target.value))} /></label> : null}
                {z.after ? <HtmlBlocks blocks={z.after} style={{ marginTop: 6 }} /> : null}
              </div>
            </div>
          </div>
        );
      })}
    </>
  );
}

/** Section list: the section's name and arrows, shown in the locked toolbar */
/** Test mode: show questions that earlier answers would hide (2.15: beside the cohorts, out of the toolbar) */
function TmAll() {
  return <label className="tmtog"><input type="checkbox" checked={!!S.tmAll} onChange={() => upd(() => { S.tmAll = !S.tmAll; })} /> Show questions hidden by earlier answers</label>;
}

/**
 * 2.15 (C1 in the mockups): the section you're in as a heading, with "Next section", and every section below as a
 * button with its own progress bar, so you can see and jump to the rest. A Dr check or Exclude is said in words too.
 */
function SectionMap({ L, q, secs }) {
  const si = secs.indexOf(q.sec), Zc = L.filter((z) => z.sec === q.sec), nc = Zc.filter((z) => S.out[z.id]).length;
  const nextSec = si < secs.length - 1 ? secs[si + 1] : null;
  // 2.15: one slim line of sections, the same at the top of the page and scrolled down (the toolbar never changes
  // height, so the page never jumps). Counts and Dr check / Exclude are in each button's tip and its bar's colour.
  return (
    <div className="secmap">
      <div className="sec-head">
        <h2 className="sec-name">{q.sec}</h2>
        <span className="sec-n">Section {si + 1} of {secs.length} · {nc} of {Zc.length} answered</span>
        <span style={{ flex: 1 }} />
        {si > 0 ? <button className="pill ib" {...A('secstep:-1')} aria-label="Previous section" title={'Previous section: ' + secs[si - 1]}><Ic n="ti-chevron-left" /></button> : null}
        {nextSec ? (
          <button className="secnext" {...A('secstep:1')} title={'Next section: ' + nextSec}>
            <span className="secnext-t">Next section: {nextSec}</span> <Ic n="ti-chevron-right" />
          </button>
        ) : <span className="sec-n">Last section</span>}
      </div>
      {secs.length > 1 ? (
        <div className="sec-grid" role="group" aria-label="Jump to a section">
          {secs.map((sn) => {
            const Z = L.filter((z) => z.sec === sn), n = Z.filter((z) => S.out[z.id]).length, cur = q.sec === sn;
            const flag = Z.some((z) => S.out[z.id] === 'x') ? 'bad' : Z.some((z) => S.out[z.id] === 'd') ? 'warn' : n === Z.length ? 'ok' : '';
            const word = flag === 'bad' ? ' · Exclude' : flag === 'warn' ? ' · Dr check' : flag === 'ok' ? ' · done' : '';
            const bar = <span className="sec-bar"><span style={{ width: (Z.length ? (100 * n) / Z.length : 0) + '%' }} /></span>;
            return cur ? (
              <div key={sn} className={'secb cur ' + flag} aria-current="true" title={sn + " · you're here · " + n + ' of ' + Z.length + word}>
                {bar}
                <span className="secb-row"><span className="secb-name">{sn}</span></span>
              </div>
            ) : (
              <button key={sn} className={'secb ' + flag} {...A('sec:' + encodeURIComponent(sn))} title={'Go to ' + sn + ' · ' + n + ' of ' + Z.length + word}>
                {bar}
                <span className="secb-row"><span className="secb-name">{sn}</span><Ic n="ti-chevron-right" /></span>
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

function ListMode({ L, q }) {
  const secs = [...new Set(L.map((z) => z.sec))], si = secs.indexOf(q.sec);
  const dir = useDirection(si);
  return (
    <>
      {S.tips ? <p style={{ fontSize: fz(12), margin: '0 0 4px', fontStyle: 'italic' }} className="mut">Answer in any order. The view follows the next question to ask. <b style={{ fontWeight: 500 }}>{keyName('ans1')}</b> answers it with the suggested answer, or the one that moves on.</p> : null}
      <QSlide k={q.sec} dir={dir}><SectionRows sec={q.sec} /></QSlide>
    </>
  );
}

function Snippet({ z }) {
  const term = S.qs.trim().toLowerCase();
  if (!term) return null;
  const F = [['Say', z.t], ['Note', z.r || ''], ['Criteria', (z.crit || []).join(', ')], ['Answers', z.a.map((a) => a[0]).join(', ')]];
  for (const f of F) {
    const i = f[1].toLowerCase().indexOf(term);
    if (i >= 0 && (f[0] !== 'Say' || z.t.length > 70)) {
      const a = Math.max(0, i - 30), b = Math.min(f[1].length, i + term.length + 40);
      return <div style={{ fontSize: fz(12), color: 'var(--text-secondary)', paddingLeft: 52 }}><i>{f[0]}:</i> {a ? '…' : ''}<Hl t={f[1].slice(a, b)} />{b < f[1].length ? '…' : ''}</div>;
    }
  }
  return null;
}

function QMapList() {
  const { L, q } = curQ(), term = S.qs.trim().toLowerCase();
  const m = (z) => !term || (z.t + ' ' + (z.r || '') + ' ' + (z.crit || []).join(' ') + ' ' + z.s + ' ' + z.a.map((a) => a[0]).join(' ') + ' ' + z.sec).toLowerCase().includes(term);
  const hits = L.filter(m);
  if (!hits.length) return <p className="mut" style={{ fontSize: fz(12), margin: '4px 0', fontStyle: 'italic' }}>No questions match "{S.qs}".</p>;
  const secs = [...new Set(hits.map((z) => z.sec))];
  return (
    <>
      {term ? <div style={{ fontSize: fz(12), color: 'var(--text-secondary)', marginBottom: 2 }} aria-live="polite">{hits.length} of {L.length} questions match</div> : null}
      {secs.map((sn) => (
        <div key={sn}>
          <div style={{ fontSize: fz(12), fontWeight: 500, margin: '6px 0 2px', color: 'var(--text-primary)' }}>{sn}</div>
          {hits.filter((z) => z.sec === sn).map((z) => {
            const n = L.indexOf(z) + 1, o = S.out[z.id], cur = z.id === q.id, rv = needsReview(z);
            return (
              <div key={z.id} style={{ padding: '2px 4px', borderRadius: 4, ...(z.when ? { marginLeft: 18 } : null), background: cur ? 'var(--bg-accent)' : S.peek === z.id ? 'var(--surface-2)' : undefined }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span className="dot" style={{ margin: 0, background: o ? 'var(--fill-' + oc(o) + ')' : 'transparent', border: '1px solid ' + (o ? 'transparent' : 'var(--border-stronger)') }} />
                  <span className="mono" style={{ fontSize: fz(12), width: 30, color: 'var(--text-secondary)' }}>{z.when ? '↳' : ''}Q{n}</span>
                  <button className="lnk" {...A('peek:' + z.id)} title="Preview" style={{ textDecoration: 'none', color: 'var(--text-primary)', flex: 1, minWidth: 0, textAlign: 'left', fontSize: fz(12), whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    <Hl t={z.s} /> <span className="mut">· <Hl t={short(z.t, 60)} /></span>
                  </button>
                  {rv ? <span className="pill bdg warn">Review</span> : null}
                  {S.park[z.id] && !o ? <Ic n="ti-bookmark" style={{ color: 'var(--text-warning)' }} label="Parked" /> : null}
                  {o ? <span style={{ fontSize: fz(12), color: 'var(--text-' + oc(o) + ')', whiteSpace: 'nowrap' }}>{S.ans[z.id]}</span> : null}
                  {cur ? <span className="pill tag" style={{ padding: '0 5px' }}>Now</span> : <button className="pill ib" {...A('goq:' + z.id)} aria-label={'Go to Q' + n} style={{ padding: '0 4px' }}><Ic n="ti-arrow-right" /></button>}
                </div>
                <Snippet z={z} />
              </div>
            );
          })}
        </div>
      ))}
    </>
  );
}

/* ---------------- Undo ---------------- */
function UndoBar({ last, floating, onEnter, onLeave, rise }) {
  return (
    <motion.div key={rise ? last.label + last.qid : 'bar'} className={'undo ' + ocls(last.o || 'n') + (floating ? ' fl' : '')} role="status" onMouseEnter={onEnter} onMouseLeave={onLeave} onFocus={onEnter} onBlur={onLeave}
      initial={rise ? { opacity: 0, y: 6 } : false} animate={{ opacity: 1, y: 0, transition: tr(DUR.qIn) }}>
      <Ic n="ti-circle-check pop" />
      <span style={{ flex: 1, minWidth: 0 }}>{last.label}{last.moved ? <span style={{ opacity: 0.8 }}> · {last.moved}</span> : null}</span>
      <button className="pill undob" {...A('undo')} title={'Undo this answer (' + keyName('undo') + ')'}><Ic n="ti-arrow-back-up" /> Undo <span className="k">{keyName('undo')}</span></button>
    </motion.div>
  );
}

/**
 * Floating undo toast for the section list. Rises 16px in 240ms, leaves the same way in 170ms.
 * Stays 12s (an action toast stays at least 5s); the timer pauses while hovered or focused.
 */
function UndoToast({ last }) {
  const [gone, setGone] = useState(false);
  const left = useRef(12000), started = useRef(0), timer = useRef(null);
  const run = () => { started.current = performance.now(); timer.current = setTimeout(() => setGone(true), left.current); };
  const pause = () => { clearTimeout(timer.current); left.current = Math.max(0, left.current - (performance.now() - started.current)); };
  useEffect(() => {
    setGone(false); left.current = 12000;
    if (last) run();
    return () => clearTimeout(timer.current);
  }, [last]); // eslint-disable-line react-hooks/exhaustive-deps
  const show = !!last && !gone;
  return (
    <AnimatePresence>
      {show ? (
        <motion.div
          key="toast"
          style={{ position: 'fixed', zIndex: 20, left: 0, right: 0, bottom: 18, display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}
          initial={quiet() ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0, transition: tr(DUR.toastIn) }}
          exit={{ opacity: 0, y: 16, transition: tr(DUR.toastOut, 'in') }}
        >
          <div style={{ pointerEvents: 'auto', boxShadow: '0 8px 24px rgba(0,0,0,.2)', borderRadius: 'var(--radius)', minWidth: 340, maxWidth: '92vw' }}>
            <UndoBar last={last} onEnter={pause} onLeave={run} />
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

/* ---------------- Pre-screen ---------------- */
export function PreScreen() {
  const s = S.study;
  const peekId = useLatest(S.peek);
  if (!s) return <PickStudy />;
  if (!S.qon) return <><Carried /><PreQ s={s} /></>;
  const { L, i, q } = curQ();
  if (!q) return <div className="card">No questions.</div>;
  const done = L.filter((z) => S.out[z.id]).length, fr = frontier(L), rev = L.filter(needsReview), pk = L.filter((z) => S.park[z.id] && !S.out[z.id]);
  const secs = [...new Set(L.map((z) => z.sec))];
  const open = (s.cohorts || []).filter((c) => cStat(c) === 'open' || avl(s.c)[c.id]);
  const back = S.nav.length ? L.findIndex((z) => z.id === S.nav[S.nav.length - 1]) : -1;
  const showUndo = !!(S.last && S.last.next === q.id);
  const mapOpen = !!(S.mapOpen || S.qs.trim());

  return (
    <>
    <Carried />
    <div className="card">
      {/* 2.6: this toolbar stays in view under the header while the questions scroll */}
      <div className="qbar">
      <Piece className="qtools">
        <div style={{ position: 'relative', flex: 1, minWidth: 170 }}>
          <Ic n="ti-search" style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
          <input type="search" id="qSearch" data-f="qs" aria-label="Search questions" placeholder="Search questions, e.g. tyramine" value={S.qs}
            style={{ paddingLeft: 30, height: 34, fontSize: fz(13), width: '100%', boxSizing: 'border-box' }} onChange={(e) => upd(() => (S.qs = e.target.value))} />
        </div>
        <span className="seg" role="tablist" aria-label="How questions are shown">
          <button role="tab" aria-selected={S.mode === 'one'} {...A('mode:one')} className={S.mode === 'one' ? 'sel' : ''}>One at a time</button>
          <button role="tab" aria-selected={S.mode === 'list'} {...A('mode:list')} className={S.mode === 'list' ? 'sel' : ''}>Section list</button>
        </span>
        <span className="qt-grp">
          <button className={'pill ' + (S.script === 'tab' ? 'tag' : '')} aria-pressed={S.script === 'tab'} {...A('script:tab')} style={{ cursor: 'pointer' }}><Ic n="ti-script" /> Call script</button>
          <button className="pill ib" {...A('script:side')} aria-pressed={S.script === 'side'} title={'Call script beside the question (' + keyName('script') + ')'} aria-label="Call script beside the question"><Ic n="ti-layout-sidebar-right" /></button>
        </span>
        <button className={'pill ' + (S.mapOpen ? 'tag' : '')} {...A('map')} aria-expanded={mapOpen} style={{ cursor: 'pointer' }} title="Every question in this study"><Ic n="ti-list-tree" /> All {L.length}</button>
        {S.tm ? <button className="pill tmbtn" {...A('qoff')}><Ic n="ti-calendar" /> Dates and study info</button> : null}
      </Piece>
      <Piece>
        <SectionMap L={L} q={q} secs={secs} />
        {/* Progress fill grows from its last value with scaleX, never width */}
        <div className="qprog" role="progressbar" aria-label="Questions answered" aria-valuemin={0} aria-valuemax={L.length} aria-valuenow={done}>
          <motion.div style={{ height: 3, background: 'var(--fill-accent)', transformOrigin: 'left center' }} initial={false} animate={{ scaleX: done / L.length }} transition={tr(DUR.move, 'io')} />
        </div>
      </Piece>
      </div>
      <Expander open={mapOpen}>
        <Resizable id="qmap" style={{ ...(S.sz.qmap ? null : S.qs.trim() ? { maxHeight: 260 } : { height: 220 }), padding: '4px 8px', marginTop: 6, background: 'var(--surface-1)', borderRadius: 'var(--radius)' }}>
          {mapOpen ? <QMapList /> : null}
        </Resizable>
      </Expander>
      {S.tm && !(s.cohorts && !S.focusMode) ? (
        <div className="qmeta"><span style={{ flex: 1 }} /><TmAll /></div>
      ) : null}
      {s.cohorts && !S.focusMode ? (
        <>
          <div className="qmeta">
            <span className="mut" style={{ fontSize: fz(12) }}>Cohorts:</span>
            {open.map((c) => (
              <button key={c.id} className={'pill ' + (avl(s.c)[c.id] ? 'tag' : '')} aria-pressed={!!avl(s.c)[c.id]} {...A('avail:' + s.c + ':' + c.id)} style={{ cursor: 'pointer', fontSize: fz(12), padding: '1px 7px' }}>
                {avl(s.c)[c.id] ? <><Ic n="ti-check" /> </> : null}{c.n}
              </button>
            ))}
            <button className="pill ib" {...A('info')} aria-expanded={S.infoOpen} style={{ fontSize: fz(12), color: 'var(--text-accent)' }}>{S.infoOpen ? 'Hide study info' : 'Study info'}</button>
            {S.tm ? <><span style={{ flex: 1 }} /><TmAll /></> : null}
          </div>
          <Expander open={S.infoOpen}><div className="soft" style={{ marginBottom: 8 }}><InfoBlock s={s} /></div></Expander>
        </>
      ) : null}
      {rev.length ? (
        <div style={{ fontSize: fz(12), marginBottom: 6, padding: '6px 10px', borderLeft: '3px solid var(--border-warning)', background: 'var(--surface-1)', borderRadius: 0 }}>
          <B style={{ color: 'var(--text-warning)' }}>{rev.length} answer{rev.length > 1 ? 's' : ''} may need another look</B> <i className="mut">because of information added later:</i>{' '}
          {rev.map((z, k) => <span key={z.id}>{k ? ', ' : ''}<button className="lnk" {...A('goq:' + z.id)}>Q{L.indexOf(z) + 1} {z.s}</button></span>)}
        </div>
      ) : null}
      {pk.length ? (
        <div style={{ fontSize: fz(12), marginBottom: 6 }}>
          <Ic n="ti-bookmark" style={{ color: 'var(--text-warning)' }} /> <B>Parked:</B>{' '}
          {pk.map((z, k) => <span key={z.id}>{k ? ', ' : ''}<button className="lnk" {...A('goq:' + z.id)}>Q{L.indexOf(z) + 1} {z.s}</button></span>)}
        </div>
      ) : null}
      {back >= 0 || (fr && fr.id !== q.id && S.out[q.id]) ? (
        <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap', marginBottom: 6 }}>
          {back >= 0 ? <button className="pill" {...A('navback')}><Ic n="ti-arrow-back-up" /> Back to Q{back + 1}</button> : null}
          {fr && fr.id !== q.id && S.out[q.id] ? <button className="pill" {...A('goq:' + fr.id)}>Continue from Q{L.indexOf(fr) + 1} <Ic n="ti-arrow-right" /></button> : null}
        </div>
      ) : null}
      {S.mode === 'list' ? <UndoToast last={showUndo ? S.last : null} /> : showUndo ? <UndoBar last={S.last} rise /> : null}
      <NextStep style={{ marginBottom: 8 }} />
      <Expander open={!!S.peek}><PeekCard L={L} id={peekId} /></Expander>
      <Piece>{S.script === 'tab' ? <ScriptView s={s} q={q} L={L} /> : S.mode === 'list' ? <ListMode L={L} q={q} /> : <OneSlide L={L} i={i} q={q} />}</Piece>
      {S.script === 'side' ? <ScriptSide s={s} q={q} L={L} /> : null}
    </div>
    </>
  );
}

/* ---------------- 2.6: choosing a study ---------------- */
/** When Quick check is done and no study is picked, Pre-screen lists the site's studies by how well they fit. */
/** 2.7: after switching study or site, what came with the call */
function Carried() {
  const c = S.carried;
  if (!c) return null;
  return (
    <div className="card" role="status" style={{ borderLeft: '3px solid var(--border-accent)', marginBottom: 10, fontSize: fz(13), display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'flex-start' }}>
      <span>
        {c.back
          ? <>Back on {S.study.c}: your {c.n} answer{c.n === 1 ? ' is' : 's are'} as you left {c.n === 1 ? 'it' : 'them'}.</>
          : <><b style={{ fontWeight: 600 }}>{c.n} of {c.of} answers carried over from {c.from}.</b> Only questions worded the same in both eSource files came across. Check them with the participant; the rest are asked fresh. Your {c.from} answers are kept if you switch back.</>}
      </span>
      <button className="pill ib" {...A('carriedx')} aria-label="Dismiss"><Ic n="ti-x" /></button>
    </div>
  );
}

export function PickStudy() {
  const all = ranked(), q = (S.pq || '').trim().toLowerCase();
  const L = all.filter((x) => !q || (x.s.c + ' ' + x.s.d + ' ' + x.s.site).toLowerCase().includes(q));
  const grp = (k) => L.filter((x) => x.r[0] === k);
  const groups = [['yes', 'Likely fit', 'var(--text-success)'], ['check', 'Check first', 'var(--text-warning)'], ['no', 'Ruled out', 'var(--text-secondary)']];
  let n = 0;
  return (
    <div className="card">
      <Piece>
        <h2 style={{ margin: 0, fontSize: fz(18), fontWeight: 600 }}>Choose a study to pre-screen</h2>
        <p className="mut" style={{ margin: '4px 0 10px', fontSize: fz(13) }}>Sorted by how well Quick check fits{all.length < 25 ? ', for the site picked in the header' : ''}. Press a number or click Start.</p>
        <input type="search" data-f="pq" aria-label="Find a study" placeholder="Code or condition, e.g. asthma" value={S.pq || ''} style={{ height: 34, fontSize: fz(13), width: '100%', boxSizing: 'border-box', marginBottom: 10 }} onChange={(e) => upd(() => (S.pq = e.target.value))} />
      </Piece>
      {groups.map(([k, label, col]) => grp(k).length ? (
        <Piece key={k} style={{ marginBottom: 10 }}>
          <div style={{ fontSize: fz(12), fontWeight: 700, color: col, letterSpacing: '.04em', margin: '4px 0' }}>{label.toUpperCase()} · {grp(k).length}</div>
          <div style={{ border: '1px solid var(--border)', borderRadius: 10, overflow: 'hidden' }}>
            {grp(k).map((x) => {
              const num = ++n, no = x.s.cohorts && x.s.cohorts.find((c) => cStat(c) === 'open');
              return (
                <div key={x.s.c} className="pick" style={k === 'no' ? { opacity: 0.75 } : null}>
                  {num <= 9 ? <span className="k" style={{ margin: 0 }}>{num}</span> : <span style={{ width: 14 }} />}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: fz(14) }}><b className="mono" style={{ fontWeight: 600 }}>{x.s.c}</b> {x.s.d !== x.s.code ? <span className="mut">· {short(x.s.d.replace(/\s*pre-?screening questions?\s*$/i, ''), 60)}</span> : null} <span className={'sitetag site-' + x.s.city + (x.s.site === 'Veritus' ? '-v' : '')}>{x.s.siteLabel}</span></div>
                    <div className="mut" style={{ fontSize: fz(12) }}>
                      {k === 'yes' ? '' : x.r[1] + ' · '}
                      {x.s.age ? 'Age ' + x.s.age[0] + (x.s.age[1] < 120 ? '-' + x.s.age[1] : '+') : ''}{x.s.bmi && x.s.bmi[1] < 100 ? ' · BMI ' + x.s.bmi[0] + '-' + x.s.bmi[1] : ''}
                      {x.s.sched ? ' · rolling recruitment, visit timeline available' : no ? ' · ' + cn(no.n) + ' in clinic ' + fmtR(no.in, no.out) : ''}
                    </div>
                  </div>
                  <button className={'pill ' + (num === 1 ? 'pri' : '')} {...A('start:' + x.s.c)} style={{ height: 32 }}>{k === 'no' ? 'Start anyway' : 'Start'}</button>
                </div>
              );
            })}
          </div>
        </Piece>
      ) : null)}
      {!L.length ? <p className="mut">No studies match{q ? ' "' + S.pq + '"' : ''}. Try another site in the header.</p> : null}
    </div>
  );
}

/* ---------------- 2.6: the call script ---------------- */
function ScriptBody({ s }) {
  return (
    <div className="script">
      <InfoBlock s={s} />
    </div>
  );
}

/** The call script as a tab before the first section. */
function ScriptView({ s, q, L }) {
  return (
    <div style={{ marginTop: 4 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 8 }}>
        <span style={{ fontSize: fz(15), fontWeight: 600 }}>Call script <span className="mut" style={{ fontSize: fz(12), fontWeight: 400 }}>· {s.c} · {s.siteLabel}</span></span>
        <button className="navbtn" {...A('script:close')}>Back to Q{L.indexOf(q) + 1} <span className="k">Esc</span></button>
      </div>
      <ScriptBody s={s} />
    </div>
  );
}

/** The call script in a panel beside the question; the question stays where it is underneath. */
function ScriptSide({ s, q, L }) {
  return (
    <aside className="scriptside" aria-label="Call script">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderBottom: '1px solid var(--border)' }}>
        <div><div style={{ fontSize: fz(15), fontWeight: 600 }}>Call script</div><div className="mut" style={{ fontSize: fz(12) }}>{s.c} · {s.siteLabel} · Study Notes</div></div>
        <button className="navbtn" {...A('script:close')}>Back to Q{L.indexOf(q) + 1} <span className="k">Esc</span></button>
      </div>
      <div className="sbody"><ScriptBody s={s} /></div>
    </aside>
  );
}
