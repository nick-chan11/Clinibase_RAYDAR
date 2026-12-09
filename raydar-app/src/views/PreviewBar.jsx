import { SOURCE } from '../esource/studies.js';
import { previewEvents } from '../admin/events.js';
import { Ic } from './ui.jsx';
import { fz } from './fz.js';

/** 2.8: shown over the call screens while the study admin previews a draft */
export function PreviewBar() {
  return (
    <div role="status" style={{ position: 'sticky', top: 0, zIndex: 50, display: 'flex', gap: 10, alignItems: 'center', padding: '8px 14px', marginBottom: 8, borderRadius: 10, background: '#3a2a63', color: '#e4dcff', border: '1px solid #7a62c9', fontSize: fz(13) }}>
      <Ic n="ti-eye" />
      <span style={{ flex: 1 }}><b style={{ fontWeight: 650 }}>Previewing a draft</b> of {SOURCE.preview}. Nothing here is saved or published, and recruiters can't see it.</span>
      {/* 2.14: straight back to the draft being edited, where you left it */}
      <button className="pill" style={{ background: '#e4dcff', color: '#2b2540', border: 0, fontWeight: 600 }} onClick={() => previewEvents.dispatchEvent(new CustomEvent('end', { detail: 'edit' }))}>‹ Back to editing {SOURCE.preview}</button>
      <button className="pill" style={{ background: 'transparent', color: '#e4dcff', borderColor: '#7a62c9' }} onClick={() => previewEvents.dispatchEvent(new CustomEvent('end', { detail: 'studies' }))}>Back to all studies</button>
    </div>
  );
}

/** 2.14: studies RAYDAR couldn't read are named here (they used to vanish with only a console message) */
export function StudyProblems() {
  const f = SOURCE.failed || [], sf = SOURCE.settingsFailed || [];
  if (!f.length && !sf.length) return null;
  return (
    <div role="alert" style={{ margin: '0 0 8px', padding: '8px 12px', borderRadius: 10, border: '1px solid var(--border-danger)', background: 'var(--bg-danger)', color: 'var(--text-danger)', fontSize: fz(13) }}>
      {f.length ? <div><b>{f.length} {f.length === 1 ? 'study' : 'studies'} couldn't be read{SOURCE.folder && SOURCE.folder.name ? ' from "' + SOURCE.folder.name + '"' : ''}</b>, so {f.length === 1 ? 'it is' : 'they are'} missing from the list. Send this to the RAYDAR lead: {f.slice(0, 4).map((x) => x.file.replace(/ - pre-screening\.json$/, '') + ' (' + x.why + ')').join('; ')}{f.length > 4 ? '; and ' + (f.length - 4) + ' more' : ''}.</div> : null}
      {sf.length ? <div><b>Prohibited-list changes left out for {sf.length} {sf.length === 1 ? 'study' : 'studies'}</b> (the studies still show): {sf.slice(0, 3).join('; ')}.</div> : null}
    </div>
  );
}
