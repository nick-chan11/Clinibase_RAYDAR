# Handoff: RAYDAR 2.13 → 2.14 (all-in-one), study admin, workshop prep

**Created:** 8 Dec 2026
**Branch:** `claude/bold-fermi-p92ac0` (pushed, last commit `45fc50d`). Nothing from 2.13 or 2.14 is on `main`; merge
only when asked.
**Previous handoffs:** `HANDOFF_RAYDAR_2_13_12_01.md` (V175 schedule, colour mockup start), `HANDOFF_RAYDAR_2_12_12_01.md`.

Start by reading this, then `CLAUDE.md` (new rule: **only the all-in-one file** is built for now), `raydar-app/README.md`
("New in 2.14" and "New in 2.13") and `raydar-app/PIPELINE.md`. Run `npm ci` in `raydar-app/`.

---

## Summary

1. **2.13** (built, all three files): Clinibase colours light and dark, clearer text (14px base, 12px minimum, 1px borders),
   navy header, motion fixes, common brands from the PBS `items.csv`, full-width date of birth. Mockups:
   https://claude.ai/artifact/S8w9qBzuLjGcuY3LQkL1m9 (copy in `raydar-app/mockups/2026-12 RAYDAR 2.13 colours/`).
2. **2.14** (study admin): ready-made sets, call script templates, card delete and multi-select, notes beside questions,
   save draft, folding panels, back to the draft from preview, faster prohibited lists. Built as all three files once
   (`1cff1c7`); since then **only `RAYDAR_2.14_All-in-one.html` is rebuilt** (user's instruction, 3 Dec). The separate
   `RAYDAR_2.14.html` and `RAYDAR_2.14_Admin.html` in the repo are older than the all-in-one; leave them.
   Mockups: https://claude.ai/artifact/CAwXFsPKmkZGiM1CMwFPBk (boards 1–7; copy in
   `raydar-app/mockups/2026-12 RAYDAR 2.14 study admin/`).
3. **All-in-one 2.14 additions:** admin passcode, prohibited-list table improvements, drug-class rule-out with exceptions,
   pasted lists kept in settings, studies that fail to load named on screen, connecting the JSON folder directly.
4. **Workshop** (user's next step): 30 minutes, about 10 recruiters, findings for their TL. Plan and 3 participant cards
   drafted in chat (below); the user hasn't approved the cards or asked for printable versions yet.

---

## Work completed (since the 2.13 handoff)

- **Common brands:** `npm run dict:brands -- --items <items.csv>` (`scripts/tools/medicines-brands.mjs`, also run by
  `dict:update` when `items.csv` sits with the PBS files). 909 brands, 764 medicines, PBS schedule 4753. Stamps
  `version.built` so the new dictionary beats an older copy in a studies folder (that older copy hid common brands).
  `items.csv` was uploaded to a past session only; it's never in the repo.
- **Ready-made sets** (`src/admin/presets.js`, `presets.json`, wording copied from the eSource): follow-ups, holidays
  (EMBOLD's question; recruiters get a Visit calculator button), contraception (women EMBOLD, men EQ; same-sex men finish;
  tied to the study's sex question), conclusion and referral (EMBOLD). Call script templates: opening (asks protocol,
  sponsor, phase), Study Drug and Design, Study Duration and Scheduling, Reimbursement, Disclosure (15/20 files' wording).
- **Builder:** delete on the card with Undo, tick several (move to section, up/down, save as block, delete, one "show when"
  rule together), "Add a follow-up", notes and hints beside their question, folding panels, Save draft with time.
- **Undo** covers settings too (`ws.js` `snap`/`restore`), so prohibited-list changes undo.
- **Preview:** "Back to editing" returns to the last tab; publish offers "Keep editing". The user said leaving preview
  went to the studies list; never reproduced (it works in both files); the publish jump was the one cause found.
- **Passcode:** 4 digits, default 1234 (`AdminApp.jsx` `DEFAULT_PIN` = SHA-256 of 1234; empty setting = 1234; `'off'`
  turns it off). Soft lock only.
- **Prohibited lists** (`src/admin/ProItems.jsx`, `src/esource/proextra.js`):
  - One table: RAYDAR's reading, examples (common brand, then single medicines, combinations last), outcome, window,
    Sure/Look at; click a row to tick; bulk outcome/window/confirm; Remove (kept as `proHide`, "Put it back").
  - Paste a list → previews each line → `settings.proAdd` (never into the questions). Old pastes in a question section
    get a "Move to the prohibited list" button.
  - Rule out a drug class: search (ATC groups + everyday words, `CLASS_WORDS`), medicines listed with common brands,
    untick = exception (`not`, `notWhy` on the item). `checkMed` returns "allowed, an exception" unless another item
    still excludes it (EMBOLD's eSource excludes sertraline itself).
  - Copy confirmed items from another study (same wording); shared library (`proLibrary` in settings).
  - `applyProSettings` (proextra.js) is used by both the live studies and the admin draft; removed items also leave the
    eSource notes shown in the recruiter's Prohibited list panel.
- **Robustness:** a study that can't load is named on screen (`StudyProblems` in `src/views/PreviewBar.jsx`); a settings
  problem never drops a study. Connecting the "Pre-screening eSource JSONs" folder itself now reads its files
  (`folder.js` `readFolder`/`readPicked`).
- 2.13 admin header logo was white on white: fixed.

### Key decisions

| Decision | Why |
| --- | --- |
| Only the all-in-one file is built | User, 3 Dec: "only alter the all in one RAYDAR" (in CLAUDE.md and `raydar-release`) |
| Pasted and class items live in study settings | eSource stays TST's wording; question sections aren't touched |
| Removed items hidden (`proHide`), eSource untouched | Same reason; recoverable |
| Exceptions don't override other items | A medicine still excluded by the eSource stays excluded |
| Contraception set: same-sex men finish; vasectomy/sperm question left as is | User's answers, 2 Dec |
| Holiday wording: EMBOLD's "would interfere with the study visits we have discussed" | User said yes |

---

## Open problems and things to know

- **"All studies missing" on the user's Mac** (all-in-one, studies list): never reproduced. Tried: file alone, next to
  `_system`, a filled test folder with 2.14 changes published. Added the on-screen note for unreadable studies. Then the
  user reported the same on **another computer** after connecting a folder holding only the JSON files: the likely cause
  (fixed in `45fc50d`). Ask whether it's solved with the new file; if not, ask for the red note / "Where studies live" box
  / Chrome console lines starting "RAYDAR".
- **Not built, waiting on the user:** board 7 "Allowed when stable" (e.g. antidepressants allowed after 6 months on the
  same dose; uses the med log's start date and asks the recruiter). The user hasn't approved it yet.
- **Dropbox studies folder:** copy `RAYDAR medicines.json` (common brands), `RAYDAR cohort dates.json` and
  `RAYDAR visit schedules.json` (V175 rolling schedule) in, then publish once from the study admin. Until then
  recruiters reading the folder see the old V175 30 Nov cohort and no common brands. `RAYDAR study settings.json` in the
  repo still has `"adminPin": ""` (now means 1234).
- **V175 eSource** still asks about "Monday the 30th of November": for TST, never reworded in RAYDAR.
- **Workshop cards (drafted, not approved):** A = EMBOLD should book (F, 52, BMI 33.1, Coversyl, postmenopausal).
  B = EMBOLD medicine catch (M, 45, Ozempic 2 months, Lipitor 40 mg → weight-loss med question, Incretins, atorvastatin
  > 20 mg/day). C = FB102-701 MEL doctor check (F, 34, alopecia areata, Nizoral shampoo 2 weeks ago → "make a note,
  assessed", Microgynon). Test PIDs `p123456_0001`–`0003`. Next: printable cards + answer key, feedback form, one-page
  TL report template, if the user wants them. The user should run all three cards in the all-in-one first.
- `test:studies` failed once on PRA-216-101 SYD (stuck at question 101), passed every rerun: a timing flake.
- Design canvases: don't screenshot/verify unless the user asks (the type's rule). The second canvas's id is
  `5a77d1c1-…` in view-context messages.
- `.claude/skills/charles-design-tips` and `charles-ux-animation` are real folders now (user commit `23d11b0`).

---

## Commands (from `raydar-app/`)

```bash
npm ci
npm run study:check-data && npm run test:medicines && npm run test:suggest && npm run test:testmode
npm run test:scroll && npm run test:details && npm run test:pdf && npm run test:admin && npm run test:studies
npm run build:combined && npm run test:offline -- --all-in-one     # all-in-one only, for now
npm run dict:brands -- --items <path to PBS items.csv>              # common brands, same PBS month as the dictionary
```
`test:admin` enters the passcode 1234 and covers the 2.14 admin features.

## Session notes

The user (RAYDAR lead) wants plain-language replies, mockups before UI changes (they've sometimes asked to build
directly, e.g. drug classes), and exact git steps for their Mac (folder `Clinibase_RAYDAR`: `git fetch origin`,
`git checkout claude/bold-fermi-p92ac0`, `git pull`).
