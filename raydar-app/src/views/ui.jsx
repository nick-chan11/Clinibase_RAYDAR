import { useEffect, useRef } from 'react';
import { S, act, EMRE, upd, followUpLabels, noteShows } from '../engine/store.js';
import { sanitize } from '../esource/html.js';
import { Expander } from '../motion/components.jsx';
import { fz } from './fz.js';

/** Click handler for an engine action, e.g. <button {...A('confirm')}> */
export const A = (a) => ({
  onClick: (e) => {
    e.preventDefault();
    // A mouse click doesn't leave the button focused, so Enter and the answer keys keep working (2.4)
    if (e.detail > 0 && e.currentTarget.blur) e.currentTarget.blur();
    if (a === 'theme') {
      // Theme switch: no colour transitions for the frame the theme flips, so colours don't fade at different speeds
      const root = document.documentElement;
      root.classList.add('theme-switching');
      requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('theme-switching')));
    }
    act(a);
  },
});

export const Ic = ({ n, style, label }) => (
  <i className={'ti ' + n} style={style} aria-hidden={label ? undefined : 'true'} aria-label={label} />
);
export const B = ({ children, style }) => <b style={{ fontWeight: 500, ...style }}>{children}</b>;

/** Bold numbers and colour key phrases (doctor check, excluded, allowed) in study text. */
export function Emph({ t, nums }) {
  const out = [];
  let last = 0, i = 0;
  const re = new RegExp(EMRE.source, EMRE.flags);
  for (const m of String(t).matchAll(re)) {
    const [s, a, b, , d] = m;
    if (m.index > last) out.push(String(t).slice(last, m.index));
    if (d) out.push(<B key={i++}>{s}</B>);
    else if (nums) out.push(s);
    else out.push(<B key={i++} style={{ color: 'var(--text-' + (a ? 'warning' : b ? 'danger' : 'success') + ')' }}>{s}</B>);
    last = m.index + s.length;
  }
  if (last < String(t).length) out.push(String(t).slice(last));
  return <>{out}</>;
}

/** Highlight the question-search term. */
export function Hl({ t }) {
  const term = S.qs.trim();
  if (!term) return <>{t}</>;
  const parts = String(t).split(new RegExp('(' + term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi'));
  return (
    <>
      {parts.map((p, i) =>
        i % 2 ? <mark key={i} style={{ background: 'var(--bg-warning)', color: 'var(--text-warning)', borderRadius: 2, padding: '0 1px' }}>{p}</mark> : p
      )}
    </>
  );
}

export function Seg({ k, opts, cur }) {
  return (
    <div className="seg">
      {opts.map((o) => (
        <button key={o[0]} {...A('set:' + k + ':' + o[0])} className={cur === o[0] ? o[2] || 'sel' : ''} aria-pressed={cur === o[0]}>
          {o[1]}
        </button>
      ))}
    </div>
  );
}

export function Badge({ p }) {
  if (!p) return <span className="mut" style={{ fontSize: fz(12) }}>Not on the list</span>;
  const c = p.o === 'x' ? 'bad' : p.o === 'd' ? 'warn' : 'ok', l = p.pm ? 'Possible match, check' : p.o === 'x' ? 'Excluded' : p.o === 'd' ? 'Doctor check' : 'OK';
  return (
    <>
      <span className={'pill bdg ' + c}>{l}</span> <span className="mut" style={{ fontSize: fz(12) }}>{p.n} · {p.w}</span>
      {p.why ? <div style={{ fontSize: fz(12), color: 'var(--text-secondary)' }}>{p.why}.</div> : null}
    </>
  );
}

export function FuHint({ q }) {
  const labs = q.a && q.a.length ? followUpLabels(q) : [];
  if (!labs.length) return null;
  return (
    <p style={{ fontSize: fz(12), margin: '6px 0 0', color: 'var(--text-accent)' }}>
      <Ic n="ti-corner-down-right" /> Answering{' '}
      {labs.map((l, i) => <span key={l}>{i ? ' or ' : ''}<B>{l}</B></span>)} opens a follow-up question
    </p>
  );
}

/** A body the person can resize by dragging its corner; the height is remembered per panel. */
export function Resizable({ id, children, style, className = '', ...rest }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!ref.current || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => { if (ref.current?.style.height) S.sz[id] = ref.current.style.height; });
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, [id]);
  return (
    <div ref={ref} className={'rs ' + className} style={{ ...(S.sz[id] ? { height: S.sz[id] } : null), ...style }} {...rest}>
      {children}
    </div>
  );
}

const Chev = ({ shut }) => <i className={'ti ti-chevron-down chev' + (shut ? ' shut' : '')} aria-hidden="true" />;
/** 2.7: the hide/show control on every collapsible panel: a bordered button with a chevron and a word, so it reads as a control */
function ColToggle({ id, shut, name }) {
  return (
    <button type="button" className={'coltog' + (shut ? ' shut' : '')} {...A('col:' + id)} aria-expanded={!shut}
      aria-label={(shut ? 'Show ' : 'Hide ') + (name || 'panel')} title={(shut ? 'Show ' : 'Hide ') + (name || 'this panel')}>
      <Chev shut={shut} /><span>{shut ? 'Show' : 'Hide'}</span>
    </button>
  );
}

export function PanelHead({ id, title, sub, right }) {
  const c = S.col[id];
  return (
    <div className="phead">
      <button className="lnk coltitle" {...A('col:' + id)} tabIndex={-1}>{title}</button>
      {sub ? <span className="phead-sub">{sub}</span> : null}
      <span style={{ flex: 1 }} />
      {right}
      <ColToggle id={id} shut={c} name={typeof title === 'string' ? title : ''} />
    </div>
  );
}

/** 2.15: each side panel has its own colour from the Clinibase palette and an icon (B3 in the 2.15 mockups) */
const TONE_ICON = { stud: 'ti-clipboard-list', log: 'ti-pill', pro: 'ti-ban' };

/**
 * A collapsible card with a heading band. Collapsing uses the expander, so the panels below glide instead of jumping.
 * tone: 'stud' | 'log' | 'pro' gives the panel its colour (a strip along the top, a pale band, an icon square).
 */
export function Panel({ id, title, sub, right, children, rs, style, tone }) {
  const c = !!S.col[id], ic = TONE_ICON[tone];
  return (
    <section className={'card pnl' + (tone ? ' tone tone-' + tone : '') + (c ? ' shut' : '')} style={style} aria-label={typeof title === 'string' ? title : undefined}>
      <div className="pnl-h">
        {ic ? <span className="pnl-ic"><Ic n={ic} /></span> : null}
        <h2 className="pnl-t"><button className="lnk coltitle" {...A('col:' + id)} tabIndex={-1}>{title}</button></h2>
        {sub ? <span className="pnl-sub">{sub}</span> : null}
        <span style={{ flex: 1 }} />
        {right}
        <ColToggle id={id} shut={c} name={typeof title === 'string' ? title : ''} />
      </div>
      <Expander open={!c}>
        {rs ? <Resizable id={id} className="pnl-b">{children}</Resizable> : <div className="pnl-b">{children}</div>}
      </Expander>
    </section>
  );
}

/** Text input bound to the store. */
export function Field({ get, set, ...rest }) {
  return <input type="text" value={get() ?? ''} onChange={(e) => upd(() => set(e.target.value))} {...rest} />;
}

/** eSource HTML (Study Notes, recruiter notes), sanitised. Blocks with a condition show only while it's true. */
export function HtmlBlocks({ blocks, style }) {
  const shown = (blocks || []).filter(noteShows);
  if (!shown.length) return null;
  return (
    <div className="esrc" style={style}>
      {shown.map((b, i) => <div key={b.name + i} className="esrc-b" dangerouslySetInnerHTML={{ __html: sanitize(b.html) }} />)}
    </div>
  );
}
