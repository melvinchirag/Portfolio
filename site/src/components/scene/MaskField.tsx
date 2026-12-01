/* ============================================================================
 * MaskField.tsx — GPGPU particle mask (our own build)
 * ----------------------------------------------------------------------------
 * A from-scratch reimplementation of the "particles scattered on a 3D mask that
 * shimmer when disturbed" technique (studied in docs/particle-mask-technique.md).
 * NONE of the Codrops repo's code is used — only public MIT building blocks:
 *   - MeshSurfaceSampler  (three/examples, MIT) — scatter points on the surface
 *   - GPUComputationRenderer (three/examples, MIT) — GPU ping-pong simulation
 *   - three-mesh-bvh (MIT) — fast cursor→mask raycast
 *   - @react-three/postprocessing Bloom (MIT) — the glow
 * The GLSL below is our own. The 3D model (cyborg "Soulless") is CC BY 4.0 —
 * credit: Ali Rahimi (@Free-Radical-666). Technique ref: Codrops "Dreamy
 * Particles" by Dominik Fojcik.
 *
 * How it works (short): sample N² points on the mask surface → store as a
 * "home" texture. Each frame a velocity shader pulls every particle back to its
 * home (a spring) and shoves points near the cursor away; a position shader
 * integrates. We draw the live positions as additive points whose ALPHA = their
 * speed, so the mask glows brighter where it's disturbed. Bloom finishes it.
 * ========================================================================= */

import { useFrame, useThree } from '@react-three/fiber'
import { SNAKE_SLOTS, snakeField } from '../../hooks/snakeField'
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { heroScroll, exitScreens } from '../../hooks/heroScroll'
import { heroFinale } from '../../hooks/heroFinale'
import { lightHex, velvet } from '../../velvet'
import { CREST_GLSL, SHEET, maskScreen } from '../../velvetLab'

// Scratch vectors for projecting the face onto the screen (velvet look lab).
const labA = new THREE.Vector3()
const labB = new THREE.Vector3()
import { heroIntro } from '../../hooks/heroIntro'
import { contactHandoff } from '../../hooks/contactVisibility'
import { desktopBreak, stepDesktopBreak, installBreakKick } from '../../hooks/desktopBreak'
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion'
import { DesktopTrio, trioShared } from './DesktopTrio'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js'
import { GPUComputationRenderer } from 'three/examples/jsm/misc/GPUComputationRenderer.js'
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js'
import { computeBoundsTree, disposeBoundsTree, acceleratedRaycast } from 'three-mesh-bvh'

// Teach BufferGeometry/Mesh the fast BVH raycast (one-time global patch).
;(THREE.BufferGeometry.prototype as unknown as { computeBoundsTree: typeof computeBoundsTree }).computeBoundsTree = computeBoundsTree
;(THREE.BufferGeometry.prototype as unknown as { disposeBoundsTree: typeof disposeBoundsTree }).disposeBoundsTree = disposeBoundsTree
THREE.Mesh.prototype.raycast = acceleratedRaycast

// √particle-count. 384 → ~147k particles (kept modest so the one-time surface
// sampling doesn't freeze the main thread; we'll add a pre-filtered mesh to push
// this higher without the rejection cost).
export const SIZE = 384

// The mask sits fixed on the LEFT, VERTICALLY CENTRED (y=0). Melvin (2026-07-28):
// "perfectly in the center, not too up, not too down." World-space offset applied
// to both the rendered points and the raycast mesh so cursor interaction lines up.
export const OFFSET = new THREE.Vector3(-0.62, 0, 0)
// The trio masks' live centres (written by DesktopTrio) and the hero face centre,
// both read by the murmuration shader.
export const trioQ = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
const HERO_C = new THREE.Vector3(OFFSET.x, OFFSET.y - 0.14, OFFSET.z)

// Keep only front-facing samples (normal.z above this) → drops the back of the
// head and the helmet "crown", leaving the face/mask shell.
const FRONT_FACING = 0.12

/* ---- FACE CROP (Melvin, 2026-08-01) -------------------------------------------
 * "I only want to see the FACE, from all angles. Completely remove the crown and
 *  the jaw — gone, not hidden." So we keep ONLY the facial disc and every particle
 *  that survives IS the face (teal + glyphs). Nothing lives in the crown/jaw, so
 *  nothing (not even a glyph) traces those shapes anymore.
 *
 * The crop is a model-space region, so it's the same anatomical part at every
 * rotation. Measured from the geometry (draco3d headless map): this head is a
 * rounded HELMET that stays ~0.27 wide all the way up, so a flat horizontal top
 * cut looks CHOPPED. Instead the top is a DOME (a downward parabola) that curves
 * off at the corners like a real forehead. A point is kept when it is:
 *   front-facing (nose-ward)  AND  z ≥ BACK_CLIP (front shell, no rear ghost)
 *   AND  |x| ≤ FACE_X_HALF (drop ears)
 *   AND  y ≥ FACE_Y_BOTTOM (chin kept, neck cut)
 *   AND  y ≤ FACE_TOP_PEAK − FACE_TOP_CURVE·x²  (domed top: forehead kept, skull
 *        crown cut, corners rounded so it reads as a head, not a sliced blob).
 * All five are the live knobs; PEAK raises/lowers the forehead, CURVE controls
 * how round the top is (higher = tighter dome). Verified with ASCII previews. */
const BACK_CLIP = -0.11      // keep p.z ≥ this (front shell; drops the rear ghost)
const FACE_X_HALF = 0.32     // keep |p.x| ≤ this (drops the detached ear strips)
const FACE_Y_BOTTOM = -0.64  // keep p.y ≥ this (down to the chin TIP; neck is cut)
const FACE_TOP_PEAK = 0.36   // top of the forehead dome at centre (x = 0)
const FACE_TOP_CURVE = 2.2   // how fast the dome curves down toward the sides

// The "Soulless" sculpt is slightly LOPSIDED (≈6.5% more surface on one side +
// uneven features). Melvin wants a balanced face, so we MIRROR: every particle's
// x is folded to |x| and then split evenly to both sides by index parity, giving
// a perfectly symmetric face built from the model's own features. (The model is
// already near-symmetric, so this cleans it up without doubling features.)
const MIRROR_FACE = true

/** The mask's triangles whose bounds reach into the face crop above (plus a hair
 *  of margin): everything a face point can come from, nothing behind or below. */
function faceRegion(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const src = geo.index ? geo.toNonIndexed() : geo
  const pos = src.attributes.position.array as ArrayLike<number>
  const nrm = src.attributes.normal.array as ArrayLike<number>
  const M = 0.01
  const keepPos: number[] = []
  const keepNrm: number[] = []
  for (let t = 0; t < pos.length; t += 9) {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z1 = -Infinity
    for (let k = 0; k < 9; k += 3) {
      const x = pos[t + k], y = pos[t + k + 1], z = pos[t + k + 2]
      x0 = Math.min(x0, x); x1 = Math.max(x1, x)
      y0 = Math.min(y0, y); y1 = Math.max(y1, y)
      z1 = Math.max(z1, z)
    }
    const out = x0 > FACE_X_HALF + M || x1 < -FACE_X_HALF - M || y1 < FACE_Y_BOTTOM - M || y0 > FACE_TOP_PEAK + M || z1 < BACK_CLIP - M
    if (out) continue
    for (let k = 0; k < 9; k++) {
      keepPos.push(pos[t + k])
      keepNrm.push(nrm[t + k])
    }
  }
  const out = new THREE.BufferGeometry()
  out.setAttribute('position', new THREE.Float32BufferAttribute(keepPos, 3))
  out.setAttribute('normal', new THREE.Float32BufferAttribute(keepNrm, 3))
  return out
}

/* ---- FACIAL FEATURES (Melvin, 2026-08-01) -------------------------------------
 * "Make the facial features more prominent near the eyes and the lips... I want
 *  him to have facial features, make him feel alive." We brighten the particles
 *  that sit on the eyes and the lip band so those read as real features against
 *  the even teal field. Centres are MEASURED from the model's depth map (headless
 *  draco3d probe, 2026-08-01): the nose ridge protrudes y≈0.2→0.0, brow at
 *  y≈0.24, so the eyes sit between them at y≈0.11, flanking the bridge at
 *  |x|≈0.14; the lips are the forward bump at y≈-0.33, centred. featureWeight()
 *  returns 0→1 (1 = dead-centre of a feature) and the base shader multiplies each
 *  dot's brightness by (1 + weight·uFeatureBoost). This also gives us the eye
 *  region we'll later dim for the BLINK (idea D). */
// Positions REMEASURED from the model's depth map + Melvin's marked-up screenshot
// (2026-08-01, round 2). v1 put the eyes at y=0.11 — that sat ON the nose ridge /
// brow (the "sunglasses on the forehead" he circled in purple). The true eye
// hollows are the recessed flanks just below/beside the nose base at y≈-0.14,
// x≈±0.16; the lip bump is the protrusion at y≈-0.36. Nose was already right.
// Eyes drawn as ACTUAL eyes (Melvin, 2026-08-01): an almond eyelid OUTLINE (upper +
// lower lid, meeting at the inner/outer corners) with an IRIS dot in the middle —
// not a filled disc. Position kept from the earlier round (mid-face); it's the
// SHAPE that needed to read as an eye.
const EYE_Y = -0.14       // eye centre height (model-space y)
const EYE_X = 0.16        // eye centre distance from the centre line (mirrored)
const EYE_HW = 0.09       // eye half-width (corners at |x|-EYE_X = ±this)
const EYE_OPEN = 0.035    // how far the lids bow from the centre line (eye "openness")
const EYE_LINE_BW = 0.01  // half-thickness of the drawn eyelid lines
const EYE_IRIS_R = 0.028  // iris/pupil dot radius
// PUPIL (Melvin, 2026-11-01: "a bright pupil in its eyes ... the eyes glow and
// de-glow as I scroll"). A hot core inside the iris that is always lit; the
// whole eye then brightens with scroll activity (uGlow, see useFrame).
const EYE_PUPIL_R = 0.015
// The eye hollows on this model are RECESSED, so almost no front-facing surface
// samples land at the eye centre and a particle-carried pupil barely shows.
// The pupils are therefore two dedicated sprites at the eye centres (mask-local
// space, so they ride every pose and the drag-spin), sized here in px at
// scale 1, and sitting just proud of the hollow in z so they read from the
// turned poses too.
const PUPIL_Z = 0.17
const PUPIL_PX = 30
// LIPS: highlight REMOVED entirely (Melvin, 2026-08-01). Repeated attempts to draw a
// mouth on this featureless mesh never landed where he wanted, so the mouth area is
// left at the normal (un-brightened) field — no lip term in featureWeight anymore.
// Nose: a tall narrow ellipse down the centre line, bridge → tip. Capped at NOSE_TOP
// so it doesn't creep up to the brow/forehead (Melvin: "a little brightening on the
// forehead — remove it"; that was the top of this ridge).
const NOSE_X_HALF = 0.055, NOSE_Y = 0.06, NOSE_Y_HALF = 0.17
const NOSE_TOP = 0.14
// Eye and nose weights are computed SEPARATELY (not merged) so the BLINK can animate
// the eyes alone: the shader multiplies the eye weight by uEyeOpen (1 open → 0 shut)
// while the nose stays put. See the blink cycle in useFrame.
// Eyes (mirrored via |x|): an almond eyelid outline + an iris dot. `enx` is 0 at the
// eye centre, ±1 at the corners; `et` is a parabola so the upper/lower lids converge
// to the corners (the almond shape). Light a point near either lid line OR the iris.
function eyeWeight(x: number, y: number): number {
  const edx = Math.abs(x) - EYE_X
  const edy = y - EYE_Y
  const enx = edx / EYE_HW
  if (Math.abs(enx) >= 1) return 0
  const et = 1 - enx * enx
  const dLid = Math.min(Math.abs(edy - EYE_OPEN * et), Math.abs(edy + EYE_OPEN * et))
  const lid = Math.max(0, 1 - dLid / EYE_LINE_BW) * Math.min(1, (1 - Math.abs(enx)) / 0.18)
  const iris = Math.max(0, 1 - Math.hypot(edx, edy) / EYE_IRIS_R)
  return Math.max(lid, iris)
}
// Nose: a centred vertical ellipse (taller than wide), hard-capped at NOSE_TOP so it
// never reaches the brow/forehead.
function noseWeight(x: number, y: number): number {
  if (y > NOSE_TOP) return 0
  const noseDist = Math.hypot(x / NOSE_X_HALF, (y - NOSE_Y) / NOSE_Y_HALF)
  return Math.max(0, 1 - noseDist) * 0.85
}
// Pupil: a small hot disc at the exact eye centre (mirrored via |x|).
function pupilWeight(x: number, y: number): number {
  const d = Math.hypot(Math.abs(x) - EYE_X, y - EYE_Y)
  return Math.max(0, 1 - d / EYE_PUPIL_R)
}

/* ---- FREE GLYPHS (Melvin, 2026-11-01) ------------------------------------
 * "I want some of them to float around in the page, I think it looks cooler
 *  and more full ... make sure the physics is right so if a sentence collides
 *  with one it should move, same thing with the mask ... when I scroll the
 *  glyphs need to behave with inertia and come out and more should float
 *  around."
 * A second, small population of glyphs that LEAVE the face. Each is born on
 * the face surface (a random home point, posed where the mask is this frame),
 * inherits the mask's current velocity, and from then on lives in WORLD
 * space: the mask flies on along its scroll path and the glyph stays behind,
 * which is the inertia. CPU-simulated (a hundred bodies is nothing) and drawn
 * as one Points with the same atlas. Three forces: a slow buoyant wander; a
 * push out of the mask's volume when the mask moves into one; and a push away
 * from any fact snake whose sentence runs into it (the same segment test the
 * sim shader does, here in screen space). Birth rate and brightness rise with
 * scroll activity, so scrolling shakes more letters loose. */
const FREE_MAX = 120
const FREE_IDLE_RATE = 2.5   // births per second at rest
const FREE_SCROLL_RATE = 38  // extra births per second at full scroll activity
const FREE_LIFE_MIN = 7
const FREE_LIFE_MAX = 14
const FREE_DAMP = 0.9        // per-second velocity decay (half-life ≈ 0.77s)
const FREE_SNAKE_R = 0.06    // same screen radius the mask sim uses for snakes
const SPAWN_N = 4096         // how many face points we keep as birth spots
type FreeGlyph = {
  x: number; y: number; z: number
  vx: number; vy: number; vz: number
  age: number; life: number; seed: number; glyph: number; size: number
}
const vA = new THREE.Vector3()
const vB = new THREE.Vector3()
const ndcVec = new THREE.Vector2()

/* ---- SCROLL CHOREOGRAPHY (step 1 of the hero rebuild, 2026-07-31) ----------
 * The mask no longer just sits on the left — it travels a path, scales, and
 * rolls as you scroll the 5 hero beats, so scrolling reads as a real animation.
 * Each keyframe: p = scroll progress 0→1, (x,y) = world position, s = scale,
 * rz = z-roll (radians). Camera is at z=1.5, fov 50 → the visible box at z=0 is
 * roughly x∈[-1.1,1.1], y∈[-0.7,0.7], so these stay on-screen. This is a
 * FIRST-PASS path meant to be tuned live with Melvin, not a final composition. */
// Intro reveal timing (see introT). INTRO_SECS = how long the fly-in lasts;
// INTRO_Z_DEEP = how far back (in world z) the mask starts — camera is at z=1.5,
// so -9 is well into the black behind the scene, and easing it to 0 makes the
// mask rush toward the viewer out of the deep. 2.2→1.2 (Melvin: "exactly one
// second faster"). The fly-in does not START until the Loader is gone (heroIntro).
const INTRO_SECS = 0.8
const INTRO_Z_DEEP = -9

// LEAVE FADE threshold, in `contactHandoff.t` units (see contactVisibility.ts
// and the leave-fade block in useFrame). The mask is fully gone once t drops
// to this, i.e. once Contact has taken over (1 - 0.8) = 20% of the screen —
// early enough that it never overlaps the contact content.
const LEAVE_FADE_END = 0.8

// BLINK (Melvin, 2026-08-01: "slow natural blink so the mask feels alive"). The eyes
// close + reopen over BLINK_DUR, then wait a random BLINK_MIN..BLINK_MAX before the
// next one, so it never feels metronomic. Both eyes blink together (uEyeOpen is global).
const BLINK_DUR = 0.16   // seconds for one full close→open
const BLINK_MIN = 3.2    // shortest gap between blinks
const BLINK_MAX = 7.0    // longest gap between blinks

// Each keyframe adds `ry` (yaw = the head TURNING left/right, radians) on top of
// x/y/scale/rz, so the mask reads as a living head that turns as it travels — the
// biggest lever for making the scroll feel like a real animation, not just a slide.
// (Melvin, 2026-08-01: the pure-slide path "felt the same".) Scale is more dramatic
// too (1.0 → 1.55 → 0.8). rz = z-roll, ry = yaw.
type Pose = { x: number; y: number; s: number; rz: number; ry: number }
const MASK_PATH: (Pose & { p: number })[] = [
  { p: 0.0, x: -0.62, y: 0.0, s: 1.0, rz: 0.0, ry: 0.0 }, // beat 1 — identity, left, facing you
  { p: 0.25, x: -0.18, y: 0.18, s: 1.28, rz: 0.06, ry: 0.5 }, // drifts up + grows, turns to look right
  { p: 0.5, x: 0.32, y: -0.02, s: 1.55, rz: -0.06, ry: -0.28 }, // big centred hero, turns back toward you
  { p: 0.75, x: 0.62, y: 0.22, s: 1.08, rz: 0.14, ry: -0.6 }, // swings right + shrinks, looks back left
  { p: 1.0, x: 0.12, y: 0.32, s: 0.8, rz: 0.0, ry: 0.0 }, // settles high, faces you, for the CTA
]

// Sample the path at scroll progress `p`, easing between keyframes with
// smoothstep so the travel feels inertial, never linear/robotic.
function samplePath(p: number, out: Pose): Pose {
  const prog = p < 0 ? 0 : p > 1 ? 1 : p
  let i = 0
  while (i < MASK_PATH.length - 2 && prog > MASK_PATH[i + 1].p) i++
  const a = MASK_PATH[i]
  const b = MASK_PATH[i + 1]
  const span = b.p - a.p
  const t = span <= 0 ? 0 : (prog - a.p) / span
  const e = t * t * (3 - 2 * t) // smoothstep easing
  out.x = a.x + (b.x - a.x) * e
  out.y = a.y + (b.y - a.y) * e
  out.s = a.s + (b.s - a.s) * e
  out.rz = a.rz + (b.rz - a.rz) * e
  out.ry = a.ry + (b.ry - a.ry) * e
  return out
}

/* ---- our simulation shaders (GPUComputationRenderer injects uCurrentPosition,
 * uCurrentVelocity and `resolution` automatically) ------------------------- */

const simPosition = /* glsl */ `
  void main() {
    vec2 uv = gl_FragCoord.xy / resolution.xy;
    vec3 pos = texture2D(uCurrentPosition, uv).xyz;
    vec3 vel = texture2D(uCurrentVelocity, uv).xyz;
    pos += vel;
    gl_FragColor = vec4(pos, 1.0);
  }
`

const simVelocity = /* glsl */ `
  uniform sampler2D uHome;     // original sampled surface point
  uniform vec3  uMouse;        // cursor's 3D hit point on the mask
  uniform float uMouseSpeed;   // 1 on move, decays each frame
  uniform float uForce;        // velocity damping
  uniform float uTime;
  // THE FACT SNAKES (snakeField.ts). Each slot is one sentence on screen as
  // a line segment in clip space (x0, y0, x1, y1), vertical or horizontal,
  // with its strength beside it (0 = empty slot). uMVP takes a sim-local
  // position to clip space so the two can be compared; uAspect makes the
  // distance isotropic in screen pixels.
  uniform mat4  uMVP;
  uniform float uAspect;
  uniform vec4  uSnakes[8];
  uniform float uSnakeW[8];
  uniform int   uSnakeN;

  void main() {
    vec2 uv = gl_FragCoord.xy / resolution.xy;
    vec3 pos  = texture2D(uCurrentPosition, uv).xyz;
    vec3 home = texture2D(uHome, uv).xyz;
    vec3 vel  = texture2D(uCurrentVelocity, uv).xyz;

    vel *= uForce;                                  // damping

    // spring back to the home surface point
    vec3 toHome = home - pos;
    float d = length(toHome);
    if (d > 0.0001) vel += normalize(toHome) * d * 0.02;

    // cursor repulsion within a small radius on the surface
    float md = distance(pos, uMouse);
    float maxD = 0.12;
    if (md < maxD) {
      vel += normalize(pos - uMouse) * (1.0 - md / maxD) * 0.008 * uMouseSpeed;
    }

    // A snake passing through the face parts the dust (Melvin, 2026-10-29:
    // "if it touches the mask it should go through the shaders of the mask,
    // so the physics is right"). Particles within a small screen radius of a
    // sentence are pushed sideways, away from its line, and a little forward
    // out of the face; the spring above brings them home once it has passed.
    vec4 clip = uMVP * vec4(pos, 1.0);
    if (clip.w > 0.0) {
      vec2 ndc = clip.xy / clip.w;
      // Work in aspect-corrected clip space so distances are screen-isotropic.
      vec2 p = vec2(ndc.x * uAspect, ndc.y);
      for (int i = 0; i < 8; i++) {
        if (i >= uSnakeN) break;
        float w = uSnakeW[i];
        if (w <= 0.0) continue;
        vec4 s = uSnakes[i];
        vec2 a = vec2(s.x * uAspect, s.y);
        vec2 b = vec2(s.z * uAspect, s.w);
        vec2 ab = b - a;
        float h = clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
        vec2 d = p - (a + ab * h);
        float dd = length(d);
        float R = 0.06;
        if (dd < R) {
          float f = 1.0 - dd / R;
          // Push straight away from the sentence's line (sideways for a
          // column, up/down for a row) and a little forward out of the face.
          vec2 away = normalize(vec2(d.x / uAspect, d.y) + 1e-6);
          vel.xy += away * f * f * 0.0045 * w;
          vel.z += f * f * 0.0015 * w;
        }
      }
    }

    // OUR touch: a whisper of ambient drift so it breathes without the mouse
    float n = sin(uTime * 0.7 + uv.x * 40.0) * cos(uTime * 0.5 + uv.y * 40.0);
    vel += vec3(n, -n, n * 0.4) * 0.00006;

    gl_FragColor = vec4(vel, 1.0);
  }
`

/* THE BREAK (desktop, see hooks/desktopBreak.ts), round 3: a MURMURATION.
 * Melvin (2026-11-20): "no square or block ... a flow, almost like starlings in
 * the sky, moving in sync, smoothly, from the hero page to the Past ... the three
 * masks formed and ready before the Past comes to the centre."
 * `uBreak` is the break clock 0..1 (BREAK_SECS long). Every position is a pure
 * function of that clock and the particle index k, so it plays forward and back
 * (re-form) with no state. Per particle:
 *   t 0 to 0.22  EXPLODE: bursts outward in its own direction as fine dust;
 *   then STREAM:  leaves at its own time d0 (so the flock is a long thin ribbon,
 *                 never a block) along ONE OF THREE curved streams, one per
 *                 destination mask (k's block), a bezier arc that fans out and a
 *                 sinusoid that makes the three braid; the ribbon is thin, then
 *                 thick, then thin again, and twists in z, all through one shared
 *                 flow field so neighbours move alike (cohesion);
 *   arrival      the particle spirals into ITS OWN home point on its mask (the
 *                 trio dots ARE the first 3N particles of the hero mask), so each
 *                 mask condenses out of its stream with no cross-fade.
 * The particles past 3N (the hero has 147k, the trio needs about 58k) fly in the
 * streams as extra flock and fade out on arrival. uBreak = 0 is an exact no-op. */
/* STAGE 3 (2026-11-29): the break is two clocks (hooks/desktopBreak.ts).
 *   uShatter  the face coming apart, on its own clock: THE MASK BREAK. Melvin
 *             picked the glass break out of three styles and asked for more:
 *             "the mask should break into pieces, but they should be like
 *             nerves connected ... a scene out of Age of Ultron." So the face
 *             cracks into plates from between the eyes outward; each plate
 *             snaps loose, hangs and drifts apart turning; and about one
 *             particle in six is a NERVE: it leaves its plate and strings
 *             itself along a strand to a neighbouring plate (or to the core
 *             between the eyes, at the rim), so the plates stay wired together
 *             as they part, with a pulse of light running along every strand.
 *   uTravel   from the SCROLL: each particle joins one of three streams that
 *             sweep out to the right as ONE SINE WAVE (the three a third of a
 *             turn apart, so they braid) and then turn in to their own mask.
 * uFlockT is seconds, so the flock keeps breathing when the scroll stands still.
 * Still a pure function of the clocks and the particle index: it plays backwards. */
const PEEL_GLSL = /* glsl */ `
  uniform vec3 uQ[3];      // where each destination mask is right now (world)
  uniform vec3 uHeroC;     // the hero mask's centre (world)
  uniform vec3 uHeroOff;   // hero group offset: world = local + this
  uniform float uShatter;  // 0..1, the face coming apart (time)
  uniform float uTravel;   // 0..1, the flock's way to the three masks (scroll)
  uniform float uFlockT;   // seconds
  float fh(float k, float s) { return fract(sin(k * 12.9898 + s * 78.233) * 43758.5453); }
  vec2 rot2(vec2 v, float a) { float c = cos(a), s = sin(a); return vec2(c * v.x - s * v.y, s * v.x + c * v.y); }
  float gNerve = 0.0; // set by shatterPos: how much this particle is a nerve right now
  // Is this point on the face (the crop the particles were sampled from)?
  bool onFace(vec2 c) { return abs(c.x) <= 0.32 && c.y >= -0.64 && c.y <= 0.36 - 2.2 * c.x * c.x; }
  // Where the plate in this cell is at shatter time x: its centre at rest (centre), where
  // that centre has got to (returned; z is an offset), how far it has turned,
  // how much it has foreshortened, and whether it has cracked loose yet.
  vec3 plateAt(vec2 cell, float x, out vec2 centre, out float spin, out float squash, out float crack) {
    float cid = cell.x * 17.0 + cell.y * 131.0;
    float c1 = fh(cid, 1.0), c2 = fh(cid, 2.0), c3 = fh(cid, 3.0);
    vec2 cc = cell + 0.5;
    cc.x -= 0.5 * cell.y;
    centre = rot2(cc / 4.6, -0.5);
    vec2 eye = vec2(0.0, -0.14);
    vec2 away = normalize(centre - eye + (vec2(c1, c2) - 0.5) * 0.35 + vec2(1e-4));
    float delay = length(centre - eye) * 0.34; // the crack runs out from between the eyes
    crack = clamp((x - delay) / 0.05, 0.0, 1.0);
    float fly = clamp((x - delay - 0.2) / 0.5, 0.0, 1.0);
    fly *= fly;
    spin = (c3 - 0.5) * (0.22 * crack + 2.4 * fly);
    squash = 1.0 - 0.4 * fly * c1;
    vec3 o = vec3(centre, 0.0);
    o.xy += away * (0.018 * crack + (0.07 + 0.17 * c2) * fly);
    o.z += (c1 - 0.25) * 0.24 * fly + 0.02 * crack;
    return o;
  }
  // The face coming apart. p is in the face's own space; flash is extra light.
  vec3 shatterPos(vec3 p, float k, float x, out float flash) {
    flash = 0.0;
    gNerve = 0.0;
    if (x <= 0.0) return p;
    vec2 eye = vec2(0.0, -0.14);
    vec2 g = rot2(p.xy, 0.5) * 4.6;
    g.x += 0.5 * floor(g.y);
    vec2 cell = floor(g);
    vec2 centre;
    float spin, squash, crack;
    vec3 A = plateAt(cell, x, centre, spin, squash, crack);
    if (fh(k, 6.0) < 0.16) {
      // A NERVE: strung from this plate to one of its six neighbours.
      float pick = floor(fh(k, 7.0) * 6.0);
      vec2 off = pick < 1.0 ? vec2(1.0, 0.0) : pick < 2.0 ? vec2(-1.0, 0.0) : pick < 3.0 ? vec2(0.0, 1.0) : pick < 4.0 ? vec2(1.0, 1.0) : pick < 5.0 ? vec2(0.0, -1.0) : vec2(-1.0, -1.0);
      vec2 nc;
      float ns, nq, ncr;
      vec3 B = plateAt(cell + off, x, nc, ns, nq, ncr);
      // past the rim there is no plate: that strand runs to the core instead
      if (!onFace(nc)) B = vec3(eye, 0.07);
      float t = fh(k, 8.0);
      vec3 P = mix(A, B, t);
      vec2 along = B.xy - A.xy;
      float span = length(along);
      vec2 nrm = vec2(-along.y, along.x) / (span + 1e-4);
      // three fine fibres to a bundle; each hangs like a slack wire between
      // its two plates and sways a little, more the further they have parted
      float fibre = floor(fh(k, 9.0) * 3.0) - 1.0;
      float sway = sin(uFlockT * 1.3 + fh(cell.x + pick, cell.y) * 6.2832 + fibre * 1.9);
      float hang = sin(3.14159 * t);
      P.xy += nrm * hang * (0.006 + 0.05 * span) * (0.6 * sway + 0.55 * fibre);
      P.y -= hang * (0.01 + 0.07 * span);
      P.z += hang * 0.03 * fibre;
      P.xy += nrm * (fh(k, 10.0) - 0.5) * 0.0025;
      float on = crack * crack * (3.0 - 2.0 * crack);
      gNerve = on;
      // a pulse of light runs along every nerve, out from the plate
      flash = on * (0.45 + 0.8 * pow(0.5 + 0.5 * sin(t * 9.0 - uFlockT * 6.5 + pick + fibre), 3.0));
      return mix(p, vec3(P.xy, 0.1 + P.z), on);
    }
    // A PLATE: it moves as one piece, turning about its own centre.
    vec2 local = rot2(p.xy - centre, spin);
    flash = exp(-pow((x - length(centre - eye) * 0.34) / 0.04, 2.0)) * 1.2; // the crack lights as it passes
    return vec3(A.xy + local * squash, p.z + A.z);
  }
  vec3 flockWorld(vec3 p0, float k, int m, float x, float tr, out float s, out float flash) {
    float h1 = fh(k, 1.0), h2 = fh(k, 2.0), h5 = fh(k, 5.0);
    vec3 pe = shatterPos(p0 - uHeroOff, k, x, flash) + uHeroOff;
    // each particle leaves at its own time, so the flock is a long ribbon
    float d0 = 0.36 * h5;
    pe = mix(pe, uHeroC + (pe - uHeroC) * 0.35, 0.8 * smoothstep(d0 - 0.08, d0 + 0.12, tr)); // the cloud drains into the stream
    s = smoothstep(d0, d0 + 0.56, tr);
    float fm = float(m);
    vec3 H = uHeroC;
    vec3 Q = uQ[m];
    float env = sin(3.14159 * s);
    // THE WAVE. A straight line from the face to the mask, swept out to the
    // right and pulled toward the middle line of the screen, with one sine
    // wave riding on it; the three streams run a third of a turn apart.
    vec3 B = mix(H, Q, s);
    B.x += 0.62 * env * (1.0 - 0.25 * fm);
    B.y = mix(B.y, 0.0, 0.75 * env) + 0.21 * env * sin(6.2832 * (1.35 * s) - uFlockT * 0.9 + fm * 2.0944);
    B.z += 0.1 * env * cos(6.2832 * (1.35 * s) - uFlockT * 0.9 + fm * 2.0944);
    // the ribbon: thin, then thick, then thin, turning as it goes
    float lam = (h2 - 0.5) * 2.0;
    lam = sign(lam) * pow(abs(lam), 1.5);
    float wdt = 0.016 + 0.075 * env * (0.55 + 0.45 * sin(s * 9.0 - uFlockT * 1.6 + fm * 1.7));
    float th = s * 7.0 + uFlockT * 0.8 + h1 * 0.8;
    B.y += lam * wdt * cos(th);
    B.z += lam * wdt * sin(th) * 0.8;
    B.xy += vec2(sin(B.y * 3.0 + uFlockT * 1.1), cos(B.x * 2.4 + uFlockT * 0.9)) * 0.03 * env;
    return mix(pe, B, smoothstep(0.0, 0.3, s));
  }
`

export const renderVertex = /* glsl */ `
  ${PEEL_GLSL}
  uniform float uBreak;
  uniform float uShimmer;
  uniform float uShimmerPhase;
  uniform float uExtraSpeed;
  uniform float uMode;      // 0 = hero mask, 1 = a trio mask
  uniform float uMaskIdx;   // which trio mask (0..2)
  uniform mat4  uInvModel;  // trio: world to this mask's local space
  uniform float uFlight;    // brightness of the flock while it flies
  uniform float uCharge;    // 0..1: the face tenses before it breaks
  uniform float uMouth;     // 0..1: a trio mask opens its mouth (the finale)
  uniform float uBurstOut;  // 0..1: a trio mask bursts and sweeps away (the finale)
  varying float vStreak;    // 0 = a round dot; above 0 = drawn out into a streak (the warp)
  varying float vPeel;
  uniform sampler2D uPositionTexture;
  uniform sampler2D uVelocityTexture;
  uniform float uParticleSize;
  uniform float uTime;       // shared clock with the glyph layer
  uniform float uRoveSpeed;  // same value the glyph layer uses
  uniform float uOnFrac;     // same value the glyph layer uses
  attribute vec2 aRef;       // this particle's texel in the sim textures
  attribute float aGlyphSeed;// glyph seed if this dot is a glyph candidate, else -1
  attribute float aEye;      // eye-feature weight (0..1) — animated by the blink
  attribute float aNose;     // nose-feature weight (0..1) — static
  attribute float aPupil;    // pupil weight (0..1) — the hot core of each eye
  uniform float uEyeOpen;    // 1 = eyes open, 0 = shut (the blink)
  varying float vSpeed;
  varying float vGlyphFade;  // 1 while this dot's glyph is lit → dot fades to 0
  varying float vFeature;
  varying float vEye;
  varying float vPupil;

  void main() {
    vec3 pos = texture2D(uPositionTexture, aRef).xyz;
    vSpeed = length(texture2D(uVelocityTexture, aRef).xyz) + uExtraSpeed;
    // A shimmer band travelling up the face (trio masks pulse when they pass close).
    float band = exp(-pow((pos.y - (uShimmerPhase * 1.4 - 0.7)) * 7.0, 2.0));
    vSpeed += uShimmer * band * 0.007;
    vPeel = 0.0;
    float arr = 1.0;
    if (uBreak > 0.0) {
      float k = floor(aRef.y * ${SIZE}.0) * ${SIZE}.0 + floor(aRef.x * ${SIZE}.0);
      int m = uMode > 0.5 ? int(uMaskIdx + 0.5) : int(mod(k, 3.0));
      float s;
      float fl;
      vec3 w = flockWorld(pos + uHeroOff, k, m, uShatter, uTravel, s, fl);
      if (uMode > 0.5) {
        float a = smoothstep(0.65, 1.0, s);
        arr = a;
        vec3 d = (uInvModel * vec4(w, 1.0)).xyz - pos;
        float ang = sin(3.14159 * a) * 1.8 * (m == 1 ? -1.0 : 1.0);
        float c = cos(ang), sn = sin(ang);
        pos = pos + vec3(c * d.x - sn * d.y, sn * d.x + c * d.y, d.z) * (1.0 - a);
      } else {
        pos = w - uHeroOff;
        vPeel = smoothstep(0.7, 0.95, s);
      }
      // light: the flock in flight, the broken face while it hangs, and the
      // flash (the crack as it passes a plate, the pulse along a nerve)
      vSpeed += uFlight * sin(3.14159 * s) + (0.003 * smoothstep(0.0, 0.15, uShatter) + 0.0058 * fl) * (1.0 - s);
    } else if (uCharge > 0.0 && uMode < 0.5) {
      // Still whole, but the page has started to move: the face trembles and
      // brightens a little, so the first scroll is answered at once.
      float kc = floor(aRef.y * ${SIZE}.0) * ${SIZE}.0 + floor(aRef.x * ${SIZE}.0);
      vec3 jit = vec3(fh(kc, 1.0), fh(kc, 2.0), fh(kc, 3.0)) - 0.5;
      pos += jit * 0.014 * uCharge * uCharge * (0.55 + 0.45 * sin(uTime * 34.0 + kc));
      vSpeed += 0.0016 * uCharge;
    }
    // THE FINALE (stage 5), the three masks only.
    vStreak = 0.0;
    if (uMode > 0.5 && (uMouth > 0.0 || uBurstOut > 0.0)) {
      float kf = floor(aRef.y * ${SIZE}.0) * ${SIZE}.0 + floor(aRef.x * ${SIZE}.0);
      if (uMouth > 0.0) {
        // THE MOUTH (third take, 2026-11-29). Melvin: "open its mouth wide and
        // then eat". The split-open plates read as a starburst, not a mouth. Now
        // a real gape: a wide opening, dark inside, with lit lips (every dot
        // that was inside is pushed out to the rim), the jaw below dropped, and
        // a few glowing strands still strung between the lips, top to bottom.
        float m = uMouth;
        vec2 mc = vec2(0.0, -0.42);
        pos.y -= smoothstep(mc.y + 0.02, mc.y - 0.12, pos.y) * 0.15 * m;
        vec2 rad = vec2(0.08 + 0.17 * m, 0.015 + 0.15 * m);
        vec2 v = (pos.xy - mc) / rad;
        float l = length(v);
        if (fh(kf, 6.0) < 0.035 && m > 0.25) {
          float sx = (fh(kf, 7.0) * 2.0 - 1.0) * 0.78;
          float hy = rad.y * sqrt(max(0.0, 1.0 - sx * sx));
          float t = fh(kf, 8.0);
          vec2 P = mc + vec2(sx * rad.x, mix(hy, -hy, t));
          P.x += sin(3.14159 * t) * 0.012 * sin(uFlockT * 2.3 + kf);
          float on = smoothstep(0.25, 0.6, m);
          pos.xy = mix(pos.xy, P, on);
          gNerve = on;
          vSpeed += on * (0.003 + 0.005 * pow(0.5 + 0.5 * sin(t * 8.0 - uFlockT * 7.0 + kf), 3.0));
        } else if (l < 1.0) {
          pos.xy = mc + v / max(l, 1e-3) * rad * (1.0 + 0.1 * fh(kf, 9.0));
          vSpeed += 0.006 * m;
        } else vSpeed += 0.005 * m * exp(-(l - 1.0) * 5.0);
      }
      if (uBurstOut > 0.0) {
        // THE BURST, then THE WARP (Melvin: "they should rush like a Star Trek
        // effect, the glyphs should move right"). First each dot flies its own
        // way and the three fill the screen; then every dot is drawn out into
        // a streak and runs off to the right, the near ones fastest.
        vec3 bd = normalize(vec3(fh(kf, 11.0) - 0.5, fh(kf, 12.0) - 0.5, (fh(kf, 13.0) - 0.5) * 0.7) + vec3(1e-4));
        float bo = uBurstOut;
        float ex = 1.0 - pow(1.0 - min(1.0, bo / 0.3), 3.0);
        pos += bd * ex * (0.9 + 2.8 * fh(kf, 14.0));
        float wp = max(0.0, bo - 0.24) / 0.76;
        float sp = 0.45 + 1.7 * fh(kf, 15.0);
        pos.x += wp * wp * wp * 15.0 * sp;
        vStreak = wp * sp;
        vSpeed += 0.0055 * sin(3.14159 * min(bo, 1.0)) + 0.004 * wp;
      }
    }
    // Eyes fade out as they blink shut; nose is unaffected.
    vFeature = max(aNose, aEye * uEyeOpen) * arr;
    vEye = aEye * uEyeOpen * arr;
    vPupil = aPupil * uEyeOpen * arr;

    // CONVERSION: if this dot is a glyph candidate, recompute the SAME life curve
    // the glyph layer uses, and report how "lit" its glyph is. The fragment fades
    // the dot out by exactly that amount, so the teal dot dissolves precisely as
    // its character forms in place — the particle turns INTO the glyph.
    vGlyphFade = 0.0;
    if (aGlyphSeed >= 0.0) {
      float life = fract(aGlyphSeed * 31.7 + uTime * uRoveSpeed);
      float edge = min(0.06, uOnFrac * 0.5);
      vGlyphFade = clamp(smoothstep(0.0, edge, life) - smoothstep(uOnFrac - edge, uOnFrac, life), 0.0, 1.0);
    }

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = uParticleSize / -mv.z * (1.0 + 0.9 * gNerve * (1.0 - vPeel)) * (1.0 + 26.0 * min(vStreak, 1.6));
    gl_Position = projectionMatrix * mv;
  }
`

export const renderFragment = /* glsl */ `
  precision highp float;
  uniform vec3  uColor;
  uniform float uMinAlpha;
  uniform float uMaxAlpha;
  uniform float uFade;       // 0→1 intro fade-in (the "emerge from the black" reveal)
  uniform float uFeatureFloor;
  uniform float uGlow;       // scroll activity 0..1 (see useFrame): the eyes light up
  uniform float uFlare;      // 0..1: the eyes blaze (the mask behind the pane at Vision)
  varying float vSpeed;
  varying float vGlyphFade;
  varying float vFeature;
  varying float vEye;
  varying float vPupil;
  varying float vPeel;
  varying float vStreak;
  // VELVET LOOK LAB: the light sheet's own crest, time and colours (velvetLab.ts).
  uniform vec4 uSheet;      // buffer width, height, sheet time, how much the face catches the light
  uniform vec3 uSheetHot;
  uniform vec3 uSheetRed;
  uniform vec4 uMaskCol;    // lab mask colour; w = 1 when the lab drives it
  ${CREST_GLSL}

  void main() {
    float streakA = 1.0;
    if (vStreak > 0.001) {
      // the warp: a thin streak, bright at its head (the right), fading down its tail
      vec2 pc = gl_PointCoord - 0.5;
      // soft across, a long tapering tail, a bright head: light, not a dash
      float yy = abs(pc.y) * (2.0 + 60.0 * min(vStreak, 1.6));
      if (yy > 1.6) discard;
      float along = pc.x + 0.5;
      streakA = exp(-yy * yy * 2.4) * pow(along, 2.2) * smoothstep(1.0, 0.9, along) * 1.5;
    } else if (length(gl_PointCoord - 0.5) > 0.5) discard;   // round sprite
    float a = clamp(vSpeed * 100.0, uMinAlpha, uMaxAlpha) * streakA;
    a = max(a, vFeature * uFeatureFloor); // eyes/nose get a solid shading floor
    // THE PUPIL: a hot core that is always lit, and the whole eye brightens
    // with scroll and settles again (Melvin, 2026-11-01). Overdriven past 1 so
    // Bloom catches it.
    a = max(a, vPupil * 0.95);
    vec3 base = mix(uColor, uMaskCol.rgb * 1.15, uMaskCol.w);
    vec3 col = base * (1.0 + vPupil * (1.6 + 2.4 * uGlow) + vEye * uGlow * 1.2);
    col *= 1.0 + vPupil * 5.0 * uFlare + vEye * 2.5 * uFlare;
    a = max(a, vEye * uFlare * 0.9);
    // VELVET: the face is LIT BY the light sheet behind it. Where the crest crosses
    // the face its dots burn in the hot colour, below the crest they sit in the red
    // of the curtain, and above it they fall into shadow. The pupils keep their own light.
    if (uSheet.w > 0.0) {
      vec2 suv = gl_FragCoord.xy / uSheet.xy;
      float sd = suv.y - crest(suv.x * uSheet.x / uSheet.y, uSheet.z);
      float lit = exp(-abs(sd) * 11.0);
      float curtain = step(sd, 0.0) * exp(sd * 3.2);
      vec3 lightCol = mix(uSheetRed * 2.4, uSheetHot * 1.3, lit);
      float amt = uSheet.w * clamp(0.3 + lit + curtain * 0.7, 0.0, 1.0) * (1.0 - vPupil);
      col = mix(col, lightCol, amt);
      a *= mix(1.0, 0.6 + 1.8 * lit + 0.5 * curtain, uSheet.w);
    }
    a *= 1.0 - vPeel; // extra flock fades as the masks condense
    a *= (1.0 - vGlyphFade);   // dot vanishes as its glyph forms (the conversion)
    a *= uFade;                // whole mask fades up on load
    gl_FragColor = vec4(col, a);
  }
`

/* ---- The "make it ours" layer: a subset of particles rendered as GLYPHS ----
 * Encodes Melvin: binary (the CS signal) + TELUGU letters (his heritage —
 * Kuwait → India → Michigan). Each glyph particle cycles binary ⇄ Telugu so the
 * face keeps "speaking" in code and mother tongue. */
// Two categories, contiguous ranges in the atlas so the shader can cycle a
// particle binary ⇄ Telugu by picking within the current range. (Hex removed
// 2026-07-31 per Melvin — binary + Telugu only.)
export const BINARY = ['0', '1']
export const TELUGU = ['అ', 'ఇ', 'క', 'గ', 'చ', 'జ', 'ట', 'డ', 'ద', 'న', 'మ', 'ర', 'ల', 'వ', 'స', 'హ']
const GLYPH_CHARS = [...BINARY, ...TELUGU]
export const BIN_START = 0
export const TEL_START = BINARY.length
// The glyph layer is now ROVING (2026-07-31, per Melvin): a scattered candidate
// POOL of particles, of which only a small fraction is lit at any instant, and
// WHICH ones are lit keeps drifting — so glyphs appear at random spots, fade, and
// reappear elsewhere across the whole mask (not a fixed sprinkle, not a patch).
//
// GLYPH_POOL_FRACTION = fraction of all ~147k particles that are candidate glyph
// positions (the scatter "grid" the rove draws from). Bigger = finer/denser
// possible locations. It is NOT the on-screen amount — the shader's `uOnFrac`
// controls how much of this pool is actually lit at once.
//
// On-screen coverage ≈ GLYPH_POOL_FRACTION × uOnFrac × (footprint per glyph).
// Sizing history: glyphs were 20px vs the base dots' 1.7px (12× → each covered
// ~140 dot-spots → a solid sheet even at low counts). The real lever is glyph
// SIZE² (area), not the raw count. Now tuned for legible letters at ~1/7 coverage.
//
// ⚙️ THE KNOBS YOU'LL ACTUALLY TOUCH (all in the glyphMat uniforms below):
//   uGlyphSize  — character size / legibility (Telugu needs ~14+ to read as letters)
//   uOnFrac     — how much of the mask shows glyphs at once (THE coverage dial)
//   uRoveSpeed  — how fast the lit set relocates
// At uGlyphSize 15, uOnFrac ≈ 0.02 lands near 1/7 coverage; 0.03 ≈ 1/5; raise/lower
// uOnFrac to taste. If letters still aren't legible, raise uGlyphSize AND drop
// uOnFrac to keep coverage constant (bigger letters ⇒ fewer of them).
const GLYPH_POOL_FRACTION = 0.12

// Glyph TIMING — shared by BOTH the glyph layer AND the base-dot layer so they
// stay in exact lockstep. This is what makes a dot CONVERT into its glyph
// (Melvin, 2026-08-01: "each particle should first convert into the glyph, then
// flow"): the base dot fades out on exactly the same life curve the glyph fades
// IN, so the teal dot becomes the character in place, the character floats off,
// then the dot reforms. Both shaders recompute the same `life` from these two
// numbers + the particle's seed, so they MUST be identical on both materials.
//   GLYPH_ON_FRAC   = fraction of the pool lit at once (coverage / prominence)
//   GLYPH_ROVE_SPEED= how fast life advances. Lower = each glyph lingers and
//     dissipates SLOWER and the set relocates slower (Melvin: "make it slower").
//     Lit duration ≈ GLYPH_ON_FRAC / GLYPH_ROVE_SPEED seconds. 0.026/0.012 ≈ 2.2s.
const GLYPH_ON_FRAC = 0.032   // 0.026→0.032 (Melvin: "a bit more prominent")
const GLYPH_ROVE_SPEED = 0.012

// Bake all glyphs into one texture atlas (grid of cells) drawn on a canvas.
function makeGlyphAtlas() {
  const cols = Math.ceil(Math.sqrt(GLYPH_CHARS.length))
  const cell = 64
  const px = cols * cell
  const cvs = document.createElement('canvas')
  cvs.width = px
  cvs.height = px
  const ctx = cvs.getContext('2d')!
  ctx.clearRect(0, 0, px, px)
  ctx.fillStyle = '#ffffff'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  // Nirmala UI / Gautami render Telugu on Windows; monospace fallback for digits
  ctx.font = '42px "Nirmala UI", "Gautami", "Noto Sans Telugu", monospace'
  GLYPH_CHARS.forEach((ch, i) => {
    const cx = (i % cols) * cell + cell / 2
    const cy = Math.floor(i / cols) * cell + cell / 2
    ctx.fillText(ch, cx, cy)
  })
  const tex = new THREE.CanvasTexture(cvs)
  tex.flipY = false // match gl_PointCoord's top-left origin
  tex.minFilter = THREE.LinearFilter
  tex.magFilter = THREE.LinearFilter
  tex.needsUpdate = true
  return { texture: tex, cols }
}

export const glyphVertex = /* glsl */ `
  ${PEEL_GLSL}
  uniform float uBreak;
  uniform sampler2D uPositionTexture; // live (animated) positions
  uniform float uGlyphSize;
  uniform float uTime;
  uniform float uBinStart;
  uniform float uTelStart;
  uniform float uOnFrac;    // fraction of the candidate pool lit at any instant
  uniform float uRoveSpeed; // how fast the lit set drifts across the mask
  uniform float uDriftUp;   // how far a glyph rises off the face over its lifetime
  uniform float uDriftOut;  // how far it peels FORWARD (out of the face) as it goes
  uniform float uDriftSide; // random horizontal sway so the rise isn't a straight line
  uniform float uBurst;     // scroll activity 0..1: glyphs come out further
  attribute vec2 aRef;
  attribute float aSeed;
  varying float vGlyph;
  varying float vAlpha;

  float hash(float x) { return fract(sin(x * 127.1) * 43758.5453); }

  void main() {
    vec3 pos = texture2D(uPositionTexture, aRef).xyz;

    // ROVING: each candidate has its own drifting "life" (0→1, staggered by seed).
    // It is lit only while life < uOnFrac, so at any instant ~uOnFrac of the pool
    // shows AND which points show keeps changing — glyphs bloom in at random
    // scattered spots, fade, and reappear elsewhere. Smooth in/out so they don't pop.
    float life = fract(aSeed * 31.7 + uTime * uRoveSpeed);
    float edge = min(0.06, uOnFrac * 0.5);
    float fade = smoothstep(0.0, edge, life) - smoothstep(uOnFrac - edge, uOnFrac, life);
    vAlpha = clamp(fade, 0.0, 1.0);
    if (uBreak > 0.0) {
      float k = floor(aRef.y * ${SIZE}.0) * ${SIZE}.0 + floor(aRef.x * ${SIZE}.0);
      float s;
      float fl;
      pos = flockWorld(pos + uHeroOff, k, int(mod(k, 3.0)), uShatter, uTravel, s, fl) - uHeroOff;
      vAlpha *= 1.0 - smoothstep(0.2, 0.55, s);
    }

    // DISSIPATION (Melvin, 2026-08-01: glyphs should "float into the air and
    // disappear... peel off the face"). lp = 0→1 across the glyph's lit window.
    // We drift the glyph UP (+y) and OUT of the face (+z, model-local forward, so
    // it peels toward the viewer no matter how the mask is rotated), with a small
    // per-glyph horizontal sway. Combined with the fade above (which returns to 0
    // at the end of the window), each glyph blooms on the face, floats off, and
    // dissipates — then relights elsewhere. Ease with lp*lp so it accelerates away.
    float lp = clamp(life / uOnFrac, 0.0, 1.0);
    float rise = lp * lp;
    // Scroll makes them COME OUT further (Melvin, 2026-11-01: "when I scroll I
    // want the mask glyphs to glow and come out"). uBurst is the scroll activity.
    pos.y += uDriftUp * rise * (1.0 + uBurst * 0.8);
    pos.z += uDriftOut * rise * (1.0 + uBurst * 2.2);
    pos.x += (hash(aSeed * 17.0) - 0.5) * uDriftSide * rise;

    // Re-pick the character each time this particle relights (integer part of its
    // life advance), mixing binary ⇄ Telugu ~50/50 so both keep appearing.
    float relight = floor(aSeed * 31.7 + uTime * uRoveSpeed);
    float cat = step(0.5, hash(aSeed * 3.1 + relight));   // 0 = binary, 1 = Telugu
    float start = cat < 0.5 ? uBinStart : uTelStart;
    float cnt   = cat < 0.5 ? 2.0       : 16.0;
    float r = hash(aSeed * 7.0 + cat * 5.0 + relight);
    vGlyph = start + floor(r * cnt);

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = (uGlyphSize / -mv.z) * step(0.002, vAlpha); // size 0 when unlit
    gl_Position = projectionMatrix * mv;
  }
`

export const glyphFragment = /* glsl */ `
  precision highp float;
  uniform sampler2D uAtlas;
  uniform float uCols;
  uniform vec3 uColor;
  uniform vec4 uMaskCol; // velvet look lab: mask colour, w = 1 when it drives
  uniform float uFade;   // 0→1 intro fade-in, shared with the base dot layer
  uniform float uGlow;   // scroll activity 0..1: glyphs glow while you scroll
  varying float vGlyph;
  varying float vAlpha;
  void main() {
    if (vAlpha < 0.01) discard;
    float idx = floor(vGlyph + 0.5);
    float cx = mod(idx, uCols);
    float cy = floor(idx / uCols);
    vec2 uv = (vec2(cx, cy) + gl_PointCoord) / uCols;
    vec4 g = texture2D(uAtlas, uv);
    if (g.a < 0.15) discard;
    gl_FragColor = vec4(mix(uColor, uMaskCol.rgb * 1.7, uMaskCol.w) * (1.0 + uGlow * 0.9), g.a * vAlpha * uFade);
  }
`

// The free glyphs (see FREE GLYPHS above): plain world-space points whose
// position, character, alpha and size are written from the CPU each frame.
// Shares glyphFragment with the face glyphs.
export const freeVertex = /* glsl */ `
  uniform float uGlyphSize;
  attribute float aGlyph;
  attribute float aAlpha;
  attribute float aSize;
  varying float vGlyph;
  varying float vAlpha;
  void main() {
    vGlyph = aGlyph;
    vAlpha = aAlpha;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = (uGlyphSize * aSize / -mv.z) * step(0.002, aAlpha);
    gl_Position = projectionMatrix * mv;
  }
`

// THE PUPILS: two sprites, a hot core with a soft halo. They close with the
// blink (uEyeOpen) and flare with scroll activity (uGlow).
export const pupilVertex = /* glsl */ `
  uniform float uSize;
  uniform float uScale;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = uSize * uScale / -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`
export const pupilFragment = /* glsl */ `
  precision highp float;
  uniform vec3  uColor;
  uniform float uFade;
  uniform float uEyeOpen;
  uniform float uGlow;
  uniform float uFlare;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    if (d > 1.0) discard;
    float core = 1.0 - smoothstep(0.0, 0.42, d);
    float halo = (1.0 - d) * (1.0 - d);
    float a = (core * 0.95 + halo * (0.22 + 0.5 * uGlow + 0.5 * uFlare)) * uEyeOpen * uFade;
    gl_FragColor = vec4(uColor * (1.8 + 2.4 * uGlow + 5.0 * uFlare), a);
  }
`

export function MaskParticles() {
  const gl = useThree((s) => s.gl)
  const camera = useThree((s) => s.camera)
  const viewport = useThree((s) => s.size)
  const reducedMotion = usePrefersReducedMotion()
  useEffect(() => {
    desktopBreak.enabled = !reducedMotion
    const off = reducedMotion ? () => {} : installBreakKick()
    return () => { off(); desktopBreak.enabled = false; desktopBreak.amt = 0; desktopBreak.shatter = 0; desktopBreak.travel = 0; desktopBreak.charge = 0; desktopBreak.broken = false; desktopBreak.inited = false; desktopBreak.settle = 0 }
  }, [reducedMotion])

  // Load the CC-BY cyborg mask ourselves (draco-compressed). Manual loader (no
  // Suspense) so failures surface as console errors instead of a silent hang.
  const [maskGeometry, setMaskGeometry] = useState<THREE.BufferGeometry | null>(null)
  useEffect(() => {
    const draco = new DRACOLoader()
    // Self-hosted decoder (copied from three/examples into public/draco/). Was
    // loading from the gstatic CDN, which is an external dependency — flaky
    // offline, and blocked entirely in some sandboxed browsers, which left the
    // mask permanently invisible. Local files fix reliability AND make the mask
    // load in any environment. Update these if `three` is upgraded.
    draco.setDecoderPath('/draco/')
    const loader = new GLTFLoader()
    loader.setDRACOLoader(draco)
    loader.load(
      '/models/cyborg.glb',
      (gltf) => {
        let geo: THREE.BufferGeometry | null = null
        gltf.scene.traverse((o) => {
          if (!geo && (o as THREE.Mesh).isMesh) geo = (o as THREE.Mesh).geometry
        })
        if (!geo) console.error('[MaskField] no mesh found in cyborg.glb')
        setMaskGeometry(geo)
      },
      undefined,
      (err) => console.error('[MaskField] model load error:', err),
    )
    return () => { draco.dispose() }
  }, [])

  // Build everything once we have geometry + renderer.
  const [sim, setSim] = useState<{
    gpu: GPUComputationRenderer
    posVar: any
    velVar: any
    geometry: THREE.BufferGeometry
    material: THREE.ShaderMaterial
    rayMesh: THREE.Mesh
    glyphGeo: THREE.BufferGeometry
    glyphMat: THREE.ShaderMaterial
    freeGeo: THREE.BufferGeometry
    freeMat: THREE.ShaderMaterial
    spawnPts: Float32Array
    pupilGeo: THREE.BufferGeometry
    pupilMat: THREE.ShaderMaterial
  } | null>(null)

  useEffect(() => {
    if (!maskGeometry) return
    let isCancelled = false

    const buildSim = async () => {
      if (!maskGeometry.attributes.normal) maskGeometry.computeVertexNormals()
      // Only the triangles that reach into the face crop (2026-11-30, load time).
      // The whole head was sampled before and most samples were thrown away (back
      // of the head, neck, ears): up to 40 tries for each of 147k dots, about
      // 1.4 s of work right as the opening hands over to the hero. Every triangle
      // that can yield a face point is kept, and the same test below still
      // decides, so the dots land exactly as they did; nearly all on the first try.
      const faceGeo = faceRegion(maskGeometry)
      const mesh = new THREE.Mesh(faceGeo)
      const sampler = new MeshSurfaceSampler(mesh).build()

      const count = SIZE * SIZE
      const homeData = new Float32Array(count * 4)
      const refs = new Float32Array(count * 2)
      const eyeData = new Float32Array(count)  // per-dot eye-feature weight (blinks)
      const noseData = new Float32Array(count) // per-dot nose-feature weight (static)
      const pupilData = new Float32Array(count) // per-dot pupil weight (the hot core)
      const p = new THREE.Vector3()
      const n = new THREE.Vector3()

      // Is this sampled point inside the face crop? (see FACE CROP block up top)
      const inFace = (v: THREE.Vector3, nz: number) =>
        nz >= FRONT_FACING &&
        v.z >= BACK_CLIP &&
        Math.abs(v.x) <= FACE_X_HALF &&
        v.y >= FACE_Y_BOTTOM &&
        v.y <= FACE_TOP_PEAK - FACE_TOP_CURVE * v.x * v.x
      // Fallback so a particle NEVER lands outside the face (no stray dots): if the
      // rejection loop can't find a face point in time, we reuse the last one that
      // did. Seeded with a guaranteed in-face point (mid-face, forward = the nose).
      const last = new THREE.Vector3(0, -0.08, 0.2)

      for (let i = 0; i < SIZE; i++) {
        // Yield to the main thread every 4 rows to prevent UI freeze
        if (i % 4 === 0) await new Promise((r) => setTimeout(r, 0))
        if (isCancelled) return

        for (let j = 0; j < SIZE; j++) {
          const idx = i * SIZE + j
          // Resample until the point is inside the FACE crop. Up to 40 tries (the
          // face is a small slice of the whole-head surface, so first hits often
          // miss); if it still fails, fall back to the last good face point so we
          // never leave a stray dot in the crown/jaw.
          let tries = 0
          do {
            sampler.sample(p, n)
            tries++
          } while (!inFace(p, n.z) && tries < 40)
          if (!inFace(p, n.z)) p.copy(last)
          else last.copy(p)
          // Symmetry: fold to |x| and pick a side so the face is balanced. The
          // side must be RANDOM, not idx-parity: the glyph pool is strided (every
          // 8th particle → all even idx), so an idx%2 rule sent every glyph to the
          // same side (Melvin, 2026-08-01: "glyphs only on the right"). A random
          // flip decorrelates the mirror from the stride → glyphs scatter both sides.
          if (MIRROR_FACE) p.x = Math.abs(p.x) * (Math.random() < 0.5 ? 1 : -1)
          homeData[idx * 4 + 0] = p.x
          homeData[idx * 4 + 1] = p.y
          homeData[idx * 4 + 2] = p.z
          homeData[idx * 4 + 3] = 1
          // Eye + nose weights from the FINAL (mirrored) position, so they line up
          // with where the dot actually renders. Kept separate for the blink.
          eyeData[idx] = eyeWeight(p.x, p.y)
          noseData[idx] = noseWeight(p.x, p.y)
          pupilData[idx] = pupilWeight(p.x, p.y)
          refs[idx * 2 + 0] = (j + 0.5) / SIZE
          refs[idx * 2 + 1] = (i + 0.5) / SIZE
        }
      }

      // GPU sim
      const gpu = new GPUComputationRenderer(SIZE, SIZE, gl)
      const homeTex = gpu.createTexture()
      homeTex.image.data!.set(homeData)
      const velTex = gpu.createTexture() // starts at 0

      const posVar = gpu.addVariable('uCurrentPosition', simPosition, homeTex)
      const velVar = gpu.addVariable('uCurrentVelocity', simVelocity, velTex)
      gpu.setVariableDependencies(posVar, [posVar, velVar])
      gpu.setVariableDependencies(velVar, [posVar, velVar])

      // clone the home texture so it's a stable "original" reference
      const homeRef = gpu.createTexture()
      homeRef.image.data!.set(homeData)
      velVar.material.uniforms.uHome = { value: homeRef }
      velVar.material.uniforms.uMouse = { value: new THREE.Vector3(999, 999, 999) }
      velVar.material.uniforms.uMouseSpeed = { value: 0 }
      velVar.material.uniforms.uForce = { value: 0.72 }
      velVar.material.uniforms.uTime = { value: 0 }
      velVar.material.uniforms.uMVP = { value: new THREE.Matrix4() }
      velVar.material.uniforms.uAspect = { value: 1 }
      velVar.material.uniforms.uSnakes = { value: new Float32Array(SNAKE_SLOTS * 4) }
      velVar.material.uniforms.uSnakeW = { value: new Float32Array(SNAKE_SLOTS) }
      velVar.material.uniforms.uSnakeN = { value: 0 }

      const err = gpu.init()
      if (err) console.error('[MaskField] GPGPU init error:', err)

      // ---- glyph pool: a strided (even-scattered) subset of particles are glyph
      // candidates. Build the seeds FIRST because the base dot layer needs each
      // dot's glyph seed to fade itself out as its glyph forms (the conversion). ----
      const glyphPool = Math.max(1, Math.floor(count * GLYPH_POOL_FRACTION))
      const stride = Math.max(1, Math.floor(count / glyphPool))
      const gPositions: number[] = []
      const gRefs: number[] = []
      const gSeeds: number[] = []
      // Per-BASE-particle glyph seed (or -1). Lets the base dot layer recompute the
      // exact same glyph life curve, so a dot fades out precisely as its glyph
      // forms — the dot converts INTO the glyph rather than sitting under it.
      const baseGlyphSeed = new Float32Array(count).fill(-1)
      for (let k = 0; k < count; k += stride) {
        const seed = Math.random()
        gPositions.push(0, 0, 0)
        gRefs.push(refs[k * 2], refs[k * 2 + 1])
        gSeeds.push(seed)
        baseGlyphSeed[k] = seed
      }

      // render geometry: one point per particle, carrying its texel ref
      const geometry = new THREE.BufferGeometry()
      geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3))
      geometry.setAttribute('aRef', new THREE.BufferAttribute(refs, 2))
      geometry.setAttribute('aGlyphSeed', new THREE.BufferAttribute(baseGlyphSeed, 1))
      geometry.setAttribute('aEye', new THREE.BufferAttribute(eyeData, 1))
      geometry.setAttribute('aNose', new THREE.BufferAttribute(noseData, 1))
      geometry.setAttribute('aPupil', new THREE.BufferAttribute(pupilData, 1))

      const material = new THREE.ShaderMaterial({
        uniforms: {
          uPositionTexture: { value: null },
          uVelocityTexture: { value: null },
          uParticleSize: { value: 1.7 },
          // Sand (2026-10-29), the site's one light colour. Was teal '#80fff0'.
          // Lifted 1.15x and the resting alpha 0.04→0.06 (Melvin, 2026-11-01:
          // "make the face mask a little brighter").
          uColor: { value: new THREE.Color(lightHex('#c4a56c')).multiplyScalar(1.15) },
          uMinAlpha: { value: 0.06 },
          uMaxAlpha: { value: 0.85 },
          // Shared with the glyph layer so a dot converts into its glyph in sync.
          uTime: { value: 0 },
          uRoveSpeed: { value: GLYPH_ROVE_SPEED },
          uOnFrac: { value: GLYPH_ON_FRAC },
          uFade: { value: 0 }, // intro fade-in (see the reveal in useFrame)
          // ⚙️ Eye/nose shading FLOOR. A feature dot's brightness is lifted to AT
          // LEAST this (independent of motion), so the eyes and nose read as solid
          // shading against the dim resting field (base rest alpha ≈ 0.04). Raise for
          // stronger features, lower for subtler.
          uFeatureFloor: { value: 0.34 },
          uEyeOpen: { value: 1 }, // 1 open → 0 shut; driven by the blink in useFrame
          uBreak: { value: 0 },
          uShatter: { value: 0 },
          uTravel: { value: 0 },
          uFlockT: { value: 0 },
          uCharge: { value: 0 },
          uFlare: { value: 0 },
          uMouth: { value: 0 },
          uBurstOut: { value: 0 },
          uMode: { value: 0 },
          uMaskIdx: { value: 0 },
          uInvModel: { value: new THREE.Matrix4() },
          uFlight: { value: 0.004 },
          uQ: { value: trioQ },
          uHeroC: { value: HERO_C },
          uHeroOff: { value: OFFSET },
          uShimmer: { value: 0 },
          uShimmerPhase: { value: 0 },
          uExtraSpeed: { value: 0 },
          uGlow: { value: 0 },    // scroll activity; lights the eyes (see useFrame)
          uSheet: SHEET.uSheet,
          uCrest: SHEET.uCrest,
          uSheetHot: SHEET.uSheetHot,
          uSheetRed: SHEET.uSheetRed,
          uMaskCol: SHEET.uMaskCol,
        },
        vertexShader: renderVertex,
        fragmentShader: renderFragment,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })

      // ---- glyph layer: draws the candidate POOL built above; the shader lights a
      // small roving subset at a time (binary ⇄ Telugu) and floats each off-face. ----
      const atlas = makeGlyphAtlas()
      const glyphGeo = new THREE.BufferGeometry()
      glyphGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(gPositions), 3))
      glyphGeo.setAttribute('aRef', new THREE.BufferAttribute(new Float32Array(gRefs), 2))
      glyphGeo.setAttribute('aSeed', new THREE.BufferAttribute(new Float32Array(gSeeds), 1))

      const glyphMat = new THREE.ShaderMaterial({
        uniforms: {
          uPositionTexture: { value: null },
          // ⚙️ glyph char size in px. Big enough that Telugu letters read as LETTERS
          // (they collapse to a dot below ~12px). Footprint scales with size², so
          // this is the strongest coverage lever — raise it and drop uOnFrac to keep
          // total coverage steady.
          uGlyphSize: { value: 17 }, // 15→17 (Melvin: "a little bigger, not too much")
          uTime: { value: 0 },
          uBinStart: { value: BIN_START },
          uTelStart: { value: TEL_START },
          // ⚙️ THE COVERAGE DIAL — shared with the base layer (see GLYPH_ON_FRAC).
          uOnFrac: { value: GLYPH_ON_FRAC },
          // ⚙️ roving/dissipation speed — shared with the base layer so the
          // conversion stays in lockstep (see GLYPH_ROVE_SPEED). Lower = slower.
          uRoveSpeed: { value: GLYPH_ROVE_SPEED },
          // ⚙️ DISSIPATION knobs — how a glyph floats off the face as it fades.
          // uDriftUp = rise in model units over its lifetime (face is ~1.2 tall);
          // uDriftOut = how far it peels forward off the surface; uDriftSide = sway.
          // Bigger = more theatrical lift-off; 0 = glyphs stay put on the face.
          uDriftUp: { value: 0.16 },
          uDriftOut: { value: 0.1 },
          uDriftSide: { value: 0.05 },
          uGlow: { value: 0 },  // scroll activity → brighter glyphs
          uBurst: { value: 0 }, // scroll activity → glyphs come out further
          uBreak: { value: 0 },
          uShatter: { value: 0 },
          uTravel: { value: 0 },
          uFlockT: { value: 0 },
          uQ: { value: trioQ },
          uHeroC: { value: HERO_C },
          uHeroOff: { value: OFFSET },
          uAtlas: { value: atlas.texture },
          uCols: { value: atlas.cols },
          uFade: { value: 0 }, // intro fade-in, shared with the base dot layer
          // ⚙️ Overdriven past (1,1,1) on purpose: additive blending + Bloom read
          // values >1 as "hotter", so this pushes brightness without touching the
          // shared Bloom intensity (which would also brighten the base dot layer,
          // not just the glyphs Melvin asked about). Same hue, 1.7x intensity
          // (1.5→1.7, 2026-08-01: "a bit more prominent").
          uColor: { value: new THREE.Color(lightHex('#e6d2a4')).multiplyScalar(1.7) }, uMaskCol: SHEET.uMaskCol,
        },
        vertexShader: glyphVertex,
        fragmentShader: glyphFragment,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })

      // ---- free glyphs: birth spots are a random sample of the face's home
      // points; the Points buffer is sized for FREE_MAX and written each frame.
      const spawnPts = new Float32Array(SPAWN_N * 3)
      for (let q = 0; q < SPAWN_N; q++) {
        const k = (Math.random() * count) | 0
        spawnPts[q * 3] = homeData[k * 4]
        spawnPts[q * 3 + 1] = homeData[k * 4 + 1]
        spawnPts[q * 3 + 2] = homeData[k * 4 + 2]
      }
      const freeGeo = new THREE.BufferGeometry()
      freeGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(FREE_MAX * 3), 3))
      freeGeo.setAttribute('aGlyph', new THREE.BufferAttribute(new Float32Array(FREE_MAX), 1))
      freeGeo.setAttribute('aAlpha', new THREE.BufferAttribute(new Float32Array(FREE_MAX), 1))
      freeGeo.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(FREE_MAX), 1))
      freeGeo.setDrawRange(0, 0)
      const freeMat = new THREE.ShaderMaterial({
        uniforms: {
          uGlyphSize: { value: 17 },
          uAtlas: { value: atlas.texture },
          uCols: { value: atlas.cols },
          uColor: { value: new THREE.Color(lightHex('#e6d2a4')).multiplyScalar(1.7) }, uMaskCol: SHEET.uMaskCol,
          uFade: { value: 0 },
          uGlow: { value: 0 },
        },
        vertexShader: freeVertex,
        fragmentShader: glyphFragment,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })

      // ---- pupils: two sprites at the eye centres (see PUPIL_Z).
      const pupilGeo = new THREE.BufferGeometry()
      pupilGeo.setAttribute(
        'position',
        new THREE.BufferAttribute(new Float32Array([-EYE_X, EYE_Y, PUPIL_Z, EYE_X, EYE_Y, PUPIL_Z]), 3),
      )
      const pupilMat = new THREE.ShaderMaterial({
        uniforms: {
          uSize: { value: PUPIL_PX },
          uScale: { value: 1 },
          uFlare: { value: 0 },
          uColor: { value: new THREE.Color(lightHex('#e6d2a4')) },
          uFade: { value: 0 },
          uEyeOpen: { value: 1 },
          uGlow: { value: 0 },
        },
        vertexShader: pupilVertex,
        fragmentShader: pupilFragment,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })

      // a hidden mesh (with BVH) purely for cursor→surface raycasting
      // (the face region only: the dots live there, and the tree builds ~4x faster)
      ;(faceGeo as unknown as { computeBoundsTree: () => void }).computeBoundsTree()
      const rayMesh = new THREE.Mesh(faceGeo)
      rayMesh.position.copy(OFFSET) // match the rendered points' left offset
      rayMesh.updateMatrixWorld()

      // Build every shader this sim uses in the background before its first draw
      // (2026-11-30): that first frame used to make the page wait ~0.3 s while
      // they built, right as the mask flew in. Set up for an off-screen target,
      // which is what the scene and the sim really draw into.
      {
        const warm = new THREE.Group()
        warm.add(new THREE.Points(geometry, material), new THREE.Points(glyphGeo, glyphMat), new THREE.Points(pupilGeo, pupilMat), new THREE.Points(freeGeo, freeMat))
        const quad = new THREE.PlaneGeometry(2, 2)
        warm.add(new THREE.Mesh(quad, posVar.material), new THREE.Mesh(quad, velVar.material))
        const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType })
        const prev = gl.getRenderTarget()
        gl.setRenderTarget(rt)
        const built = gl.compileAsync(warm, camera)
        gl.setRenderTarget(prev)
        await built.catch(() => undefined)
        rt.dispose()
        quad.dispose()
      }

      if (!isCancelled) {
        setSim({ gpu, posVar, velVar, geometry, material, rayMesh, glyphGeo, glyphMat, freeGeo, freeMat, spawnPts, pupilGeo, pupilMat })
      }
    }

    buildSim()

    return () => {
      isCancelled = true
    }
  }, [maskGeometry, gl])

  const raycaster = useRef(new THREE.Raycaster())
  const mouseSpeed = useRef(0)
  // The pointer, in clip space, from a WINDOW listener. R3F's own pointer only
  // updates from events that reach the canvas, and the page content covers the
  // canvas everywhere, so it never moved: it sat at (0,0), the screen centre,
  // and whenever the mask crossed the centre the resting ray punched a
  // permanent round hole in the face (seen on the Past/Present beats; found
  // 2026-11-05 while rendering the share card). Until the visitor actually
  // moves the pointer, no raycast happens at all.
  const ndc = useRef({ x: 0, y: 0, moved: false })
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      ndc.current.x = (e.clientX / window.innerWidth) * 2 - 1
      ndc.current.y = -(e.clientY / window.innerHeight) * 2 + 1
      ndc.current.moved = true
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [])
  // Smoothed scroll progress — gives the mask its own inertia so it GLIDES
  // instead of tracking scroll 1:1 (that 1:1 tracking is what read as "rigid").
  const smoothProg = useRef(0)
  const groupRef = useRef<THREE.Group>(null)
  const rot = useRef({ x: 0, y: 0 })
  // Intro reveal (Melvin, 2026-08-01: "coming from far, from the deep/black, it
  // zooms into view"). Ramps 0→1 over INTRO_SECS on first load; drives a big
  // negative-z start that flies the mask forward to z=0 (perspective makes it
  // rush toward you) plus a fade-up, so the mask emerges out of the black.
  const introT = useRef(0)
  // Melvin (2026-08-01): "he should start from a different point every time, but
  // always end up in the same place." A random x/y birth offset chosen ONCE per
  // page load; it decays to 0 as the intro completes, so the mask flies in from a
  // fresh spot each visit and always settles into the identical home pose.
  const introOffset = useRef({ x: (Math.random() * 2 - 1) * 1.3, y: (Math.random() * 2 - 1) * 0.7 })
  // Blink state: `clock` accumulates time, `next` is when the next blink starts,
  // `start` is when the current blink began (-1 = not blinking). See useFrame.
  const blink = useRef({ clock: 0, next: 3.0, start: -1 })
  // Reused each frame by samplePath so scroll choreography allocates nothing.
  const poseScratch = useRef<Pose>({ x: 0, y: 0, s: 1, rz: 0, ry: 0 })
  // Scroll activity memory: last scrollY, last mask pose (for its velocity),
  // the smoothed glow 0..1, and the fractional birth accumulator for free glyphs.
  const scrollMem = useRef({ inited: false, y: 0, px: 0, py: 0, glow: 0, spawn: 0 })
  const free = useRef<FreeGlyph[]>([])

  // Drag anywhere to spin the mask 360° (it stays on the left; we rotate the
  // group, not the camera). Plain mouse-move still disturbs the particles.
  useEffect(() => {
    let active = false, lx = 0, ly = 0
    const down = (e: PointerEvent) => { active = true; lx = e.clientX; ly = e.clientY }
    const move = (e: PointerEvent) => {
      if (!active) return
      rot.current.y += (e.clientX - lx) * 0.006
      rot.current.x += (e.clientY - ly) * 0.006
      rot.current.x = Math.max(-1.1, Math.min(1.1, rot.current.x)) // limit pitch
      lx = e.clientX; ly = e.clientY
    }
    const up = () => { active = false }
    window.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    return () => {
      window.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
  }, [])

  const flockT = useRef(0)
  useFrame((_, delta) => {
    if (!sim) return
    const { gpu, posVar, velVar, material, glyphMat, rayMesh, freeGeo, freeMat, spawnPts, pupilMat } = sim

    // SCROLL CHOREOGRAPHY: the mask travels a path, scales, and rolls as you
    // scroll the hero. Drives off heroScroll.progress (the read-only contract, so
    // it can't desync the sim). Drag rotation (pitch/yaw) still composes on top.
    // The raycast mesh gets the SAME transform so cursor interaction stays aligned
    // wherever the mask has flown to.
    //
    // Track the scroll input near-directly (Melvin, 2026-08-01: "responsive, 1:1 —
    // you move it directly", not floaty). The constant is high, so smoothProg stays
    // almost glued to heroScroll.progress — only enough smoothing to absorb per-frame
    // jitter (Lenis already smooths the underlying scroll). The "settle" on each beat
    // now comes purely from the smoothstep easing BETWEEN keyframes in samplePath, not
    // from input lag. Lower this toward ~6 for a floatier feel; raise for even tighter.
    smoothProg.current += (heroScroll.progress - smoothProg.current) * (1 - Math.exp(-delta * 26.0))
    // DESKTOP BREAK: the big mask only ever exists at the top of the page now
    // (it breaks into the trio on the first scroll), so its pose is held at home.
    const pose = samplePath(desktopBreak.enabled ? Math.min(smoothProg.current, 0.012) : smoothProg.current, poseScratch.current)

    // INTRO REVEAL: ramp introT 0→1, ease-out so it decelerates as it arrives.
    // zIn starts deep in the black (INTRO_Z_DEEP) and flies to 0; fade 0→1. After
    // it completes, zIn=0 and fade=1, so this leaves the resting pose untouched.
    // GATED on heroIntro.ready — the Loader flips it once the neurons are gone, so
    // the mask stays invisible+deep until then and only THEN begins its entrance.
    // Since 2026-10-29 ALSO gated on the hero name: when NameAssembly is on the
    // page it sets `nameExpected`, and the mask waits for `nameDone` (the name
    // has fully solidified) before flying in. Melvin: "the mask should come in
    // from far, after the name has solidified." Off the Home page nothing sets
    // nameExpected, so the mask behaves as before.
    if (heroIntro.ready && (heroIntro.nameDone || !heroIntro.nameExpected) && introT.current < 1) {
      introT.current = Math.min(1, introT.current + delta / INTRO_SECS)
    }
    const te = introT.current
    const eIntro = 1 - Math.pow(1 - te, 3) // easeOutCubic
    const zIn = INTRO_Z_DEEP * (1 - eIntro)
    // Random birth offset that decays to 0 → starts somewhere new, ends at home.
    const offX = introOffset.current.x * (1 - eIntro)
    const offY = introOffset.current.y * (1 - eIntro)
    // LEAVE FADE (Melvin, 2026-08-10): this mask draws on a fixed,
    // scroll-independent canvas, so left alone it freezes at its final pose
    // once the hero track ends and sits pinned over Contact forever. It has to
    // fade itself out. "The big mask should not come down into the contact
    // page and needs to stay only in the future page."
    //
    // The window matters more than the fade itself, and the first attempt got
    // it exactly backwards: fading over the last 500px BEFORE the track's
    // bottom reached the viewport top meant the mask was still at FULL opacity
    // once Contact already covered ~38% of the screen, and still half-visible
    // at ~60% — i.e. sitting right on top of the contact form, which is what
    // Melvin kept screenshotting. Verified by tracing the arithmetic rather
    // than by eye (see CONTEXT.md).
    //
    // Correct window: fade across the FIRST slice of the handoff instead, so
    // the mask is gone before Contact meaningfully arrives. `contactHandoff.t`
    // is the shared boundary scalar (1 = Future owns the screen, 0 = Contact
    // does — see contactVisibility.ts), so `1 - t` is how much of the screen
    // Contact has taken. At LEAVE_FADE_END = 0.8 the mask is fully gone once
    // Contact covers 20%, and it is continuous in scroll position, so it
    // reverses cleanly on the way back up with no pop in either direction.
    // On pages with no hero track `t` stays 1, so this resolves to 1 and
    // leaves every other page untouched.
    // Wide screens with the scene on: Contact now arrives sideways through one
    // extra screen (heroScroll.exit), and the three masks must last through
    // most of it (stage 5's finale happens there), so they fade late.
    const ex = heroScroll.exit
    const exitFade = 1 - Math.max(0, Math.min(1, (ex - 0.62) / 0.33))
    // (While the finale plays the masks stay: it fades them itself, with the burst.)
    const leaveFade = desktopBreak.enabled && exitScreens() > 0
      ? heroFinale.playing ? 1 : exitFade * exitFade * (3 - 2 * exitFade)
      : Math.max(0, Math.min(1, (contactHandoff.t - LEAVE_FADE_END) / (1 - LEAVE_FADE_END)))
    const fade = eIntro * leaveFade
    stepDesktopBreak(Math.min(delta, 0.1), heroScroll.progress, te >= 1)
    const brk = desktopBreak.amt
    material.uniforms.uBreak.value = brk
    glyphMat.uniforms.uBreak.value = brk
    // Stage 3: the two clocks behind `amt`, the chosen shatter and a running time.
    flockT.current += Math.min(delta, 0.1)
    for (const u of [material.uniforms, glyphMat.uniforms]) {
      u.uShatter.value = desktopBreak.shatter
      u.uTravel.value = desktopBreak.travel
      u.uFlockT.value = flockT.current
    }
    material.uniforms.uCharge.value = desktopBreak.charge
    trioShared.flockT = flockT.current
    // From the first moment of the break the trio draws the first 3N particles and
    // the hero draws only the rest (the extra flock); once formed it draws none.
    sim.geometry.setDrawRange(brk > 0.0001 ? trioShared.n3 : 0, brk > 0.999 ? 0 : Infinity)
    material.uniforms.uFade.value = fade
    glyphMat.uniforms.uFade.value = fade
    pupilMat.uniforms.uFade.value = fade * (1 - Math.min(1, brk / 0.08))
    pupilMat.uniforms.uScale.value = pose.s

    // BLINK: advance the clock; when it's time, run a close→open over BLINK_DUR
    // (uEyeOpen 1→0→1 via a sine so it's smooth), then schedule the next at a random
    // interval. Only blink once the mask has arrived (fade≈1), so it doesn't blink
    // while still flying in from the deep.
    const bk = blink.current
    bk.clock += delta
    let eyeOpen = 1
    if (fade > 0.9) {
      if (bk.start < 0 && bk.clock >= bk.next) bk.start = bk.clock
      if (bk.start >= 0) {
        const bt = (bk.clock - bk.start) / BLINK_DUR
        if (bt >= 1) {
          bk.start = -1
          bk.next = bk.clock + BLINK_MIN + Math.random() * (BLINK_MAX - BLINK_MIN)
        } else {
          eyeOpen = 1 - Math.sin(bt * Math.PI) // 1 → 0 (shut at mid) → 1
        }
      }
    }
    material.uniforms.uEyeOpen.value = eyeOpen
    pupilMat.uniforms.uEyeOpen.value = eyeOpen

    if (groupRef.current) {
      groupRef.current.position.set(pose.x + offX, pose.y + offY, zIn)
      groupRef.current.scale.setScalar(pose.s)
      groupRef.current.rotation.set(rot.current.x, rot.current.y + pose.ry, pose.rz)
    }
    rayMesh.position.set(pose.x + offX, pose.y + offY, zIn)
    rayMesh.scale.setScalar(pose.s)
    rayMesh.rotation.set(rot.current.x, rot.current.y + pose.ry, pose.rz)
    rayMesh.updateMatrixWorld()
    // VELVET: tell the light sheet where the face is, so its particles bend round it.
    if (velvet) {
      labA.set(0, 0, 0)
      rayMesh.localToWorld(labA).project(camera)
      labB.set(0, 0.58, 0)
      rayMesh.localToWorld(labB).project(camera)
      maskScreen.x = labA.x * 0.5 + 0.5
      maskScreen.y = labA.y * 0.5 + 0.5
      maskScreen.r = Math.hypot((labB.x - labA.x) * 0.5 * (viewport.width / viewport.height), (labB.y - labA.y) * 0.5)
      maskScreen.a = fade * (1 - Math.min(1, brk / 0.25))
      maskScreen.t = performance.now()
    }

    // SCROLL ACTIVITY → glow (Melvin, 2026-11-01: eyes and glyphs "glow and
    // de-glow as I scroll"). Page scroll speed plus the mask's own speed along
    // its path, normalised to 0..1; rises fast, decays slowly once you stop.
    const pm = scrollMem.current
    const sy = window.scrollY
    const dtSafe = Math.max(delta, 1e-3)
    let vmx = 0
    let vmy = 0
    let act = 0
    if (pm.inited) {
      vmx = (pose.x - pm.px) / dtSafe
      vmy = (pose.y - pm.py) / dtSafe
      act = Math.min(1, Math.abs(sy - pm.y) / dtSafe / 1400 + Math.hypot(vmx, vmy) / 1.4)
    }
    pm.inited = true
    pm.y = sy
    pm.px = pose.x
    pm.py = pose.y
    pm.glow += (act - pm.glow) * (1 - Math.exp(-delta * (act > pm.glow ? 14 : 1.6)))
    const glow = pm.glow
    material.uniforms.uGlow.value = glow
    glyphMat.uniforms.uGlow.value = glow
    glyphMat.uniforms.uBurst.value = glow
    freeMat.uniforms.uGlow.value = glow
    freeMat.uniforms.uFade.value = fade
    pupilMat.uniforms.uGlow.value = glow
    // More of the pool lights while scrolling ("more should float around").
    // Shared by both layers so the dot→glyph conversion stays in lockstep.
    const onFrac = GLYPH_ON_FRAC * (1 + glow * 0.9)
    material.uniforms.uOnFrac.value = onFrac
    glyphMat.uniforms.uOnFrac.value = onFrac

    // FREE GLYPHS (see the block up top): births, forces, ageing, attributes.
    const fg = free.current
    if (fade > 0.5 && brk < 0.01) {
      pm.spawn = Math.min(2, pm.spawn + (FREE_IDLE_RATE + FREE_SCROLL_RATE * glow) * delta)
      while (pm.spawn >= 1 && fg.length < FREE_MAX) {
        pm.spawn -= 1
        const k = (Math.random() * SPAWN_N) | 0
        vA.set(spawnPts[k * 3], spawnPts[k * 3 + 1], spawnPts[k * 3 + 2])
        rayMesh.localToWorld(vA)
        vB.set(0, 0, 1).applyQuaternion(rayMesh.quaternion) // face-forward, in world
        // Inherit the mask's velocity (capped) so a scroll flings letters off.
        let ivx = vmx * 0.8
        let ivy = vmy * 0.8
        const sp = Math.hypot(ivx, ivy)
        if (sp > 0.6) { ivx *= 0.6 / sp; ivy *= 0.6 / sp }
        const telugu = Math.random() < 0.5
        fg.push({
          x: vA.x, y: vA.y, z: vA.z,
          vx: ivx + vB.x * 0.1 + (Math.random() - 0.5) * 0.05,
          vy: ivy + vB.y * 0.1 + (Math.random() - 0.5) * 0.05 + 0.02,
          vz: vB.z * 0.12,
          age: 0,
          life: FREE_LIFE_MIN + Math.random() * (FREE_LIFE_MAX - FREE_LIFE_MIN),
          seed: Math.random() * 1000,
          glyph: telugu ? TEL_START + ((Math.random() * TELUGU.length) | 0) : BIN_START + ((Math.random() * 2) | 0),
          size: 0.8 + Math.random() * 0.5,
        })
      }
    } else {
      pm.spawn = 0
    }
    {
      const tNow = glyphMat.uniforms.uTime.value as number
      const aspect = viewport.width / viewport.height
      const damp = Math.exp(-delta * FREE_DAMP)
      const cam = camera as THREE.PerspectiveCamera
      const halfH = Math.tan((cam.fov * Math.PI) / 360)
      for (let i = fg.length - 1; i >= 0; i--) {
        const f = fg[i]
        f.age += delta
        if (f.age >= f.life) { fg[i] = fg[fg.length - 1]; fg.pop(); continue }
        // Slow buoyant wander, like the face glyphs' rise.
        f.vx += Math.sin(tNow * 0.7 + f.seed) * 0.03 * delta
        f.vy += (0.012 + Math.cos(tNow * 0.55 + f.seed * 1.3) * 0.02) * delta
        f.vz += Math.sin(tNow * 0.4 + f.seed * 0.7) * 0.015 * delta
        // The mask's volume (an ellipsoid round the face crop, in mask-local
        // space): a glyph inside it is pushed out along the surface normal, so
        // when the mask moves into a floating letter the letter gives way.
        vA.set(f.x, f.y, f.z)
        rayMesh.worldToLocal(vA)
        const ex = vA.x / 0.38
        const ey = (vA.y + 0.14) / 0.58
        const ez = (vA.z - 0.08) / 0.3
        const en = Math.sqrt(ex * ex + ey * ey + ez * ez)
        if (en < 1 && en > 1e-4) {
          vB.set(ex / 0.38, ey / 0.58, ez / 0.3).normalize().applyQuaternion(rayMesh.quaternion)
          const push = (1 - en) * 1.6 * delta
          f.vx += vB.x * push
          f.vy += vB.y * push
          f.vz += vB.z * push
        }
        // The snakes: same closest-point-on-segment test the sim shader does,
        // in aspect-corrected screen space; the push is mapped back to world
        // units at this glyph's depth.
        vA.set(f.x, f.y, f.z).project(camera)
        if (Math.abs(vA.x) > 1.2 || Math.abs(vA.y) > 1.2) { fg[i] = fg[fg.length - 1]; fg.pop(); continue }
        const px = vA.x * aspect
        const py = vA.y
        const wpn = halfH * (cam.position.z - f.z)
        for (let q = 0; q < snakeField.count; q++) {
          const w = snakeField.w[q]
          if (w <= 0) continue
          const o = q * 4
          const ax = snakeField.seg[o] * aspect
          const ay = snakeField.seg[o + 1]
          const abx = snakeField.seg[o + 2] * aspect - ax
          const aby = snakeField.seg[o + 3] - ay
          const ab2 = abx * abx + aby * aby
          let h = ab2 > 1e-9 ? ((px - ax) * abx + (py - ay) * aby) / ab2 : 0
          h = h < 0 ? 0 : h > 1 ? 1 : h
          const dx = px - (ax + abx * h)
          const dy = py - (ay + aby * h)
          const dd = Math.hypot(dx, dy)
          if (dd < FREE_SNAKE_R && dd > 1e-6) {
            const ff = 1 - dd / FREE_SNAKE_R
            const kk = (ff * ff * w * 2.2 * delta * wpn) / dd
            f.vx += (dx / aspect) * kk
            f.vy += dy * kk
          }
        }
        f.vx *= damp
        f.vy *= damp
        f.vz *= damp
        f.x += f.vx * delta
        f.y += f.vy * delta
        f.z = Math.min(0.9, f.z + f.vz * delta) // never pass the camera
      }
      const posArr = freeGeo.attributes.position.array as Float32Array
      const alphaArr = freeGeo.attributes.aAlpha.array as Float32Array
      const glyphArr = freeGeo.attributes.aGlyph.array as Float32Array
      const sizeArr = freeGeo.attributes.aSize.array as Float32Array
      for (let i = 0; i < fg.length; i++) {
        const f = fg[i]
        posArr[i * 3] = f.x
        posArr[i * 3 + 1] = f.y
        posArr[i * 3 + 2] = f.z
        const ai = Math.min(1, f.age / 0.9)
        const ao = Math.min(1, (f.life - f.age) / 2.2)
        alphaArr[i] = ai * ai * (3 - 2 * ai) * ao * ao * (3 - 2 * ao) * 0.8
        glyphArr[i] = f.glyph
        sizeArr[i] = f.size
      }
      freeGeo.attributes.position.needsUpdate = true
      freeGeo.attributes.aAlpha.needsUpdate = true
      freeGeo.attributes.aGlyph.needsUpdate = true
      freeGeo.attributes.aSize.needsUpdate = true
      freeGeo.setDrawRange(0, fg.length)
    }

    // cursor → 3D point on the (possibly rotated) mask → sim-local space
    let hit: THREE.Intersection[] = []
    if (ndc.current.moved && brk < 0.05) {
      ndcVec.set(ndc.current.x, ndc.current.y)
      raycaster.current.setFromCamera(ndcVec, camera)
      hit = raycaster.current.intersectObject(rayMesh)
    }
    if (hit.length > 0) {
      velVar.material.uniforms.uMouse.value.copy(rayMesh.worldToLocal(hit[0].point.clone()))
      mouseSpeed.current = 1
    }
    mouseSpeed.current *= 0.9
    velVar.material.uniforms.uMouseSpeed.value = mouseSpeed.current
    velVar.material.uniforms.uTime.value += delta

    // Snakes → sim. The matrix is rebuilt from rayMesh (already posed for
    // this frame, above) so the comparison follows the mask along its path.
    const u = velVar.material.uniforms
    ;(u.uMVP.value as THREE.Matrix4)
      .multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      .multiply(rayMesh.matrixWorld)
    u.uAspect.value = viewport.width / viewport.height
    ;(u.uSnakes.value as Float32Array).set(snakeField.seg)
    ;(u.uSnakeW.value as Float32Array).set(snakeField.w)
    // No fact-word physics on the trio (it shares this sim): the snakes only part the
    // hero mask, so they are off for the whole break.
    u.uSnakeN.value = brk > 0.0001 ? 0 : snakeField.count

    gpu.compute()
    const posTex = gpu.getCurrentRenderTarget(posVar).texture
    material.uniforms.uPositionTexture.value = posTex
    material.uniforms.uVelocityTexture.value = gpu.getCurrentRenderTarget(velVar).texture
    glyphMat.uniforms.uPositionTexture.value = posTex
    glyphMat.uniforms.uTime.value += delta
    // Keep the base dot layer's clock identical so the dot→glyph conversion stays
    // frame-exact (both recompute the same life curve from this shared time).
    material.uniforms.uTime.value = glyphMat.uniforms.uTime.value

    // Hand the trio the shared sim state (same textures, clock, glow, fade).
    const ts = trioShared
    ts.posTex = posTex
    ts.velTex = material.uniforms.uVelocityTexture.value
    ts.time = glyphMat.uniforms.uTime.value
    ts.glow = glow
    ts.fade = eIntro * leaveFade
  })

  if (!sim) return null
  return (
    <>
      <group ref={groupRef} position={[OFFSET.x, OFFSET.y, OFFSET.z]}>
        <points geometry={sim.geometry} material={sim.material} frustumCulled={false} />
        <points geometry={sim.glyphGeo} material={sim.glyphMat} frustumCulled={false} />
        <points geometry={sim.pupilGeo} material={sim.pupilMat} frustumCulled={false} />
      </group>
      {/* Free glyphs live in WORLD space, outside the mask's group, so the
          mask can fly on without them (see FREE GLYPHS). */}
      <points geometry={sim.freeGeo} material={sim.freeMat} frustumCulled={false} />
      <DesktopTrio sim={sim} />
    </>
  )
}

