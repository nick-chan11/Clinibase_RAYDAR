/* ─────────────────────────────────────────────────────────────
 * Motion tokens. Every duration and curve in the app comes from here
 * (the CSS layer in styles.css mirrors these names).
 * ───────────────────────────────────────────────────────────── */
export const EASE = {
  out: [0.32, 0.72, 0, 1], // appearing, responding to input
  in: [0.32, 0.72, 0, 1], // leaving: 2.13 uses ease-out here too (a slow start reads as lag; never ease-in)
  io: [0.77, 0, 0.175, 1], // moving or resizing on screen
};

// seconds
export const DUR = {
  tipIn: 0.125,
  tipOut: 0.09,
  toastIn: 0.24,
  toastOut: 0.17,
  move: 0.28, // reorders, progress fill, underline sliding between steps
  stageIn: 0.35,
  stageOut: 0.15,
  rowIn: 0.24,
  rowOut: 0.15,
  shake: 0.36,
  qIn: 0.16, // next question rises in (2.13: shown at once when answered with a key)
  qInDelay: 0.05, // ...just after the answered one starts leaving, so the two barely overlap
  qOut: 0.1, // answered question slides out
  promptIn: 0.24, // "next step" prompt rises in
  popIn: 0.18, // 2.15: Tools and Guide drop down from their header button
  popOut: 0.12,
};

/* ─────────────────────────────────────────────────────────────
 * STAGE CHANGE STORYBOARD (ms after the trigger)
 *   Identity → Quick check → Pre-screen → Finish, a few times per call
 *
 *    0ms   old stage fades out with an 8px nudge up (150ms, ease-in),
 *          lifted out of layout so the new one can take its place
 *    0ms   step underline slides to the new step (280ms, ease-in-out);
 *          a finished step's number swaps to a check (spring, no bounce)
 *    0ms   first piece of the new stage rises 8px, blur 2px → 0 (350ms, ease-out)
 *   90ms   second piece
 *  180ms   third piece, and so on
 *          repeated rows inside a piece: 40ms apart, first 6 only
 * ───────────────────────────────────────────────────────────── */
export const TIMING = { exit: 0, underline: 0, firstPiece: 0, pieceGap: 90, rowGap: 40, maxStaggered: 6 };

export const prefersReduced = () =>
  typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A tween on a named curve. Under reduced motion every animation is off, fades included. */
export const tr = (duration, ease = 'out', extra = {}) =>
  prefersReduced() ? { duration: 0 } : { duration, ease: EASE[ease], ...extra };

/** Icon swaps and anything that can be redirected mid-flight: a spring with no bounce. */
export const spring = (duration = 0.35) => (prefersReduced() ? { duration: 0 } : { type: 'spring', duration, bounce: 0 });

/* Stage entrance: split, then stagger */
export const STAGE = {
  hide: {},
  show: { transition: { staggerChildren: TIMING.pieceGap / 1000, delayChildren: TIMING.firstPiece / 1000 } },
};
export const PIECE = {
  hide: { opacity: 0, y: 8, filter: 'blur(2px)' },
  show: () => ({ opacity: 1, y: 0, filter: 'blur(0px)', transition: tr(DUR.stageIn) }),
};
export const STAGE_EXIT = () => ({ opacity: 0, y: -8, transition: tr(DUR.stageOut, 'in') });

/* ─────────────────────────────────────────────────────────────
 * ANSWER STORYBOARD (RAYDAR 2.4), dozens of times per call
 *   Answering is the most frequent action, so the next question is never held back:
 *   the store has already moved on and the next key press acts on the new question.
 *
 *    0ms   answered question keeps its picked answer (colour + check) and slides
 *          16px out the way the call is going, fading (100ms, ease-in)
 *   50ms   next question slides 16px in from the other side, fading in (220ms, ease-out)
 *          (it is already live: a key press during the slide answers it)
 *    0ms   progress fill and section counts move (280ms, ease-in-out)
 *    0ms   "Q4 recorded as No" undo bar rises 6px (220ms, ease-out)
 *          going back (Previous, Left arrow, Back) runs the same slide the other way
 *  Section list: the "ask next" highlight glides to the next row (280ms, ease-in-out)
 *  Reduced motion: all of it is instant.
 *
 * NEXT-STEP PROMPT: when a stage is complete, a prompt rises 8px and fades in (240ms, ease-out);
 *   its check pops on a spring 80ms later, and the next step in the step bar gets two soft pulses.
 * ───────────────────────────────────────────────────────────── */
export const SLIDE = 16;
export const QSLIDE = {
  // 2.13: c = { d: 1 forward or -1 back, now: answered with a key }. A key answer shows the next question at once
  // (keyboard actions repeat faster than any animation); a click gets a quick 6px rise.
  enter: (c) => (c.now ? { opacity: 1, y: 0 } : { opacity: 0, y: (SLIDE / 2.67) * c.d }),
  center: (c) => ({ opacity: 1, y: 0, pointerEvents: 'auto', transition: c.now ? { duration: 0 } : tr(DUR.qIn, 'out', { delay: DUR.qInDelay }) }),
  // the leaving copy can't be clicked
  exit: (c) => ({ opacity: 0, y: c.now ? 0 : -(SLIDE / 2.67) * c.d, pointerEvents: 'none', transition: c.now ? { duration: 0 } : tr(DUR.qOut, 'in') }),
};

/* Rows that arrive on their own (list grows, item added): 40ms apart, first 6 only */
export const rowDelay = (i) => (Math.min(i, TIMING.maxStaggered - 1) * TIMING.rowGap) / 1000;
