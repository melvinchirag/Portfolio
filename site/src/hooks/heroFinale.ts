/* ============================================================================
 * heroFinale.ts: the finale's clock (wide screens, stage 5 of the home scene)
 * ----------------------------------------------------------------------------
 * Melvin, 2026-11-28 and 29: after Story, one mask INHALES the words as glyphs,
 * opens its mouth and EATS the glass pane; the three masks line up as THREE
 * HEADS, all six eyes FLARE, they BURST across the screen, and the particles
 * sweep away SIDEWAYS (everything on this page runs sideways) as the Contact
 * section comes in from the right.
 *
 * It happens in the track's last screen (heroScroll.exit, see heroScroll.ts
 * "THE EXIT"). Scroll only STARTS it; it then runs on its own clock, `F`, in
 * seconds, because a bite and a burst have a pace of their own. While it plays
 * the page may already be at Contact: the Contact section is held off to the
 * right until the burst (paneStage.ts), so the scroll is never trapped; a
 * visitor who scrolls well into Contact anyway skips it.
 *
 * It only starts from a REST on Story (so a menu or button jump straight to
 * Contact never has to sit through it), plays once, and is armed again when the
 * page is back at Story. After it has played, the exit is plain scroll again:
 * scrolling back up slides the pane in from the left and Contact out to the
 * right, calmly, with no eating in reverse.
 *
 * Same pattern as heroScroll.ts: one mutable object. paneStage steps it (first
 * thing each frame); paneStage, DesktopTrio and ContactMaskSwarm read it.
 * ========================================================================= */

import { isPreview } from '../boxStyle'

/** The beats, in seconds from the start. */
export const FIN = {
  /** the Story words leave as glyphs, into the lead mask */
  INHALE: [0.0, 1.05],
  /** the lead mask draws back, swells and strikes at the pane */
  LUNGE: [0.7, 1.4],
  /** its face splits open ... and closes */
  MOUTH: [0.9, 1.35, 1.95, 2.25],
  /** the pane is drunk into it: first drawn out thin, then gone in one pull */
  EAT: [1.35, 1.95],
  /** the three line up side by side */
  HEADS: [2.05, 2.8],
  /** all six eyes blaze */
  FLARE: [2.6, 2.95],
  /** they burst, then everything streaks off to the right (the warp) */
  BURST: [3.1, 4.25],
  /** the Contact section rides in on the rush, from the left */
  LAND: [3.75, 4.5],
  END: 4.6,
} as const

export const heroFinale = {
  /** Seconds into the finale; 0 = not playing. */
  F: 0,
  playing: false,
  /** It has played (or was skipped) and the page has not been back to Story since. */
  done: false,
  /** The lead mask's mouth on screen, css px from the top left (DesktopTrio writes it). */
  mouth: { x: 0, y: 0 },
  /** 0..1: how far the Contact section is home. 1 whenever the finale is not playing. */
  land: 1,
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

let rested = 0
let inited = false
/** Preview links only: ?slow plays the finale four times slower, to study it. */
const SLOW = isPreview && typeof location !== 'undefined' && new URLSearchParams(location.search).has('slow') ? 0.25 : 1

/**
 * Advance the finale. `exit` is heroScroll.exit, `storyRest` is true while the
 * page rests on Story (before the exit's own hold has ended), `past` is how far
 * the page has scrolled beyond the end of the track in screens, `on` is false
 * wherever there is no finale (reduced motion, masks absent).
 */
export function stepFinale(dt: number, exit: number, storyRest: boolean, past: number, on: boolean) {
  const f = heroFinale
  if (!on) {
    f.F = 0
    f.playing = false
    f.done = false
    f.land = 1
    rested = 0
    return
  }
  if (!inited) {
    inited = true
    // a page restored or opened beyond Story has nothing to replay
    if (exit > 0.3) f.done = true
  }
  // (`rested` is only cleared once the start below has had its look at it)
  if (storyRest) rested += dt
  if (f.playing) {
    f.F += dt * SLOW
    if (past > 0.22) f.F = FIN.END // scrolled well into Contact: skip to the end
    if (exit < 0.12) {
      // scrolled back to Story while it played: call it off
      f.F = 0
      f.playing = false
    } else if (f.F >= FIN.END) {
      f.F = 0
      f.playing = false
      f.done = true
    }
  } else if (!f.done && exit > 0.3) {
    // leaving Story: play it, if the page had come to rest there
    if (rested >= 0.2) {
      f.playing = true
      f.F = 0.0001
    } else f.done = true
    rested = 0
  } else if (f.done && exit < 0.2) f.done = false
  // away from Story and not in the exit either (higher up the page): not rested
  if (!storyRest && exit <= 0) rested = 0
  f.land = f.playing ? smooth(FIN.LAND[0], FIN.LAND[1], f.F) : 1
}

/** Called when the scene goes away, so a later visit starts clean. */
export function resetFinale() {
  heroFinale.F = 0
  heroFinale.playing = false
  heroFinale.done = false
  heroFinale.land = 1
  rested = 0
  inited = false
}
