/* ============================================================================
 * heroScroll.ts — the ONE contract between scrolling and everything else
 * ----------------------------------------------------------------------------
 * WHY THIS EXISTS (read before changing anything here)
 * The hero has two expensive, fragile systems in it: the GPGPU particle mask
 * and the WebGL liquid glass. Wiring scroll directly into either of them would
 * mean scroll changes could break them. So instead, scroll writes into ONE
 * plain object, and everything else READS from it. Nothing reads back the other
 * way. That keeps the blast radius of scroll work to this file plus Home.tsx.
 *
 * It is deliberately NOT React state. Scroll fires ~60×/second; putting that in
 * state would re-render the whole hero 60×/second and destroy the framerate.
 * Instead:
 *   - `heroScroll` is a mutable object that anything inside a useFrame /
 *     requestAnimationFrame loop can read for free (the WebGL layers do this).
 *   - `useHeroBeat()` is for React components that need to re-render — it only
 *     updates when the BEAT CHANGES (5 times over the whole hero), not per frame.
 * ========================================================================= */

import { useEffect, useRef, useState } from 'react'
import { glideTo, heroGlideTo, jumpTo } from './useLenis'
import { isPreview } from '../boxStyle'
import { isPhoneScreen, PHONE_QUERY } from './useIsPhone'

/**
 * How many full-viewport frames the hero pans through: Hero · Past · Present ·
 * Future. (Was 5 — the old "Invitation" frame was removed; the Contact section
 * now lives as its own vertical section after the pan, not as a frame.)
 */
export const BEAT_COUNT = 4

/**
 * Live scroll state. Mutated by `useHeroScrollTrack`, read by everyone else.
 * Read this inside an animation loop; do NOT put it in React state.
 */
export const heroScroll = {
  /** 0 → 1 across the ENTIRE hero track. */
  progress: 0,
  /** Which beat we're in: 0 … BEAT_COUNT-1. */
  beat: 0,
  /** 0 → 1 WITHIN the current beat. Useful for per-beat animations. */
  beatProgress: 0,
  /**
   * Which frame is CENTRED on screen right now: 0 … BEAT_COUNT-1.
   *
   * Distinct from `beat`. The hero pans HORIZONTALLY — the frame strip slides
   * left linearly with `progress`, so frame k is dead-centre when
   * `progress === k / (BEAT_COUNT-1)`. `frame` is that nearest-centre index
   * (a ROUND), which is what should light the rail dot and become interactive.
   * `beat` (a FLOOR over BEAT_COUNT) is the older even-slice index, kept for
   * any per-beat scrubbing; the two differ by up to half a frame mid-pan.
   */
  frame: 0,
  /**
   * Wide screens only: 0 -> 1 through the one extra screen of scroll after the
   * last stop, in which the Contact section arrives from the right (see
   * exitScreens). Always 0 on phones and before the last stop.
   */
  exit: 0,
  /** How far the page has scrolled beyond the end of the track, in screens (0 inside it). */
  past: 0,
}

const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n)

/* ----------------------------------------------------------------------------
 * PHONES: HOLD EACH FRAME, THEN SLIDE (2026-11-24)
 * On a wide screen the frames pan in direct proportion to scroll and it reads
 * fine. On a phone it did not: a thumb scroll stops anywhere, and anywhere that
 * is not exactly on a frame showed text cut off at the screen edge or half faded
 * (Melvin's friends: "the phone version breaks and it's not functional").
 *
 * So below the md breakpoint the pan runs through `phonePan`: each frame sits
 * dead centre for PHONE_HOLD of a step either side of its own position, and the
 * slide to the next frame happens in the gap between. `usePhoneFrameSettle`
 * then nudges the page out of that gap when a scroll stops inside it.
 * -------------------------------------------------------------------------- */
/** Share of a frame step, either side of a frame's centre, where it holds still. */
export const PHONE_HOLD = 0.3

/** True on phones, upright or sideways (useIsPhone.ts). */
export const isPhoneWidth = isPhoneScreen

/**
 * The pan position on phones. `pos` is progress times (frames minus one), so whole
 * numbers are frame centres; the result holds at each whole number and eases
 * between them.
 */
export function phonePan(pos: number, hold = PHONE_HOLD): number {
  const k = Math.floor(pos)
  const t = pos - k
  const u = clamp01((t - hold) / (1 - 2 * hold))
  // smootherstep: leaves and arrives with no jolt
  return k + u * u * u * (u * (u * 6 - 15) + 10)
}

/* WIDE SCREENS HOLD TOO (Melvin, 2026-11-28: "it's hard to stay on one tab").
 * The pan used to follow the wheel in direct proportion, so any scroll at all
 * pushed a frame off centre. Now each frame rests for DESK_HOLD of a step either
 * side of its position and the slide happens in the gap between. */
// 0.27 until 2026-11-29. Melvin: holding the arrow key, "some parts of the
// scene are fast, some parts are slow ... it should all be perfectly timed".
// A long hold is a stretch of scroll where nothing answers it, and it squeezed
// every change into 46% of a screen. Now 0.15: each change gets 70%, and every
// timing below is derived from this one number.
export const DESK_HOLD = 0.15
/** The share of each step where things change (the gap between two holds). */
export const DESK_GAP = 1 - 2 * DESK_HOLD

/* THE EXIT (wide screens, 2026-11-29). Melvin: "when we reach the contact too,
 * that should also just be sideways ... it doesn't have to go down." So on wide
 * screens the track is one screen longer than its stops. Through that last
 * screen the hero stays pinned, the pane leaves to the left and the Contact
 * section, which is pulled up by one screen to sit under it (Home.tsx), is
 * held level and slides in from the right (components/paneStage.ts). `progress`
 * and the stops are measured over the track WITHOUT that screen, so nothing
 * that reads them changed. Phones, and ?pane=old on a preview link, have no
 * exit: there the Contact section still rolls up from below. */
const PANE_OLD = isPreview && typeof location !== 'undefined' && new URLSearchParams(location.search).get('pane') === 'old'

/** How many extra screens of scroll the track has after its last stop: 1 on wide screens, 0 on phones. */
export const EXIT_SCREENS = 2.5 // was 3.5; Melvin 2026-11-30: the finale in about 8 s, not 11
export function exitScreens(): number {
  // the finale is scrolled through, so it needs room (2026-11-29). 2.5 screens
  // (was 3.5) play it in about 8 s with an arrow key held (2026-11-30).
  return isPhoneWidth() || PANE_OLD ? 0 : EXIT_SCREENS
}

/** exitScreens for React: re-renders when the window crosses the phone width. */
export function useExitScreens(): number {
  const [n, setN] = useState(exitScreens)
  useEffect(() => {
    const mq = matchMedia(PHONE_QUERY)
    const on = () => setN(exitScreens())
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return n
}

/** How far the track scrolls through its stops, and the length of the exit after them, px. */
function trackSpan(height: number, el?: HTMLElement | null) {
  const extra = exitScreens() * window.innerHeight
  // Phones: measured against the pinned box, not the window. The browser bar
  // sliding away makes the window taller but neither the box nor the track, so
  // the window's height moved every stop a little mid-scroll (2026-12-24).
  const pinned = (isPhoneWidth() && (el?.firstElementChild as HTMLElement | null)?.offsetHeight) || window.innerHeight
  return { scrollable: height - pinned - extra, extra }
}

/** Glide to the middle of a stop (the page dots). Phones: a step is longer than
 *  the visible screen while the browser bar shows, so counting in screens landed
 *  short of the stop and the page then had to glide a second time. */
export function heroScrollToFrame(index: number) {
  const track = document.getElementById('hero-track')
  if (!track) return
  const step = trackSpan(track.offsetHeight, track).scrollable / (BEAT_COUNT - 1)
  heroGlideTo(track.offsetTop + index * step)
}

/** Where the pan is for a raw scroll position, on whichever screen this is. */
export function framePan(pos: number): number {
  return phonePan(pos, isPhoneWidth() ? PHONE_HOLD : DESK_HOLD)
}

/**
 * When a scroll comes to rest between two frames, glide to one, so the page never
 * sits with a frame half off the screen. Does nothing while a finger is down,
 * above the track or once the Contact section has taken over.
 *
 * Phones glide the short distance to the nearer frame's hold zone. Wider screens
 * (added 2026-11-26) go to a frame's centre, favouring the direction of travel so
 * one notch of a mouse wheel moves on instead of bouncing back. On wider screens
 * a window resize also keeps the page on the stop it was on (see onResize).
 */
export function useFrameSettle(ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const LAST = BEAT_COUNT - 1
    let timer = 0
    let touching = false
    let lastY = window.scrollY
    let dir = 1
    // As of the last scroll: how far through the track the page is, as a share
    // of how far the track scrolls (not clamped: above 1 is the Contact
    // section), and the track's height. A resize reads both (see onResize).
    let share = -1
    let trackH = 0
    let lastW = window.innerWidth
    const note = () => {
      const el = ref.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const { scrollable } = trackSpan(rect.height, el)
      share = scrollable > 0 ? -rect.top / scrollable : -1
      trackH = rect.height
    }
    note()
    const settle = () => {
      const el = ref.current
      if (!el || touching) return
      const rect = el.getBoundingClientRect()
      const { scrollable, extra } = trackSpan(rect.height, el)
      const scrolled = -rect.top
      if (scrollable <= 0 || scrolled <= 1 || scrolled >= scrollable + extra - 1) return
      if (scrolled > scrollable + 1) {
        // In the exit the finale is scrolled through by hand: no glide, the page
        // stays exactly where the visitor leaves it (scrollytelling, 2026-11-29).
        // Under reduced motion there is no finale: carry on to Contact or back.
        const reducedNow = matchMedia('(prefers-reduced-motion: reduce)').matches
        if (!reducedNow) return
        const e = (scrolled - scrollable) / extra
        if (e <= 0.09) return
        glideTo(window.scrollY + ((dir > 0 ? 1 : 0) - e) * extra, true)
        return
      }
      const pos = (scrolled / scrollable) * LAST
      let target: number
      if (isPhoneWidth()) {
        const k = Math.round(pos)
        const off = pos - k
        if (Math.abs(off) <= PHONE_HOLD) return
        target = k + Math.sign(off) * (PHONE_HOLD - 0.04)
      } else {
        // Resting inside a frame's hold zone: leave it be. Resting in the gap:
        // carry on to the frame ahead, and land well inside its hold zone.
        const k = Math.round(pos)
        if (Math.abs(pos - k) <= DESK_HOLD) return
        const ahead = dir > 0 ? Math.ceil(pos) : Math.floor(pos)
        // right on the stop: what plays on arrival (the Vision scan) runs to its end
        target = ahead
      }
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
      glideTo(window.scrollY + ((target - pos) / LAST) * scrollable, reduced)
    }
    const arm = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(settle, isPhoneWidth() ? 170 : 240)
    }
    const onScroll = () => {
      const y = window.scrollY
      if (Math.abs(y - lastY) > 0.5) dir = y > lastY ? 1 : -1
      lastY = y
      note()
      arm()
    }
    /* A RESIZE KEEPS THE STOP (wide screens, 2026-11-28). The track is four
     * screen-heights tall, so a new window height changes its length while the
     * page keeps its scroll position in px. The hero then landed between two
     * stops (on the pinned pane: an empty glass, stuck mid-change) and stayed
     * there until the next scroll, because the settle only ran on scroll. Now
     * the page moves, before that frame is drawn, to the same share of the
     * track it was at, so a stop stays its stop; a page that was already
     * between stops glides on as usual. Only when the track itself changed
     * length: a tablet's browser bars change the window height, not the track.
     * Phones: only when the phone is turned (its width changes), which
     * makes the track shorter or longer, so the same px would be another stop
     * (2026-12-24). */
    const onResize = () => {
      const el = ref.current
      const before = share
      const beforeH = trackH
      const turned = Math.abs(window.innerWidth - lastW) > 40
      lastW = window.innerWidth
      if (!el || touching || (isPhoneWidth() && !turned)) {
        note()
        return
      }
      const rect = el.getBoundingClientRect()
      const { scrollable } = trackSpan(rect.height, el)
      if (Math.abs(rect.height - beforeH) >= 0.5 && scrollable > 0 && before > 0 && before <= 1) {
        const y = rect.top + window.scrollY + before * scrollable
        if (Math.abs(y - window.scrollY) > 0.5) jumpTo(y)
        // The jump is not a scroll by the visitor: keep the direction of travel.
        lastY = window.scrollY
      }
      note()
      arm()
    }
    const down = () => {
      touching = true
      window.clearTimeout(timer)
    }
    const up = () => {
      touching = false
      arm()
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)
    window.addEventListener('touchstart', down, { passive: true })
    window.addEventListener('touchend', up, { passive: true })
    window.addEventListener('touchcancel', up, { passive: true })
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('touchstart', down)
      window.removeEventListener('touchend', up)
      window.removeEventListener('touchcancel', up)
    }
  }, [ref])
}

/**
 * Attach to the tall scroll track element. Measures how far through that
 * element the viewport has scrolled and writes it into `heroScroll`.
 *
 * Uses rAF rather than a scroll event because Lenis animates scroll smoothly —
 * reading every frame stays in sync with it, and costs almost nothing since
 * it's just one getBoundingClientRect.
 */
export function useHeroScrollTrack(ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    let raf = 0
    const tick = () => {
      const el = ref.current
      if (el) {
        const rect = el.getBoundingClientRect()
        // Total distance this track scrolls through its stops (the exit after
        // them, on wide screens, is measured separately).
        const { scrollable, extra } = trackSpan(rect.height, el)
        // How far we've gone into it. rect.top goes negative as we scroll down.
        const scrolled = -rect.top
        const p = scrollable > 0 ? clamp01(scrolled / scrollable) : 0

        heroScroll.progress = p
        heroScroll.exit = extra > 0 ? clamp01((scrolled - scrollable) / extra) : 0
        heroScroll.past = Math.max(0, (scrolled - scrollable - extra) / Math.max(1, window.innerHeight))
        // Map 0→1 onto beat index + progress within that beat.
        const scaled = p * BEAT_COUNT
        heroScroll.beat = Math.min(BEAT_COUNT - 1, Math.floor(scaled))
        heroScroll.beatProgress = clamp01(scaled - heroScroll.beat)
        // Nearest-centre frame for the horizontal pan (see the store comment).
        heroScroll.frame = Math.round(framePan(p * (BEAT_COUNT - 1)))
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [ref])
}

/**
 * For React components that need to re-render when the beat changes (e.g. to
 * swap which beat's copy is showing). Deliberately only re-renders on a beat
 * CHANGE — a handful of times per full scroll, not every frame.
 */
export function useHeroBeat() {
  const [beat, setBeat] = useState(0)
  const last = useRef(0)

  useEffect(() => {
    let raf = 0
    const tick = () => {
      if (heroScroll.beat !== last.current) {
        last.current = heroScroll.beat
        setBeat(heroScroll.beat)
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  return beat
}

/**
 * Like `useHeroBeat`, but returns the CENTRED frame (`heroScroll.frame`) — the
 * value that tracks the horizontal pan. Re-renders only when the centred frame
 * changes, so it's cheap enough to gate which frame is interactive/visible.
 */
export function useHeroFrame() {
  const [frame, setFrame] = useState(0)
  const last = useRef(0)

  useEffect(() => {
    let raf = 0
    const tick = () => {
      if (heroScroll.frame !== last.current) {
        last.current = heroScroll.frame
        setFrame(heroScroll.frame)
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  return frame
}
