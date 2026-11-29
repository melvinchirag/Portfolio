/* ============================================================================
 * desktopBreak.ts: the live state of the desktop hero "break" (Melvin, 2026-11-20)
 * ----------------------------------------------------------------------------
 * On desktop and tablet the big mask BREAKS when the visitor scrolls on from the
 * Name, and three smaller masks (DesktopTrio.tsx) take over.
 *
 * STAGE 3 (2026-11-29, docs/HOME-SCENE-PLAN.md). The break used to be one clock
 * that ran in time from the first sign of scroll. It is now two things:
 *   shatter  runs on its own clock (SHATTER_SECS) once the Name's rest zone is
 *            left, and back (MERGE_SECS) when the page returns to it. This is
 *            the face coming apart: the mask break (MaskField.tsx, PEEL_GLSL).
 *   travel   follows the SCROLL: the freed particles ride a sine wave across
 *            the screen and condense into the three masks as the page reaches
 *            Projects. Scrolling back plays it backwards.
 * `amt` is kept for everything that asked "how broken is it" before (0.2 of it
 * is the shatter, 0.8 the travel), so those readers did not change.
 * Positions are in stops: pos = heroScroll.progress * 3; the Name rests to 0.27.
 *
 * Same pattern as heroScroll.ts: one mutable object, written by MaskParticles'
 * frame loop, read by the trio and the shaders. Not React state.
 * ========================================================================= */

import { isPreview } from '../boxStyle'

/** The shatter starts once the page is past this, and re-forms below SHATTER_OFF. */
export const SHATTER_ON = 0.285
export const SHATTER_OFF = 0.255
/** The flock's travel runs between these two positions (Projects rests from 0.73). */
export const TRAVEL_FROM = 0.3
export const TRAVEL_TO = 0.7
/** Seconds for the face to come apart, and to re-form. */
/** Preview links only: ?slow plays the shatter five times slower, to study it. */
const SLOW = isPreview && typeof location !== 'undefined' && new URLSearchParams(location.search).has('slow') ? 5 : 1
export const SHATTER_SECS = 1.0 * SLOW
export const MERGE_SECS = 0.9 * SLOW
/** Kept for older callers: about how long the whole break takes at a wheel's pace. */
export const BREAK_SECS = 1.6

export const desktopBreak = {
  /** True when the trio feature is on (desktop/tablet, motion allowed). */
  enabled: false,
  /** Latched trigger with hysteresis. */
  broken: false,
  /** 0 = whole big mask, 1 = three formed masks. 0.2 shatter + 0.8 travel. */
  amt: 0,
  /** 0..1: the face coming apart, on its own clock. */
  shatter: 0,
  /** 0..1: the flock's way to the three masks, from the scroll. */
  travel: 0,
  /** 0..1 while the page is still inside the Name's rest zone: the face tenses
   *  before it breaks, so the first scroll is answered at once. */
  charge: 0,
  /** Seconds the trio has been settled in the broken state. */
  settle: 0,
  /** Has the first evaluation happened (a page restored mid-scroll skips the replay). */
  inited: false,
}

/** The old "break on the first sign of scroll" kick. The Name rests first now, so
 *  nothing is latched; kept as a no-op so MaskField's install and removal stand. */
export function installBreakKick(): () => void {
  return () => {}
}

export function stepDesktopBreak(dt: number, progress: number, armed: boolean) {
  const b = desktopBreak
  if (!b.enabled) {
    b.amt = b.shatter = b.travel = b.charge = 0
    b.broken = false
    return
  }
  if (!armed) return
  const pos = progress * 3
  const want = Math.min(1, Math.max(0, (pos - TRAVEL_FROM) / (TRAVEL_TO - TRAVEL_FROM)))
  if (!b.inited) {
    b.inited = true
    if (pos > SHATTER_ON) {
      b.broken = true
      b.shatter = 1
      b.travel = want
      b.amt = 0.2 + 0.8 * want
      b.settle = 14
      return
    }
  }
  if (!b.broken && pos > SHATTER_ON) b.broken = true
  else if (b.broken && pos < SHATTER_OFF) b.broken = false
  if (b.broken) {
    b.shatter = Math.min(1, b.shatter + dt / SHATTER_SECS)
    b.settle += dt
  } else {
    b.shatter = Math.max(0, b.shatter - dt / MERGE_SECS)
    b.settle = Math.max(0, b.settle - dt * 2)
  }
  // The flock cannot leave before the face has come apart, and it eases after
  // the scroll, so a jump (a page dot) still reads as a flight.
  const allowed = Math.min(want, Math.max(0, (b.shatter - 0.35) / 0.65))
  b.travel += (allowed - b.travel) * (1 - Math.exp(-dt * 9))
  if (Math.abs(allowed - b.travel) < 0.0005) b.travel = allowed
  b.amt = 0.2 * b.shatter + 0.8 * b.travel
  // Tension while still at rest on the Name: rises with the scroll, gone once it breaks.
  const tense = b.broken ? 0 : Math.min(1, Math.max(0, pos / SHATTER_ON))
  b.charge += (tense - b.charge) * (1 - Math.exp(-dt * 8))
}
