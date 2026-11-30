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
import { DESK_HOLD, EXIT_SCREENS } from './heroScroll'

/** The beats, in seconds from the start. */
export const FIN = {
  /** the Story words leave as glyphs, into the lead mask */
  INHALE: [0.0, 1.8],
  /** the lead mask draws back, swells and strikes at the pane */
  LUNGE: [1.3, 2.5],
  /** its face splits open ... and closes */
  MOUTH: [1.7, 2.7, 4.3, 4.9],
  /** the pane is drunk into it: first drawn out thin, then gone in one pull */
  EAT: [2.9, 4.2],
  /** the three line up side by side */
  HEADS: [4.9, 6.2],
  /** all six eyes blaze */
  FLARE: [5.9, 6.5],
  /** they burst, then everything streaks off to the right (the warp) */
  BURST: [6.9, 8.7],
  /** the warp's streaks slow down and become the small Contact masks */
  ARRIVE: [7.3, 9.15],
  /** the Contact section comes in from the right as the rush clears */
  LAND: [7.9, 9.2],
  END: 9.3,
} as const

export const heroFinale = {
  /** Where the finale is, in the beat units of FIN (0 = not started, END = done). */
  F: 0,
  /** Between its first beat and its last. */
  playing: false,
  /** At or past its last beat (the page is at Contact). */
  done: false,
  /** The lead mask's mouth on screen, css px from the top left (DesktopTrio writes it). */
  mouth: { x: 0, y: 0 },
  /** 0..1: how far the Contact section is home. 1 whenever the finale is off. */
  land: 1,
  /** 0..1: the warp's streaks forming the Contact masks (ContactMaskSwarm).
   *  1 whenever the finale is off. */
  arrive: 1,
}

if (isPreview && typeof window !== 'undefined') (window as unknown as { __heroFinale: typeof heroFinale }).__heroFinale = heroFinale

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** The share of the exit (heroScroll.exit) where Story still rests, and where the finale ends. */
export const FIN_FROM = DESK_HOLD / EXIT_SCREENS
export const FIN_TO = 0.97

/**
 * SCROLLYTELLING ONLY (Melvin, 2026-11-29: "even from end to start, it should
 * be doing the same stuff"). The finale is no longer a clock that scroll
 * starts: its place is the scroll position itself, over the track's exit
 * screens (three of them on wide screens). Scroll down and it plays; stop and
 * it stops; scroll up and it plays backwards, frame for frame. `on` is false
 * wherever there is no finale (reduced motion, masks absent).
 */
export function stepFinale(exit: number, on: boolean) {
  const f = heroFinale
  if (!on) {
    f.F = 0
    f.playing = false
    f.done = false
    f.land = 1
    f.arrive = 1
    return
  }
  const u = Math.min(1, Math.max(0, (exit - FIN_FROM) / (FIN_TO - FIN_FROM)))
  f.F = u * FIN.END
  f.playing = f.F > 0 && f.F < FIN.END
  f.done = f.F >= FIN.END
  f.land = f.F > 0 ? smooth(FIN.LAND[0], FIN.LAND[1], f.F) : 1
  f.arrive = f.F > 0 ? Math.min(1, Math.max(0, (f.F - FIN.ARRIVE[0]) / (FIN.ARRIVE[1] - FIN.ARRIVE[0]))) : 1
}

/** Called when the scene goes away, so a later visit starts clean. */
export function resetFinale() {
  heroFinale.F = 0
  heroFinale.playing = false
  heroFinale.done = false
  heroFinale.land = 1
  heroFinale.arrive = 1
}
