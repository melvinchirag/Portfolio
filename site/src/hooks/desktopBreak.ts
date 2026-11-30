/* ============================================================================
 * desktopBreak.ts: the live state of the desktop hero "break" (Melvin, 2026-11-20)
 * ----------------------------------------------------------------------------
 * On desktop and tablet the big mask BREAKS when the visitor scrolls on from the
 * Name, and three smaller masks (DesktopTrio.tsx) take over.
 *
 * STAGE 3 (2026-11-29, docs/HOME-SCENE-PLAN.md). The break used to be one clock
 * that ran in time from the first sign of scroll. It is now two things:
 *   shatter  follows the SCROLL from pos SHATTER_FROM to SHATTER_TO (it ran on
 *            its own clock until 2026-11-29; Melvin: scrollytelling only, the
 *            same forwards and backwards). SHATTER_SECS is unused now. This is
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
import { DESK_GAP, DESK_HOLD } from './heroScroll'

/* All in the gap after the Name (DESK_HOLD to 1 - DESK_HOLD), as shares of it,
 * so they keep pace with the pane (2026-11-29, even timing): the face comes
 * apart over the first 40%, the flock flies from 30% and the three masks are
 * whole at 98%, just before Projects rests. */
/** The shatter starts once the page is past this, and re-forms below SHATTER_OFF. */
export const SHATTER_ON = DESK_HOLD + 0.015
export const SHATTER_OFF = DESK_HOLD - 0.015
/** The flock's travel runs between these two positions. */
export const TRAVEL_FROM = DESK_HOLD + 0.3 * DESK_GAP
export const TRAVEL_TO = DESK_HOLD + 0.98 * DESK_GAP
/** The face comes apart over this stretch of the scroll. */
export const SHATTER_FROM = DESK_HOLD
export const SHATTER_TO = DESK_HOLD + 0.4 * DESK_GAP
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
      b.shatter = Math.min(1, Math.max(0, (pos - SHATTER_FROM) / (SHATTER_TO - SHATTER_FROM)))
      b.travel = want
      b.amt = 0.2 + 0.8 * want
      b.settle = 14
      return
    }
  }
  // SCROLLYTELLING ONLY (2026-11-29): the break is no longer a timed event.
  // The face comes apart as the page scrolls on from the Name, the flock flies
  // as it scrolls on, and scrolling back re-forms the face the same way.
  b.broken = pos > SHATTER_ON
  b.settle = b.broken ? b.settle + dt : 0
  b.shatter = Math.min(1, Math.max(0, (pos - SHATTER_FROM) / (SHATTER_TO - SHATTER_FROM)))
  b.travel = want
  b.amt = 0.2 * b.shatter + 0.8 * b.travel
  // Tension while still at rest on the Name: rises with the scroll, gone once it breaks.
  const tense = b.broken ? 0 : Math.min(1, Math.max(0, pos / SHATTER_ON))
  b.charge += (tense - b.charge) * (1 - Math.exp(-dt * 8))
}
