// npm run dict:brands  [-- --items <path to items.csv>]
// Adds "common brands" to RAYDAR's medicines dictionary (../RAYDAR medicines.json): the original brand of each
// medicine, from the PBS items file (items.csv, innovator_indicator = Y). Lipitor for atorvastatin, Zoloft for
// sertraline, Ozempic for semaglutide, Diabex for metformin, Panadol for paracetamol.
// `npm run dict:update` runs this too when items.csv sits beside the other PBS files. Run it alone to add common
// brands to the dictionary as it is, from an items.csv of the same PBS month (schedule).
// items.csv is licensed and large, so it stays outside the repo, like the other PBS files.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { REPO } from './lib/common.mjs';
import { csv } from './lib/csv.mjs';

const lc = (s) => String(s || '').toLowerCase().replace(/[,\-]+/g, ' ').replace(/[^a-z0-9%+/'. ]+/g, ' ').replace(/\s+/g, ' ').trim();
const hasDigit = (w) => /\d/.test(w);

/**
 * The common (original) brands in a PBS items file, matched to the dictionary's own brand names.
 * Returns { common: { "Lipitor": [[ingredient numbers], [dictionary names]] , … }, schedule, report }.
 * A brand counts only when the dictionary knows it and it has the same active ingredients as the PBS item.
 */
export function commonBrands(rows, dict) {
  const { names, ing } = dict;
  const ingSet = (v) => v[0].slice().sort((a, b) => a - b).join(',');
  const words = (i) => ing[i][0].replace(/\(([^)]*)\)/g, ' $1 ').split(/[^a-z]+/).filter((w) => w.length > 3);
  // the PBS drug name names every active ingredient ("Sitagliptin + metformin")
  const parts = (drug) => new Set(drug.toLowerCase().split(/ \+ |\(&\)/).map((x) => x.trim())).size;
  const fits = (v, drug) => { const d = drug.toLowerCase(); return v[0].length && (parts(drug) === 1 || v[0].length === parts(drug)) && v[0].every((i) => words(i).some((w) => d.includes(w))); };
  const brands = Object.keys(names).filter((k) => names[k][3] === 'b');
  const byFirst = new Map();
  brands.forEach((k) => { const f = k.split(' ')[0]; (byFirst.get(f) || byFirst.set(f, []).get(f)).push(k); });

  const pairs = new Map(); // "brand|drug" → { b, d }
  const schedules = new Set();
  rows.forEach((r) => {
    schedules.add(r.schedule_code);
    if (r.innovator_indicator !== 'Y' || !r.brand_name) return;
    pairs.set(r.brand_name + '|' + r.drug_name, { b: r.brand_name, d: r.drug_name });
  });

  const out = new Map(); // display name → { set, keys:Set }
  const missed = [];
  for (const { b, d } of pairs.values()) {
    // "Coversyl 10mg" → "coversyl", "Diabex XR 1000" → "diabex xr", "Androcur-100" → "androcur"
    let toks = lc(b).split(' ');
    while (toks.length > 1 && hasDigit(toks[toks.length - 1])) toks = toks.slice(0, -1);
    let hit = null;
    for (let n = toks.length; n >= 1 && !hit; n--) {
      const k = toks.slice(0, n).join(' ');
      // the name itself, or the dictionary's names for it with more after ("entresto 24/26", "epipen auto-injector"),
      // as long as they have the same active ingredients ("panadol allergy sinus" isn't Panadol)
      const cand = (byFirst.get(toks[0]) || []).filter((x) => (x === k || x.startsWith(k + ' ')) && fits(names[x], d));
      if (cand.length) hit = { k, cand };
    }
    if (!hit) { missed.push(b + ' (' + d + ')'); continue; }
    const set = ingSet(names[hit.cand[0]]);
    const keys = hit.cand.filter((x) => ingSet(names[x]) === set);
    // shown as the PBS writes it, without the strength ("Diabex XR", "Seroquel", "Augmentin Duo Forte")
    const shown = b.replace(/[-\s]+[\d.,/]+\s*(mg|ug|mcg|g|ml|%)?(\/[\d.,]+\s*(mg|ug|mcg|g|ml)?)?$/i, '').split(/\s+/).slice(0, hit.k.split(' ').length).join(' ');
    const e = out.get(shown) || out.set(shown, { set, keys: new Set() }).get(shown);
    keys.forEach((x) => e.keys.add(x));
  }
  const common = {};
  [...out.keys()].sort((a, b) => a.localeCompare(b)).forEach((k) => { const e = out.get(k); common[k] = [e.set.split(',').map(Number), [...e.keys].sort()]; });
  return { common, schedule: [...schedules].join(', '), missed };
}

/* ---------- run on its own ---------- */
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const OUT = path.join(REPO, 'RAYDAR medicines.json');
  const a = process.argv.indexOf('--items');
  const file = a > 0 ? path.resolve(process.argv[a + 1]) : path.resolve(REPO, '..', 'items.csv');
  if (!existsSync(file)) { console.error('No items.csv at ' + file + '\nPass --items <path to the PBS items.csv>.'); process.exit(1); }
  const dict = JSON.parse(readFileSync(OUT, 'utf8'));
  const { common, schedule, missed } = commonBrands(csv(file), dict);
  if (dict.version && dict.version.pbs && schedule !== dict.version.pbs) {
    console.error('! items.csv is PBS schedule ' + schedule + ' but the dictionary was built from schedule ' + dict.version.pbs + '. Use the items.csv from the same month.');
    process.exit(1);
  }
  const before = Object.keys(dict.common || {});
  dict.common = common;
  // a new build date, so this dictionary wins over an older copy in a studies folder (src/esource/studies.js)
  dict.version = Object.assign({}, dict.version, { items: schedule, built: new Date().toISOString().slice(0, 10) });
  if (!/common:/.test(dict._about)) dict._about += ' common: original brand (PBS innovator) → [ingredient numbers, dictionary names].';
  writeFileSync(OUT, JSON.stringify(dict) + '\n');
  const now = Object.keys(common);
  console.log('Common brands from ' + path.basename(file) + ' (PBS schedule ' + schedule + '): ' + now.length + ' brands, ' + new Set(Object.values(common).map((v) => v[0].join(','))).size + ' medicines.');
  const added = now.filter((k) => !before.includes(k)), gone = before.filter((k) => !now.includes(k));
  if (before.length) console.log('  ' + added.length + ' new' + (added.length ? ': ' + added.slice(0, 20).join(', ') : '') + '; ' + gone.length + ' gone' + (gone.length ? ': ' + gone.slice(0, 20).join(', ') : ''));
  console.log('  ' + missed.length + ' original brands the dictionary doesn\'t know by that name (left out), e.g. ' + missed.slice(0, 8).join('; '));
}
