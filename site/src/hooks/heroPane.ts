/* ============================================================================
 * heroPane.ts: the one pinned glass pane on the home page (wide screens)
 * ----------------------------------------------------------------------------
 * Stage 2 of docs/HOME-SCENE-PLAN.md (2026-11-28). On screens 768px and wider
 * the three sliding glass panes (Projects, Vision, Story) became ONE pane that
 * stays in the middle of the screen while its contents change. The Name rises
 * off the top like a page scrolled past, the pane comes in, and between stops
 * the old content leaves, the empty pane reshapes, and the new content arrives.
 *
 * WHY A PURE FUNCTION: everything the pane does is computed from the scroll
 * position alone (`paneScene`), with no memory of how the page got there. So
 * scrolling back plays it backwards, and a reload or a dot jump at any
 * position lands in the right state by construction. A window resize changes
 * the track's length in px, so useFrameSettle (heroScroll.ts) moves the page
 * to the same share of the track in the same frame: a stop stays its stop.
 *
 * Who writes what: scroll writes `heroScroll` (heroScroll.ts, unchanged). The
 * desktop loop in components/paneStage.ts reads it, writes the DOM and mirrors
 * what it did into `heroPane`. Nothing else writes `heroPane`. The glass shader
 * only reads the pane's rect and radius, like any other `.text-box`.
 *
 * Part A (structure) gave the plain size change and plain fades. Part B
 * (2026-11-28) makes the changes liquid: the glass rolls (`roll`), one
 * straight liquid front crosses the pane and swallows the old content line by
 * line, the empty blob reshapes, the new content surfaces as the liquid pulls
 * back, and the pane arrives as a drop that pours out.
 *
 * THE FIRST CHANGE, rebuilt after review (2026-11-28, later): the Name used to
 * shoot off the top at up to ten times the scroll speed, straight through the
 * menu, then a separate drop fell in from above. Now the Name drifts up with
 * the page while a soft front wipes its lines away from the top down (each
 * softens and sinks as it is reached, like the swallows), so nothing of it ever
 * comes near the menu. Its glass box, empty by then, gathers into the drop and
 * flows to the middle of the screen; the pane takes over from it there (same
 * shape, same place, same frame) and pours out to the Projects size.
 *
 * THE DROP, after the second review (2026-11-28, night): it was a 72px capsule
 * (stretched along its path) that lived for less than one wheel notch, and the
 * pour packed most of its growth into a burst. Now it is a round bead of 112px
 * (a lens big enough to bend what is behind it), the box starts gathering as
 * soon as the wipe has cleared it (the buttons below may still be leaving), the
 * bead has its own stretch of the scroll, and it pours out as one plump blob
 * that spreads at a steady pace and settles slowly into the pane. The gather
 * and the pour each have more than half a wheel notch, so neither snaps.
 *
 * SIDEWAYS, 2026-11-29. Melvin saw the first change run up and down and asked
 * for the sideways feel the site had: the Name now slides out to the LEFT while
 * a front wipes it from its left edge, and the drop swings out to the right and
 * comes in level from the right before it pours. Where the notes above say the
 * Name "drifts up" or is wiped "top down", read left and left to right.
 *
 * Reduced motion keeps part A's fade, cut, fade. Phones (under 768px) use none
 * of this; they keep the sliding frames.
 * ========================================================================= */

import { isPreview } from '../boxStyle'
import { BEAT_COUNT, DESK_HOLD } from './heroScroll'

export type LayerMode = 'rest' | 'sink' | 'surface'
export type PanePhase = 'rest' | 'name-out' | 'pane-in' | 'gather' | 'drop' | 'pour' | 'sink' | 'reshape' | 'surface'
export type PaneSize = { w: number; h: number }
/** The Name's glass box with the Name at rest: its centre as an offset from the
 *  middle of the screen, its size and its CSS corner radius, css px; `clear` =
 *  how far the Name's wipe (0..1) has gone when no text is left on the box. */
export type NameGlass = { x: number; y: number; w: number; h: number; r: number; clear: number }

export const heroPane = {
  /** The pane element; null on phones, with ?pane=old and off the home page. */
  el: null as HTMLElement | null,
  /** The element whose glass rolls this frame: the pane, or in the first change
   *  the Name's glass box while it gathers into the drop; null = none. */
  liquid: null as HTMLElement | null,
  /** How fluid the glass is, 0..1. 0 = the still glass exactly as before (every
   *  rest, every other page, phones, reduced motion); 1 = rolling liquid. */
  roll: 0,
  /** Inset of the still rectangle (the content block) from the pane's own
   *  rect, css px; null = no still area (the pane is empty). */
  calm: null as { x: number; y: number } | null,
  /** The liquid front: unit direction pointing at the calm side (screen, y
   *  down), where the front is along it from the pane centre, and how soft it
   *  is, css px. The glass is still ahead of it and liquid behind it. */
  front: { cx: 1, cy: 0, at: 1e5, soft: 60 },
  /** Direction the roll travels (screen, y down) and its phase. */
  wave: { nx: 1, ny: 0, phase: 0 },
  /** Where the pane is on screen this frame, css px (centre and size), and
   *  whether it is showing. Written by paneStage; the masks read it to stand
   *  round the pane, or behind it (DesktopTrio.tsx, stage 4). */
  rect: { cx: 0, cy: 0, w: 0, h: 0, shown: false },
  /** 0..1: how strongly the pane is lit from behind (the Vision stop, where a
   *  mask stands behind the glass with its eyes alight). Written by
   *  DesktopTrio, read by the glass and by paneStage (for the text's edge). */
  lit: 0,
  /** The two eyes of the mask behind the pane, css px from the top left of the
   *  screen: x1, y1, x2, y2. The light comes out of them. */
  eyes: [0, 0, 0, 0],
  /** How far that light has spread over the pane: 0 = not yet out of the eyes,
   *  1 = the whole pane. -1 = no such light on this page (phones, reduced
   *  motion, the masks not there): then the Vision text is simply clear. */
  spread: -1,
  // Mirrors of the last frame, for tests (window.__heroPane on preview links).
  pos: 0,
  phase: 'rest' as PanePhase,
  layer: 0,
  mode: 'rest' as LayerMode,
  t: 0,
}

if (isPreview && typeof window !== 'undefined') (window as unknown as { __heroPane: typeof heroPane }).__heroPane = heroPane

/* THE MAP. One screen-height of scroll per stop, `pos` 0..3 (Name, Projects,
 * Vision, Story). Stop k rests while |pos - k| <= HOLD, the same hold zones as
 * the sliding frames (DESK_HOLD), so useFrameSettle's glide still lands on a
 * rest. Inside the gap after stop k, `g` runs 0..1. The page dots flip at
 * g = 0.5 (heroScroll.frame), and the timeline keeps nothing readable there. */
const HOLD = DESK_HOLD
const GAP = 1 - 2 * HOLD

// Gaps 1 and 2 (Projects to Vision, Vision to Story), as shares of the gap:
// the old content leaves, the empty pane reshapes, the new content arrives.
const SINK_FROM = 0.04
const SINK_TO = 0.38
const SURF_FROM = 0.62
const SURF_TO = 0.96
// While reshaping, the width leads and the height follows by a fifth.
const LEAD = 0.8

// Gap 0 (Name to Projects), as shares of the gap. The Name drifts up with the
// page (never faster) while its lines are wiped from the top down. Once the
// wipe has cleared the Name's glass box, the empty box gathers into the drop
// and sets off; the pane takes over from it as a round bead that floats to the
// middle of the screen on its own stretch of the scroll, pours out, and the
// Projects content surfaces. At 1440x900 (box clear at about 0.15, 61px of
// scroll): the gather 0.15 to 0.30 (62px), the bead alone 0.30 to 0.52 (92px;
// drop-sized for about 123px in all), the pour 0.52 to 0.84 (132px), the
// surfacing 0.84 to 0.975 (56px). Rebalanced after a re-check of the second
// review (2026-11-29): the gather had 33px of scroll and shrank the box by
// 540px in a third of a wheel notch, faster than the pour burst the review
// had flagged; the scene's biggest size step over 0.03 of a screen is now
// about 340px (was about 540) and the pour's about 280 (was about 320).
const NAME_WIPE_FROM = 0.02
const NAME_WIPE_TO = 0.19
/** The gather starts when the wipe has cleared the box (NameGlass.clear),
 *  never before GATHER_MIN and never after the wipe has ended. */
const GATHER_MIN = 0.12
/** How long the empty box takes to gather into the drop. */
const GATHER = 0.15
/** The drop's centre reaches the middle of the screen. */
const GLIDE_TO = 0.6
const POUR_FROM = 0.52
const POUR_TO = 0.84
/** In the pour the height leads the width by this share, so the blob grows
 *  round first and only then stretches to the pane's wide shape. */
const POUR_LEAD = 0.15
const SURF0_TO = 0.975
/** The drop, css px across: a round bead, big enough that its rim bends what
 *  is behind it (the glass's bezel is up to 0.72 of its half-size). */
export const DROP = 112
/** The Name slides left at this many times the scroll. */
const SLIDE = 2
/** How far the drop swings out to the right on its way, as a share of the
 *  screen height, and the share of its path over which it rises to the middle
 *  line (after that it travels level). */
const SWING = 0.26
const RISE = 0.62

// THE LIQUID (part B). `roll` comes up over the first 8% of a gap (the edges
// come alive before the front touches any text) and settles over the last 10%.
const ROLL_IN = 0.08
const ROLL_OUT = 0.9
/** The way the roll travels in each gap (screen, y down): the pour's content
 *  surfaces from the top, swallow 1 runs left to right, swallow 2 right to left. */
const SWALLOW: readonly (readonly [number, number])[] = [
  // was [0.33, 0.944] (top down) until 2026-11-29: everything now runs sideways
  [0.781, 0.625],
  [0.781, 0.625],
  [-0.781, 0.625],
]
/** While the empty pane reshapes its corners round off by up to this much, px. */
const BULGE = 50

// Reduced motion: fade out, cut the empty glass to the next size, fade in. The
// glass itself cannot fade (the shader ignores opacity), so it is cut.
const R_OUT_FROM = 0.1
const R_OUT_TO = 0.45
const R_CUT = 0.5
const R_IN_FROM = 0.55
const R_IN_TO = 0.9

/** How far past the screen edge anything parked sits, in px. The glass draws
 *  boxes up to 50px off screen, so parked must mean further than that. */
export const PARK = 80

const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
/** smoothstep of x clamped to 0..1: the plain fades */
export const ease = (x: number) => {
  const t = clamp01(x)
  return t * t * (3 - 2 * t)
}
/** smootherstep of x clamped to 0..1: leaves and arrives with no jolt */
const sm = (x: number) => {
  const t = clamp01(x)
  return t * t * t * (t * (t * 6 - 15) + 10)
}
/** The pour: its speed builds up over the first POUR_EASE_IN, holds steady,
 *  and runs down over the last POUR_EASE_OUT, so it starts gently, never
 *  bursts (its slope peaks at 1.43, against 1.875 for `sm`) and settles slowly
 *  into place. The speed is continuous, so there is no jolt anywhere. */
const POUR_EASE_IN = 0.25
const POUR_EASE_OUT = 0.35
const pour = (x: number) => {
  const t = clamp01(x)
  const v = 1 / (1 - POUR_EASE_IN / 2 - POUR_EASE_OUT / 2)
  if (t < POUR_EASE_IN) return (v * t * t) / (2 * POUR_EASE_IN)
  if (t > 1 - POUR_EASE_OUT) return 1 - (v * (1 - t) * (1 - t)) / (2 * POUR_EASE_OUT)
  return v * (t - POUR_EASE_IN / 2)
}

export type PaneScene = {
  phase: PanePhase
  /** 0..1 through the current gap; 0 at a rest */
  g: number
  /** lift 0..1 of a screen height plus PARK; parked = fully lifted and hidden;
   *  fade = opacity (reduced motion only); wipe 0..1 = how far the front has
   *  wiped the Name's lines away, from the top down */
  name: { lift: number; parked: boolean; fade: number; wipe: number }
  /** The Name's glass box while it gathers into the drop: on = it is; x, y =
   *  how far it has moved from where it sits; w, h, r = its glass, css px */
  bead: { on: boolean; x: number; y: number; w: number; h: number; r: number }
  /** r null = the CSS radius; x, y = offset from centred, px; not shown = parked off screen */
  pane: { shown: boolean; w: number; h: number; r: number | null; x: number; y: number }
  /** k 0 = no content shown; t = 0..1 through sink or surface */
  layer: { k: number; mode: LayerMode; t: number }
  /** which gap this is (0..2), -1 at a rest */
  gap: number
  /** how fluid the glass is, 0..1; always 0 at a rest and under reduced motion */
  roll: number
  /** the way the roll travels in this gap, a unit vector (screen, y down) */
  dir: readonly [number, number]
}

export function newPaneScene(): PaneScene {
  return {
    phase: 'rest',
    g: 0,
    name: { lift: 0, parked: false, fade: 1, wipe: 0 },
    bead: { on: false, x: 0, y: 0, w: 0, h: 0, r: 0 },
    pane: { shown: false, w: 0, h: 0, r: null, x: 0, y: 0 },
    layer: { k: 0, mode: 'rest', t: 0 },
    gap: -1,
    roll: 0,
    dir: SWALLOW[0],
  }
}

/**
 * Where everything is for a scroll position. `S[k]` is the measured size of
 * content k (1..3), `H` the screen height, `R` the pane's CSS corner radius,
 * `N` the Name's glass box (null if not measured: a stand-in above the screen).
 * Fills and returns `out` (reused, so a frame allocates nothing). At most one
 * content is ever shown, so two readable texts at once are impossible by
 * construction.
 */
export function paneScene(
  pos: number,
  reduced: boolean,
  S: readonly (PaneSize | null)[],
  H: number,
  R: number,
  N: NameGlass | null,
  out: PaneScene,
): PaneScene {
  const last = BEAT_COUNT - 1
  const p = Math.min(last, Math.max(0, pos))
  const near = Math.round(p)
  const resting = Math.abs(p - near) <= HOLD
  const gap = resting ? -1 : Math.floor(p)
  const g = resting ? 0 : clamp01((p - gap - HOLD) / GAP)
  const S1 = S[1] as PaneSize
  const { name, bead, pane, layer } = out
  out.g = g
  out.gap = gap
  out.roll = 0
  out.dir = SWALLOW[gap < 0 ? 0 : gap]
  bead.on = false

  const parkName = () => {
    name.lift = 1
    name.parked = true
    name.fade = 1
    name.wipe = 1
  }
  // The pane waits below the screen, nearest edge PARK past the bottom.
  const parkPane = (s: PaneSize) => {
    pane.shown = false
    pane.w = s.w
    pane.h = s.h
    pane.r = null
    pane.x = 0
    pane.y = H / 2 + s.h / 2 + PARK
  }
  // Part B: the pane waits hidden above the screen as the drop, its bottom
  // edge PARK past the top.
  const parkDrop = () => {
    pane.shown = false
    pane.w = DROP
    pane.h = DROP
    pane.r = DROP / 2
    pane.x = 0
    pane.y = -(H / 2 + DROP / 2 + PARK)
  }
  const showPane = (s: PaneSize, r: number | null = null, x = 0, y = 0) => {
    pane.shown = true
    pane.w = s.w
    pane.h = s.h
    pane.r = r
    pane.x = x
    pane.y = y
  }
  const setLayer = (k: number, mode: LayerMode, t = 0) => {
    layer.k = k
    layer.mode = mode
    layer.t = mode === 'rest' ? 0 : clamp01(t)
  }

  if (resting) {
    out.phase = 'rest'
    if (near === 0) {
      name.lift = 0
      name.parked = false
      name.fade = 1
      name.wipe = 0
      if (reduced) parkPane(S1)
      else parkDrop()
      setLayer(0, 'rest')
    } else {
      parkName()
      showPane(S[near] as PaneSize)
      setLayer(near, 'rest')
    }
    return out
  }

  if (gap === 0 && reduced) {
    // Fade the Name out, cut to the pane at the Projects size, fade it in.
    if (g < R_CUT) {
      out.phase = 'name-out'
      name.parked = false
      name.lift = 0
      name.wipe = 0
      name.fade = 1 - ease((g - R_OUT_FROM) / (R_OUT_TO - R_OUT_FROM))
      parkPane(S1)
      setLayer(0, 'rest')
    } else {
      out.phase = 'pane-in'
      parkName()
      showPane(S1)
      if (g >= R_IN_TO) setLayer(1, 'rest')
      else setLayer(1, 'surface', (g - R_IN_FROM) / (R_IN_TO - R_IN_FROM))
    }
    return out
  }

  if (gap === 0) {
    const NG = N ?? { x: 0, y: -(H / 2 + DROP + PARK), w: DROP, h: DROP, r: DROP / 2, clear: 1 }
    // SIDEWAYS (Melvin, 2026-11-29: "the scroll is now from up to down ... it
    // was supposed to be horizontal"). The Name slides out to the LEFT, as the
    // first screen always did, at SLIDE times the scroll; `name.lift` carries
    // that distance (paneStage.ts turns it into a move to the left).
    const drift = (at: number) => at * GAP * H * SLIDE
    // The box gathers as soon as the wipe has taken the last of its text.
    const gatherFrom = Math.min(NAME_WIPE_TO, Math.max(GATHER_MIN, NAME_WIPE_FROM + clamp01(NG.clear) * (NAME_WIPE_TO - NAME_WIPE_FROM)))
    /** Until here the drop is the Name's own glass box, from here the pane. */
    const handover = gatherFrom + GATHER
    if (g < handover) {
      name.parked = false
      name.lift = drift(g) / (H + PARK)
      name.fade = 1
      // Its lines are wiped from the top down long before any of them could
      // reach the menu; its glass box stays, still, until its text has gone.
      name.wipe = clamp01((g - NAME_WIPE_FROM) / (NAME_WIPE_TO - NAME_WIPE_FROM))
    } else parkName()
    // The glass only starts to roll once no text is left on it.
    out.roll = ease((g - gatherFrom) / 0.04) * (1 - ease((g - ROLL_OUT) / (1 - ROLL_OUT)))
    // The drop's path (centre offsets from the middle of the screen): from
    // where the Name's glass box is when its text has gone, to the middle. It
    // rises to the middle line early and swings out to the right on the way,
    // so its last stretch comes in level, FROM THE RIGHT, moving left: the way
    // the next screen always arrived. sin squared starts and ends with no jolt.
    const x0 = NG.x - drift(gatherFrom)
    const y0 = NG.y
    const u = clamp01((g - gatherFrom) / (GLIDE_TO - gatherFrom))
    const swing = Math.sin(Math.PI * u)
    const cx = x0 * (1 - sm(u)) + SWING * H * swing * swing
    const cy = y0 * (1 - sm(u / RISE))
    if (g < gatherFrom) {
      out.phase = 'name-out'
      parkDrop()
      setLayer(0, 'rest')
    } else if (g < handover) {
      // The Name's glass box, empty now, gathers into the drop and sets off.
      out.phase = 'gather'
      parkDrop()
      const k = (g - gatherFrom) / GATHER
      // smoothstep, not smootherstep: the same calm start and finish with a
      // lower peak, since this is the scene's biggest change in width
      const w = lerp(NG.w, DROP, ease(k))
      const h = lerp(NG.h, DROP, sm(k * 1.25))
      bead.on = true
      bead.w = w
      bead.h = h
      // its corners round off until it is a circle
      bead.r = lerp(NG.r, Math.min(w, h) / 2, ease(k))
      // from where the box sits now (it slides left with the Name) to the path
      bead.x = cx - (NG.x - drift(g))
      bead.y = cy - NG.y
      setLayer(0, 'rest')
    } else if (g < POUR_FROM) {
      // The pane takes over: the same round bead, in the same place. It keeps
      // round (the glass ripples its outline while it rolls).
      out.phase = 'drop'
      showPane({ w: DROP, h: DROP }, DROP / 2, cx, cy)
      setLayer(0, 'rest')
    } else if (g < POUR_TO) {
      // It pours out as it reaches the middle: one plump blob (the height a
      // little ahead, so it grows round before it stretches wide), round until
      // it is well grown, then easing to the pane's own corners. A steady
      // spread with a long, slow settle into the pane (see `pour`).
      out.phase = 'pour'
      const a = (g - POUR_FROM) / (POUR_TO - POUR_FROM)
      const w = lerp(DROP, S1.w, pour(a))
      const h = lerp(DROP, S1.h, pour(a / (1 - POUR_LEAD)))
      showPane({ w, h }, lerp(Math.min(w, h) / 2, R, ease((a - 0.35) / 0.6)), cx, cy)
      setLayer(0, 'rest')
    } else {
      out.phase = g >= SURF0_TO ? 'rest' : 'surface'
      showPane(S1)
      if (g >= SURF0_TO) setLayer(1, 'rest')
      else setLayer(1, 'surface', (g - POUR_TO) / (SURF0_TO - POUR_TO))
    }
    return out
  }

  // Gaps 1 and 2: A is the content leaving, B the content arriving.
  const A = S[gap] as PaneSize
  const B = S[gap + 1] as PaneSize
  parkName()
  if (reduced) {
    if (g < R_CUT) {
      showPane(A)
      if (g <= R_OUT_FROM) setLayer(gap, 'rest')
      else setLayer(gap, 'sink', (g - R_OUT_FROM) / (R_OUT_TO - R_OUT_FROM))
    } else {
      showPane(B)
      if (g >= R_IN_TO) setLayer(gap + 1, 'rest')
      else setLayer(gap + 1, 'surface', (g - R_IN_FROM) / (R_IN_TO - R_IN_FROM))
    }
    out.phase = layer.mode
    return out
  }
  out.roll = ease(g / ROLL_IN) * (1 - ease((g - ROLL_OUT) / (1 - ROLL_OUT)))
  if (g < SINK_TO) {
    out.phase = g <= SINK_FROM ? 'rest' : 'sink'
    showPane(A)
    if (g <= SINK_FROM) setLayer(gap, 'rest')
    else setLayer(gap, 'sink', (g - SINK_FROM) / (SINK_TO - SINK_FROM))
  } else if (g < SURF_FROM) {
    // The pane is empty here: nothing readable while it changes size.
    out.phase = 'reshape'
    const u = (g - SINK_TO) / (SURF_FROM - SINK_TO)
    // The empty blob also rounds off while it changes shape.
    showPane({ w: lerp(A.w, B.w, sm(u / LEAD)), h: lerp(A.h, B.h, sm((u - (1 - LEAD)) / LEAD)) }, R + BULGE * Math.sin(Math.PI * u))
    setLayer(0, 'rest')
  } else {
    out.phase = g >= SURF_TO ? 'rest' : 'surface'
    showPane(B)
    if (g >= SURF_TO) setLayer(gap + 1, 'rest')
    else setLayer(gap + 1, 'surface', (g - SURF_FROM) / (SURF_TO - SURF_FROM))
  }
  return out
}
