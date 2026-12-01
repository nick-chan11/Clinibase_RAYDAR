# Handoff: RAYDAR 2.9 → 2.12 (search, test mode, branding, travel, list check)

**Created:** 1 Dec 2026
**Branch:** `claude/bold-fermi-p92ac0` (24 commits ahead of `main`; nothing merged to `main`; working tree clean)
**Session:** 25 Nov – 30 Nov 2026

---

## Summary

RAYDAR went from 2.8 to 2.12 on the development branch, through mockup rounds the user chose from (CLAUDE.md:
"Design changes get a mockup first"). 2.12 is built, tested and pushed. It was updated in place several times at the
user's request ("overwrite 2.12"). The latest item is a ft/in height converter in Quick check. Open items: V175-001's
only cohort has passed, the team lead's identity-verification decisions, and the Commute Finder inside RAYDAR (later).

---

## Work Completed (all on the branch, all tests passing)

- [x] **2.9:** med log name suggestions stay open on an exact name; Tab fills the highlighted suggestion.
- [x] **2.10:** prohibited-list search suggests as you type, with tags (Drug class; Active ingredient(s); Same as),
      no "Common brands" yet; Frequency field in the med log (PDF, Dr enquiry and import too); Enter on a suggestion
      only fills it (it used to add the row too); **test mode** (pink banner, frame, TEST- PDFs); **Clinibase branding
      option A** (palette, Fira Sans bundled offline, logo in header, admin and PDF); Mounjaro (tirzepatide) caught by
      "GLP-1 or GIP drugs" items (`groupWords` "gip" → A10BX16 in `RAYDAR medicine extras.json`).
- [x] **2.11:** test mode keeps the dates and study info ("Go to questions", "Dates and study info"); participant
      details (name, phone, email required; postcode optional; never saved to files); **Travel (G1)**: Google Maps
      directions in its own window; **Check a list** (one medicine per line); header floats and slides, which fixed
      the scroll jump at the bottom.
- [x] **2.12:** Travel fixed (empty list in the built file next to an old `_system` bundle; list hidden under boxes);
      section notice (F1); details asked for at Finish for bookings only; postcode saved in the callback PDF;
      editable postcode in every Travel list plus "Travel · add postcode" in the header (also in the slim header);
      Check a list asks "Add these N to the med log?" straight away, and the med log offers "Fill in details, one by
      one"; Medications search shows only the typed medicine (no list-word rows matched on headings: the OLX Minoxidil
      noise); **ft/in → cm height in Quick check** (latest commit `6bc8e92`).
- [x] Mockup pages saved under `raydar-app/mockups/` and published as artifacts (links below).
- [x] Team-lead doc on verifying the identity check (Claude Docs, link below).
- [x] Old builds archived under `ARCHIVE RAYDAR versions/RAYDAR 2.x/` (the user's convention).

### Key Decisions

| Decision | Rationale | Alternatives |
| --- | --- | --- |
| Travel = Google Maps directions window (G1) | No key, no cost, no install; works for everyone | G2: Commute Finder times inside RAYDAR (later; H1 extension fetches, or H2 a Clinibase service) |
| Commute Finder's Google keys never go into RAYDAR or the repo | RAYDAR is shared on Dropbox; the keys would be readable | H3 (key in file): rejected |
| Name/phone/email stay on screen only; required for bookings only (Finish blocks Save PDF) | No participant data in files (CLAUDE.md) | Blocking "Confirm identity": not chosen |
| Site addresses in `RAYDAR study settings.json` → `sites`; scan locations → `studies[file].locations` (quoted) | User gave the 3 site addresses; the eSource is the source for the rest | — |
| Travel falls back to `BUILT_SETTINGS` | Folders published before 2.11 have no `sites` | — |
| Header keeps its full space (`#h` min-height `--hhf`); `#hin` slides | Slimming changed the page height, so the scroll jumped by ±106 px | — |
| Short pages (scroll room ≤ 260 px) keep the full header | Avoids a blank gap under a slim header | — |
| Version: 2.12 updated in place since its first build | User asked ("overwrite the current code in 2.12") | Bumping to 2.13 (offered, declined) |

---

## Files Affected (main ones; see `git log main..HEAD --stat`)

### Created

- `raydar-app/src/views/TestMode.jsx` – test mode banner, entry and identity card
- `raydar-app/src/views/Travel.jsx` – Travel button and popover (portal, fixed position), `placesFor`, `mapsUrl`, `TravelChip`, `QuestionTravel`, editable `PostcodeBox`
- `raydar-app/src/views/ListCheck.jsx` – Check a list panel and add-to-med-log prompt
- `raydar-app/src/medicines/list.js` – `splitLine`, `matchName`, `readList`, `logEntry`, `showName`
- `raydar-app/src/views/Logo.jsx` – Clinibase logo (from `Clinibase Branding/.../CLINIBASE LOGO BW.svg`)
- `raydar-app/src/fonts.css` – Fira Sans woff2 (latin 400–700) from `@fontsource/fira-sans`
- `raydar-app/PIPELINE.md` – queued work and decisions (read this first)
- Tests: `scripts/tests/suggest.mjs`, `testmode.mjs`, `scroll.mjs`, `details.mjs`

### Modified

- `raydar-app/src/engine/store.js` – `EF` (+`fr`), `FLD`, `eParts`, test mode (`tm`, `tmAll`, `tmReady`, `HID`/`isHiddenQ`, `qset`, `psDone`, `preqDone`, `startq`, `qoff`), `detailsLeft`, `reditAt`, `listTodo`, `fillNext` (`fillstart`), new state keys (`nm ph em pc tvOk rqHi rmode rlist rlRes rlPick rlAdded rlNo filling fillDone`)
- `raydar-app/src/App.jsx` – `e.defaultPrevented` guard in `onKey`; header `#h`/`#hin` with `--hh`/`--hhf` and the slide animation; slim threshold
- `raydar-app/src/views/Medicines.jsx` – `NameField`, `ListField` (Frequency), `MedLookup` rewritten (suggestions with tags), `lookupKeyDown`
- `raydar-app/src/medicines/dict.js` – `classOf` (+`CLASS_WORDS`), `sameAs`, `lookupList`, `entryOut` adds `ii`
- `raydar-app/src/views/Rail.jsx` – Search one / Check a list; ProRows only for unrecognised names; Travel link per study
- `raydar-app/src/views/MedLog.jsx` – `ProRows` matches names from word starts (not headings); fill-in strip; Frequency
- `raydar-app/src/views/Intake.jsx` – identity details, `HeightBox` (ft/in), Travel row in Quick check
- `raydar-app/src/views/PreScreen.jsx` – test mode strip and toolbar, hidden-question marker, `SectionNote`, `QuestionTravel`
- `raydar-app/src/views/Finish.jsx` – `NeedDetails`; Save PDF blocked for bookings without details
- `raydar-app/src/pdf/report.js` – logo; TEST stamp and file name; `fr` and `pc` saved and imported; `test_mode` meta
- `raydar-app/src/styles.css` – branding A tokens; many new blocks (each commented with its version)
- `RAYDAR study settings.json` – `sites`, `studies[...].locations`
- `RAYDAR medicine extras.json` – `groupWords` "gip"
- `CLAUDE.md`, `.claude/skills/raydar-release/SKILL.md` – the new test commands
- `raydar-app/README.md` – "New in 2.9 / 2.10 / 2.11 / 2.12"

---

## Things to Know

### Gotchas

- **The repo has a published studies bundle in `_system/` (dated 25 Nov).** A built RAYDAR file next to it loads that
  bundle's settings, which have no `sites`. Travel uses `BUILT_SETTINGS` as a fallback. Dev-server tests don't load
  `_system`, so always run `npm run test:offline`, which checks Travel in the built file.
- **The user's laptop keeps showing `RAYDAR quick check.json` as modified**, possibly from admin publishes into the
  same folder. They were told to `git stash` it, pull, then `git stash pop`. It was never committed.
- **`act()` in store.js is one long if/else chain:** never `return` inside a branch. Use if/else (see `startq`).
- **Tests that start a new call** must call `R.act('new')` before reading `R.S`.
- **The first test run after adding an npm package** can fail `test:studies` while Vite optimises dependencies; re-run it.
- **Two `.lc-ask` blocks exist** (Check a list and the med log strip); tests scope to `.lc .lc-ask`.
- **Dates move:** V175-001's only cohort (Day 1, Mon 30 Nov) has passed. `test:studies` now falls back to the
  study's first cohort when none is open.

### Assumptions

- Postcode → state uses the first digit (as in the Commute Finder). No postcode → suburb data (none invented).
- Drug class plain names: `CLASS_WORDS` has only A10BX16 ("GIP and GLP-1 drugs") and N02BE ("Pain and fever relief").

### Known Issues

- Dark mode: some eSource notes carry their own dark text colour ("These include the following:" in EMBOLD's
  prohibited list). Unreadable on dark. Pre-existing; not fixed.
- `classOf` for caffeine picks a dermatological ATC (shows on Panadol Extra). Minor.
- eSource errors for TST: D7261C00005 and SELENE 1 list "Semaglutide (Ozempic, Mounjaro)", but Mounjaro is
  tirzepatide. Not reported yet (`raydar-esource-report`).

---

## Current State

- **Working:** everything above; RAYDAR 2.12 (recruiter, admin, all-in-one) built at the repo root.
- **Tests (all passing at `6bc8e92`):** study:check-data, test:medicines (53), test:suggest, test:testmode,
  test:scroll, test:details, test:pdf, test:admin, test:studies, test:offline.

---

## Next Steps

### Immediate (start here)

1. **V175-001 (MEL and SYD):** its only cohort (Day 1, 30 Nov) has passed, so recruiters can't confirm dates. Ask
   the user whether it's still recruiting. If yes, get the new dates from the study notes (`raydar-cohort-dates`
   skill). If no, pause it (study settings `paused`, or the study admin).
2. **Identity verification:** wait for the team lead's answers in the doc (PID format, initials and time on the
   PDF, what happens on a mismatch, date-of-birth double entry, spot-check owner). Then mock up the chosen options
   (1, 2, 4, 5 recommended).
3. **Merge to `main`:** only when the user asks.

### Subsequent

- Commute Finder inside RAYDAR (G2): H1 (about 30 lines added to the extension so it answers RAYDAR's requests) or
  H2 (a Clinibase service holding the key). Awaiting a choice.
- "Common brands" tag: needs the PBS original-brand (innovator) file in `dict:update`, plus a hand list.
- Report the eSource errors above to TST.
- Suggest restricting the two Google keys in the Commute Finder extension (user's colleague).

---

## Related Resources

- Mockups 2.9/2.10: https://claude.ai/artifact/S8Cre9LKxVpLovyg1LgJtF
- Mockups 2.11 (and round 2): https://claude.ai/artifact/DeuBFuAr79LqjeLjViBLJy
- Mockups 2.12 updates: https://claude.ai/artifact/GejRK8f37PtTLubQ1smNPk
- Team-lead doc, identity check: https://claude.ai/artifact/P59gdsqhqQH3v39qGu2eCx
- Commute Finder extension (v1.0.9): the user uploaded `manifest.json`, `background.js` and `content.js` to the old
  session only. They are not in the repo, by design (they contain Google keys).

### Commands (from `raydar-app/`)

```bash
npm ci
npm run study:check-data && npm run test:medicines && npm run test:suggest && npm run test:testmode
npm run test:scroll && npm run test:details && npm run test:pdf && npm run test:admin && npm run test:studies
npm run build:all && npm run test:offline
```

### Searches

- `grep -n "2.11\|2.12" raydar-app/src -r`: version comments for the new code
- `grep -n "tm\b\|S.tm" raydar-app/src -r`: test mode
- `grep -n "pc\b\|S.pc" raydar-app/src -r`: postcode and travel

---

## Open Questions

- [ ] V175-001: new cohort dates, or pause?
- [ ] Team lead's identity-check decisions (see doc)
- [ ] Commute Finder later: H1 or H2?
- [ ] Release 2.12 to Dropbox, and merge to `main`?

---

## Session Notes

The user (RAYDAR lead) prefers plain-language replies, mockups before UI changes, and the exact `git` steps to pull
on a Mac. Their laptop folder is `Clinibase_RAYDAR`; they pull with `git fetch origin`,
`git checkout claude/bold-fermi-p92ac0`, `git pull`.

_Generated as a handoff for a fresh session._
