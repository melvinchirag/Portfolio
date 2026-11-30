/* ============================================================================
 * heldKeyScroll.ts: hold an arrow key and the hero plays at one steady speed
 * ----------------------------------------------------------------------------
 * Melvin, 2026-11-30: "I can just hold the down arrow and it will scroll with
 * the same consistent speed and all animations and scenes play out in
 * consistent speed." The browser's own arrow scrolling jumps about 40 px per
 * key repeat, which reads as a stutter in a scroll-driven scene. On wide
 * screens, on the home page, holding Down (or Up) now moves the page at a
 * constant SPEED screens per second, easing in when pressed and out when let
 * go. Every pane change gets the same time, and so does every finale beat,
 * because the scroll is laid out evenly (heroScroll.ts, DESK_HOLD).
 *
 * Let go between two stops and the usual settle carries on to the next one.
 * Typing in the Contact form is untouched, and phones keep native scrolling.
 * ========================================================================= */

import { useEffect } from 'react'
import { isPhoneWidth } from './heroScroll'
import { onFrameHead } from './useLenis'

/** Screens per second while a key is held. One pane change (0.7 screen) is
 *  about 2.2 s; the whole finale (3.5 screens) about 11 s. */
export const HELD_SPEED = 0.32
/** Seconds to come up to speed, and to coast to a stop after release. */
const EASE_IN = 0.12
const EASE_OUT = 0.16

const typing = (t: EventTarget | null) => {
  const el = t as HTMLElement | null
  if (!el || !el.tagName) return false
  return el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)
}

export function useHeldKeyScroll() {
  useEffect(() => {
    let want = 0 // -1, 0 or 1: which key is held
    let v = 0 // current speed, screens per second (signed)
    let y = 0 // our own float scroll position, so slow speeds don't round away
    let last = 0
    let moving = false

    // Runs first in every frame (useLenis.ts, the frame head), so everything
    // that reads the scroll this frame sees where the page really is.
    const frame = (now: number) => {
      if (!moving) return
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
      last = now
      const target = want * HELD_SPEED
      const tau = want !== 0 ? EASE_IN : EASE_OUT
      v += (target - v) * (1 - Math.exp(-dt / tau))
      // Someone scrolled by other means (wheel, a link): follow them.
      if (Math.abs(window.scrollY - y) > 3) y = window.scrollY
      const max = document.documentElement.scrollHeight - window.innerHeight
      y = Math.min(max, Math.max(0, y + v * window.innerHeight * dt))
      window.scrollTo({ top: y, behavior: 'instant' })
      if (want === 0 && Math.abs(v) < 0.004) {
        v = 0
        moving = false
      }
    }

    const down = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      if (typing(e.target) || isPhoneWidth()) return
      e.preventDefault() // no native 40 px jumps
      want = e.key === 'ArrowDown' ? 1 : -1
      if (!moving) {
        moving = true
        y = window.scrollY
        last = performance.now()
      }
    }
    const up = (e: KeyboardEvent) => {
      if ((e.key === 'ArrowDown' && want > 0) || (e.key === 'ArrowUp' && want < 0)) want = 0
    }
    const release = () => {
      want = 0
    }

    const off = onFrameHead(frame)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', release)
    return () => {
      off()
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', release)
    }
  }, [])
}
