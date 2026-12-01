/* ============================================================================
 * heroTour.ts: an automatic take of the hero, for recording a video
 * ----------------------------------------------------------------------------
 * Melvin, 2026-11-30: he wants a video of the hero for a LinkedIn post, but
 * "I don't want the website to have the auto tour option ... we click tour and
 * then it should activate." So the tour exists on PREVIEW LINKS ONLY (never on
 * melvinchirag.com) and starts from a click: the small "Tour" button beside the
 * preview's Box switch (components/TourSwitch.tsx). The click reloads the page;
 * the neuron opening, the name and the mask's entrance play, then the page
 * scrolls itself through Projects, Vision, Story, the finale and the warp into
 * Contact, holding on each. While it plays the cursor and the preview buttons
 * are hidden. Once it is moving, a wheel, click, touch or scroll key hands the
 * page back; nothing during the opening cancels it. One click, one take.
 *
 * It only moves the window's scroll, the same thing a visitor does, so the
 * scene itself is untouched.
 * ========================================================================= */

import { useEffect } from 'react'
import { isPreview } from '../boxStyle'
import { heroIntro } from './heroIntro'
import { EXIT_SCREENS } from './heroScroll'
import { onFrameHead } from './useLenis'

const TOUR_KEY = 'melvin:tour'

/** True on the one page load that follows a click on Tour (preview links only).
 *  Read and cleared at import, before the Loader decides whether to play. */
export const tourArmed: boolean = (() => {
  if (!isPreview || typeof window === 'undefined') return false
  try {
    if (sessionStorage.getItem(TOUR_KEY) !== '1') return false
    sessionStorage.removeItem(TOUR_KEY)
    // the opening plays for the take
    sessionStorage.removeItem('melvin:seen-intro')
    document.documentElement.dataset.tour = ''
    return true
  } catch {
    return false
  }
})()

/** The Tour button: arm the next load and reload, so the take starts from the opening. */
export function startTourTake() {
  try {
    sessionStorage.setItem(TOUR_KEY, '1')
  } catch {
    return
  }
  window.scrollTo({ top: 0, behavior: 'instant' })
  window.location.reload()
}

type Step = { to: number; secs: number; hold: number; ease: (t: number) => number }

const smooth = (t: number) => t * t * t * (t * (t * 6 - 15) + 10)
const sine = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * t)

export function useHeroTour(trackRef: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!tourArmed) return
    const scale = 1

    let raf = 0
    let offHead = () => {}
    let stopped = false
    let moving = false
    const stop = () => {
      stopped = true
      cancelAnimationFrame(raf)
      offHead()
      document.documentElement.style.cursor = ''
      delete document.documentElement.dataset.tour
      window.removeEventListener('keydown', onKey)
      for (const ev of ['wheel', 'pointerdown', 'touchstart'] as const) window.removeEventListener(ev, onTake)
    }
    // Hands the page back, but only once the tour is moving, and only for a
    // real scroll: a key still held from the reload (F5 repeats), the recorder's
    // shortcut or a resting trackpad during the opening must not cancel the take
    // (2026-11-30, Melvin: "it does not scroll on its own").
    const SCROLL_KEYS = new Set(['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' ', 'Escape'])
    const onKey = (e: KeyboardEvent) => {
      if (moving && !e.repeat && SCROLL_KEYS.has(e.key)) stop()
    }
    const onTake = () => {
      if (moving) stop()
    }

    // Wait for the opening: loader gone and the name formed, then a beat for
    // the mask to fly in and settle.
    const start = () => {
      if (stopped) return
      if (!heroIntro.ready || (heroIntro.nameExpected && !heroIntro.nameDone)) {
        raf = requestAnimationFrame(start)
        return
      }
      window.setTimeout(run, 2600 * scale)
    }

    const run = () => {
      if (stopped || !trackRef.current) return
      moving = true
      const H = window.innerHeight
      const top = trackRef.current.getBoundingClientRect().top + window.scrollY
      // Stops sit one screen apart; the exit (finale and warp into Contact)
      // follows the last one.
      const steps: Step[] = [
        { to: 1, secs: 2.6, hold: 2.4, ease: smooth }, // Projects
        { to: 2, secs: 2.6, hold: 2.8, ease: smooth }, // Vision
        { to: 3, secs: 2.6, hold: 2.6, ease: smooth }, // Story
        { to: 3 + EXIT_SCREENS, secs: 8.5, hold: 4, ease: sine }, // finale, warp, Contact
      ]
      let from = window.scrollY
      let i = 0
      let t0 = performance.now()
      // Moves the page first thing in the frame (useLenis.ts, the frame head).
      const tick = (now: number) => {
        if (stopped) return offHead()
        const s = steps[i]
        const target = top + s.to * H
        const t = (now - t0) / 1000 / scale
        if (t < s.secs) {
          window.scrollTo({ top: from + (target - from) * s.ease(t / s.secs), behavior: 'instant' })
        } else {
          window.scrollTo({ top: target, behavior: 'instant' })
          if (t >= s.secs + s.hold) {
            i++
            if (i >= steps.length) return stop()
            from = target
            t0 = now
          }
        }
      }
      offHead = onFrameHead(tick)
    }

    window.scrollTo({ top: 0, behavior: 'instant' })
    document.documentElement.style.cursor = 'none'
    window.addEventListener('keydown', onKey)
    for (const ev of ['wheel', 'pointerdown', 'touchstart'] as const) window.addEventListener(ev, onTake, { passive: true })
    raf = requestAnimationFrame(start)
    return stop
  }, [trackRef])
}
