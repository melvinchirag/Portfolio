import { useEffect } from 'react'
import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { isPhoneScreen } from './useIsPhone'

gsap.registerPlugin(ScrollTrigger)

/**
 * The live Lenis instance, shared so UI outside this hook (e.g. the hero's
 * Contact button) can trigger a smooth programmatic scroll. `null` on mobile,
 * where Lenis is not created and we fall back to native scrolling.
 */
let activeLenis: Lenis | null = null

/* THE FRAME HEAD (2026-11-30, Melvin: "when I scroll to the contact page
 * there's shakiness"). Many loops read the scroll each frame (the scroll track,
 * the pane stage that holds Contact level during the exit, the WebGL scene).
 * Lenis used to move the page from the GSAP ticker, which runs AFTER those
 * loops, so they always placed things for the previous frame's scroll; Contact,
 * the one thing held against the scroll, wobbled by each frame's step. This
 * loop is requested at import, before any component's loop, and re-requests
 * itself first thing, so it stays the first callback of every frame: whatever
 * moves the page (held arrow keys, the tour, then Lenis) does it here, and
 * everything after reads where the page really is this frame. */
type FrameHead = (now: number) => void
const heads = new Set<FrameHead>()
/** Run `fn` at the very start of every frame, before anything reads the scroll. */
export function onFrameHead(fn: FrameHead): () => void {
  heads.add(fn)
  return () => {
    heads.delete(fn)
  }
}
if (typeof window !== 'undefined') {
  const head = (now: number) => {
    requestAnimationFrame(head)
    for (const fn of heads) fn(now)
    activeLenis?.raf(now)
  }
  requestAnimationFrame(head)
}

/**
 * Smoothly scroll to an element by id (e.g. the contact section). Uses Lenis
 * when it's running so the motion matches the rest of the page's inertia; falls
 * back to the browser's native smooth scroll on mobile / before Lenis mounts.
 */
export function heroScrollTo(id: string) {
  const el = document.getElementById(id)
  if (!el) return
  if (activeLenis) {
    activeLenis.scrollTo(el, {
      duration: 1.6,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    })
  } else {
    el.scrollIntoView({ behavior: 'smooth' })
  }
}

/**
 * Smoothly scroll back to the very top through Lenis. IMPORTANT: never use the
 * browser's native `window.scrollTo({behavior:'smooth'})` while Lenis is
 * running — the two scroll engines fight each other, which is what made the
 * "Return to Start" button feel stuck. Routing through Lenis keeps it smooth.
 */
export function heroScrollToTop() {
  if (activeLenis) {
    activeLenis.scrollTo(0, {
      duration: 1.4,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    })
  } else {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
}

/** Glide to a scroll position through whichever scroll engine is running. */
export function glideTo(y: number, reduced: boolean) {
  if (activeLenis) activeLenis.scrollTo(y, { duration: reduced ? 0 : 1.6, easing: (t: number) => 1 - Math.pow(1 - t, 3) })
  else window.scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' })
}

/**
 * Jump to a scroll position at once, through whichever scroll engine is running
 * (used to keep the hero on its stop when the window is resized). Lenis measures
 * the page again first: it only re-reads how far the page can scroll a quarter
 * of a second after a resize, and would clamp the jump to the old length.
 */
export function jumpTo(y: number) {
  if (activeLenis) {
    activeLenis.resize()
    activeLenis.scrollTo(y, { immediate: true, force: true })
  } else window.scrollTo({ top: y, behavior: 'instant' })
}

/**
 * Scroll so hero frame `index` is centred. Because the strip pans exactly one
 * viewport-height of scroll per frame, the target Y is simply the track's top
 * plus `index × viewportHeight`. Used by the hero's "Projects" button to glide
 * to the Present frame without the visitor hunting for it.
 */
export function heroScrollToFrame(index: number) {
  const track = document.getElementById('hero-track')
  const top = track ? track.offsetTop : 0
  const y = top + index * window.innerHeight
  if (activeLenis) {
    activeLenis.scrollTo(y, {
      duration: 1.6,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    })
  } else {
    window.scrollTo({ top: y, behavior: 'smooth' })
  }
}

export function useLenis() {
  useEffect(() => {
    if (isPhoneScreen()) return

    const lenis = new Lenis({
      duration: 1.2,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 1.0,
      touchMultiplier: 1.5,
    })
    activeLenis = lenis

    lenis.on('scroll', ScrollTrigger.update)

    // Lenis is stepped by the frame head above, not the GSAP ticker.
    gsap.ticker.lagSmoothing(0)

    return () => {
      lenis.destroy()
      activeLenis = null
    }
  }, [])
}
