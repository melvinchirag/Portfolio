/* ============================================================================
 * paneStage.ts: the loop that drives the home page's one pinned pane (desktop)
 * ----------------------------------------------------------------------------
 * Stage 2, 2026-11-28. HeroBeats runs this on screens 768px and wider instead
 * of the sideways pan. Each frame it reads the scroll position, asks
 * `paneScene` (hooks/heroPane.ts) where everything is, and writes that to the
 * DOM: the Name root's lift and wipe, the Name's glass box while it gathers
 * into the drop, the pane's size, radius and position, which of the three
 * contents is shown and how much of it the liquid has swallowed.
 *
 * Why imperative and not React state: this changes every frame while you
 * scroll, and re-rendering the hero 60 times a second would cost the frame
 * rate. React only swaps which stop is interactive (aria-hidden, inert).
 *
 * Every write goes through a cache and only happens when the value changed,
 * so a page at rest makes no DOM writes at all.
 *
 * The glass reads the pane's rect and radius every frame like any `.text-box`.
 * It cannot see opacity or visibility, so anything hidden here is also moved
 * more than 50px off screen.
 *
 * WHEN IT RUNS (2026-11-28, after review). The glass (LiquidGlassField) reads
 * what this writes inside react-three-fiber's frame. Two separate animation
 * frame loops run in the order they were first registered, so after a visit to
 * another page (the canvas stays mounted, this remounts behind it) the glass
 * read the front one frame late, and new text could surface over glass that
 * was still rolling. So the step also runs from r3f's before-render effects,
 * and whichever call comes first in a frame does the work (both receive the
 * same frame time); the glass always reads this frame's values.
 *
 * THE SWALLOW (part B, 2026-11-28). One straight liquid front crosses the
 * pane. The same two numbers (its direction `c`, pointing at the calm side,
 * and its place `at` along it) drive three things, so they can never disagree:
 *   - the glass: still ahead of the front, rolling behind it (heroPane.front,
 *     read by LiquidGlassField);
 *   - a soft CSS mask on the content: text exists only ahead of the front, a
 *     little further on than where the glass starts to move;
 *   - each `[data-line]` block: as the front crosses it, it softens, fades and
 *     sinks (`data-wet` and `--s` in index.css), and it is sharp again, with no
 *     style left on it, once the front is past or gone. The rail arrows take
 *     the softness of the card under them, and the rail's clipped edges
 *     feather while the cards beside them are soft.
 * Readable text therefore only ever sits on still glass. Reduced motion keeps
 * part A's plain fade on the whole content and never sets any of this.
 *
 * THE NAME (first change). The same wipe, top down and on the Name root, with
 * the Name's own `[data-line]` blocks; as soon as the wipe has taken the last
 * line in its glass box (`.hero-box`, `NameGlass.clear`), that box gathers into
 * the drop by a transform (no layout change), until the pane takes over.
 * ========================================================================= */

import { addEffect } from '@react-three/fiber'
import { BEAT_COUNT, DESK_HOLD, heroScroll } from '../hooks/heroScroll'
import { ease, heroPane, newPaneScene, paneScene, PARK, type NameGlass, type PaneSize } from '../hooks/heroPane'
import { FIN, heroFinale, resetFinale, stepFinale } from '../hooks/heroFinale'
import { desktopBreak } from '../hooks/desktopBreak'
import { glideTo, jumpTo, pinScroll } from '../hooks/useLenis'

/** The cells round the pane have px-6 (24px a side); content is never wider
 *  than what is left, which is how today's frames shrink between 768 and 800px. */
const CELL_PAD = 48
/** Half-width of the front, where the glass goes from still to liquid, px. */
const SOFT = 60
/** How far ahead of the moving glass the text mask goes from clear to solid, px. */
const FEATHER = 48
/** How far in the rail's clipped edges fade while the cards beside them are fully soft, px. */
const RAIL_FEATHER = 56
/** The Name's wipe starts this far above its block (room for the glow round the
 *  name) and ends this far below it (room for the slime under the buttons), px. */
const NAME_MARGIN = 24
const NAME_TAIL = 80
/** How far past the last line in the Name's glass box the wipe must be before
 *  that box may start to gather into the drop: room for a softened line's drop
 *  (12px, index.css) and its blur, px. */
const BOX_CLEAR = 20
/** The roll's phase: this much per gap of scroll, plus a slow drift per second. */
const PHASE_PER_GAP = 11
const PHASE_PER_SEC = 0.6
const PHASE_WRAP = 10 * Math.PI

type LineBox = { el: HTMLElement; x0: number; y0: number; x1: number; y1: number; follow: number }
type NameLine = { el: HTMLElement; x0: number; x1: number }

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v)
/** A px number for a transform: never in exponent notation (1e-7px is not valid CSS). */
const fmt = (v: number) => (Math.abs(v) < 0.005 ? '0' : v.toFixed(2))

export function runPaneStage(root: HTMLElement): () => void {
  const nameEl = root.querySelector<HTMLElement>('[data-pan="0"]')
  const pane = root.querySelector<HTMLElement>('[data-hero-pane]')
  const layers = [1, 2, 3].map((k) => root.querySelector<HTMLElement>(`[data-layer="${k}"]`))
  if (!nameEl || !pane || layers.some((l) => !l)) return () => {}
  const layerAt = (k: number) => layers[k - 1] as HTMLElement
  const linesOf = [1, 2, 3].map((k) => Array.from(layerAt(k).querySelectorAll<HTMLElement>('[data-line]')))
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  // The Name: its block (for the wipe), its glass box (the drop) and its lines.
  const nameBlock = nameEl.querySelector<HTMLElement>('[data-quiet]')
  const heroBox = nameEl.querySelector<HTMLElement>('.hero-box')
  const nameLines = Array.from(nameEl.querySelectorAll<HTMLElement>('[data-line]'))

  // Write only what changed. Keys are CSS property names ('' removes).
  const written = new WeakMap<HTMLElement, Record<string, string>>()
  const put = (el: HTMLElement, prop: string, value: string) => {
    let c = written.get(el)
    if (!c) written.set(el, (c = {}))
    if (c[prop] === value) return
    c[prop] = value
    if (value) el.style.setProperty(prop, value)
    else el.style.removeProperty(prop)
  }
  const wrote = (el: HTMLElement, prop: string) => written.get(el)?.[prop] ?? ''
  const mask = (el: HTMLElement, value: string) => {
    put(el, 'mask-image', value)
    put(el, '-webkit-mask-image', value)
  }
  const wet = (el: HTMLElement, s: number) => {
    const on = s < 0.999
    if (el.hasAttribute('data-wet') !== on) el.toggleAttribute('data-wet', on)
    put(el, '--s', on ? s.toFixed(3) : '')
  }

  // The sliding pan may have left its fade on the Name; at rest it is 1.
  nameEl.style.removeProperty('--fin')

  // SIZES. Each content keeps its own width (as today's panes did), so the
  // pane changing size never re-wraps text. The observer also follows the
  // rail when it re-measures its rows, and font loading.
  const S: (PaneSize | null)[] = [null, null, null, null]
  let H = root.clientHeight
  let W = root.clientWidth
  let sizeGen = 0
  let nameGen = 0
  put(pane, '--cell-w', `${root.clientWidth - CELL_PAD}px`)
  for (let k = 1; k <= 3; k++) {
    const r = layerAt(k).getBoundingClientRect()
    S[k] = { w: r.width, h: r.height }
  }
  const sizes = new ResizeObserver((entries) => {
    for (const e of entries) {
      const k = Number((e.target as HTMLElement).dataset.layer)
      const b = e.borderBoxSize?.[0]
      if (b) S[k] = { w: b.inlineSize, h: b.blockSize }
      else {
        const r = e.target.getBoundingClientRect()
        S[k] = { w: r.width, h: r.height }
      }
    }
    sizeGen++
  })
  for (let k = 1; k <= 3; k++) sizes.observe(layerAt(k))
  const screen = new ResizeObserver(() => {
    H = root.clientHeight
    W = root.clientWidth
    put(pane, '--cell-w', `${root.clientWidth - CELL_PAD}px`)
    sizeGen++
    nameGen++
  })
  screen.observe(root)
  // The Name's block and glass box: re-measured when either changes size (a
  // transform does not count, so the gather never re-measures itself).
  const nameSizes = new ResizeObserver(() => {
    nameGen++
  })
  if (nameBlock) nameSizes.observe(nameBlock)
  if (heroBox) nameSizes.observe(heroBox)
  // The pane's own CSS corner radius (46px in the glass style). Read while no
  // inline radius is on it, so a switch of box style on a preview link follows.
  let R = parseFloat(getComputedStyle(pane).borderTopLeftRadius) || 0

  // The project covers are lazy images in a hidden layer; load the first few
  // once the page is idle, so they are there before the content first shows.
  const warm = () => {
    const imgs = layerAt(1).querySelectorAll<HTMLImageElement>('img[loading="lazy"]')
    for (let i = 0; i < Math.min(4, imgs.length); i++) imgs[i].loading = 'eager'
  }
  const idle = typeof requestIdleCallback === 'function' ? requestIdleCallback(warm, { timeout: 3000 }) : 0
  const late = idle ? 0 : window.setTimeout(warm, 1500)

  // THE LINES of the content being swallowed or surfacing. Their boxes are
  // measured once on entering a gap (relative to the content's centre, clamped
  // to it, so a card scrolled out of the rail counts as its nearest edge) and
  // again only if a size changes.
  let wetKey = ''
  let wetK = 0
  let wetGen = -1
  let boxes: LineBox[] = []
  let sv: number[] = []
  // The project rail clips its cards (it scrolls sideways). Its cards that
  // touch its left or right edge, by index into `boxes`.
  let rail: { el: HTMLElement; left: number[]; right: number[] } | null = null
  // The still rectangle is the content block: the pane less the content's padding.
  const calm = { x: 0, y: 0 }
  let calmK = 0
  let calmGen = -1
  const readCalm = (k: number) => {
    const cs = getComputedStyle(layerAt(k))
    calm.x = parseFloat(cs.paddingLeft) || 0
    calm.y = parseFloat(cs.paddingTop) || 0
    calmK = k
    calmGen = sizeGen
  }
  const dry = (k: number) => {
    mask(layerAt(k), '')
    for (const ln of linesOf[k - 1]) wet(ln, 1)
    if (rail) mask(rail.el, '')
    rail = null
  }
  const measure = (k: number) => {
    const el = layerAt(k)
    const L = el.getBoundingClientRect()
    const cx = L.left + L.width / 2
    const cy = L.top + L.height / 2
    readCalm(k)
    const lines = linesOf[k - 1]
    const rects = lines.map((ln) => ln.getBoundingClientRect())
    boxes = lines.map((ln, i) => {
      const r = rects[i]
      return {
        el: ln,
        x0: clamp(r.left, L.left, L.right) - cx,
        x1: clamp(r.right, L.left, L.right) - cx,
        y0: clamp(r.top, L.top, L.bottom) - cy,
        y1: clamp(r.bottom, L.top, L.bottom) - cy,
        follow: -1,
      }
    })
    sv = boxes.map(() => 1)
    // The rail arrows float over the cards: each softens with the card under
    // it (the one nearest its middle), so none is left sharp on a soft card.
    const cards: number[] = []
    for (let i = 0; i < lines.length; i++) if (lines[i].hasAttribute('data-project-card')) cards.push(i)
    for (let i = 0; i < lines.length; i++) {
      if (!lines[i].classList.contains('project-rail-arrow') || !cards.length) continue
      const mx = (rects[i].left + rects[i].right) / 2
      let best = cards[0]
      let bestD = Infinity
      for (const j of cards) {
        const c = rects[j]
        const d = mx < c.left ? c.left - mx : mx > c.right ? mx - c.right : 0
        if (d < bestD) {
          bestD = d
          best = j
        }
      }
      boxes[i].follow = best
    }
    const railEl = el.querySelector<HTMLElement>('.project-rail')
    if (railEl && cards.length) {
      const rr = railEl.getBoundingClientRect()
      rail = {
        el: railEl,
        left: cards.filter((j) => rects[j].left < rr.left + 1 && rects[j].right > rr.left + 1),
        right: cards.filter((j) => rects[j].left < rr.right - 1 && rects[j].right > rr.right - 1),
      }
    }
  }

  // THE NAME's geometry, in the Name root's own box (so its slide does not
  // matter): its block's left and right, its lines, and its glass box with the
  // Name at rest, as an offset from the middle of the screen (`N`).
  // SIDEWAYS since 2026-11-29 (Melvin: it must run horizontally, as the site
  // did): the Name slides out to the left and is wiped from its left edge.
  let shiftPx = 0
  let nameGeoGen = -1
  let nameWet = false
  let N: NameGlass | null = null
  let geoLeft = 0
  let geoRight = 0
  let nameBoxes: NameLine[] = []
  const dryName = () => {
    mask(nameEl, '')
    for (const ln of nameLines) wet(ln, 1)
    nameWet = false
  }
  const measureName = () => {
    // Measured bare: no wet style and no gather transform skews a box.
    dryName()
    if (heroBox) {
      put(heroBox, 'transform', '')
      put(heroBox, 'border-radius', '')
    }
    const E = nameEl.getBoundingClientRect()
    const B = (nameBlock ?? nameEl).getBoundingClientRect()
    geoLeft = B.left - E.left
    geoRight = B.right - E.left
    nameBoxes = nameLines.map((el) => {
      const r = el.getBoundingClientRect()
      return { el, x0: r.left - E.left, x1: r.right - E.left }
    })
    if (heroBox) {
      const r = heroBox.getBoundingClientRect()
      const o = root.getBoundingClientRect()
      // How far the wipe (0..1, see the tick) has gone once the last line in
      // the box is gone: from then on the box may gather into the drop.
      const from = geoLeft - NAME_MARGIN - FEATHER
      let last = -Infinity
      for (const b of nameBoxes) if (heroBox.contains(b.el)) last = Math.max(last, b.x1)
      N = {
        // the Name root has slid left by shiftPx right now
        x: r.left + r.width / 2 + shiftPx - (o.left + o.width / 2),
        y: r.top + r.height / 2 - (o.top + o.height / 2),
        w: r.width,
        h: r.height,
        r: parseFloat(getComputedStyle(heroBox).borderTopLeftRadius) || 0,
        clear: last > -Infinity ? clamp((last + BOX_CLEAR - from) / Math.max(1, geoRight + NAME_TAIL - from), 0, 1) : 1,
      }
    }
    nameGeoGen = nameGen
  }

  // THE EXIT (2026-11-29): after the last stop the pane leaves to the left and
  // the Contact section comes in from the right. That section sits in the page
  // one screen below (Home.tsx pulls it up under the pinned hero), so while the
  // exit runs it is held level by a transform and only its sideways place
  // changes; at the end the transform is gone and it is simply where it is.
  const track = document.getElementById('hero-track')
  const contact = document.getElementById('contact')
  /** smootherstep */
  const glide = (x: number) => {
    const t = clamp(x, 0, 1)
    return t * t * t * (t * (t * 6 - 15) + 10)
  }

  // the light reveal's state: each Vision block's distance from the pane's middle (0..1)
  let liteOn = false
  let scanOn = false
  /** the Vision layer sits flush in the pane, so the line's place in the pane is its place in the layer */
  const calmPad = 0

  heroPane.el = pane
  const sc = newPaneScene()
  // THE FINALE (stage 5, hooks/heroFinale.ts): the Story lines as they are inhaled
  let inhaled = false
  let wasPlaying = false
  // While it plays: scrolling on hurries it, scrolling up calls it off.
  const onWheel = (ev: WheelEvent) => {
    if (!heroFinale.playing) return
    if (ev.deltaY > 0) heroFinale.hurry = 0.6
    else if (ev.deltaY < 0) heroFinale.cancel = true
  }
  const onKey = (ev: KeyboardEvent) => {
    if (!heroFinale.playing) return
    if (['ArrowDown', 'PageDown', ' ', 'End'].includes(ev.key)) heroFinale.hurry = 0.6
    else if (['ArrowUp', 'PageUp', 'Home'].includes(ev.key)) heroFinale.cancel = true
  }
  window.addEventListener('wheel', onWheel, { passive: true })
  window.addEventListener('keydown', onKey)
  let storyBoxes: { el: HTMLElement; x: number; y: number }[] = []
  let storyGen = -1
  const tick = (dt: number) => {
    if (!S[1] || !S[2] || !S[3] || !H) return
    if (nameGeoGen !== nameGen) measureName()
    if (!wrote(pane, 'border-radius')) R = parseFloat(getComputedStyle(pane).borderTopLeftRadius) || R
    const pos = heroScroll.progress * (BEAT_COUNT - 1)
    paneScene(pos, reduced, S, H, R, N, sc)

    // The Name slides out to the left, as the first screen always did. It keeps
    // a 3D transform at rest, as the pan gave it, so its text is drawn exactly
    // as before. Parked means a full screen width away: the glass cannot see
    // `visibility`, so the Name's glass box must be off screen, not just hidden.
    shiftPx = sc.name.parked ? W + PARK : sc.name.lift * (H + PARK)
    put(nameEl, 'transform', `translate3d(${fmt(-shiftPx)}px,0px,0)`)
    put(nameEl, 'visibility', sc.name.parked ? 'hidden' : '')
    put(nameEl, 'opacity', sc.name.fade < 1 ? sc.name.fade.toFixed(3) : '')

    // The Name's wipe, from its left edge: text exists only to the right of the
    // clear stop, and each block softens and sinks as the stop crosses it.
    if (!reduced && !sc.name.parked && sc.name.wipe > 0) {
      const from = geoLeft - NAME_MARGIN - FEATHER
      const clearX = from + (geoRight + NAME_TAIL - from) * sc.name.wipe
      mask(nameEl, `linear-gradient(90deg, transparent ${clearX.toFixed(1)}px, #000 ${(clearX + FEATHER).toFixed(1)}px)`)
      for (const b of nameBoxes) wet(b.el, clamp((b.x1 - clearX) / Math.max(1, b.x1 - b.x0), 0, 1))
      nameWet = true
    } else if (nameWet) dryName()

    // The Name's glass box gathering into the drop: a transform only, so the
    // glass follows its rect and nothing re-flows.
    if (heroBox) {
      if (sc.bead.on && N) {
        put(heroBox, 'transform', `translate(${fmt(sc.bead.x)}px,${fmt(sc.bead.y)}px) scale(${(sc.bead.w / N.w).toFixed(5)},${(sc.bead.h / N.h).toFixed(5)})`)
        put(heroBox, 'border-radius', `${sc.bead.r.toFixed(2)}px`)
      } else {
        put(heroBox, 'transform', '')
        put(heroBox, 'border-radius', '')
      }
    }

    // The exit: 0 until the last stop's hold has ended, 1 when Contact is home.
    const e = heroScroll.exit
    const out = clamp((e - DESK_HOLD) / (1 - DESK_HOLD), 0, 1)
    // THE FINALE runs here when it plays (never under reduced motion, and only
    // when the three masks are there to perform it).
    const fin = heroFinale
    stepFinale(dt, e, e <= 0.3 && Math.abs(pos - 3) <= DESK_HOLD, heroScroll.past, !reduced && desktopBreak.enabled && desktopBreak.amt > 0.99)
    const playing = fin.playing
    const F = fin.F
    // The page is held still while the finale plays; when it ends the page is
    // put at Contact (or, if it was called off, glides back to Story).
    if (playing && track) pinScroll(track.offsetTop + 3 * H + 0.34 * H)
    if (playing !== wasPlaying) {
      wasPlaying = playing
      if (!playing && track) {
        const top = track.offsetTop
        if (fin.done) jumpTo(top + track.offsetHeight - H)
        else glideTo(top + 3 * H, false)
      }
    }
    // Reduced motion: no slide, a cut at the half-way point.
    const gone = playing ? 0 : reduced ? (out >= 0.5 ? 1 : 0) : glide(out / 0.8)
    const paneOut = gone * (W / 2 + sc.pane.w / 2 + PARK)
    if (contact) {
      if (playing) {
        // Held off screen, level, until the warp; then it rides in WITH the rush,
        // from the left, and slows into place (the glyphs are streaking right).
        const ride = clamp((F - FIN.LAND[0]) / (FIN.LAND[1] - FIN.LAND[0]), 0, 1)
        const x = Math.pow(1 - ride, 3) * (W + PARK)
        put(contact, 'transform', x > 0.5 || e < 1 ? `translate3d(${fmt(x)}px,${fmt(-H * (1 - e))}px,0)` : '')
        put(contact, 'opacity', '')
      } else if (e <= 0 || e >= 1) {
        put(contact, 'transform', '')
        put(contact, 'opacity', '')
      } else {
        const x = reduced ? (out >= 0.5 ? 0 : W + PARK) : (1 - glide((out - 0.12) / 0.88)) * (W + PARK)
        put(contact, 'transform', `translate3d(${fmt(x)}px,${fmt(-H * (1 - e))}px,0)`)
        put(contact, 'opacity', reduced && out >= 0.5 && out < 1 ? ease((out - 0.5) / 0.5).toFixed(3) : '')
      }
    }
    if (track) put(track, '--exit', playing ? glide((F - 0.2) / 1.2).toFixed(3) : e > 0 ? out.toFixed(3) : '')

    // The pane is EATEN: drawn into the lead mask's mouth as liquid. It shrinks
    // and rounds off as it goes, its centre running to the mouth.
    const eat = playing ? clamp((F - FIN.EAT[0]) / (FIN.EAT[1] - FIN.EAT[0]), 0, 1) : 0
    if (eat > 0) {
      // THE SLURP (second take). Not a box shrinking: first the liquid is drawn
      // out toward the mouth into a long thin drop, its near end already in it;
      // then the rest is gone in one pull, the far end last.
      const a = glide(eat / 0.5) // drawn out
      const b = clamp((eat - 0.42) / 0.58, 0, 1)
      const pull = b * b * b // gone in one pull
      const w0 = sc.pane.w, h0 = sc.pane.h
      const h = h0 + (46 - h0) * a
      const w = (w0 + (w0 * 0.62 - w0) * a) * (1 - pull) + 30 * pull
      // its near (left) end runs to the mouth and stays there; the rest follows
      const mx = fin.mouth.x - W / 2, my = fin.mouth.y - H / 2
      const left = -w0 / 2 + (mx - -w0 / 2) * a
      sc.pane.x = left + w / 2
      sc.pane.y = sc.pane.y + (my - sc.pane.y) * a
      sc.pane.w = w
      sc.pane.h = h * (1 - 0.35 * pull)
      sc.pane.r = R + (Math.min(sc.pane.w, sc.pane.h) / 2 - R) * Math.min(1, a * 1.6)
      if (eat >= 1) sc.pane.shown = false
    }
    // The Story words are INHALED: each line lets go in turn, shrinks and runs
    // to the mouth. (Glyphs fly the same way in the scene behind: DesktopTrio.)
    if (playing) {
      if (storyGen !== sizeGen) {
        const L = layerAt(3).getBoundingClientRect()
        for (const ln of linesOf[2]) for (const prop of ['transform', 'opacity', 'filter']) put(ln, prop, '')
        storyBoxes = linesOf[2].map((el) => {
          const r = el.getBoundingClientRect()
          return { el, x: r.left + r.width / 2 - (L.left + L.width / 2), y: r.top + r.height / 2 - (L.top + L.height / 2) }
        })
        storyGen = sizeGen
      }
      const ink = clamp((F - FIN.INHALE[0]) / (FIN.INHALE[1] - FIN.INHALE[0]), 0, 1)
      const n = storyBoxes.length
      for (let i = 0; i < n; i++) {
        const b = storyBoxes[i]
        const t = clamp((ink * (1 + 0.5) - (i / Math.max(1, n)) * 0.5) / 1, 0, 1)
        const k = t * t * t
        // from the line's own place (the pane is centred) toward the mouth
        const dx = (fin.mouth.x - W / 2 - b.x) * k
        const dy = (fin.mouth.y - H / 2 - b.y) * k
        put(b.el, 'transform', t > 0 ? `translate(${fmt(dx)}px,${fmt(dy)}px) scale(${(1 - 0.85 * k).toFixed(3)})` : '')
        put(b.el, 'opacity', t > 0 ? (1 - t * t).toFixed(3) : '')
        put(b.el, 'filter', t > 0.02 ? `blur(${(t * 5).toFixed(1)}px)` : '')
      }
      inhaled = true
    } else if (inhaled) {
      for (const ln of linesOf[2]) for (const prop of ['transform', 'opacity', 'filter']) put(ln, prop, '')
      inhaled = false
    }

    // The pane. At rest it is exactly its content's box, with the CSS radius.
    put(pane, 'width', `${sc.pane.w}px`)
    put(pane, 'height', `${sc.pane.h}px`)
    put(pane, 'border-radius', sc.pane.r === null ? '' : `${sc.pane.r}px`)
    put(pane, 'transform', `translate3d(${fmt(sc.pane.x - paneOut)}px,${fmt(sc.pane.y)}px,0)`)
    // After the finale has played the pane stays away until the page is back at Story.
    const eaten = (fin.done && e >= 1) || (playing && eat >= 1)
    put(pane, 'visibility', sc.pane.shown && gone < 1 && !eaten ? '' : 'hidden')
    // Where the pane is, for the masks; and how lit it is, for the text's edge.
    const pr = heroPane.rect
    pr.cx = W / 2 + sc.pane.x - paneOut
    pr.cy = H / 2 + sc.pane.y
    pr.w = sc.pane.w
    pr.h = sc.pane.h
    pr.shown = sc.pane.shown && gone < 1 && !eaten
    put(pane, '--lit', heroPane.lit > 0.01 ? heroPane.lit.toFixed(2) : '')

    // The contents: one shown at most; at rest it carries no inline style.
    const k = sc.layer.k
    for (let j = 1; j <= 3; j++) {
      const el = layerAt(j)
      const on = j === k
      if (el.hasAttribute('data-on') !== on) el.toggleAttribute('data-on', on)
      let opacity = ''
      // Reduced motion: the plain fade of part A, nothing else.
      if (reduced && on && sc.layer.mode !== 'rest') opacity = (sc.layer.mode === 'sink' ? 1 - ease(sc.layer.t) : ease(sc.layer.t)).toFixed(3)
      put(el, 'opacity', opacity)
    }

    // THE LIGHT REVEAL (Vision, 2026-11-29). Melvin: "until the mask shines the
    // light on the tab, the letters seem translucent; once the light comes
    // through, the letters appear properly, clearly." Each block of the Vision
    // text clears as the light spreading from the eyes (heroPane.spread)
    // reaches it; the nearest first. spread < 0 means there is no such light
    // here (reduced motion, masks absent): then the text is simply clear.
    // (Second take: the light is a SCAN. A line of light crosses the pane from
    // left to right, thrown by the two eyes, and the words are clear behind it:
    // a soft edge on the whole Vision content that moves with the line.)
    const sp = heroPane.spread
    const scanning = sp > 0 && sp < 1 && k === 2 && sc.layer.mode === 'rest'
    if (sp >= 0 && sp < 1) {
      // not yet lit (or the light is leaving): every block equally faint
      const lite = scanning ? '' : (0.26 + 0.74 * sp).toFixed(3)
      for (const ln of linesOf[1]) put(ln, '--lite', lite)
      liteOn = true
    } else if (liteOn) {
      for (const ln of linesOf[1]) put(ln, '--lite', '')
      liteOn = false
    }
    if (scanning) {
      // the same line the glass draws (LiquidGlassField): 6% before the pane's left edge to 6% past its right
      const x = (sp * 1.12 - 0.06) * sc.pane.w - calmPad
      mask(layerAt(2), `linear-gradient(90deg, #000 ${(x - 26).toFixed(1)}px, rgb(0 0 0 / 0.26) ${(x + 14).toFixed(1)}px)`)
      scanOn = true
    } else if (scanOn) {
      if (!(k === 2 && sc.layer.mode !== 'rest')) mask(layerAt(2), '')
      scanOn = false
    }

    // The swallow. `key` names the content and gap being worked on.
    const key = !reduced && k > 0 && sc.layer.mode !== 'rest' ? `${k}/${sc.gap}/${sc.layer.mode}` : ''
    if (key !== wetKey || (key && wetGen !== sizeGen)) {
      if (wetK) dry(wetK)
      wetKey = key
      wetK = key ? k : 0
      wetGen = sizeGen
      if (key) measure(k)
    }
    const n = sc.dir
    const front = heroPane.front
    if (key) {
      const size = S[k] as PaneSize
      const sink = sc.layer.mode === 'sink'
      // calm side: ahead of the roll while sinking, behind it while surfacing
      const cx = sink ? n[0] : -n[0]
      const cy = sink ? n[1] : -n[1]
      const E = (Math.abs(cx) * size.w) / 2 + (Math.abs(cy) * size.h) / 2
      // v = 0: all of it calm and readable; v = 1: all of it liquid and gone
      const v = sink ? sc.layer.t : 1 - sc.layer.t
      const at = -(E + SOFT + FEATHER) + (2 * E + 2 * SOFT + FEATHER) * v
      const edge = at + SOFT
      // A CSS gradient line runs through the box centre with half-length E, so
      // the point E + p along it is the point whose projection on c is p.
      const stop = E + edge
      let m = ''
      if (stop + FEATHER > 0.5) {
        const deg = (Math.atan2(cx, -cy) * 180) / Math.PI
        m = `linear-gradient(${deg.toFixed(2)}deg, transparent ${stop.toFixed(1)}px, #000 ${(stop + FEATHER).toFixed(1)}px)`
      }
      mask(layerAt(k), m)
      // Each block's softness: the share of it the front has not reached.
      for (let i = 0; i < boxes.length; i++) {
        const b = boxes[i]
        if (b.follow >= 0) continue
        const lo = Math.min(cx * b.x0, cx * b.x1) + Math.min(cy * b.y0, cy * b.y1)
        const hi = Math.max(cx * b.x0, cx * b.x1) + Math.max(cy * b.y0, cy * b.y1)
        sv[i] = clamp((hi - edge) / Math.max(1, hi - lo), 0, 1)
      }
      for (let i = 0; i < boxes.length; i++) if (boxes[i].follow >= 0) sv[i] = sv[boxes[i].follow]
      for (let i = 0; i < boxes.length; i++) wet(boxes[i].el, sv[i])
      // The rail's clip feathers in on a side as the card there softens, so a
      // soft card is never cut by a hard edge (at rest the clip is crisp).
      if (rail) {
        let sL = 1
        let sR = 1
        for (const j of rail.left) sL = Math.min(sL, sv[j])
        for (const j of rail.right) sR = Math.min(sR, sv[j])
        const fl = RAIL_FEATHER * (1 - sL)
        const fr = RAIL_FEATHER * (1 - sR)
        const a = fl > 0.5 ? `transparent 0px, #000 ${fl.toFixed(1)}px` : '#000 0px'
        const b = fr > 0.5 ? `#000 calc(100% - ${fr.toFixed(1)}px), transparent 100%` : '#000 100%'
        mask(rail.el, fl > 0.5 || fr > 0.5 ? `linear-gradient(90deg, ${a}, ${b})` : '')
      }
      front.cx = cx
      front.cy = cy
      front.at = at
      heroPane.calm = calm
    } else if (k > 0) {
      // A content at rest while the edges still roll: all of it is calm.
      if (sc.roll > 0 && (calmK !== k || calmGen !== sizeGen)) readCalm(k)
      front.cx = n[0]
      front.cy = n[1]
      front.at = -1e5
      heroPane.calm = sc.roll > 0 ? calm : null
    } else {
      // No content shown (the gather, the drop, the pour, the empty reshape): all liquid.
      front.cx = n[0]
      front.cy = n[1]
      front.at = 1e5
      heroPane.calm = null
    }
    front.soft = SOFT
    heroPane.roll = sc.roll
    if (eat > 0) {
      // the pane being eaten is all liquid
      heroPane.roll = Math.min(1, eat * 3)
      heroPane.calm = null
      front.at = 1e5
    }
    // The glass that rolls: the Name's box while it gathers, else the pane.
    heroPane.liquid = sc.bead.on && heroBox ? heroBox : sc.pane.shown && !eaten ? pane : null
    heroPane.wave.nx = n[0]
    heroPane.wave.ny = n[1]
    heroPane.wave.phase = (sc.g * PHASE_PER_GAP + (performance.now() / 1000) * PHASE_PER_SEC) % PHASE_WRAP

    heroPane.pos = pos
    heroPane.phase = sc.phase
    heroPane.layer = sc.layer.k
    heroPane.mode = sc.layer.mode
    heroPane.t = sc.layer.t
  }

  // Once per frame, from whichever comes first: this loop or r3f's frame (see
  // WHEN IT RUNS above). Every animation frame callback in a frame gets the
  // same frame time, so the second call in a frame does nothing.
  let stamp = -1
  const step = (now: number) => {
    if (now === stamp) return
    const dt = stamp < 0 ? 1 / 60 : Math.min(0.1, Math.max(0, (now - stamp) / 1000))
    stamp = now
    tick(dt)
  }
  let raf = 0
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop)
    step(now)
  }
  raf = requestAnimationFrame(loop)
  const unEffect = addEffect(step)

  return () => {
    cancelAnimationFrame(raf)
    unEffect()
    sizes.disconnect()
    screen.disconnect()
    nameSizes.disconnect()
    if (idle) cancelIdleCallback(idle)
    if (late) window.clearTimeout(late)
    if (wetK) dry(wetK)
    dryName()
    if (heroBox) {
      put(heroBox, 'transform', '')
      put(heroBox, 'border-radius', '')
    }
    for (const prop of ['transform', 'visibility', 'opacity']) nameEl.style.removeProperty(prop)
    for (const ln of linesOf[1]) ln.style.removeProperty('--lite')
    for (const ln of linesOf[2]) for (const prop of ['transform', 'opacity', 'filter']) ln.style.removeProperty(prop)
    resetFinale()
    window.removeEventListener('wheel', onWheel)
    window.removeEventListener('keydown', onKey)
    if (contact) for (const prop of ['transform', 'opacity']) contact.style.removeProperty(prop)
    if (track) track.style.removeProperty('--exit')
    heroPane.el = null
    heroPane.rect.shown = false
    heroPane.liquid = null
    heroPane.roll = 0
    heroPane.calm = null
    heroPane.front.at = 1e5
  }
}
