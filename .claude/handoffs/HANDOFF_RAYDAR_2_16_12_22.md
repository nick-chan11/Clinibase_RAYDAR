# Handoff: RAYDAR 2.16 (all-in-one)

**Created:** 22 Dec 2026
**Branch:** `claude/bold-fermi-p92ac0` (pushed). Nothing from 2.13 onwards is on `main`; merge only when asked.
**Earlier handoffs (still valid for background):** `HANDOFF_RAYDAR_2_14_12_08.md` (2.13–2.14: colours, study admin,
prohibited lists, passcode, workshop prep), `HANDOFF_RAYDAR_2_13_12_01.md`, `HANDOFF_RAYDAR_2_12_12_01.md`.

Read this, then `HANDOFF_RAYDAR_2_14_12_08.md`, then `CLAUDE.md` (rule: **only the all-in-one file** is built for now)
and `raydar-app/README.md` ("New in 2.16" and "New in 2.15" at the top). Run `npm ci` in `raydar-app/`.

---

## Where RAYDAR stands

- **Current file:** `RAYDAR_2.16_All-in-one.html` (repo root). The 2.14 and 2.15 all-in-one files are in
  `ARCHIVE RAYDAR versions/`. The separate `RAYDAR_2.14.html` and `RAYDAR_2.14_Admin.html` in the root are old: leave
  them until the user asks for the two-file setup again.
- **2.15** (built 9 Dec in another session, no handoff written): text size sliders (Body text and Headings, in Tools;
  `fz(n)` in `src/views/fz.js`, `--k`, `--fh`), clickable step headings, coloured side panel heading bands, questions
  toolbar with the section as a heading plus a slim row of section buttons, Tools and Guide as drop-downs from the
  header. Mockups: `raydar-app/mockups/2026-12 RAYDAR 2.15 headings/`, https://claude.ai/artifact/U9AERFr5EpMUbcRUFMQV8m.
- **2.16** (9 Dec): kept 2.15's question layout (Say box and recruiter note side by side, answers full width). Long
  eSource notes (amber box more than twice the Say box and over 320 px, e.g. SELENE 1 and 2) move into a full-width,
  three-column band under the Previous / Park / Skip buttons (`OneMode` in `src/views/PreScreen.jsx`, `.qb-band` in
  `src/styles.css`). Lexend for the spoken question, built in (`@fontsource/lexend`), no Google Fonts any more.
  Layouts B, B1 and L3 were built and then set aside for E. Mockups: "Question panel" page of the same canvas
  (`raydar-app/mockups/2026-12 RAYDAR question panel/`).
- **2.14 all-in-one work** (study admin, prohibited lists, drug classes, passcode 1234, unreadable-study note,
  connecting the JSON folder directly) is all in 2.16; details in `HANDOFF_RAYDAR_2_14_12_08.md`.

---

## Open items (status unknown since 8 Dec: ask the user)

1. **Studies missing** in the all-in-one, on the user's Mac and on a colleague's computer. Most likely cause found and
   fixed 8 Dec: the "Pre-screening eSource JSONs" folder was connected directly, which RAYDAR couldn't read until
   `45fc50d`. Ask whether it's solved. If not: the red note at the top (`StudyProblems`), the "Where studies live" box
   in the study admin, or Chrome console lines starting "RAYDAR".
2. **Recruiter workshop** (30 min, about 10 recruiters, findings for their TL). Plan given in chat; 3 participant cards
   drafted but not approved (A: EMBOLD should book; B: EMBOLD Ozempic + Lipitor 40 mg catch; C: FB102-701 MEL
   doctor check for a medicated shampoo; details in the 2.14 handoff). Offered next: printable cards with a separate
   answer key, a shared feedback form, a one-page TL report template. Recruiters can use the built-in studies; no
   folder needed. The cards' expected outcomes were checked on 2.14; rerun them on 2.16 before printing.
3. **Not built, waiting on approval:** "Allowed when stable" exceptions (2.14 mockup board 7,
   https://claude.ai/artifact/CAwXFsPKmkZGiM1CMwFPBk).
4. **Dropbox studies folder:** copy in `RAYDAR medicines.json` (common brands), `RAYDAR cohort dates.json` and
   `RAYDAR visit schedules.json` (V175 rolling schedule), then publish once from the study admin.
5. **For TST:** V175's eSource still asks about "Monday the 30th of November" (never reworded in RAYDAR).
6. Merge to `main` only when asked; the user's Mac setup is `Clinibase_RAYDAR` on this branch.

---

## Commands (from `raydar-app/`)

```bash
npm ci
npm run study:check-data && npm run test:medicines && npm run test:suggest && npm run test:testmode
npm run test:scroll && npm run test:details && npm run test:pdf && npm run test:admin && npm run test:studies
npm run test:headings
npm run build:combined && npm run test:offline -- --all-in-one     # all-in-one only, for now
```
`test:admin` enters the admin passcode 1234. When releasing: bump the version as `raydar-release` says, move the
previous all-in-one into `ARCHIVE RAYDAR versions/RAYDAR <version>/`, add "New in <version>" to the README.

## Session notes

The user (RAYDAR lead) wants plain-language replies, a mockup and their choice before any change to how RAYDAR looks
or behaves, and exact git steps for their Mac: in `Clinibase_RAYDAR`, `git fetch origin`,
`git checkout claude/bold-fermi-p92ac0`, `git pull`.
