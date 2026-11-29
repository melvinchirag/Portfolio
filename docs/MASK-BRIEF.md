# Mask brief: Stages 3, 4 and 5 (desktop, 768px and wider)

Written 2026-11-29 from a read of the code on branch phone-redesign, including the files the lead has open and unsaved changes to (heroScroll.ts, contactVisibility.ts, paneStage.ts, Home.tsx). Paths are under `site/src/`. Line numbers are as of this read.

Two decisions override docs/HOME-SCENE-PLAN.md: (1) everything runs sideways, so the finale sweeps right into Contact and does not rain down; (2) desktop only, and PhoneSwarm.tsx is not touched.

## 0. Read first: three things in the current tree that change the plan

1. **The exit screen now exists.** On wide screens the track is one screen longer (Home.tsx:46 `(BEAT_COUNT + exit) * 100vh`). `heroScroll.exit` runs 0 to 1 through it (heroScroll.ts:294). paneStage then holds Story until `e = DESK_HOLD`, slides the pane out to the left and slides Contact in from the right (paneStage.ts:361-384). **The finale belongs in this screen.** It must replace the pane's slide-out (`paneOut`, 366/383) with the bite.
2. **The trio will vanish during the Story hold.** `contactHandoff.t` is now `bottom/vh - exitScreens()` (contactVisibility.ts:120-122), which works out to `t = 1 - exit` on desktop. MaskField's `leaveFade = (t - 0.8)/0.2` (MaskField.tsx:1246) therefore drops to 0 by `exit = 0.2`, and `trioShared.fade` (1499) takes the trio down with it before the finale can start. Gate it off whenever the new scene is on (see 2.1).
3. **The break is an event on its own clock, not a scrub** (desktopBreak.ts:1-14). Scroll is only a latch (`progress > 0.003`), plus a wheel/key/touch "kick" at `scrollY < 6` (39-64). Every flight position is a pure function of one uniform, `uBreak`, and the particle index. Stage 3 needs a timed shatter and a scrubbed wave, so it needs two clocks. Do not repurpose `amt`.

## 1. How it works today

### 1.1 Big mask and its break (components/scene/MaskField.tsx, hooks/desktopBreak.ts)
- One GPGPU sample: `SIZE = 384` (52), so 147,456 particles. Homes are sampled from cyborg.glb inside a face crop (85-89: |x| ≤ 0.32, y from -0.64 to the dome 0.36 - 2.2x²). x is mirrored with a random sign (868). Homes are mask-local. **The mesh has no mouth and no jaw**: the lips were removed (136-138), the chin is cut at y = -0.64 and the nose tip ends near y = -0.11.
- Sim (883-909): `pos += vel`, and the velocity springs to home (0.02, damping 0.72) with cursor and snake pushes. It runs every frame (1483). **The break never touches the sim.** All flight is displacement in the render vertex shader.
- `PEEL_GLSL.flockWorld(p0, k, m, t, out s)` (378-413), with `t = uBreak`:
  - explode `ex = easeOut(t/0.16)` (385-388);
  - drain toward `uHeroC` (389);
  - per-particle departure `d0 = 0.05 + 0.33*h5`, path parameter `s = smoothstep(d0, d0+0.55, t)` (387, 390);
  - a quadratic bezier from `uHeroC` to `uQ[m]` with a braid sinusoid, a thin-thick-thin ribbon (`env = sin(pi s)`), a z twist and a shared flow field (391-411).
  - `uBreak = 0` is an exact no-op (452).
- renderVertex (415-490): stream `m = k mod 3` for hero dots, `uMaskIdx` for trio dots (454).
  - Trio dots arrive by `a = smoothstep(0.65, 1, s)` into their own home, through `uInvModel` and a spiral (457-463).
  - Hero dots: `vPeel = smoothstep(0.7, 0.95, s)` fades the extra flock (466, 536).
  - Fake brightness in flight comes from `vSpeed += uFlight*sin(pi s) + ...` (468). **Brightness is velocity**: `a = clamp(vSpeed*100, 0.06, 0.85)` (515).
- Frame loop: `stepDesktopBreak(dt, progress, te >= 1)` (1248), then `uBreak` is written to the hero dots and glyphs (1250-1251).
  - Hero draw range: `[n3, end)` while breaking, nothing once `amt > 0.999` (1254).
  - Hero pupils fade out by `brk = 0.08` (1257).
  - The pose is pinned at `progress <= 0.012` (1202).
  - Raycast is off at `brk >= 0.05` (1457), free glyphs stop being born at `brk >= 0.01` (1338), snakes are off at `brk > 0` (1481), and `maskScreen.a` fades over `brk 0..0.25` (1300).
- Eyes: eye/nose/pupil weights are baked per dot (875-877). Colour is `base*(1 + vPupil*(1.6+2.4 uGlow) + vEye*uGlow*1.2)` (522). There are two pupil sprites at `(±0.16, -0.14, 0.17)` (1075-1096), and pupilFragment colour is `*(1.8 + 2.4 uGlow)` (742-756). `uHeroC = OFFSET + (0,-0.14,0)` (61) is the eye line, so it is the point between the eyes.
- Glyph atlas: 2 binary + 16 Telugu characters (550-554), and `cols = ceil(sqrt(n))` (594-619). glyphVertex picks characters as `start + floor(r*cnt)`, with counts hard-coded at 2 and 16 (678-682). **Appending characters to the end of `GLYPH_CHARS` is safe.**
- Trap: the hero group carries the drag-spin `rot` (1162-1181, 1285), but `flockWorld` assumes the hero is unrotated at `OFFSET` (456, 465).

### 1.2 The trio and its dance (components/scene/DesktopTrio.tsx)
- Three groups clone the hero's materials (`cloneUniforms` 85-92). **Color and Matrix4 are copied. Everything else, including Vector3/4, arrays and textures, stays shared by reference.** So a new **scalar** uniform must be written per mask every frame, while a new **Vector4** uniform is shared for free.
- Mask i draws particles `[i*N, (i+1)*N)`. `N = round(SIZE² * sBase²) & ~7` with `sBase = 0.26*2*halfH` (201-203), which is about 19,504 at 1440x900, so 3N is about 58.5k. Glyph draw range is `N/8` (352).
- Motion is a free-running clock, not scroll:
  - `S.dance` (209), Lissajous plus gather/corners targets `tg[]` (214-234);
  - first-frame snap (236-240);
  - pointer kick (249-257), keep-out 0.5 (259-269), spring K 46 / C 8.5 (271-274), edge bounce (276-278);
  - **`trioQ[i]` = the flock's destination** (280).
- Facing (282-291): yaw/pitch toward the pointer plus a velocity lean. Pose and `uInvModel` are written at 302-307 (the group's parent is the scene root, so `.matrix` is the world matrix).
- Per-mask uniforms are written at 324-349. `f = ts.fade*depthDim` and `glow = min(1, ts.glow + shim*0.6)`. `uBreak` is copied from `B.amt` (331). The trio **glyph** material's `uBreak` is never written, so it stays 0: trio face glyphs never fly, they only fade in with `formed`.
- `visible = B.amt > 0.0001 && ts.fade > 0.002` and `formed = smooth(0.88, 1, amt)` (211-212). Blink is gated on `formed > 0.95` (294).
- CPU glyph pool `POOL = 1200` (46):
  - burst while `broken && amt < 0.2` (360-371);
  - trails and haze once formed (374-393);
  - cull beyond 1.4x the half-screen (417).

### 1.3 Contact masks and the hand-over (ContactMaskSwarm.tsx, hooks/contactVisibility.ts, paneStage.ts)
- 17 slots, not 12 (176-198), each `{fx, fy, scale}` of `#contact`'s live `getBoundingClientRect()` (717-719, 787-791). They follow any transform on `#contact`, so **they already ride the lead's sideways slide**.
- One sim: `SIZE = 84`, 7056 particles shared by all 17 faces (one position texture). Faces differ only by group transform and cloned material. Dots use `uParticleSize 0.65`. The intro is a z fly-in from -4, staggered 0.08 s (229-231, 772-776). Fade is `eIntro * swarmExit.fade` (783-785).
- Mounted by `useSwarmMounted` (contactVisibility.ts:97-155): a latch on `t <= 0.35` (which is now `exit >= 0.65`) while `frame === 3`, with a 1.2 s time fade on the way out. Mounting loads the glb and builds a sim, which is a hitch.
- Mount gates in GlobalScene.tsx:234-236: `isHome && !isPhone` mounts MaskParticles (with DesktopTrio inside, at MaskField:1513) and the swarm, and phones get PhoneSwarm. PhoneSwarm imports only heroScroll, velvetLab, contactVisibility and heroIntro.

### 1.4 The light band (velvetLab.ts, RibbonBackdrop.tsx)
- `CREST_GLSL` (velvetLab.ts:243-249): `crest(x,t) = uCrest.x + uCrest.y*(x-0.9) + uCrest.z*(0.13 sin(1.3x+0.21t) + 0.06 sin(2.9x-0.17t+1.7) + 0.022 sin(6.1x+0.4t))`.
  - x is in aspect units (0..w/h).
  - The result is a fraction of the screen height measured **from the bottom**.
  - Time is `SHEET.uSheet.value.z`, advanced at `dt*lab.speed` (2.38) and frozen under reduced motion (RibbonBackdrop.tsx:166).
- It is compiled only into the mask **fragment** shader today (MaskField:511). `SHEET.*` are shared Vector4s.
- If `?velvet=0` the ribbon is not mounted (GlobalScene:211) and `uSheet.xy` stays (1,1). So do not take the aspect ratio from `uSheet`.

### 1.5 The glass pane (hooks/heroPane.ts, components/paneStage.ts, LiquidGlassField.tsx)
- `paneScene(pos, ...)` (heroPane.ts:249-466) is a pure function of `pos = progress*3`. Stop k rests while `|pos-k| <= 0.27`, and `g` runs 0..1 through each gap.
  - Gap 0: wipe, gather, drop (`DROP` 112px), pour `g 0.52-0.84`, surface to 0.975 (125-139, 349-427).
  - Gaps 1 and 2: sink 0.04-0.38, reshape 0.38-0.62 with the pane empty, surface 0.62-0.96 (429-465).
  - Swallow directions: right, right, then left (157-162).
- paneStage `tick` (323-482) writes width/height/radius/transform onto `[data-hero-pane]` (380-384) and fills `heroPane` (roll, liquid, calm, front, wave). It runs from both rAF and r3f `addEffect`, de-duplicated by the frame stamp (488-500), so the glass reads this frame's values.
- The glass reads DOM rects of `.sync-glass-rect, .text-box` (LiquidGlassField:554). There are **at most 10 panes** (582) and nothing more than 50px off screen is drawn. Per-pane arrays are `u_fluid, u_glow, u_clear, u_roll` (77-91, 409-415, 612-634). `struct Pane {centre, size, clear, roll}` is filled at 143. The final composite is at 316-319. Dye is divided by `1 + luma*3.2` (298), so a bright mask behind the pane is strongly muted.
- `heroPane` has **no pane rect**: the masks cannot read where the pane is without a layout read.

## 2. The shared scene clock (build this first)

### 2.1 `hooks/heroScene.ts`: one mutable object, same pattern as heroScroll
```ts
export const heroScene = {
  on: false,       // wide screen && heroPane.el && !reducedMotion && desktopBreak.enabled
  pos: 0,          // heroScroll.progress * 3 (0..3)
  exit: 0,         // heroScroll.exit (0..1)
  stop: 0, gap: -1, g: 0,   // same formulas as paneScene: HOLD 0.27, GAP 0.46
  shatter: 0,      // TIMED 0..1 over ~1.0 s; latched on pos > 0.27, back to 0 over 0.8 s when pos < 0.2
  wave: 0,         // SCRUBBED: gap 0's g mapped 0.10 -> 0.95 to 0..1 (0 at Name, 1 at Projects)
  form: 0,         // smooth(0.88, 1, waveEff/0.93): replaces DesktopTrio's `formed`
  flare: 0,        // TIMED, Vision arrival only (see 4.4)
  lit: 0,          // pane light, follows flare, fades with gap 2's g
  F: 0, finOn: false,  // TIMED finale seconds, started at exit > 0.27 (see 5.1)
  land: 0,         // 0..1 finale landing into Contact
  recover: 1,      // 0..1 calm return after scrolling back out of Contact
  override: null as null | Partial<Record<'shatter'|'wave'|'flare'|'F', number>>, // preview only
}
export function stepHeroScene(now: number) { /* dedupe on `now` like paneStage.step */ }
```
- **Who writes it.** `stepHeroScene(now)` is called at the top of `paneStage.step` and also from an `addEffect` registered by MaskParticles. `addEffect` runs before every `useFrame`, so the masks and the glass both read this frame's values. dt is computed from `now` and clamped to 0.1 s.
- **Who reads it.** MaskField (uniforms, draw ranges, fades), DesktopTrio (formations, flare, mouth), paneStage (lit, collapse, contact gate) and ContactMaskSwarm (landing fade).
- **Effective wave.** The shatter is a minimum time, so use `waveEff = min(wave, shatter)` everywhere the flock reads the wave.
- **Jumps (menu, page dots, End).**
  - If `pos >= 0.73`, set `shatter = 1` at once (no shatter replay on arrival).
  - Fire the Vision flare only when a rest is reached through a gap, not when crossing it in one frame.
  - A jump into `exit > 0.9` from below 0.27 sets `F = F_END` and `land = 1`.
- **Restore mid-scroll.** On the first armed frame, if `pos > 0.27` set `shatter = 1`. This is the same idea as `inited` in desktopBreak.ts:74-82. The intro gate stays `te >= 1`.
- **When `on` is false** (phone, `?pane=old`, reduced motion, other pages), the old `desktopBreak` path runs unchanged. That is the zero-risk fallback. With `on`, do not call `installBreakKick`: the Name now rests until `pos = 0.27`.
- **Also in MaskField when `on`.** `leaveFade = 1`, and the trio's fade comes from `recover` and `1 - land`. This fixes trap 0.2.
- Preview only: put it on `window.__heroScene`, as heroPane.ts:93 does.

### 2.2 Uniform plumbing: shared vectors, not scalars
Add the following to the hero dot material (MaskField 941-979) **and** the glyph material:
- `uScene: {value: new Vector4(shatter, waveEff, aspect, style)}`
- `uFin: {value: new Vector4(burst, land, 0, 0)}`
- `uSheet: SHEET.uSheet` and `uCrest: SHEET.uCrest` on the glyph material (it lacks them today, and a missing `uCrest` means `crest() = 0`, which puts the band at the bottom of the screen)

Because they are Vector4s, all six trio clones share them automatically. Only true per-mask values become scalars, written per mask in DesktopTrio's 327-349 block: `uFlare`, `uMouth`, `uDim`. Write `aspect = size.width/size.height` yourself every frame.

## 3. Stage 3: shatter, wave, three masks

**3.1 Swap the clock, keep the look.** Split `flockWorld` into `shatter(p0,k,t)` and `wavePath(pe,k,m,w,out s)`.
- Inside, replace `t` with `uScene.x` for the explode and drain, and with `uScene.y` for `d0`/`s` and the ribbon phases (`t*5`, `t*9`, `t*4`, `t*6` become `w*...`). The stagger therefore survives.
- The branch condition becomes `if (uScene.x > 0.0 || uScene.y > 0.0)`.
- Key every old `brk` gate in MaskField 1254-1300, 1338, 1457 and 1481 to `shatter > 0 || wave > 0`. The hero draws nothing once `waveEff > 0.95` (every `s` is 1 by w = 0.93).
- DesktopTrio: `visible = (shatter > 0 || wave > 0) && fade > 0.002`, `formed = heroScene.form`, glyph burst while `0 < shatter < 0.3`.
- Fix the rotation trap here. Pass `uHeroModel` and `uHeroInv` (hero group `matrixWorld` and its inverse) and use `p0 = uHeroModel*pos` and `pos = uHeroInv*w` in place of `±uHeroOff`. Or ease `rot` to 0 once the shatter starts.
- Look: scrubbing 0.27 to 0.73 shows today's flight, scrubbed and reversible.

**3.2 Formation A as the destination.** In DesktopTrio, when `heroScene.on`, replace `tg[]` (214-234) with `formation(...)` from 4.1, using formation A only and no revolve yet.
- Write `M.x/y/z` straight from the target and set `M.vx = (x - prevX)/dt`, so trails, lean and `uExtraSpeed` still work.
- Skip keep-out, bounce and the spring.
- `trioQ` is then stable, so the arrival block (457-463) lands with no jump.

**3.3 Wave along the light band.** Add `uniform vec4 uSheet;` and `${CREST_GLSL}` into PEEL_GLSL. Both renderVertex and glyphVertex include it. Declaring the same uniforms in the fragment shader is legal.
```glsl
float crestY(float wx, float wz) {            // world y of the band's core at world x, depth z
  float hH = 0.46631 * (1.5 - wz);            // tan(25 deg) * distance to the camera
  float xa = (wx / (hH * uScene.z) * 0.5 + 0.5) * uScene.z;   // aspect units
  return (crest(xa, uSheet.z) * 2.0 - 1.0) * hH;
}
vec3 wavePath(vec3 pe, float k, int m, float w, out float s) {
  float d0 = 0.05 + 0.33 * fh(k, 5.0);
  s = smoothstep(d0, d0 + 0.55, w);
  vec3 H = uHeroC, Q = uQ[m];
  float fm = float(m), env = sin(3.14159 * s);
  float x = mix(H.x, Q.x, s) + 0.22 * env;                     // sweeps right, overshoots, settles
  float z = mix(H.z, Q.z, s) + 0.08 * env * sin(6.2832 * s + fm * 2.1);
  float y = crestY(x, z) + (fm - 1.0) * 0.05                   // three streams: above, on, below the core
          + 0.06 * env * sin(6.2832 * 1.5 * s + fm * 2.1 + uSheet.z * 0.3);   // the sine
  y = mix(H.y, y, smoothstep(0.0, 0.25, s));                   // rise from the face onto the band
  vec3 B = vec3(x, y, z);
  /* keep today's ribbon width, twist and flow field (404-410) with t -> w */
  B = mix(B, Q, smoothstep(0.75, 1.0, s));                     // into the live mask centre
  return mix(pe, B, smoothstep(0.0, 0.3, s));
}
```
- With `?velvet=0` there is no ribbon. The crest still uses the default `SHEET.uCrest` (0.64/0.12/1), so the path stays sane, but its time does not advance.
- A destination left of the Name mask (x < -0.62) breaks the rightward rule. Either design formation A to the right of it, or curl that stream under the pane.

**3.4 Three shatter styles** behind `?shatter=ring|peel|shards` (preview), passed as `uScene.w` (0/1/2). Each returns `p0 + offset` and a `hot` term that is added to `vSpeed` (needed because a still frame has no speed):
```glsl
vec2 r2 = p0.xy - uHeroC.xy; float r = length(r2); vec2 rd = r2 / (r + 1e-4);
// RING: a shockwave leaves the point between the eyes and frees what it passes
float rf = t * 0.95, u = clamp((rf - r) / 0.18, 0., 1.);
o = vec3(rd + vec2(0.35, 0.), 0.25 + 0.5 * (h3 - 0.5)) * (0.06 + 0.32 * h4 * h4) * (1. - pow(1. - u, 3.));
o.z += 0.05 * exp(-pow((r - rf) / 0.025, 2.));  hot = exp(-pow((r - rf) / 0.03, 2.));
// PEEL: ~12 ribbons curl off from the rim inward
vec2 q = r2 / vec2(0.32, 0.5); float edge = clamp(length(q), 0., 1.);
float band = floor(atan(q.y, q.x) * 1.9 + 6.), u = clamp((t - (1. - edge) * 0.55) / 0.35, 0., 1.);
vec2 n2 = normalize(q + 1e-4);
o = vec3(n2 * 0.22 * u, 0.18 * sin(3.14159 * u)) + vec3(-n2.y, n2.x, 0.) * (fh(band, 7.) - 0.5) * 0.15 * u * u;
// SHARDS: polar cells crack (lit), hang, then fall away one by one, biased right
float ring = floor(r * 7.), id = ring * 31. + floor((atan(r2.y, r2.x) + 3.1416) / 6.2832 * (4. + ring * 3.));
float hold = 0.18 + 0.45 * fh(id, 9.), u = max(0., t - hold), fr = fract(r * 7.);
o = normalize(vec3(rd + vec2(0.6, 0.), 0.4 + fh(id, 8.))) * (0.6 * u * u + 0.05 * u);
hot = step(t, hold) * (1. - smoothstep(0., 0.08, min(fr, 1. - fr)));
```
- Neighbours must never all move at once. Ring and peel stagger by r and edge. Shards stagger per shard by `hold`, with the cracks lit before anything moves.
- Every style ends as a loose cloud that the wave's `mix(pe, B, ...)` drains.
- Melvin picks one, and the other two are deleted.

**3.5 Order and checks.** Build 3.1, then 3.2, then 3.3, then 3.4. Each one can be filmed on its own (see 6). Then confirm: scroll back to Name re-forms the big mask; a reload at Projects shows formed masks with no replay; a dot-jump Name to Vision shows no shatter.

## 4. Stage 4: choreography

**4.1 Formations (CPU, DesktopTrio).** `formation(stop, i, th, ctx) -> {x, y, z, s, dim, yaw}`, in world units at the mask's own depth: `hH(z) = tan(fov/2)*(1.5 - z)`, `hW = hH*aspect`.
- **Revolve.** `th += 0.12*dt` (time, slow). Ring angle is `th + i*2pi/3`, with x/z on an ellipse, y = `ry*sin(angle)*sin(tilt 0.35)` and `z = rz*sin(angle)`. Yaw stays 0 ± 0.08 (faces to the viewer), and pitch/roll are near 0. Pointer look-at is off in the scene.
- **A, Projects.** A triangle round the pane: ring centre = pane centre, `rx = paneHalfW + maskHalfW + 0.05`, `ry` likewise.
- **B, Vision.** Mask 0 is behind the pane (4.4). Masks 1 and 2 sit at `x = ±(paneHalfW + maskHalfW + 0.06)` with `dim 0.35`.
- **C, Story.** A column at one side: `x = side*(hW - maskHalfW - 0.08)`, `y = (i-1)*0.42*hH`, revolving round a vertical axis (x ± 0.06, z ± 0.15). Put it on the **left**, so the cascade runs right to left like swallow 2.
- **Fit rule.** At rest no mask's screen rect may overlap the pane rect + 24px, except mask 0 at Vision. If the Projects rail is too wide for the ring, flatten the triangle into the margins (two masks left, one right). The test asserts this rule.
- The pane rect comes from a new mirror. In `paneStage.tick` after 384, write `heroPane.rect = {cx: W/2 + sc.pane.x - paneOut, cy: H/2 + sc.pane.y, w, h, shown}` in CSS px. World coordinates: `x = (cx/size.width - 0.5)*2*hW(z)`, `y = -(cy/size.height - 0.5)*2*hH(z)`.
- Mask size is unchanged, `sBase` (201). Do not scale masks up without raising `uParticleSize` (the dots are fixed px).

**4.2 Moves (scrubbed by `g`), all in the same target function.**
```ts
// gap 1, braid (A -> B): staggered, weaving over/under and in front of/behind the pane
u = clamp01((g - 0.08*i)/0.84); e = smootherstep(u)
P = lerp(A_i, B_i, e); P.y += 0.18*hH*sin(PI*e)*(i===1 ? -1 : 1); P.z += 0.35*sin(PI*e)*(i%2 ? -1 : 1)
// gap 2, cascade (B -> C): one after another, down the right side, along the floor, up the left
u = clamp01((g - 0.16*i)/0.6): 3 legs (drop to y = -0.85hH, cross, rise to C_i), smootherstep per leg
```
- Rests use the formation directly, so a page held mid-gap is exactly reversible.
- Keep the pointer kick out of the scene, or give it a tiny spring back. The kick, keep-out and bounce all fight formations.

**4.3 Per-mask look.** In 324-349:
- `f *= dim`;
- `glow = ts.glow` (no `min(1, ...)` cap when flaring);
- a new scalar `uFlare` on the dot and pupil materials (written per mask, and set to 0 on the hero).

Shader:
```glsl
// renderFragment, after 522
col *= 1.0 + vPupil * 5.0 * uFlare + vEye * 2.5 * uFlare;  a = max(a, vEye * uFlare * 0.9);
// pupilFragment 753-754
a *= 1.0 + 0.8 * uFlare;  gl_FragColor = vec4(uColor * (1.8 + 2.4 * uGlow + 6.0 * uFlare), a);
```
Bloom is global and threshold-driven (GlobalScene.tsx:29-40, threshold 0.19). Overdrive the colour in the shader, and never raise the Bloom intensity.

**4.4 Vision: mask behind the pane, flare, lit pane.**
- **Placing mask 0.** Put it at the pane centre at `z = -0.2`. Choose scale so the face height is about 0.8 of the pane height: `s = 0.8*(rect.h/size.height)*2*hH(z)/1.0`. Then move the group up by `0.14*s` so the eye line, not the crop centre, sits at the pane centre (homes are centred near y = -0.14). There is no depth test, so the glass is "in front" only because it refracts the captured scene (LiquidGlassField:675-683).
- **Flare clock.** It runs once on arrival through gap 1: 0 to 1 in 0.35 s, hold 0.4 s, settle to 0.3 over 1.2 s. `lit` follows the flare to about 0.8 and holds 0.45 at rest. It fades over the first 20% of gap 2's g ("flare fades").
- **Glass.**
  - Add `uniform float u_lit[10]`. Initialise it at 415 and push `isHero ? heroPane.lit : 0` at 616, beside `roll`.
  - Add `float lit` to `Pane` (98) and to the constructor at 143.
  - Add pure light after 316, so it sits after the dye at 298 and does not get eaten:
    ```glsl
    if (pane.lit > 0.0) col += vec3(0.95, 0.45, 0.14) * pane.lit * 0.35 * smoothstep(0.0, 18.0 * px, -d);
    ```
  - `lit = 0` runs nothing, so every rest, every other page and the phone keep exactly today's expressions.
  - Strengthen the text edge in CSS (`[data-lit]` on the pane, a stronger text-shadow). The shader must not touch text.

**4.5 Preview-only scrub slider** (`?scene=lab`). A fixed range input that writes `heroScene.override` and scrolls the page to the matching pos. The same hook freezes timed clocks for screenshots.

## 5. Stage 5: finale (in the exit screen)

**5.1 Clock.**
- `finOn` latches when `exit > DESK_HOLD` and the trio is formed.
- `F` advances at 1x real time. Once `exit >= 0.95` (Contact scrolled home), it advances at 2.5x. So the wait is bounded and nothing traps the scroll.
- **Contact waits for the burst.** paneStage's Contact slide (372-373) uses `out' = min(out, heroScene.gate)`, where `gate = smoothstep(F_BURST, F_END, F)`. Without this a normal scroll brings Contact in during the inhale.
- Scrolling back to `exit < 0.2` after the finale snaps `F = 0` and sets `recover` 0 to 1 over 0.6 s: the trio fades in at formation C and the pane re-pours from a bead at mask 0's mouth (the reverse of 5.3). The eating is not replayed.

| F (s) | Beat | Who does it |
|---|---|---|
| 0.0-1.2 | Inhale: the Story text turns into glyphs that stream into mask 0 | new inhale pool (5.2), CSS fade per line |
| 1.2-2.0 | Bite: lunge (z +0.3), jaw drops, the pane collapses into the mouth, bite burst, a few glyphs linger | `uMouth` (5.3), paneStage collapse |
| 2.0-2.8 | Three heads side by side at y 0, `x = (i-1)*0.36*hW`, faces to the viewer | DesktopTrio targets |
| 2.8-3.3 | All six eyes flare | `uFlare` 0 to 1 on all three |
| 3.3-4.0+ | Burst fills the screen and sweeps right, landing as the Contact masks | hero material, `uFin` (5.4) |

**5.2 Inhale.**
- Append Latin letters and punctuation to `GLYPH_CHARS` (MaskField 552, atlas about 9x9 cells). Existing ranges are unchanged.
- At `finOn`, run one DOM pass over the Story layer: walk its text nodes and take `Range.getClientRects()` per word, giving one glyph per character with a real letter and its px position. That is a few hundred rects, once.
- Use a new `Points` pool (cap 1500) with a clone of `freeMat` (freeVertex/glyphFragment). Do not use the trio's 1200 pool, which is shared with trails/haze and culled at 1.4x.
- Path: a bezier with a lift into mask 0's mouth point. That point is the group matrix times `(0, -0.37, 0.15)`.
- Stagger by line (top first) and then by x. The letter re-rolls to Telugu/binary halfway.
- The DOM line fades with a 0.15 s overlap as its glyphs leave (a per-line `--d` delay). No frame may show readable text twice.

**5.3 Mouth and pane collapse.**
- Add a new scalar `uMouth` per trio dot material. Carve in renderVertex on the **local** `pos`, after 445 and before the flight branch:
  ```glsl
  if (uMouth > 0.0) {
    const float MY = -0.37;                                  // between the nose tip (-0.11) and the chin (-0.64)
    float mid = 1.0 - smoothstep(0.10, 0.16, abs(pos.x));     // only the middle of the face opens
    float below = smoothstep(MY + 0.02, MY - 0.02, pos.y);
    pos.y -= below * mid * uMouth * 0.14;                     // the jaw drops
    float hh = 0.06 * uMouth;
    vec2 q = vec2(pos.x / 0.12, (pos.y - (MY - hh)) / max(hh, 1e-3));
    if (dot(q, q) < 1.0) { pos.xy = vec2(0.0, MY - hh) + normalize(q + 1e-4) * vec2(0.12, hh); vSpeed += 0.006; } // lips: a bright rim
  }
  ```
  The jaw region is pushed, not deleted, so the face keeps its density.
- Pane collapse goes in paneStage. While `fin.collapse > 0`, override `sc.pane` with the pour in reverse (heroPane.ts:415-418): w and h go to `DROP`, r to `min(w,h)/2`, and x and y to the mouth's screen point. At the end, park it (visibility hidden **and** more than 80px off screen; the glass cannot see visibility).
  - Never take it below `DROP`, because a zero-size pane breaks the SDF.
  - Set `paneOut = 0` while the finale owns the pane.
  - Set `roll` to 0 or `calm = null`, so the glass rolls the bead.

**5.4 Burst and landing (the hand-over).** At `F_BURST`, the trio groups hide and the **hero material draws all 147,456 particles** (range `[0, end)`). They start on the trio faces.
```glsl
uniform mat4 uTrioM[3];   // DesktopTrio's group matrices, written every frame (shared array)
uniform vec4 uSlot[17];   // landing: world xyz of each Contact face, w = its scale (0 = off screen)
// burst = uFin.x (0..1 over ~0.7 s), land = uFin.y (0..1)
int m = int(mod(k, 3.0));
vec3 p0 = (uTrioM[m] * vec4(pos, 1.0)).xyz;                       // every particle starts on a trio face
vec3 dir = normalize(vec3(0.55 + 0.9 * h1, (h2 - 0.5) * 1.4, (h3 - 0.5) * 0.7));   // mostly +x
vec3 pb = p0 + dir * (0.3 + 1.2 * h4) * (1.0 - pow(1.0 - clamp(uFin.x / 0.35, 0., 1.), 3.));
vec4 S = uSlot[int(mod(floor(k / 3.0), 17.0))];
vec3 home = S.xyz + pos * S.w;                                     // the same face crop, small
float sl = smoothstep(d0, d0 + 0.5, uFin.y);
vec3 w = mix(pb, home, sl); w.x += 0.25 * sin(3.14159 * sl);       // sweeps right, then settles in
// alpha: extras (k >= 3N) fade in with the burst; slots with w == 0 fade out; brighten with sin(pi*sl)
pos = (uHeroInv * vec4(w, 1.0)).xyz;
```
- **uSlot targets.** Compute them each frame from `#contact`'s final rect: the live rect minus the slide transform, then plus that transform. The faces then ride Contact's slide.
- Lerp `uParticleSize` from 1.7 to about 0.65 over the landing so the faces match ContactMaskSwarm.
- **Hand-over.** Mount ContactMaskSwarm at the Story rest (fade 0), not at `t <= 0.35`, so its glb load and sim build happen early. While `heroScene.on`, its fade is `smoothstep(0.75, 1, land) * swarmExit.fade` and `zIn = 0`, with the faces' yaw/pitch snapped to 0 at landing. The hero range goes to 0 once `land = 1`. The faces match statistically (same crop, constants kept in sync), and a 0.3 s cross-fade hides the particle mismatch.

**5.5 Build order.** 5.1 (clock, gate, fade fix), then three heads + flare (reuses Stage 4), then burst + landing (the riskiest hand-over, so it is proven early), then inhale, then mouth + collapse, then the return path.

## 6. Risks and traps

- **Performance.**
  - At rest: 3N dots (about 58.5k) + 3N/8 glyphs + pool.
  - During the wave: 147k (hero extras + trio).
  - During the burst: 147k + the swarm's 17 x 7056 = 120k while fading.
  - Every particle is drawn twice while any glass rect is on screen (LiquidGlassField:675-683).
  - Keep the swarm at draw count 0 until the last 25% of the landing. Do not raise SIZE (sampling cost, 49-52) or POOL.
- **Uniforms.** New scalars are cloned per trio mask and stay frozen unless written per mask, including `uAspect` if made a scalar. A new uniform missing from the glyph material reads 0. Vertex uniform budget is fine (3 mat4 + 17 vec4 + 3 vec3 + about 20 more).
- **Stagger.** No phase may move neighbours together, or the "square/block" returns (DesktopTrio 4-11, MaskField 359-377).
- **Dim flight.** Brightness is velocity. Every new phase (wave hold, burst, landing, mouth rim) needs its own `vSpeed` term, or it sits at the 0.06 floor.
- **Shared flock.** `flockWorld` is shared by hero dots, hero glyphs and trio dots. Keep the world-frame contract `p0 = hero local -> world` and the trio's `uInvModel` (460).
- **Glass.** Panes are capped at 10, ordered by DOM. The glass cannot see opacity or visibility (park more than 80px off screen). No white, no haze, no edge lines (plan 8-10). The lit term must be pure added light (LiquidGlassField 241-244 history).
- **Bloom.** Keep TunedBloom (GlobalScene 18-28, the ref crash). Never add a second composer or per-object bloom.
- **Frame order.** Anything the glass reads (`heroPane.lit`, `rect`, collapse) is written inside `paneStage.tick`. `heroScene` steps from `addEffect`, never from a separate late loop (paneStage 22-29).
- **React.** `heroScene` is a mutable object. The only state flip stays the swarm's mount boolean, with its identity bail-out (contactVisibility 145).
- **Contact anchors.** Always use `#contact`'s real rect (ContactMaskSwarm header, round 4). Keep the exit-fade latch (round 9).
- **Reduced motion.** `heroScene.on = false` keeps today's whole mask, no trio, pane cross-fades and the Contact cut (paneStage 365, 372-374).
- **Phone.** Phones mount only PhoneSwarm, which reads `heroScroll` and `contactHandoff` and nothing changed here. Do not change what `progress`, `frame` or `contactHandoff.t` mean on phones (`exitScreens()` is 0 there).
- **Pointer.** Use window listeners only. The R3F pointer once punched a permanent hole in the face (MaskField 1118-1125).
- **Assets.** Keep `/draco/` and `/models/` self-hosted (774-779).
- **Old path.** Keep `?pane=old` working on the old desktopBreak path. It is the fallback and the A/B.

## 7. Test recipe

**Harness.** `tools/phone-check/lib.mjs` `phone({W:1440, H:900, DPR:1, cpu:1})` against a preview build at `http://127.0.0.1:4188/`. Copy the helpers from `.phone-out/bench/s2h.mjs`:
- `__hold(true)`: a synthetic touchstart, so useFrameSettle does not glide away;
- `__to(v)`;
- `__raf`;
- screenshots into `sheet.html`/`sheet.png`.

Run one browser at a time.

**`__to` must change for the exit screen.** Stops: `scrollTo(0, top + (v/3)*(offsetHeight - 2*innerHeight))`. Exit: `top + (offsetHeight - 2*innerHeight) + e*innerHeight`. The old formula now lands everything about a third too far.

**Timed clocks.** Freeze them with `__heroScene.override = {shatter: 1}` (or `F: 2.4`) before each shot. Otherwise the shots are not deterministic. Read numbers from `window.__heroScene` and `__heroPane` and log them beside each shot, as s2h does.

**Per beat:**
1. **Stage 3.** Film v = 0.27 to 0.75 in steps of 0.03 for each `?shatter=` style, with the shatter frozen at 0.15, 0.5 and 1, then unfrozen.
   - Forward and backward at the same v must give the same `__heroScene` numbers and the same picture.
   - Reload at v = 1: `shatter = 1` on the first frame.
   - Jump v 0 to 2: no shatter in frame.
   - Log `hero draw range + 3N` per frame: it must stay at 147,456 until the arrival, so nothing thins out.
2. **Stage 4.** At v = 1, 2 and 3 (plus 3 s of real time for the revolve), project each mask's face box and assert it does not intersect `heroPane.rect` + 24px, except mask 0 at v = 2. Assert yaw is within ±0.1. Film gaps 1 and 2 at steps of 0.05. At v = 2, shots at flare 0, 0.5, 1 and settled, plus a crop of the pane text to judge legibility.
3. **Stage 5.** In the exit screen, freeze `F` at 0.6, 1.6, 2.4, 3.0, 3.6 and `F_END`.
   - Then let it run with a real slow scroll and a fast `End` key.
   - After landing: the swarm fade is 1, the hero/trio draw ranges are 0, and a form field takes focus and typing on the first try.
   - Scroll back to e = 0.1: within 0.8 s the trio is at formation C and the pane holds the Story text; no eating is replayed.
   - Menu "Work" and the page dots work from every beat.
4. **Regressions.**
   - Phone: `node tools/phone-check/settle.mjs` and `audit.mjs` at 390x664, compared with today's shots.
   - Reduced motion: `Emulation.setEmulatedMedia {features: [{name: 'prefers-reduced-motion', value: 'reduce'}]}`.
   - `?pane=old` and `?velvet=0` must still work.
   - `p.problems` must be empty (no shader compile warnings).
5. **Frame rate.** Headless Chrome does not measure the laptop, so do not trust its fps. Check the 60 fps target in a real Chrome window on the laptop (Performance panel, or paste the `fps()` snippet from lib.mjs:50 into the console). Check each stage at the wave, the Vision flare and the burst.
