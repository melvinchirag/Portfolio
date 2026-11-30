/* ============================================================================
 * DesktopTrio.tsx: the desktop hero's "break into three" (Melvin, 2026-11-20)
 * ----------------------------------------------------------------------------
 * Round 3 (calmer, whole screen, murmuration):
 *  "...it creates a square before the three masks form. That shouldn't happen.
 *   There should be a flow ... almost like starlings in the sky ... smoothly,
 *   from the hero page to the Past. As soon as you get to the Past, before it
 *   comes to the centre, the three masks should have formed and be dancing ...
 *   the dancing should occupy all sides of the screen ... I don't want it too
 *   messy."
 *
 * HOW IT IS BUILT
 *  - The three masks are the SAME particles as the hero mask: mask i draws
 *    particles [i*N, (i+1)*N) of the shared GPGPU sample (N = SIZE^2 * s^2, so
 *    density per screen area equals the hero mask), with the same shaders, eye
 *    and nose weights, blink, pupils and glyph layer. While the break runs, the
 *    vertex shader (PEEL_GLSL in MaskField.tsx) flies each particle through the
 *    explosion and a murmuration ribbon (three braided streams, one per mask) and
 *    spirals it into ITS OWN home point on its mask. So each mask condenses out
 *    of its stream; there is no block and no cross-fade.
 *  - The break clock (hooks/desktopBreak.ts) runs in time, not scroll. After it
 *    completes everything here is still clock-driven: ambient, forever; scroll
 *    speed and the pointer only add energy.
 *  - The masks ignore the fact snakes completely (MaskField turns them off for the
 *    whole break) and nothing here reads snakeField.
 *
 * THE DANCE: each mask follows a wide Lissajous path with its own periods across
 * the WHOLE viewport; every so often they gather and circle together, then split
 * towards three corners and rejoin. Depth in z, springs that overshoot a little,
 * a soft keep-out so they never overlap, and a gentle bounce at the screen edges.
 * Glyphs are few and slow: a burst that rides the flock, faint trails, a thin haze.
 *
 * Graphite and Sand only (the same sand tokens as MaskField); no new glow.
 * ========================================================================= */

import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { desktopBreak } from '../../hooks/desktopBreak'
import { DESK_GAP, DESK_HOLD, heroScroll } from '../../hooks/heroScroll'
import { heroPane } from '../../hooks/heroPane'
import { FIN, heroFinale } from '../../hooks/heroFinale'
import { SIZE, OFFSET, TEL_START, BIN_START, TELUGU, freeVertex, glyphFragment, trioQ } from './MaskField'

/* ---- tuning knobs ---------------------------------------------------------- */
/** Each trio mask's height as a fraction of the viewport height. */
export const TRIO_VH = 0.26
const FACE_H = 1.0 // local height of the face crop
const POOL = 1200 // live glyph bodies (about half of round 2)
const BURST_GLYPHS_PER_SEC = 700 // glyphs that ride the flock (first ~0.3 s)
const SPRING_K = 48 // unhurried: it follows its mark and settles, with a small overshoot
const SPRING_C = 10
const DANCE_SPEED = 1.25 // overall choreography speed
const SHIMMER_DIST = 0.55
const SHIMMER_SECS = 1.3
const FORMED_AT = 0.88 // break clock at which pupils and face glyphs fade in
/** The braid (Projects to Vision) is done at this share of its gap; the Vision scan takes the rest. */
const BRAID_END = 0.66

/** Shared with MaskParticles: its sim textures and clocks, written every frame. */
export const trioShared = {
  posTex: null as THREE.Texture | null,
  velTex: null as THREE.Texture | null,
  time: 0,
  glow: 0, // scroll activity 0..1 (also the "energy" here)
  fade: 0, // intro fade * contact-handoff fade
  n3: 0, // 3N: the first particles belong to the trio while it is broken
  flockT: 0, // seconds, the flock's running time (written by MaskParticles)
}

type Sim = {
  geometry: THREE.BufferGeometry
  material: THREE.ShaderMaterial
  glyphGeo: THREE.BufferGeometry
  glyphMat: THREE.ShaderMaterial
  pupilGeo: THREE.BufferGeometry
  pupilMat: THREE.ShaderMaterial
  freeMat: THREE.ShaderMaterial
  spawnPts: Float32Array
}

const eyeV = new THREE.Vector3()
const mouthW = new THREE.Vector3() // the lead mask's mouth in the scene, for the inhaled glyphs
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const rnd = Math.random

function cloneUniforms(u: Record<string, { value: any }>) {
  const out: Record<string, { value: any }> = {}
  for (const k of Object.keys(u)) {
    const v = u[k].value
    out[k] = { value: v && v.isColor ? v.clone() : v && v.isMatrix4 ? v.clone() : v }
  }
  return out
}

type Mask = {
  s: number; dim: number
  x: number; y: number; z: number
  vx: number; vy: number; vz: number
  yaw: number; pitch: number; roll: number
  blinkNext: number; blinkStart: number
  shimPhase: number; shimRun: boolean; shimCool: number
}


export function DesktopTrio({ sim }: { sim: Sim }) {
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)

  const rig = useMemo(() => {
    const masks = [0, 1, 2].map((i) => {
      const dotGeo = new THREE.BufferGeometry()
      for (const k of Object.keys(sim.geometry.attributes)) dotGeo.setAttribute(k, sim.geometry.attributes[k])
      const glyphGeo = new THREE.BufferGeometry()
      for (const k of Object.keys(sim.glyphGeo.attributes)) glyphGeo.setAttribute(k, sim.glyphGeo.attributes[k])
      const mk = (src: THREE.ShaderMaterial) =>
        new THREE.ShaderMaterial({
          uniforms: cloneUniforms(src.uniforms),
          vertexShader: src.vertexShader,
          fragmentShader: src.fragmentShader,
          transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
        })
      const dotMat = mk(sim.material)
      dotMat.uniforms.uMode.value = 1
      dotMat.uniforms.uMaskIdx.value = i
      const glyphMat = mk(sim.glyphMat)
      const pupilMat = mk(sim.pupilMat)
      const group = new THREE.Group()
      const pts = [
        new THREE.Points(dotGeo, dotMat),
        new THREE.Points(glyphGeo, glyphMat),
        new THREE.Points(sim.pupilGeo, pupilMat),
      ]
      pts.forEach((p) => { p.frustumCulled = false; group.add(p) })
      group.visible = false
      return { group, dotGeo, glyphGeo, dotMat, glyphMat, pupilMat }
    })

    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(POOL * 3), 3))
    geo.setAttribute('aGlyph', new THREE.BufferAttribute(new Float32Array(POOL), 1))
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(new Float32Array(POOL), 1))
    geo.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(POOL), 1))
    geo.setDrawRange(0, 0)
    const mat = new THREE.ShaderMaterial({
      uniforms: cloneUniforms(sim.freeMat.uniforms),
      vertexShader: freeVertex,
      fragmentShader: glyphFragment,
      transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
    })
    const glyphPts = new THREE.Points(geo, mat)
    glyphPts.frustumCulled = false
    return { masks, geo, mat, glyphPts }
  }, [sim])

  useEffect(() => () => {
    heroPane.lit = 0
    heroPane.spread = -1
    rig.masks.forEach((m) => { m.dotGeo.dispose(); m.glyphGeo.dispose(); m.dotMat.dispose(); m.glyphMat.dispose(); m.pupilMat.dispose() })
    rig.geo.dispose()
    rig.mat.dispose()
  }, [rig])

  const st = useRef({
    clock: 0, dance: 0, wasBroken: false, orbitT: 0, lead: -1, leadSide: -1,
    flareT: 0, flare: 0, spread: 0, inhaleAcc: 0,
    // half-size of the pane at each stop as a share of the half-screen (1..3), learnt at each rest
    paneHW: [0, 0.736, 0.472, 0.417], paneHH: [0, 0.645, 0.58, 0.473],
    breakAcc: 0, trailAcc: [0, 0, 0], hazeAcc: 0,
    masks: [0, 1, 2].map((i): Mask => ({
      s: 1, dim: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, roll: 0,
      blinkNext: 2 + i * 1.7, blinkStart: -1, shimPhase: 0, shimRun: false, shimCool: 0,
    })),
    n: 0,
    px: new Float32Array(POOL), py: new Float32Array(POOL), pz: new Float32Array(POOL),
    vx: new Float32Array(POOL), vy: new Float32Array(POOL), vz: new Float32Array(POOL),
    age: new Float32Array(POOL), life: new Float32Array(POOL), seed: new Float32Array(POOL),
    gl: new Float32Array(POOL), gt: new Float32Array(POOL), sz: new Float32Array(POOL), amp: new Float32Array(POOL), kind: new Float32Array(POOL),
    pointer: { x: 0, y: 0, moved: false, speed: 0, lx: 0, ly: 0 },
  })

  useEffect(() => {
    const p = st.current.pointer
    const move = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1
      const ny = -(e.clientY / window.innerHeight) * 2 + 1
      if (p.moved) p.speed = Math.min(2.5, p.speed + Math.hypot(nx - p.lx, ny - p.ly) * 6)
      p.x = nx; p.y = ny; p.lx = nx; p.ly = ny; p.moved = true
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => window.removeEventListener('pointermove', move)
  }, [])

  useFrame((_, delta) => {
    const S = st.current
    const ts = trioShared
    const B = desktopBreak
    const dt = Math.min(delta, 1 / 30)
    const posTex = ts.posTex
    if (!posTex) return

    const cam = camera as THREE.PerspectiveCamera
    const halfH = Math.tan((cam.fov * Math.PI) / 360) * cam.position.z
    const halfW = halfH * (size.width / size.height)
    const sBase = (TRIO_VH * 2 * halfH) / FACE_H
    const N = Math.min(Math.floor((SIZE * SIZE) / 3), Math.round(SIZE * SIZE * Math.min(1, sBase) ** 2)) & ~7
    ts.n3 = 3 * N
    const stride = 8 // glyph pool stride in MaskField

    S.clock += dt
    // the Story orbit's clock: it stands still while the finale plays
    if (!(heroFinale.playing && heroFinale.F > 0)) S.orbitT += dt
    S.pointer.speed *= Math.exp(-dt * 3)
    const energy = Math.min(1.6, ts.glow + S.pointer.speed * 0.35)
    S.dance += dt * DANCE_SPEED * (1 + 1.1 * energy)
    const visible = B.amt > 0.0001 && ts.fade > 0.002
    const formed = smooth(FORMED_AT, 1, B.amt)

    /* ---- STAGE 4, SECOND TAKE (2026-11-29): the dance ----
     * Melvin on the first take: "the choreography of the dance is just terrible."
     * It was three masks drifting round a ring at one slow speed and sliding in
     * straight lines between stops: no beat, no depth, nothing in step. Now:
     *   A BEAT. Every 3.4 s the three STEP: each takes the next one's place in
     *     1.3 s, then they HOLD. In the hold they make a gesture IN CANON (the
     *     second a moment after the first, the third after the second): a nod
     *     with the eyes flashing, and on every third beat a full turn.
     *   DEPTH. The ring is tilted hard: the one in front is big and bright, the
     *     one passing behind the glass is small and dim.
     *   Projects  left, bottom, right of the pane; the long way round is over
     *             the top, behind the glass.
     *   Vision    one behind the glass, eyes alight; two sentinels at the sides
     *   Story     a turning column down the left: top, middle, bottom, and
     *             back up behind.
     *   Between stops, from the scroll: THE BRAID (they chase each other round
     *     a figure of eight through the pane) and THE SPIRAL (they whirl once
     *     round the pane and peel off into the column).
     * Positions between stops are a pure function of the scroll; the beat is
     * time. Every face is to the viewer. */
    const at = heroScroll.progress * 3
    const HOLD = DESK_HOLD
    const near = Math.round(Math.min(3, Math.max(0, at)))
    const resting = Math.abs(at - near) <= HOLD
    const gap = resting ? -1 : Math.floor(at)
    const gg = resting ? 0 : Math.min(1, Math.max(0, (at - gap - HOLD) / (1 - 2 * HOLD)))
    // learn the pane's size at each rest (it depends on the window)
    const PR = heroPane.rect
    if (resting && near >= 1 && PR.shown && heroPane.phase === 'rest' && PR.w > 0) {
      S.paneHW[near] = PR.w / size.width
      S.paneHH[near] = PR.h / size.height
    }
    const pw = S.pointer.moved ? S.pointer.x * halfW : 0
    const ph = S.pointer.moved ? S.pointer.y * halfH : 0
    const mW = 0.34 * sBase, mH = 0.5 * sBase // a mask's half-width and half-height at scale 1
    const sm5 = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * t * (t * (t * 6 - 15) + 10) }
    type Spot = { x: number; y: number; z: number; s: number; dim: number; yaw: number }
    const mixSpot = (p: Spot, q: Spot, e: number): Spot => ({ x: p.x + (q.x - p.x) * e, y: p.y + (q.y - p.y) * e, z: p.z + (q.z - p.z) * e, s: p.s + (q.s - p.s) * e, dim: p.dim + (q.dim - p.dim) * e, yaw: p.yaw + (q.yaw - p.yaw) * e })
    // THE BEAT: step, then hold.
    const STEP = 6.2, MOVE = 2.5
    const beat = S.clock / STEP
    const bi = Math.floor(beat)
    const stepE = sm5(((beat - bi) * STEP) / MOVE)
    const holdT = Math.max(0, (beat - bi) * STEP - MOVE) // seconds into the hold
    const bump = (x: number) => (x <= 0 || x >= 1 ? 0 : Math.sin(Math.PI * x))
    // Three slots and the way back from the last to the first (`via`, the long way round).
    const cycle = (slots: Spot[], via: Spot, i: number): Spot => {
      const n = (((bi + i) % 3) + 3) % 3
      if (n < 2) return mixSpot(slots[n], slots[n + 1], stepE)
      // the long way: out through `via` and round to the first slot
      const a = mixSpot(slots[2], via, stepE), b = mixSpot(via, slots[0], stepE)
      return mixSpot(a, b, stepE)
    }
    /* FIT TO THE WINDOW (2026-11-29). Melvin, on a 1036 px window: the masks
     * hid behind the Projects pane. Every formation is now laid out in what
     * the SCREEN shows: `place` takes a point and a size as seen on screen
     * (the z = 0 plane) and undoes the perspective for the depth asked, so a
     * mask in front or behind still lands exactly in the free margin, and its
     * size is fitted to that margin (`fit`). The pane's size at each stop is
     * learnt at rest (S.paneHW/HH), so this follows any window. */
    const D = cam.position.z
    const place = (X: number, Y: number, z: number, s: number, dim: number, yaw: number): Spot => {
      const k = (D - z) / D
      return { x: X * k, y: Y * k, z, s: s * k, dim, yaw }
    }
    const clampN = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
    // the free margin beside the pane at a stop, its middle, and the mask size that fills it
    const fit = (stop: number) => {
      const m = halfW * (1 - S.paneHW[stop])
      return { m, x: halfW - m / 2, s: clampN((m * 0.84) / (2 * mW), 0.5, 1.1) }
    }
    const spot = (stop: number, i: number): Spot => {
      if (stop <= 1) {
        // A, Projects: an orbit round the pane. Left and right in the side
        // margins; the third at the bottom: in front when the margin under the
        // pane holds a whole mask, otherwise low behind the glass (a short
        // window). The way back is over the top, behind the glass.
        const F1 = fit(1)
        const bm = halfH * (1 - S.paneHH[1])
        const room = (bm * 0.95) / (2 * mH) // how big a mask the bottom margin holds
        const q = smooth(0.62, 0.85, room) // 1 = in front, 0 = behind the glass
        const sb = q * clampN(room, 0.62, F1.s) + (1 - q) * F1.s * 0.82
        const yb = -(halfH - Math.max(q * bm * 0.5, mH * sb * 1.06))
        const yt = halfH - Math.max(bm * 0.5, mH * F1.s * 0.8)
        return cycle(
          [
            place(-F1.x, 0.04 * halfH, 0, F1.s, 1, 0.2),
            place(0, yb, 0.3 * q - 0.25 * (1 - q), sb, 0.55 + 0.45 * q, 0),
            place(F1.x, 0.04 * halfH, 0, F1.s, 1, -0.2),
          ],
          place(0, yt, -0.4, F1.s * 0.78, 0.5, 0),
          i,
        )
      }
      if (stop === 2) {
        // B, Vision: mask 0 behind the glass, its eye line on the pane's centre;
        // 1 and 2 stand guard, one in each side margin, dimmed so the light is the eyes'
        if (i === 0) return { x: 0, y: 0.14 * sBase * 1.7, z: -0.2, s: 1.7, dim: 1, yaw: 0 }
        const side = i === 1 ? -1 : 1
        const F2 = fit(2)
        return place(side * F2.x, 0.03 * halfH * Math.sin(S.clock * 0.9 + i * Math.PI), 0.1, F2.s, 0.5, -side * 0.3)
      }
      // C, Story. Third take (Melvin, 2026-11-29: "the 3 masks end up on 1
      // side of the page ... that is just bad choreography"). Story is time, so
      // the three go round the pane like the hands of a clock: evenly spaced
      // (a third of a turn apart), slowly (a turn in 42 s), on a rounded-square
      // path that runs through the side margins and the four corners. Over the
      // top they pass behind the glass, dimmer and smaller; along the bottom
      // they come a little forward. The orbit stops while the finale plays
      // (S.orbitT), so the finale is the same whichever way it is scrolled.
      const F3 = fit(3)
      const s3 = F3.s
      const ax = halfW - F3.m / 2
      const ay = Math.min(halfH - 1.11 * mH * s3 * 0.97, halfH * (S.paneHH[3] + 0.5 * (1 - S.paneHH[3])))
      const th = Math.PI + (2 * Math.PI * S.orbitT) / 42 + (i * 2 * Math.PI) / 3
      const c = Math.cos(th), sn = Math.sin(th)
      const sq = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), 0.55)
      const back = Math.max(0, sn) // over the top: behind the glass
      const front = Math.max(0, -sn)
      return place(ax * sq(c), ay * sq(sn) - 0.03 * halfH, -0.3 * back + 0.1 * front, s3 * (1 - 0.14 * back), 1 - 0.42 * back, -0.25 * c)
    }
    const tg: Spot[] = []
    for (let i = 0; i < 3; i++) {
      let P: Spot
      if (gap < 1) P = spot(resting ? Math.max(1, near) : 1, i)
      else if (gap === 1) {
        // THE BRAID: the three chase one another round a figure of eight that
        // crosses behind the (empty) pane, a third of the way apart, then part:
        // one to the middle, two to the sides.
        // (done by BRAID_END of the gap, so mask 0 is behind the glass before
        // its light reads across the Vision text)
        const gb = Math.min(1, gg / BRAID_END)
        const e = sm5(gb)
        P = mixSpot(spot(1, i), spot(2, i), e)
        const f = 2 * Math.PI * 1.15 * gb + (i * 2 * Math.PI) / 3
        const env = Math.pow(Math.sin(Math.PI * gb), 0.7)
        P.x += (0.72 * halfW * Math.sin(f) - P.x) * env
        P.y += (0.42 * halfH * Math.sin(2 * f) - P.y) * env
        P.z += (0.32 * Math.cos(f) - P.z) * env
        P.s += (1 - P.s) * env
        P.dim += (1 - P.dim) * env
      } else {
        // THE SPIRAL: they whirl once round the pane, evenly spaced, and settle
        // one after another into the Story orbit.
        const u = Math.min(1, Math.max(0, (gg - 0.07 * i) / 0.86))
        const e = sm5(u)
        P = mixSpot(spot(2, i), spot(3, i), e)
        const al = Math.PI * 0.5 + 2 * Math.PI * 1.1 * u + (i * 2 * Math.PI) / 3
        const env = Math.pow(Math.sin(Math.PI * u), 0.75)
        P.x += (0.8 * halfW * Math.cos(al) - P.x) * env
        P.y += (0.64 * halfH * Math.sin(al) - P.y) * env
        P.z += (-0.34 * Math.sin(al) - P.z) * env
        P.s += (1 - P.s) * env
        P.dim += (1 - P.dim) * env
      }
      tg.push(P)
    }
    // The gesture in the hold, in canon, only while the page rests on a stop.
    const still = resting && near >= 1 ? 1 : 0
    const nodOf = (i: number) => still * bump((holdT - 0.3 - 0.5 * i) / 1.5)
    const turnOf = (i: number) => (still && ((bi % 3) + 3) % 3 === 2 ? 2 * Math.PI * sm5((holdT - 0.3 - 0.55 * i) / 1.8) : 0)

    /* ---- STAGE 5: THE FINALE (hooks/heroFinale.ts), while it plays ----
     * The middle mask of the Story column is the lead. It turns to the pane and
     * draws the words in (INHALE), swells and closes on the pane's left edge
     * with its mouth open (LUNGE, MOUTH), and the pane runs into it (EAT, done
     * by paneStage, which aims at `heroFinale.mouth`). Then the three line up
     * side by side facing the viewer (HEADS), all six eyes blaze (FLARE), and
     * they burst and sweep off to the right (BURST) as Contact comes in. */
    const fin = heroFinale
    const FT = fin.playing ? fin.F : 0
    // The lead is the one nearest a side margin when the finale starts; it
    // bites that side of the pane (latched while the finale runs).
    if (FT > 0 && S.lead < 0) {
      let best = -1
      for (let i = 0; i < 3; i++) {
        const sc = Math.abs(tg[i].x) / halfW - Math.abs(tg[i].y) / halfH
        if (best < 0 || sc > Math.abs(tg[best].x) / halfW - Math.abs(tg[best].y) / halfH) best = i
      }
      S.lead = best
      S.leadSide = tg[best].x < 0 ? -1 : 1
    } else if (FT <= 0) S.lead = -1
    const LEAD = S.lead < 0 ? 1 : S.lead
    const SIDE = S.lead < 0 ? -1 : S.leadSide
    const mouthAmt = FT > 0 ? smooth(FIN.MOUTH[0], FIN.MOUTH[1], FT) * (1 - smooth(FIN.MOUTH[2], FIN.MOUTH[3], FT)) : 0
    const flareAll = FT > 0 ? smooth(FIN.FLARE[0], FIN.FLARE[1], FT) : 0
    const burst = FT > 0 ? Math.min(1, Math.max(0, (FT - FIN.BURST[0]) / (FIN.BURST[1] - FIN.BURST[0]))) : 0
    const finFade = FT > 0 ? 1 - smooth(FIN.BURST[0] + 0.3, FIN.BURST[1], FT) : 1
    if (FT > 0) {
      const lunge = sm5((FT - FIN.LUNGE[0]) / (FIN.LUNGE[1] - FIN.LUNGE[0]))
      const heads = sm5((FT - FIN.HEADS[0]) / (FIN.HEADS[1] - FIN.HEADS[0]))
      const turn = sm5((FT - FIN.INHALE[0]) / 0.5)
      for (let i = 0; i < 3; i++) {
        let P = tg[i]
        if (i === LEAD) {
          // the bite: its mouth (0.45 below the face's middle, times its size) at the pane's left edge
          const bs = 1.85
          const bite: Spot = { x: SIDE * (S.paneHW[3] * halfW - 0.02), y: 0.47 * sBase * bs, z: 0.12, s: bs, dim: 1, yaw: -SIDE * 0.42 }
          P = mixSpot({ ...P, yaw: P.yaw + (-SIDE * 0.5 - P.yaw) * turn }, bite, lunge)
          // a recoil before the strike: it draws back, then lunges
          P.x += SIDE * 0.09 * bump((FT - FIN.LUNGE[0] + 0.25) / 0.6) * (1 - lunge)
        } else { const w = (P.x < 0 ? 1 : -1) * 0.35; P = { ...P, yaw: P.yaw + (w - P.yaw) * turn } } // the other two turn to watch
        const slot: Spot = { x: (i - 1) * 2.75 * mW * 1.25, y: 0.03 * halfH, z: 0.1, s: 1.25, dim: 1, yaw: 0 }
        tg[i] = mixSpot(P, slot, heads)
      }
    }

    // THE FLARE (Vision): once, when the page comes to rest there. The eyes of
    // the mask behind the glass blaze up, hold, and settle to a steady light;
    // the pane takes that light evenly (heroPane.lit, read by the glass).
    // SCROLLYTELLING ONLY (2026-11-29): the flare and the scan follow the
    // scroll over the last stretch before the Vision stop (sv 0..1), and play
    // backwards when leaving it backwards. Leaving forwards, the light fades
    // with the next swallow (gap 2).
    // (2026-11-29, even timing) The scan starts once the braid has brought mask 0
    // behind the glass, at BRAID_END of the gap, and finishes on the stop.
    const scanFrom = 1 + HOLD + BRAID_END * DESK_GAP
    const sv = B.amt > 0.99 ? (at < 2 ? Math.min(1, Math.max(0, (at - scanFrom) / (2 - scanFrom))) : at <= 2 + HOLD ? 1 : Math.max(0, 1 - (at - 2 - HOLD) / 0.12)) : 0
    const atVision = sv > 0
    S.flare = smooth(0, 0.3, sv) * (1 - 0.6 * smooth(0.7, 1, sv))
    heroPane.lit = sv > 0 ? smooth(0, 0.25, sv) * (0.3 + 0.7 * smooth(0, 0.3, sv)) * (1 - 0.35 * smooth(0.75, 1, sv)) : 0
    // The light leaves the eyes as they blaze and runs out over the pane in
    // about a second; the Vision text is translucent until it arrives
    // (paneStage reads heroPane.spread). Away from Vision it is back in the eyes.
    // (Second take: the light is a scan line that reads across the pane, at an
    // even pace, in about 1.3 s.)
    S.spread = atVision ? Math.min(1, Math.max(0, (sv - 0.25) / 0.7)) : 0
    heroPane.spread = visible ? S.spread : -1

    if (visible && !S.wasBroken) {
      // the break just began: the masks start at their slots (invisible until the flock arrives)
      for (let i = 0; i < 3; i++) { const M = S.masks[i]; M.x = tg[i].x; M.y = tg[i].y; M.z = tg[i].z; M.vx = M.vy = M.vz = 0 }
    }
    S.wasBroken = visible

    let presence = 0
    for (let i = 0; i < 3; i++) {
      const M = S.masks[i]
      const rg = rig.masks[i]
      presence += formed / 3
      rg.group.visible = visible

      // a pointer passing close still sends a shimmer up the face
      if (S.pointer.moved && Math.hypot(M.x - pw, M.y - ph) < 0.3 && M.shimCool <= 0 && S.pointer.speed > 0.5 && formed > 0.9) { M.shimRun = true; M.shimPhase = 0; M.shimCool = 2.5 }
      // underdamped spring toward its place in the choreography
      M.vx += (SPRING_K * (tg[i].x - M.x) - SPRING_C * M.vx) * dt
      M.vy += (SPRING_K * (tg[i].y - M.y) - SPRING_C * M.vy) * dt
      M.vz += (SPRING_K * (tg[i].z - M.z) - SPRING_C * M.vz) * dt
      M.x += M.vx * dt; M.y += M.vy * dt; M.z += M.vz * dt
      // gentle bounce at the screen edges
      // (by the mask's own size: a fixed 0.2 kept a small window's margins out of reach)
      const bx = halfW - mW * M.s * 0.85, by = halfH - mH * M.s * 0.85
      if (M.x > bx) { M.x = bx; M.vx = -Math.abs(M.vx) * 0.6 } else if (M.x < -bx) { M.x = -bx; M.vx = Math.abs(M.vx) * 0.6 }
      if (M.y > by) { M.y = by; M.vy = -Math.abs(M.vy) * 0.6 } else if (M.y < -by) { M.y = -by; M.vy = Math.abs(M.vy) * 0.6 }
      const spd = Math.hypot(M.vx, M.vy)
      trioQ[i].set(M.x, M.y, M.z)

      // every face to the viewer: only the formation's own turn, and a lean into its travel
      const nod = FT > 0 ? 0 : nodOf(i)
      const yawT = tg[i].yaw + Math.max(-0.4, Math.min(0.4, -M.vx * 0.3))
      const pitchT = 0.3 * nod + Math.max(-0.22, Math.min(0.22, M.vy * 0.14))
      const rollT = Math.max(-0.42, Math.min(0.42, M.vx * 0.2))
      const rk = 1 - Math.exp(-dt * 9)
      M.yaw += (yawT - M.yaw) * rk
      M.pitch += (pitchT - M.pitch) * rk
      M.roll += (rollT - M.roll) * rk

      let eyeOpen = 1
      if (formed > 0.95) {
        if (M.blinkStart < 0 && S.clock >= M.blinkNext) M.blinkStart = S.clock
        if (M.blinkStart >= 0) {
          const bt = (S.clock - M.blinkStart) / 0.16
          if (bt >= 1) { M.blinkStart = -1; M.blinkNext = S.clock + 3.2 + rnd() * 3.8 } else eyeOpen = 1 - Math.sin(bt * Math.PI)
        }
      }

      M.s += (tg[i].s - M.s) * (1 - Math.exp(-dt * 5))
      M.dim += (tg[i].dim - M.dim) * (1 - Math.exp(-dt * 5))
      const flare = Math.max(i === 0 ? S.flare : 0, flareAll)
      const sc = sBase * M.s * (1 + 0.05 * nod)
      rg.group.position.set(M.x, M.y, M.z)
      rg.group.scale.setScalar(sc)
      // the full turn is added on top, unsmoothed: it ends where it began
      rg.group.rotation.set(M.pitch, M.yaw + (FT > 0 ? 0 : turnOf(i)), M.roll)
      rg.group.updateMatrix()
      rg.dotMat.uniforms.uInvModel.value.copy(rg.group.matrix).invert()
      if (i === LEAD && FT > 0) {
        eyeV.set(0, -0.48 - 0.06 * mouthAmt, 0.15).applyMatrix4(rg.group.matrix).project(cam)
        fin.mouth.x = (eyeV.x * 0.5 + 0.5) * size.width
        fin.mouth.y = (0.5 - eyeV.y * 0.5) * size.height
        mouthW.set(0, -0.48 - 0.06 * mouthAmt, 0.15).applyMatrix4(rg.group.matrix)
      }
      if (i === 0) {
        // the two pupils (MaskField: +-0.16, -0.14, 0.17 in the face's own space), on screen
        for (let e = 0; e < 2; e++) {
          eyeV.set(e ? 0.16 : -0.16, -0.14, 0.17).applyMatrix4(rg.group.matrix).project(cam)
          heroPane.eyes[e * 2] = (eyeV.x * 0.5 + 0.5) * size.width
          heroPane.eyes[e * 2 + 1] = (0.5 - eyeV.y * 0.5) * size.height
        }
      }

      // shimmer: a pulse climbs the face when two masks pass close
      M.shimCool -= dt
      for (let j = i + 1; j < 3; j++) {
        const o = S.masks[j]
        if (formed > 0.9 && M.shimCool <= 0 && Math.hypot(M.x - o.x, M.y - o.y) < SHIMMER_DIST) {
          M.shimRun = true; M.shimPhase = 0; M.shimCool = 3
          o.shimRun = true; o.shimPhase = 0; o.shimCool = 3
        }
      }
      if (M.shimRun) {
        M.shimPhase += dt / SHIMMER_SECS
        if (M.shimPhase >= 1) { M.shimRun = false; M.shimPhase = 1 }
      }
      const shim = M.shimRun ? Math.sin(Math.min(1, M.shimPhase) * Math.PI) : 0

      const depthDim = 0.78 + 0.22 * Math.min(1, Math.max(0, (M.z + 0.3) / 0.6))
      const f = ts.fade * depthDim * M.dim * finFade
      const glow = Math.min(1.6, ts.glow + shim * 0.6 + 0.9 * nod) // the eyes flash with the nod
      const du = rg.dotMat.uniforms
      du.uPositionTexture.value = posTex
      du.uVelocityTexture.value = ts.velTex
      du.uFade.value = f
      du.uBreak.value = B.amt
      du.uShatter.value = B.shatter
      du.uTravel.value = B.travel
      du.uFlockT.value = ts.flockT
      du.uEyeOpen.value = eyeOpen
      du.uGlow.value = glow
      du.uTime.value = ts.time
      du.uShimmer.value = shim
      du.uShimmerPhase.value = M.shimPhase
      du.uExtraSpeed.value = Math.min(0.0035, spd * 0.0025) + (i === 0 ? 0.0042 * heroPane.lit : 0)
      du.uFlare.value = flare
      du.uMouth.value = i === LEAD ? mouthAmt : 0
      du.uBurstOut.value = burst * burst * (3 - 2 * burst)
      du.uParticleSize.value = 1.7 * (0.55 + 0.45 * M.s) // a bigger face needs bigger dots to stay solid
      const gu = rg.glyphMat.uniforms
      gu.uPositionTexture.value = posTex
      gu.uFade.value = f * formed * (1 - Math.min(1, burst * 3))
      gu.uGlow.value = glow
      gu.uBurst.value = ts.glow
      gu.uTime.value = ts.time
      gu.uGlyphSize.value = 14
      const pu = rg.pupilMat.uniforms
      pu.uFade.value = f * formed * (1 - Math.min(1, burst * 2.5))
      pu.uEyeOpen.value = eyeOpen
      pu.uGlow.value = glow
      pu.uScale.value = sc * (1 + 0.7 * flare)
      pu.uFlare.value = flare
      // same density per area as the hero mask: particles [i*N, (i+1)*N)
      rg.dotGeo.setDrawRange(i * N, N)
      rg.glyphGeo.setDrawRange((i * N) / stride, N / stride)
    }

    // ---- glyphs (CPU bodies in world space): few, slow, long-lived ----
    const alive = ts.fade > 0.03
    const tNow = S.clock

    // 1) a burst that rides the flock
    if (B.broken && B.amt < 0.2 && alive) {
      S.breakAcc += BURST_GLYPHS_PER_SEC * dt
      while (S.breakAcc >= 1) {
        S.breakAcc -= 1
        if (S.n >= POOL) break
        const k = (rnd() * (sim.spawnPts.length / 3)) | 0
        const a = rnd() * Math.PI * 2
        const sp = 0.4 + rnd() * 0.9
        emit(S, OFFSET.x + sim.spawnPts[k * 3], OFFSET.y + sim.spawnPts[k * 3 + 1], sim.spawnPts[k * 3 + 2],
          Math.cos(a) * sp, Math.sin(a) * sp, 0.2 + rnd() * 0.4, 4 + rnd() * 3, 0.9 + rnd() * 0.4, 0.8, 1)
      }
    } else S.breakAcc = 0

    // 2) faint trails behind each dancer, and 3) a thin haze
    if (alive && formed > 0.5) {
      for (let i = 0; i < 3; i++) {
        const M = S.masks[i]
        const sp = Math.min(1, Math.hypot(M.vx, M.vy))
        S.trailAcc[i] += (5 + 20 * sp) * dt
        while (S.trailAcc[i] >= 1 && S.n < POOL) {
          S.trailAcc[i] -= 1
          emit(S, M.x + (rnd() - 0.5) * 0.14, M.y + (rnd() - 0.5) * 0.2, M.z - 0.02,
            -M.vx * 0.12 + (rnd() - 0.5) * 0.02, -M.vy * 0.12 + (rnd() - 0.5) * 0.02, (rnd() - 0.5) * 0.02,
            2 + rnd() * 1.2, 0.6 + rnd() * 0.25, 0.4)
        }
        S.trailAcc[i] = Math.min(S.trailAcc[i], 2)
      }
      S.hazeAcc += 2.5 * dt
      while (S.hazeAcc >= 1 && S.n < POOL) {
        S.hazeAcc -= 1
        emit(S, (rnd() * 2 - 1) * halfW, (rnd() * 2 - 1) * halfH, (rnd() - 0.5) * 0.5,
          (rnd() - 0.5) * 0.02, 0.02 + rnd() * 0.04, 0, 8 + rnd() * 5, 0.8 + rnd() * 0.4, 0.35)
      }
    }

    // 3b) the finale: glyphs leave the pane's words and run into the lead mask's
    // mouth; at the bite a few spill out and drift up
    if (FT > 0 && alive) {
      const PRr = heroPane.rect
      if (FT < FIN.INHALE[1] && PRr.shown) {
        S.inhaleAcc += 170 * dt
        while (S.inhaleAcc >= 1 && S.n < POOL) {
          S.inhaleAcc -= 1
          // a point in the pane's text area, in scene units at depth 0
          const gx = ((PRr.cx + (rnd() - 0.5) * PRr.w * 0.78) / size.width - 0.5) * 2 * halfW
          const gy = -((PRr.cy + (rnd() - 0.5) * PRr.h * 0.7) / size.height - 0.5) * 2 * halfH
          emit(S, gx, gy, 0.05, (rnd() - 0.5) * 0.1, (rnd() - 0.5) * 0.1, 0, 1.5, 0.75 + rnd() * 0.3, 0.9, 2)
        }
      }
      if (FT > FIN.EAT[1] - 0.12 && FT < FIN.EAT[1] + 0.1) {
        S.inhaleAcc += 260 * dt
        while (S.inhaleAcc >= 1 && S.n < POOL) {
          S.inhaleAcc -= 1
          const a = rnd() * Math.PI * 2, sp = 0.15 + rnd() * 0.5
          emit(S, mouthW.x, mouthW.y, mouthW.z, Math.cos(a) * sp, Math.abs(Math.sin(a)) * sp * 0.8 + 0.1, (rnd() - 0.5) * 0.2, 2.6 + rnd() * 2.2, 0.8 + rnd() * 0.4, 0.8)
        }
      }
      // THE WARP: glyphs thrown across the whole screen, streaking to the right
      if (FT > FIN.BURST[0] + 0.22 && FT < FIN.BURST[1] - 0.05) {
        S.inhaleAcc += 520 * dt
        while (S.inhaleAcc >= 1 && S.n < POOL) {
          S.inhaleAcc -= 1
          const depth = rnd()
          emit(S, -halfW * 1.3 + rnd() * halfW * 1.9, (rnd() * 2 - 1) * halfH, -0.4 + depth * 0.9, 3.2 + depth * 7.5, 0, 0, 0.5 + rnd() * 0.4, 0.7 + depth * 0.9, 0.95, 3)
        }
      }
    } else S.inhaleAcc = 0

    // 4) integrate: gentle wander; flock glyphs are drawn to their mask
    const damp = Math.exp(-dt * 0.9)
    for (let i = S.n - 1; i >= 0; i--) {
      S.age[i] += dt
      if (S.age[i] >= S.life[i]) { remove(S, i); continue }
      const sd = S.seed[i]
      S.vx[i] += Math.sin(tNow * 0.5 + sd) * 0.03 * dt
      S.vy[i] += (0.008 + Math.cos(tNow * 0.4 + sd * 1.3) * 0.02) * dt
      S.vz[i] += Math.sin(tNow * 0.3 + sd * 0.7) * 0.015 * dt
      if (S.kind[i] === 3) {
        // warp: straight and fast to the right, speeding up, no wander
        S.vx[i] += S.vx[i] * 2.6 * dt
        S.px[i] += S.vx[i] * dt
        if (S.px[i] > halfW * 1.35) { remove(S, i); continue }
        S.gt[i] -= dt
        if (S.gt[i] <= 0) { S.gl[i] = randGlyph(); S.gt[i] = 0.3 }
        continue
      }
      if (S.kind[i] === 2) {
        // inhaled: pulled hard into the mouth, and gone when it gets there
        const dx = mouthW.x - S.px[i], dy = mouthW.y - S.py[i]
        const dd = Math.hypot(dx, dy)
        if (dd < 0.05 || FT <= 0) { remove(S, i); continue }
        const pull = 9 + 26 * Math.min(1, S.age[i] / 0.5)
        const swirl = 13 * Math.min(1, dd / 0.4) // they wind in, not straight
        S.vx[i] += ((dx / dd) * pull - (dy / dd) * swirl) * dt
        S.vy[i] += ((dy / dd) * pull + (dx / dd) * swirl) * dt
        S.vx[i] *= Math.exp(-dt * 4.5)
        S.vy[i] *= Math.exp(-dt * 4.5)
      }
      if (S.kind[i] === 1 && S.age[i] < 1.4) {
        const M = S.masks[((sd * 7) | 0) % 3]
        S.vx[i] += (M.x + Math.sin(sd * 3.1) * 0.25 - S.px[i]) * 8 * dt
        S.vy[i] += ((M.y + Math.cos(sd * 1.7) * 0.3 - S.py[i]) * 8 + Math.sin(S.px[i] * 6 + tNow * 12) * 3) * dt
        S.vx[i] *= Math.exp(-dt * 1.6)
        S.vy[i] *= Math.exp(-dt * 1.6)
      }
      S.vx[i] *= damp; S.vy[i] *= damp; S.vz[i] *= damp
      S.px[i] += S.vx[i] * dt
      S.py[i] += S.vy[i] * dt
      S.pz[i] = Math.min(0.9, S.pz[i] + S.vz[i] * dt)
      S.gt[i] -= dt
      if (S.gt[i] <= 0) { S.gl[i] = randGlyph(); S.gt[i] = 0.6 + rnd() * 1.2 }
      if (Math.abs(S.px[i]) > halfW * 1.4 || Math.abs(S.py[i]) > halfH * 1.4) remove(S, i)
    }

    // 5) write buffers
    const pos = rig.geo.attributes.position.array as Float32Array
    const gla = rig.geo.attributes.aGlyph.array as Float32Array
    const ala = rig.geo.attributes.aAlpha.array as Float32Array
    const sza = rig.geo.attributes.aSize.array as Float32Array
    for (let i = 0; i < S.n; i++) {
      pos[i * 3] = S.px[i]; pos[i * 3 + 1] = S.py[i]; pos[i * 3 + 2] = S.pz[i]
      gla[i] = S.gl[i]
      const ai = Math.min(1, S.age[i] / 0.8)
      const ao = Math.min(1, (S.life[i] - S.age[i]) / (S.life[i] * 0.45))
      ala[i] = ai * ai * (3 - 2 * ai) * ao * ao * (3 - 2 * ao) * S.amp[i] * 0.85
      sza[i] = S.sz[i]
    }
    rig.geo.attributes.position.needsUpdate = true
    rig.geo.attributes.aGlyph.needsUpdate = true
    rig.geo.attributes.aAlpha.needsUpdate = true
    rig.geo.attributes.aSize.needsUpdate = true
    rig.geo.setDrawRange(0, S.n)
    rig.mat.uniforms.uFade.value = ts.fade
    rig.mat.uniforms.uGlow.value = ts.glow
    rig.glyphPts.visible = S.n > 0 && presence >= 0
  })

  return (
    <>
      {rig.masks.map((m, i) => (
        <primitive key={i} object={m.group} />
      ))}
      <primitive object={rig.glyphPts} />
    </>
  )
}

function randGlyph(): number {
  return rnd() < 0.5 ? TEL_START + ((rnd() * TELUGU.length) | 0) : BIN_START + ((rnd() * 2) | 0)
}

function emit(S: any, x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, size: number, amp: number, kind = 0) {
  const i = S.n++
  S.px[i] = x; S.py[i] = y; S.pz[i] = z
  S.vx[i] = vx; S.vy[i] = vy; S.vz[i] = vz
  S.age[i] = 0; S.life[i] = life; S.seed[i] = rnd() * 1000
  S.gl[i] = randGlyph(); S.gt[i] = rnd() * 0.8
  S.sz[i] = size; S.amp[i] = amp; S.kind[i] = kind
}

function remove(S: any, i: number) {
  const l = --S.n
  if (i === l) return
  for (const k of ['px', 'py', 'pz', 'vx', 'vy', 'vz', 'age', 'life', 'seed', 'gl', 'gt', 'sz', 'amp', 'kind']) S[k][i] = S[k][l]
}
