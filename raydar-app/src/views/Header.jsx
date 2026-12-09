import { motion } from 'motion/react';
import { S, SITE, age, bmi, nextStep, curQ, ranked, RAYDAR_VERSION } from '../engine/store.js';
import { SITES } from '../esource/studies.js';
import { keyName } from '../engine/keys.js';
import { A, Ic, B } from './ui.jsx';
import { Expander, IconSwap } from '../motion/components.jsx';
import { DUR, tr } from '../motion/tokens.js';
import { ClinibaseLogo } from './Logo.jsx';
import { TravelChip } from './Travel.jsx';
import { fz } from './fz.js';

export function Legend() {
  const L = [['--fill-success', 'Eligible'], ['--fill-warning', 'Dr check'], ['--fill-danger', 'Exclude'], ['--fill-accent', 'Opens a follow-up']];
  return (
    <span style={{ display: 'inline-flex', gap: 10, flexWrap: 'wrap' }}>
      {L.map(([c, l]) => (
        <span className="lg" key={l}><span className="dot" style={{ background: 'var(' + c + ')' }} />{l}</span>
      ))}
    </span>
  );
}

function HBtn({ a, ic, lab, tip, on }) {
  const tb = a.startsWith('tool:') ? a.slice(5) : undefined;
  return (
    <button className={'pill' + (on ? ' on' : '')} {...A(a)} title={tip} aria-label={tip} aria-pressed={!!on} data-toolbtn={tb} aria-expanded={tb ? !!on : undefined}>
      <IconSwap k={ic}><Ic n={ic} /></IconSwap>
      {lab ? ' ' + lab : ''}
    </button>
  );
}

/** What the slim header says about where you are: site and step */
function slimLine() {
  const site = SITE.city === 'all' ? 'All sites' : SITE.city === 'sydney' ? 'Sydney' : 'Melbourne';
  let where = { id: 'Identity', qc: 'Quick check', ps: 'Pre-screen', finish: 'Finish' }[S.stage] || '';
  if (S.stage === 'ps' && S.study && S.qon) { const { L, i } = curQ(); if (L.length) where += ', Q' + (i + 1) + ' of ' + L.length; }
  return site + ' · ' + where;
}

export function Header() {
  const s = S.study, a = age(), b = bmi();
  return (
    <div className="bar">
      <span className="cblogo"><ClinibaseLogo /></span>
      <span className="brand" title={RAYDAR_VERSION}>
        RAYDAR <span className="ver">2.15</span>
      </span>
      {S.tm ? (
        <span className="pill tmpill" style={{ cursor: 'default' }}>
          <Ic n="ti-ghost" /> Test mode · no participant
          {S.sex ? ' · ' + (S.sex === 'f' ? 'F' : 'M') : ''}
          {b != null ? ' · BMI ' + b : ''}
        </span>
      ) : S.idok ? (
        <span className="pill ok" style={{ cursor: 'default' }}>
          <Ic n="ti-user-check" /> {S.pid}
          {S.sex ? ' · ' + (S.sex === 'f' ? 'F' : 'M') : ''}
          {a != null ? ' · ' + a : ''}
          {b != null ? ' · BMI ' + b : ''}
        </span>
      ) : (
        <span className="pill mut" style={{ cursor: 'default' }}>Call {S.call} · no participant yet</span>
      )}
      <TravelChip />
      {s && (S.stage === 'ps' || S.stage === 'finish') ? (
        <button className="pill" {...A('tool:switch')} title="Switch study" data-toolbtn="switch">{s.c} <Ic n="ti-selector" /></button>
      ) : null}
      <span className="slim-hide"><SitePicker /></span>
      <span className="only-slim mut" style={{ fontSize: fz(13), whiteSpace: 'nowrap' }}>{slimLine()}</span>
      {/* 2.13: the actions stay together; when the line is full they move to a second line, at the right */}
      <span className="hact">
      <button className={'slim-hide pill ' + (S.discard ? 'bad' : 'ib')} {...A('discard')} title="Clear this call and start again" style={S.discard ? null : { color: 'var(--text-danger)' }}>
        <Ic n="ti-trash" /> {S.discard ? 'Click again to discard' : 'Discard'}
      </button>
      <span className="hgrp">
        <HBtn a="plan" ic="ti-calendar-stats" lab="Compare dates" tip="Compare cohort dates across studies" on={S.plan} />
        <HBtn a="tool:menu" ic="ti-tool" lab="Tools" tip="Dr enquiry, study snapshot, shortcuts and layout" on={S.tool === 'menu'} />
        <HBtn a="tool:guide" ic="ti-help-circle" lab="Guide" tip="How to use RAYDAR" on={S.tool === 'guide'} />
      </span>
      <span className="hgrp slim-hide">
        <HBtn a="focus" ic="ti-focus-2" tip={S.focusMode ? 'Exit focus mode' : 'Focus mode: hide side panels and extras'} on={S.focusMode} />
        <HBtn a="rail" ic={'ti-layout-sidebar-right' + (S.rail ? '' : '-collapse')} tip={(S.rail ? 'Hide' : 'Show') + ' side panel'} on={S.rail && !S.focusMode} />
        <HBtn a="theme" ic={'ti-' + (S.dark ? 'sun' : 'moon')} tip={S.dark ? 'Switch to light mode' : 'Switch to dark mode'} />
      </span>
      <button className="pill pri" {...A('go:finish')}>Finish call</button>
      </span>
    </div>
  );
}

/** 2.6: the site filter. A city (or all), then which sites in it. Filters every study list and the dates calendar. */
export function SitePicker() {
  const inCity = SITES.filter((x) => SITE.city === 'all' || x.city === SITE.city);
  return (
    <span className="sitepick" role="group" aria-label="Site">
      <span className="mut" style={{ fontSize: fz(13) }}>Site</span>
      <span className="seg big">
        {[['all', 'All'], ['melbourne', 'Melbourne'], ['sydney', 'Sydney']].map(([k, l]) => (
          <button key={k} {...A('city:' + k)} className={SITE.city === k ? 'sel' : ''} aria-pressed={SITE.city === k}>{l}</button>
        ))}
      </span>
      {SITE.city !== 'all' && inCity.length > 1 ? inCity.map((x) => {
        const on = !SITE.off[x.key];
        return (
          <button key={x.key} className={'pill sitechip ' + (on ? 'on ' : '') + 'site-' + x.city + (x.key === 'Veritus' ? '-v' : '')} aria-pressed={on} {...A('sitet:' + encodeURIComponent(x.key))}>
            {on ? <Ic n="ti-check" /> : null} {x.label || x.key}
          </button>
        );
      }) : null}
    </span>
  );
}

const STEPS = [['id', 'Identity'], ['qc', 'Quick check'], ['ps', 'Pre-screen'], ['finish', 'Finish']];

/** What a study is called on the steps line: the short name in brackets if it has one, e.g. EMBOLD */
const shortName = (s) => { const m = /\(([^)]+)\)/.exec(s.c || ''); return m ? m[1] : s.c; };

/** 2.15: the second line under each step says what a click does there (1A in the 2.15 mockups) */
function stepLine(k, i, ix) {
  if (i === ix) {
    if (k === 'id') return "You're here · check PID and date of birth";
    if (k === 'qc') return "You're here · rule studies in or out";
    if (k === 'ps') {
      if (!S.study) return "You're here · choose a study";
      if (S.qon) { const { L, i: qi } = curQ(); if (L.length) return "You're here · " + shortName(S.study) + ', Q' + (qi + 1) + ' of ' + L.length; }
      return "You're here · " + shortName(S.study) + ', dates and study info';
    }
    return "You're here · outcome and PDF";
  }
  if (i < ix) {
    if (k === 'id') return S.tm ? 'Skipped in test mode' : 'Go back to check';
    if (k === 'qc') { const n = ranked(false).filter((x) => x.r[0] === 'no').length; return 'Go back' + (n ? ' · ' + n + ' stud' + (n > 1 ? 'ies' : 'y') + ' ruled out' : ' to Quick check'); }
    if (k === 'ps') return 'Go back to the questions';
  }
  return { id: 'Go to Identity', qc: 'Go to Quick check', ps: 'Go to Pre-screen', finish: 'Go to outcome and PDF' }[k];
}

/**
 * Steps: each step is a button with an edge, an arrow and a line that says what a click does (2.15).
 * The underline slides to the current step; finished steps swap their number for a check.
 */
export function Steps() {
  const ix = STEPS.findIndex((x) => x[0] === S.stage), n = nextStep();
  // 2.4: once this stage is done, the next step's number lights up once to point the way (2.13: one short ring)
  const ready = n ? STEPS.findIndex((x) => x[1] === n.to) : -1;
  return (
    <nav className="stepsrow" aria-label="Steps">
      {STEPS.map((x, i) => {
        const cur = i === ix, done = i < ix;
        return (
          <button
            key={x[0]}
            className={'step' + (cur ? ' cur' : done ? ' done' : '')}
            {...A('go:' + x[0])}
            aria-current={cur ? 'step' : undefined}
            title={done ? 'Answers are kept. You can come back here.' : undefined}
          >
            <span className={'sn ' + (done ? 'done' : cur ? 'cur' : '') + (i === ready ? ' ready' : '')}>
              <IconSwap k={done ? 'done' : 'n'}>{done ? <Ic n="ti-check" /> : i + 1}</IconSwap>
            </span>
            <span className="st-txt">
              <span className="st-name">{x[1]}</span>
              <span className="st-go">{stepLine(x[0], i, ix)}</span>
            </span>
            {cur ? null : <Ic n="ti-chevron-right" style={{ marginLeft: 'auto', flex: 'none' }} />}
            {cur ? (
              <motion.span
                layoutId="step-underline"
                transition={tr(DUR.move, 'io')}
                className="st-line"
              />
            ) : null}
          </button>
        );
      })}
    </nav>
  );
}

function guideText() {
  if (S.stage === 'id') return <><B>Start here.</B> Check the PID and date of birth against their profile, then press <B>Enter</B>.</>;
  if (S.stage === 'qc') return <><B>Quick check</B> rules studies out fast. Studies they can't do drop down the <B>Pivotable studies</B> list on the right. Pick one to pre-screen.</>;
  if (S.stage === 'ps' && !S.study) return <><B>Choose a study.</B> The list follows the site picked in the header; press a study's number or click Start.</>;
  if (S.stage === 'ps' && !S.qon) return <>Check the {S.study.sched ? <B>visit timeline</B> : <B>cohort dates</B>} and read the <B>study information</B> in either order, then press <B>Start questions</B>.</>;
  if (S.stage === 'ps')
    return (
      <>
        Read the <Ic n="ti-microphone" /> <B>Say</B> text aloud. <span style={{ color: 'var(--text-warning)' }}>Recruiter only</span> notes stay with you.{' '}
        {S.mode === 'list' ? 'The list follows the next question to ask.' : <>Tap an answer, or press <B>{keyName('ans1')}</B> for the suggested one, and RAYDAR moves on.</>}
      </>
    );
  return <>Pick how the call ended, then save the file and upload it to CTMS.</>;
}

export function Guide() {
  return (
    <Expander open={S.tips && !S.focusMode}>
      <div className="guide">
        <Ic n="ti-bulb" />
        <span style={{ flex: 1, minWidth: 200 }}>{guideText()}</span>
        {S.stage === 'ps' && S.qon ? <Legend /> : null}
        <button className="pill ib" {...A('tips')} title="Hide tips. Turn them back on from Guide" aria-label="Hide tips" style={{ color: 'inherit' }}>
          <Ic n="ti-x" />
        </button>
      </div>
    </Expander>
  );
}
