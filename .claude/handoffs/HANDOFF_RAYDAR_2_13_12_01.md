# Handoff: RAYDAR 2.12 → 2.13 (V175 schedule, colour mockups, skills)

**Created:** 1 Dec 2026
**Branch:** `claude/bold-fermi-p92ac0` (pushed; `main` is at `0df2ed3`, two commits behind the branch: the email fix and the user's skill commits)
**Previous handoff:** `.claude/handoffs/HANDOFF_RAYDAR_2_12_12_01.md` (still valid for 2.9–2.12 background)

---

## Summary

V175-001 was switched from a fixed 30 Nov cohort to a rolling visit schedule and merged to `main`. The email and phone
boxes on the identity check were made as wide as Full name and PID (pushed to the branch, not yet on `main`). The user
added two skills (`charles-ux-animation`, `charles-design-tips`) and started a new session so they load. In progress:
a **colour mockup** for light and dark mode (the user asked: clear, legible, contrasting, easy on the eye; keep Fira
Sans; adjust colours and get creative within the Clinibase branding so it "pops"). Nothing in the app's colours has
been changed yet: CLAUDE.md requires a mockup choice first.

---

## Work Completed

- [x] **V175-001 (MEL and SYD) is rolling:** removed both entries from `RAYDAR cohort dates.json`; added schedule `v175`
      to `RAYDAR visit schedules.json` (+ `byCode` `V175-001`), from the eSource "Study Schedule" notes: screening up
      to 28 days; Day 1; Day 2; Day 3 telehealth (phone; "only if the protocol requires it" per the reimbursement note);
      Day 8 ±1; Day 15 telehealth; Day 29 ±2; Day 90 ±7; Days 180, 270, 365 ±14. Commit `0df2ed3`, merged to `main`
      (fast-forward) at the user's request.
- [x] **Email/phone box width:** `raydar-app/src/styles.css` lines 7, 93, 94: `input[type=email]` and
      `input[type=tel]` added to the input rules (border, 30px height, 12px, width 100%). They were missing, so they
      showed at the browser default width. Commit `bad3637` (branch only).
- [x] 2.12 rebuilt; all tests passed after each change.
- [x] Checked `items.csv` (PBS schedule 4753, uploaded by the user to the old session only; not in the repo, by design).
- [x] Colour mockup started: Design canvas https://claude.ai/artifact/S8w9qBzuLjGcuY3LQkL1m9 with two artboards
      (light and dark question screen). Source copied to `raydar-app/mockups/2026-12 RAYDAR 2.13 colours/`
      (`canvas.json`, `Main.dc.html` = the screen with a `mode` prop, `Dark.dc.html` = imports Main with mode dark).
      Logo assets uploaded to the canvas: white letters `/_blob/9951979118e7f583521354dc2d89b500`, navy letters
      `/_blob/f503748d22b74f7dcaff633090d1d204`.

### Key Decisions

| Decision | Rationale | Alternatives |
| --- | --- | --- |
| V175-001 uses a rolling schedule | User: "not a cohort based study, it's a day visit schedule" | Pause it; new cohort dates |
| Day 1 at least 1 day after screening | Notes don't say same-day is allowed (same as other schedules) | 0 days |
| Email fix shipped without a mockup | User asked for it directly; it makes the box match the others | Mockup first |
| Proposed palette (below) | All text pairs ≥ 4.5:1; Clinibase Blue `#00AFF5` (2.5:1 on white) used only for lines, rules, focus, progress, never text | Branding A as it is |

---

## The proposed palette (in the mockup's `Main.dc.html` helmet, `.m-light` / `.m-dark`)

Light: page `#ebf0f5`, cards `#fff` (1px `#d3dce6`, soft navy shadow), ink `#0f1e33` / `#3f4f64` / `#56657a`, header
band navy `#0d3060` with a 3px Clinibase Blue line and white logo, "2.13" in `#5fd0fb`, Finish call = Clinibase Blue
with navy text `#04213a`, links `#00669c`, buttons `#0070ad`, selected `#e3f5fd`, Say card `#f2fafe`/`#9fdcf7`,
Recruiter-only card `#fff7e8`/`#efc77c`, ok/warn/bad text `#2e6410`/`#7a4806`/`#9b2222` on tints.
Dark: page `#08111f`, cards `#111d31`/`#17263f`, lines `#26364f`/`#3b4d6a`, ink `#eef4fb`/`#bcc9d9`/`#96a6bb`, links
`#5fd0fb`, buttons `#00aff5` with `#04213a` text, selected `#0b3552`, statuses `#a6db7a`/`#f6c46f`/`#f6a7a7`.
Also: base text 14px (from 13), 1px borders (from 0.5px), answer buttons 48px tall, current step navy number with a
blue underline, done steps green. Contrast ratios were checked: 5.2–16.8:1 light, 6.6–15.3:1 dark. Pink `#DD0881` stays
for test mode only.

---

## Things to Know

- **The Dropbox studies folder overrides the built file.** Until someone copies `RAYDAR cohort dates.json` and
  `RAYDAR visit schedules.json` into the Dropbox studies folder and publishes once from the study admin (publishing
  rewrites `_system/raydar_studies.js` from the folder's JSON files: `writeBundle` in `src/esource/folder.js`),
  recruiters still see V175's 30 Nov cohort. The repo's own `_system/` bundle (25 Nov) is stale too. User was told.
- **RAYDAR already has a motion layer built to charles-ux-animation** (`src/styles.css` "Motion layer", `src/motion/`
  tokens and components). What 2.9–2.12 added has no motion: the Travel popover (`src/views/Travel.jsx`), the
  "Add these N to the med log?" prompt (`ListCheck.jsx`), the med log fill-in strip (`MedLog.jsx`). Other gaps vs the
  skill: exits use `--ease-in` (skill now says ease-out for exits; never ease-in), press scale .96 (skill .97), the
  `rd-ready` step pulse uses the old blue `rgba(55,138,221)` and runs 1.2s × 2 on every stage change (too much for
  something seen many times a day), `hfade` uses the `ease-out` keyword, `.coltog` uses raw `.12s`, icon hit areas
  36px (skill: 40px mouse-only). Present these as proposals with the mockup, don't just change them.
- **The eSource for V175 still asks** "come into the clinic on Monday the 30th of November … Can I confirm that you can
  make it to the clinic on that day?" (both sites). Never reword it in RAYDAR; it's for TST.
- **Common brands:** `items.csv` has `innovator_indicator` (and `originator_brand_indicator`, which misses e.g.
  Ozempic). innovator gives Lipitor (atorvastatin), Zoloft (sertraline), Ozempic (semaglutide), Diabex (metformin;
  Diaformin would go in the hand list). Running `npm run dict:update` needs all five source files from the same PBS
  month (schedule 4753): the AMT file, `amt-items.csv`, `item-atc-relationships.csv`, `atc-codes.csv`, `items.csv`.
  They are on the user's Mac in `Clinibase RAYDAR/`, never in the repo.
- `raydar-app/.DS_Store` came back in the user's skill commit (`ad3332a`); harmless, can be removed.
- The design canvas's instructions say not to verify/screenshot unless the user asks.

---

## Current State

- Tests (all passing at `bad3637`): study:check-data, test:medicines, test:suggest, test:testmode, test:scroll,
  test:details, test:pdf, test:admin, test:studies, build:all, test:offline.
- `study:report --all`: KT502 (Veritus) has no dates; V175 has no age range in its DOB question (two age groups,
  18–49 and 60–84, are only in a note); 25 studies have answers without outcome markers.

---

## Next Steps

### Immediate (start here)

1. **Read both new skills** (`.claude/skills/charles-design-tips`, `.claude/skills/charles-ux-animation`) and run
   charles-design-tips in review mode on the mockup's palette and layout; adjust the mockup where it finds problems.
2. **Finish the mockup:** add `Identity.dc.html` (light) and `IdentityDark.dc.html` (already in `canvas.json` at
   y 1200) showing the identity check with Email and Phone full width (layout: see
   `raydar-app/mockups/2026-11 RAYDAR 2.11/img/id-fields.jpg` and `src/views/Intake.jsx` lines 54–100). Use real
   eSource wording only (the question screen uses EMBOLD's Camberwell question). Publish to the same canvas URL with
   `root` = a folder holding `project/` (copy the files from the repo mockups folder into a scratchpad `project/`).
   Consider a third artboard with the motion proposals (or list them in the reply).
3. **Show the user and wait for their choice** before changing `src/styles.css` tokens (light `:root` line 2 and
   dark `#rd.dk` line 47), then build as 2.13 (`raydar-release` skill), test light and dark at 1280 and 1440px.

### Subsequent

- Common brands, once the user provides the other four PBS/AMT files (or they run `dict:update` on their Mac).
- Merge the branch to `main` again when asked (the email fix is not on `main`).
- From the earlier improvements list: warn when a study's dates run out (EQ 9 Dec, SUN 15 Dec, CORSERA 21 Jan);
  KT502 rolling schedule (needs visit windows from the user); flag when Dropbox data is older than the built file;
  add 2028 VIC/NSW public holidays; a `test:all` script; dark-mode eSource text colours; TST report items.
- User said to ignore: identity-verification team-lead decisions, Commute Finder (G2).

---

## Commands (from `raydar-app/`)

```bash
npm ci
npm run study:check-data && npm run test:medicines && npm run test:suggest && npm run test:testmode
npm run test:scroll && npm run test:details && npm run test:pdf && npm run test:admin && npm run test:studies
npm run build:all && npm run test:offline
npm run study:report -- "pre-screening" --all
```

## Session notes

The user (RAYDAR lead) wants plain-language replies, mockups before UI changes, and exact git steps for their Mac
(folder `Clinibase_RAYDAR`: `git fetch origin`, `git checkout claude/bold-fermi-p92ac0`, `git pull`).
