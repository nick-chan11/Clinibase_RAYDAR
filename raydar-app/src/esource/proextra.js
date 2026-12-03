/* RAYDAR 2.14: prohibited-list changes made in the study admin, kept in the study's settings (never in the eSource):
     proAdd   { med: [{ n, w, o }], hx: [...] }  items added there (pasted lists, ruled-out drug classes)
     proHide  [itemKey]                          items removed there
   Recruiters see added items under "Added in the study admin", and removed items leave the eSource lists they
   came from too, so the old wording can't linger in the Prohibited list panel. */
import { proKeywords } from './convert.js';

export const ADDED = 'Added in the study admin';
const esc = (t) => String(t || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const key = (p) => (p.src || '') + ' | ' + p.n;

/** The added items, as list items like the ones read from the eSource */
export function addedItems(set, k) {
  const l = ((set || {}).proAdd || {})[k];
  return (Array.isArray(l) ? l : []).filter((x) => x && x.n).map((x) => ({
    n: String(x.n), w: x.w || ADDED, o: x.o === 'd' ? 'd' : 'x', k: k === 'med' ? proKeywords(String(x.n)) : [], no: [], src: ADDED, added: true,
  }));
}
/** One panel note per heading, for the recruiter's Prohibited list panel */
function addedNotes(items) {
  const by = new Map();
  items.forEach((p) => { if (!by.has(p.w)) by.set(p.w, []); by.get(p.w).push(p); });
  return [...by.entries()].map(([w, l]) => ({ name: ADDED + ' · ' + w, title: w === ADDED ? '' : w, added: true, vis: null,
    html: '<ul>' + l.map((p) => '<li>' + esc(p.n) + '</li>').join('') + '</ul>' }));
}
/** A note's HTML without the bullets of removed items */
function trimHtml(html, gone) {
  if (!gone.length || typeof DOMParser === 'undefined') return html;
  const doc = new DOMParser().parseFromString('<div>' + html + '</div>', 'text/html');
  const own = (li) => [...li.childNodes].filter((n) => !(n.nodeType === 1 && /^(UL|OL)$/.test(n.tagName))).map((n) => n.textContent).join('').replace(/\s+/g, ' ').trim();
  [...doc.querySelectorAll('li')].forEach((li) => { if (gone.includes(own(li))) li.remove(); });
  return doc.body.firstChild.innerHTML;
}

/**
 * Apply the study's settings to a converted study, in place. all: also keep s.proAll (the admin's full lists).
 * Order: add items, keep the full lists, then drop skipped lists and removed items.
 */
export function applyProSettings(s, set, all) {
  set = set || {};
  s.pro = s.pro || { med: [], hx: [] };
  s.proNotes = s.proNotes || { med: [], hx: [] };
  const hide = Array.isArray(set.proHide) ? set.proHide : [];
  ['med', 'hx'].forEach((k) => {
    const add = addedItems(set, k);
    s.pro[k] = (s.pro[k] || []).concat(add);
    s.proNotes[k] = (s.proNotes[k] || []).concat(addedNotes(add));
    if (all) { s.proAll = s.proAll || {}; s.proAll[k] = s.pro[k].slice(); }
    if (Array.isArray(set.proSkip) && set.proSkip.length) {
      s.pro[k] = s.pro[k].filter((p) => !set.proSkip.includes(p.src));
      s.proNotes[k] = s.proNotes[k].filter((n) => !set.proSkip.includes(n.name));
    }
    if (hide.length) {
      const gone = s.pro[k].filter((p) => hide.includes(key(p)));
      s.pro[k] = s.pro[k].filter((p) => !hide.includes(key(p)));
      // removed items leave their notes too (an added item's note is rebuilt from what's left)
      s.proNotes[k] = s.proNotes[k].map((n) => {
        const g = gone.filter((p) => p.src === n.name || (n.added && p.added && n.name === ADDED + ' · ' + p.w)).map((p) => p.n);
        return g.length ? { ...n, html: n.added ? String(n.html || '').replace(new RegExp('<li>(' + g.map((t) => esc(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')</li>', 'g'), '') : trimHtml(String(n.html || ''), g) } : n;
      }).filter((n) => !n.added || /<li>/.test(n.html));
    }
    if (set.proKeys) s.pro[k].forEach((p) => { const kk = set.proKeys[p.n]; if (Array.isArray(kk)) p.k = kk.map((w) => String(w).toLowerCase().trim()).filter(Boolean); });
  });
}
