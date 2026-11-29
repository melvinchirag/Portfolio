# Stage 2 build design: one pane, liquid contents (final, 2026-11-28)

Status: DESIGN ONLY. Nothing in `site/` has been changed. This is the single build
design for Stage 2 of `docs/HOME-SCENE-PLAN.md`, merged from three independent designs
and checked against the code on branch `phone-redesign` at commit be261e1.

Scope: desktop only (width 768px and up). Phones keep today's code path and behaviour.
Not in this stage: the shatter, the mask choreography, the finale.

The build is split in two ordered parts. Part B starts only when Part A's checklist is green.

| Part | What it delivers | Touches the glass shader |
|---|---|---|
| A. Structure | One pinned pane, three stacked contents, the scroll map, plain size change, plain fade between contents, dots, access, reduced motion, phone untouched | No |
| B. Liquid | Fluidity control and calm zone in the shader, swallow and surface tied to a liquid front, blob reshape, droplet pour-in, the final Name exit | Yes, shape section only |

Where this design comes from:
- Base: design 1 (one reshaping DOM element, a pure function of scroll position, a small
  shader addition). It has the fewest moving parts and leaves the glass colour maths alone.
- From design 3: today's pan kept whole as the phone path and as a preview-only
  `?pane=old` switch, a separate driver module, grid-stacked contents, pre-loading the
  card pictures, a roll whose phase follows the scroll.
- From design 2: one geometry drives the glass, the text mask and the line softening
  (cut down here from a four-edged rectangle to one straight front), the finding about the
  rail arrows, and an outline that goes liquid as the front passes it.
- Dropped: the Name paragraph box turning into the droplet (design 3), a droplet that
  condenses out of nothing and a glass loop that calls the DOM writer (design 2), a
  scrub override in product code and fading whole blocks by their centre (design 1).

---

## 1. Decisions in one table

Each row settles a point where the three designs disagreed, or a claim that had to be
checked. "Checked" means measured on the running preview or read in the code today.

| # | Point | Decision | Why |
|---|---|---|---|
| 1 | Line endings | All files are LF. New files are LF. | Byte count: 0 CR bytes in HeroBeats.tsx, index.css, LiquidGlassField.tsx, heroScroll.ts, useLenis.ts, Home.tsx, boxStyle.ts. The "CRLF" reading came from a Git Bash grep that matched every line. |
| 2 | What the rail arrows are positioned against | The `.frame-item` wrapper round the rail, not the pane. Never set `transform: none` on that wrapper. | Checked: `arrow.offsetParent` is `DIV.frame-item` at all four sizes. Its `translateY(0px)` makes it the containing block. The code comment that says "the glass box" is stale. |
| 3 | Pane layout | One pane element sized by inline width and height. The three contents are grid-stacked inside it, centred, each keeping its own width and padding. | Pure CSS centring, no per-frame variables, safe if a content is ever a different size from the pane. |
| 4 | How Name leaves | It rises off the top of the screen, as a page scrolled past. Its small glass box rides with it. | It physically leaves, so its glass slot frees, the fact snakes stop wiping there and the liquid name pauses, with no hand-over between two glass elements. The "its glass gathers into the drop" idea is richer but has three more ways to pop. |
| 5 | Droplet | The pane element itself, 56px round, falls in from above the screen and pours out. | Enters from off screen, so nothing appears from nowhere and no extra shader term is needed. |
| 6 | How text is swallowed | One straight liquid front crosses the pane. The same two numbers drive the glass (still ahead of the front, liquid behind it), a soft CSS mask on the content (text exists only ahead of the front) and a per-line softening. | Checked: headings and paragraphs are full-width blocks (980, 600, 520px). A front cannot swallow a full-width block "as it is reached" by fading whole blocks; the mask can. One front also means the calm area changes smoothly, never in steps. |
| 6b | "From the edges towards the middle" and "left to right" together | The edges come alive first: as fluidity rises, the outline and the padding ring roll while the text is still untouched. Then the front enters from the leading side and crosses. | A rectangle closing in from all four sides needs two masks combined and four moving edges. One front gives the same reading with one gradient and one shader input. |
| 7 | Mask shape | One linear gradient along the front direction, written inline by the loop. | No `mask-composite`, nothing for the CSS minifier to rewrite. |
| 8 | When line styles switch on | Per line, only while that line is being softened (`data-wet`). Nothing is switched on for a whole content at the edge of a rest zone. | At rest no line carries a filter, transform or opacity from this system, and no style flips while text is standing still. |
| 9 | New shader inputs | `u_roll[10]`, `u_calm`, `u_front`, `u_wave`. `u_fluid` is not reused. | `u_fluid = 0` also switches off the pointer droplet. Every new term sits behind `roll > 0`. |
| 10 | Corner pop while pouring | Blend the corner exponent by roundness, for the rolling pane only. | A general blend would change other panes and break the locked look. |
| 11 | Who writes what | Scroll writes `heroScroll` (unchanged). One desktop loop reads it and writes the DOM and `heroPane` in the same tick. The glass only reads. | The glass never calls into the DOM writer. Rect and fluid numbers are always from the same tick. |
| 12 | Test seams | No scrub override in the product code. Tests use real scroll with the settle held off. `window.__heroPane` is exposed off the public domain for reading. `?pane=old` (preview only) runs today's desktop. | Real scroll exercises the frame flips; `?pane=old` gives a same-build before and after. |
| 13 | Pane transform at rest | `translate3d(0px,0px,0)`, as today's panes carry. | Text is rasterised the same way as today. |
| 14 | Reshape and text | Never at the same time. Sink, then reshape while empty, then surface. | A shrinking pane would clip the last readable lines. |
| 15 | Name paragraph glass | Stays exactly as today. | "Text at rest looks identical to today." |
| 16 | Track length | Unchanged: 400vh, `BEAT_COUNT` 4. Story rests from 2.73 to 3.00. | Lengthening moves Contact and every dot target. The finale is a later stage. |
| 17 | Reduced motion | Fade out, cut the empty glass, fade in. No liquid, no mask, no blur. | A simultaneous cross-fade would show two texts and need two pane sizes at once. The glass cannot fade (the shader ignores opacity). |
| 18 | Focus scrolling the frames sideways (existing bug) | Fixed on desktop by `inert` on hidden contents and `overflow: clip` on the frame root and the pane. | Checked today: focusing a hidden link scrolls the root to 2642px. |

---

## 2. What was checked before writing

- Working tree clean at be261e1; the preview at 127.0.0.1:4188 serves `index-D1NPYcnd.js`.
- A rest baseline of every heading, paragraph, card, arrow and link (position, size, font,
  colour, opacity, filter) at 1440x900, 1280x720, 1024x768 and 1920x1080 is already saved:
  `.phone-out/bench/s2-rest/today.json`, taken from that bundle. The tool is
  `.phone-out/bench/s2-rest.mjs` (capture and compare; it reads both today's DOM and the
  new one). It must not be re-captured under the name `today` after any rebuild.
- Rest boxes at 1440x900: Projects 1060 x 581.28 at (190, 159.36); Vision 680 x 522.88 at
  (380, 188.56); Story 600 x 426.28 at (420, 236.86); Name paragraph box 660 x 173 at (591, 547).
- At 1024 wide today, a neighbouring sliding pane sits within 50px of the screen edge and
  takes a second glass slot at stops 0 and 2. One pinned pane ends that. The compare tool
  prints this as an expected note.
- `inert` is already used in `Nav.tsx`, so the React attribute works in this build.
- `PhoneSwarm` re-queries `[data-pan="k"]` when its cached element is disconnected, so
  swapping trees on a width change is safe for phones.
- `FactSnakes` wipes behind any on-screen `[data-quiet]` rect, whatever its opacity.
- No CSS selector depends on `[data-pan]` or on the frame wrappers; the Halo lettering is
  keyed on tags and class names only.
- The shader line numbers quoted below match the current 600-line file.

---

## 3. Shared pieces (both parts)

### 3.1 Files

| File | Part A | Part B |
|---|---|---|
| `site/src/hooks/heroPane.ts` (new) | shared object, constants, pure timeline `paneScene()` | gap 0 timeline swapped to the droplet; roll, front and wave values |
| `site/src/components/paneStage.ts` (new, no React) | `runPaneStage(root)`: the desktop loop | mask, per-line softening, radius, writes roll/front/wave |
| `site/src/components/HeroBeats.tsx` | bodies split out, desktop tree, `runPan` kept, `inert`, stale comments fixed | none |
| `site/src/index.css` | `.hero-pane`, `.pane-layer`; stale `.slide-glass` comment fixed | `data-wet` rules |
| `site/src/components/scene/LiquidGlassField.tsx` | not touched | 4 uniforms, 1 struct field, 1 extra SDF argument, 2 helpers, 2 guarded blocks, uniform fill |
| `.phone-out/bench/s2-*.mjs` | tests | tests |

Not touched in either part: `Home.tsx`, `heroScroll.ts`, `useLenis.ts`, `GlobalScene.tsx`,
`MaskField`, `DesktopTrio`, `PhoneSwarm`, `FactSnakes`, `contactVisibility`, `Nav`, `slime.ts`,
`FerroName`, `NameAssembly`, the Loader.

### 3.2 The desktop DOM

```
<HeroClockRail/>                                   unchanged
div[ref=rootRef]  "absolute inset-0 z-10" + (old ? "overflow-hidden" : "overflow-clip")
  div key="identity"   today's cell classes; aria-hidden and pointer-events-none as today;
                       inert only when !old && frame !== 0
    IdentityFrame index=0                          unchanged ([data-pan="0"], .text-box.hero-box inside)
  old tree (phones, or ?pane=old):  cells 1..3 exactly as today, [data-pan="1..3"]
  desktop tree:
    div key="pane"  "pointer-events-none absolute inset-0 flex items-center justify-center px-6"
      div[data-hero-pane][data-quiet]  "slide-glass text-box hero-pane pointer-events-auto"
        div.pane-layer[data-layer="1"]  PANE_PAD + "w-[min(94vw,1060px)]"   <ProjectsBody/>
        div.pane-layer[data-layer="2"]  PANE_PAD + "w-[min(90vw,680px)]"    <VisionBody/>
        div.pane-layer[data-layer="3"]  PANE_PAD + "w-[min(88vw,600px)]"    <StoryBody/>
<FrameDots/>                                       unchanged
```

Rules:
- `old = phone || PANE_OLD`, with `phone = useIsPhone()` and
  `PANE_OLD = isPreview && new URLSearchParams(location.search).get('pane') === 'old'`.
- `PANE_PAD = 'px-6 py-4 sm:px-8 sm:py-9 md:px-10'`; `GLASS_BOX = 'slide-glass text-box ' + PANE_PAD`
  (write it so the phone class string is the same as today).
- Only the pane carries `text-box` and `data-quiet`: one glass rect, one snake wipe. Layers
  never carry `text-box`, `sync-glass-rect`, `data-quiet` or `data-pan`.
- Each layer gets `aria-hidden` and `inert` when `frame !== k` (`frame` from `useHeroFrame()`).
  DOM order is Projects, Vision, Story, so screen-reader order matches the dots.
- The identity cell is the first child with the same key in both trees, so the liquid name
  never remounts when the window crosses 768px.
- Bodies: move today's children of `PresentFrame`, `FutureFrame`, `PastFrame` into
  `ProjectsBody`, `VisionBody`, `StoryBody` (fragments). The three old frames render their
  old root with the body inside, so the phone DOM is the same as today plus one inert
  attribute, `data-line`. Class names, `--k`, slime refs and `ProjectRail` do not change.
- `data-line` goes on (never one inside another):
  - Projects: the `h2`, the intro `p`, each `article[data-project-card]`, both rail arrows.
  - Vision: the `h2`, each of the 3 paragraphs, the "Areas" block (its `div.frame-item`), the link.
  - Story: the `h2`, each of the 3 paragraphs, the link.
- `.frame-item` stays on the same elements. On desktop nothing sets `--fin`, so they rest at
  opacity 1 and `translateY(0px)`, which is exactly today's rest style.

### 3.3 CSS for the pane (index.css, straight after the `.frame-item` rule)

```css
/* ONE PINNED PANE (Stage 2, desktop). The pane is the only glass hook; the loop in
   paneStage.ts writes its size, radius and position. Parked far above until it runs. */
.slide-glass.hero-pane {
  display: grid;
  grid-template: minmax(0, 1fr) / minmax(0, 1fr);
  place-items: center;
  flex: none;
  padding: 0;
  overflow: clip;
  transform: translate3d(0, -300vh, 0);
}
.pane-layer { grid-area: 1 / 1; position: relative; max-width: var(--cell-w, 100vw); visibility: hidden; }
.pane-layer[data-on] { visibility: visible; }
```

- `overflow: clip` (not hidden): the pane can never be scrolled by focus.
- `position: relative` on the layer: under reduced motion `.frame-item` has no transform,
  so the rail arrows fall back to the layer, a box the same size as today's pane. That is
  what happens today.
- No fill, border or backdrop-filter is added anywhere.

### 3.4 Sizes

- A `ResizeObserver` on each layer stores `S[k] = { w, h }` from `borderBoxSize` (fractions
  kept). Measure once synchronously at start too. Layers have their own widths, so the
  pane changing size never re-wraps text and never re-fires the observer. The rail's
  `equalizeRows` still runs on the layer's width and the observer picks up its new height.
- A `ResizeObserver` on the root writes `--cell-w = (root.clientWidth - 48)px` on the pane
  and stores `H = root.clientHeight`. This reproduces today's shrink between 768 and 800px.
- At rest the pane's inline `width` and `height` are `S[k].w` and `S[k].h` written without
  rounding, `border-radius` is cleared (CSS gives 46px) and `transform` is
  `translate3d(0px,0px,0)`. The pane then equals today's box.

### 3.5 The scroll map

`pos = heroScroll.progress * (BEAT_COUNT - 1)`. Stop `k` rests while `|pos - k| <= 0.27`
(Story: 2.73 to 3.00). Inside gap `k`, `g = (pos - k - 0.27) / 0.46`, from 0 to 1.
`heroScroll.frame` flips at `g = 0.5`. Everything below is a pure function of `pos`, so it
runs backwards when the page scrolls back, and a dot jump or a reload at any position is
correct by construction. Stopping in a gap is handled by today's `useFrameSettle`, which
lands 0.17 inside the next rest zone.

Helpers: `ss(a,b,x)` smoothstep, `sm(x)` smootherstep of x clamped to 0..1, `lerp`.

Gaps 1 and 2 (Projects to Vision, Vision to Story), same windows in both parts:

| g | pos in gap 1 (gap 2 is +1) | What happens |
|---|---|---|
| 0.00 to 0.04 | 1.270 to 1.288 | nothing yet (Part B: the edges start to roll) |
| 0.04 to 0.38 | 1.288 to 1.445 | old content leaves, `t = (g - 0.04) / 0.34` |
| 0.38 to 0.62 | 1.445 to 1.555 | pane empty and reshaping, `u = (g - 0.38) / 0.24`; `w = lerp(A.w, B.w, sm(u / 0.8))`, `h = lerp(A.h, B.h, sm((u - 0.2) / 0.8))` (width leads, height follows). Dot, `aria` and `inert` flip at 0.50, with nothing readable |
| 0.62 to 0.96 | 1.555 to 1.712 | new content arrives, `t = (g - 0.62) / 0.34` |
| 0.96 to 1.00 | 1.712 to 1.730 | at rest values |

At 900px of screen height that is 141px of scroll to leave, 99px to reshape, 141px to arrive.

At rest, in both parts: one layer has `data-on`, the pane has that layer's exact size, no
inline radius, no mask, no `data-wet`, `roll` 0.

### 3.6 `heroPane.ts`

```ts
export const heroPane = {
  el: null as HTMLElement | null,                 // the pane; null on phones, in ?pane=old and off Home
  roll: 0,                                        // fluidity 0..1 (0 = today's glass). Part B.
  calm: null as { x: number; y: number } | null,  // inset of the still rectangle from the pane's own rect, css px; null = none
  front: { cx: 1, cy: 0, at: 1e5, soft: 60 },     // unit direction pointing at the calm side (screen, y down), front position along it from the pane centre (css px), softness
  wave: { nx: 1, ny: 0, phase: 0 },               // direction the roll travels, and its phase
  pos: 0, phase: 'rest', layer: 0, mode: 'rest', t: 0, // mirrors for tests
}
```

- Only writer: `runPaneStage`. Its cleanup sets `el = null`, `roll = 0`, `calm = null`.
- Only reader: `LiquidGlassField` (Part B) and the test harness.
- If `isPreview` (from `boxStyle.ts`): `window.__heroPane = heroPane`.
- `paneScene(pos, reduced, S, H, out)` is pure, fills a reused `out` object and returns it:
  `name { lift 0..1, parked, fade }`, `pane { shown, w, h, r (null = CSS radius), y }`,
  `layer { k (0 = none), mode 'rest' | 'sink' | 'surface', t }`, `dir [nx, ny]`, `roll`, `g`, `phase`.
  It returns at most one layer, so two readable contents are impossible by construction.
- All numbers in sections 4 and 5 live here as named constants.

### 3.7 `runPaneStage(root)`

Setup: find `[data-pan="0"]`, `[data-hero-pane]`, the three layers and their `[data-line]`
lists; start the observers of 3.4; read `reduced` once; remove any `--fin` left on the Name
root; set `heroPane.el`; after idle (`requestIdleCallback`, else a 1.5 s timeout) set the
first four `img[loading="lazy"]` in the Projects layer to `eager`, so covers are loaded
before the content first surfaces.

Each animation frame:
1. `pos` from `heroScroll`; `sc = paneScene(...)`.
2. Name root: `transform = translate3d(0px, -(lift * (H + 80))px, 0)`; `visibility = hidden`
   when parked. Parked always means fully lifted, because the glass cannot see visibility.
3. Pane: `width`, `height`, `border-radius`, `transform = translate3d(0px, y px, 0)`,
   `visibility = hidden` when not shown. Not shown always means parked off screen by `y`,
   with its nearest edge at least 80px past the screen edge (the glass draws anything
   within 50px). Skip the frame while a size has not been measured yet.
4. Layers: `data-on` on the one shown layer, removed from the others; then that layer's
   paint (Part A: one inline opacity; Part B: mask and lines).
5. `heroPane` fields.

Every write goes through a small cache (write only if the string changed), so a page at
rest makes no DOM writes at all. No React state per frame.

Cleanup: cancel the frame, disconnect observers, clear what was written on the Name root
(`transform`, `visibility`, `opacity`), reset `heroPane`.

### 3.8 `HeroBeats`

- `runPan(root)` is today's effect body moved into a function, unchanged, returning its cleanup.
- `useEffect(() => { const root = rootRef.current; if (!root) return; return old ? runPan(root) : runPaneStage(root) }, [old])`.
  Crossing 768px re-runs it, so no element is left that nobody positions.
- Refresh the stale comments (file header, the note above `GLASS_BOX`, the pan comment, and
  the `.slide-glass` comment in index.css): the glass is the WebGL layer reading `.text-box`
  rects; the rule "no transform, filter, opacity or will-change on the cells, the sticky box
  or `#hero-track`" stays, because of the fixed clock rail and the preview box styles.

---

## 4. PART A: structure

Goal: the page works end to end with one pinned pane and plain motion. `LiquidGlassField.tsx`
is not opened. The glass follows the pane because it already reads the element's rect and radius.

### 4.1 Steps

1. Split the bodies and add `data-line` (3.2). Keep `runPan`. Add `PANE_OLD`. Build.
   Check: `node .phone-out/bench/s2-rest.mjs old "?pane=old"` then `--compare today old`
   must print SAME. This proves the kept path is today's page. Do not go on until it does.
2. Add `heroPane.ts` with the Part A timeline, `paneStage.ts`, the desktop tree, the CSS of 3.3.
3. Reduced-motion branch.
4. Tests of 4.4.

### 4.2 Part A timeline

Gap 0 (Name to Projects), plain stand-in. Part B replaces the pane's entrance.

| g | pos | What happens |
|---|---|---|
| 0.00 to 0.50 | 0.270 to 0.500 | Name rises off the top: `lift = e(g / 0.50)` with `e(t) = 0.14t + 0.86t^3` (starts at page-scroll speed, then pulls away). Parked at 0.50 |
| 0.50 to 0.96 | 0.500 to 0.712 | The pane, already at Projects size with its content showing, rises from below: `y = (1 - sm((g - 0.50) / 0.46)) * (H/2 + S1.h/2 + 80)` |
| below 0.50 | | pane parked below and hidden |

Gaps 1 and 2: the windows of 3.5. Old content leaves by one inline opacity on its layer,
`1 - ss(0, 1, t)`; new content arrives with `ss(0, 1, t)`. Radius stays 46px. `roll` stays 0.

### 4.3 Reduced motion (final in Part A, unchanged by Part B)

| g | Gap 0 | Gaps 1 and 2 |
|---|---|---|
| 0.10 to 0.45 | Name root opacity 1 to 0 (inline, on `[data-pan="0"]`) | old layer opacity 1 to 0 |
| 0.50 | cut: Name parked; pane shown at Projects size, centred | cut: pane takes the new size |
| 0.55 to 0.90 | Projects layer opacity 0 to 1 | new layer opacity 0 to 1 |

No size animation, no rise, no liquid. `useFrameSettle` already jumps instead of gliding.

### 4.4 Part A checklist

Scripts go in `.phone-out/bench/`, ports 9962 to 9969 (9961 is `s2-rest.mjs`). Desktop
1440x900 unless said. Before judging anything: `cd site && npm run build` exits 0 and the
`index-*.js` name in `site/dist/assets` has changed. Hold the settle off in scrub tests with
`window.dispatchEvent(Object.assign(new Event('touchstart'), { touches: [{ clientX: 0, clientY: 0 }] }))`
and release with `new Event('touchend')` (a bare `touchstart` makes `desktopBreak` throw).

| # | Check | How | Pass when |
|---|---|---|---|
| A1 | Old path is today | `s2-rest.mjs old "?pane=old"`, `--compare today old` | SAME |
| A2 | Rest identical | `s2-rest.mjs partA`, `--compare today partA` | SAME at all four sizes (the 1024 glass note is expected): every heading, paragraph, card, arrow and link has today's box, font, colour, opacity and filter; exactly one layer has `data-on`; one glass rect and one `data-quiet` rect on screen at each stop |
| A3 | Rest looks the same | Same build, screenshots of `/` and `/?pane=old` at stops 0 to 3, opened side by side | No visible difference in text or glass |
| A4 | Scrub both ways | `s2-scrub.mjs`: real scroll, settle held, pos 0.20 to 3.00 and back, in 0.004 steps inside the gaps and 0.02 in the rest zones; 3 frames per step; record pane box and radius, Name offset, layers on, layer opacity | Never more than one readable thing (a layer with `data-on` and opacity above 0.02, or the Name on screen and visible); no size or position change above 90px in one step; forward and backward values equal at the same pos |
| A5 | Wheel | re-run the wheel table of `s2-base.mjs` with the pane selector | scrollY 100, 200, 747, 947, 1647, 1847, 2547, 2947, then 2847 one notch back |
| A6 | Dots | click each dot | lands on 0, 900, 1800, 2700 (a 0.17 offset is the known harness artefact); `aria-current` moves; pane box right |
| A7 | Keyboard and screen reader | Tab through at each stop | focus never lands in an `inert` or hidden content; root and pane `scrollLeft` and `scrollTop` stay 0; `aria-hidden` and `inert` right per stop; DOM order Name, Projects, Vision, Story, dots |
| A8 | Rail and links | both arrows, ArrowRight and ArrowLeft on the rail; read every `href` | `scrollLeft` moves; arrows sit where `today.json` has them; hrefs unchanged; "Contact" still glides to `#contact` |
| A9 | Reduced motion | `Emulation.setEmulatedMedia` with `{ features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }`, set before the page loads; same scrub | pane only ever at a rest size or parked; A4's "one readable thing" holds; no inline transform on any line |
| A10 | Phone 390x664 | `node .phone-out/bench/s2-base.mjs s2-after`; `tools/phone-check` audit, settle, dance | boxes, offsets and scrollY equal the baseline table; four `[data-pan]`, no `[data-hero-pane]` |
| A11 | Contact hand-off | glass rect count at scrollY 2950, 3150, 3400, 3600; scroll into Contact | 2, 3, 8, 8; Contact masks appear; nav veil as today |
| A12 | Masks and snakes | screenshots at each stop and mid-gap | the big mask, the three masks and the fact snakes behave as today; snakes are wiped behind the pane and nowhere else |
| A13 | Width change | resize 1440 to 700 to 1440 at stop 2; go to /vision and back | right tree each time, pane at the right size, no leftover inline styles on the Name |
| A14 | Console | every script prints `p.problems` filtered by `/Clock|insights/` | empty |

Also point the older bench scripts that query `[data-pan="k"]` on desktop (`order.mjs`,
`rail.mjs`, `hold.mjs`, `s2-map.mjs`, `s2-wheel.mjs`) at `[data-hero-pane]` and
`[data-layer="k"]`, or run them with `?pane=old`.

---

## 5. PART B: liquid

Goal: the changes become liquid. At rest nothing differs from Part A, and nothing differs
from today.

### 5.1 The one idea

One straight front crosses the pane. It is described by a unit direction `c` that points
at the calm side, and a position `at` along `c` measured from the pane centre. With
`p = dot(point - paneCentre, c)`:

- the glass is still where `p >= at + SOFT`, fully liquid where `p <= at - SOFT`;
- the content's mask is clear (text hidden) where `p <= at + SOFT`, and fully opaque
  where `p >= at + SOFT + FEATHER`;
- a line's softness is the share of its box that the front has passed.

So readable text only exists where the glass is fully still, by construction, and a
measuring error in a line can only change how soft it looks, never whether it sits on
liquid. Outside the content block (the padding ring and the outline) the glass may roll
whenever `roll > 0`: that is "from the edges".

Numbers to start from: `SOFT = 60`, `FEATHER = 48`, line blur up to 5px, drop up to 12px,
fade down to 0.35 before the mask finishes it.

### 5.2 Steps

1. `LiquidGlassField.tsx`: uniforms, shape terms, the one added line after `shift` (5.5).
   Build. With `heroPane.roll` still 0 everywhere, re-run A2 and A3: must be unchanged.
2. `heroPane.ts`: roll, direction and phase per gap; reshape radius (5.3).
3. `paneStage.ts`: front, mask, lines (5.4); write `roll`, `calm`, `front`, `wave`.
4. Gap 0: Name exit timing, droplet, pour, Projects surfacing (5.3).
5. index.css: the `data-wet` rules (5.4).
6. Tests of 5.6.

### 5.3 Part B timeline

Gaps 1 and 2 (windows of 3.5), additions:

| Thing | Value |
|---|---|
| Direction the roll travels, `n` | swallow 1: (0.781, 0.625), left to right and down; swallow 2: (-0.781, 0.625), right to left and down |
| `roll` | `ss(0, 0.08, g) * (1 - ss(0.90, 1, g))` |
| Radius while reshaping | `46 + 50 * sin(pi * u)` px (96px at the middle), cleared outside the reshape |
| Old content, g 0.04 to 0.38 | mode `sink`, front travels along `n` |
| New content, g 0.62 to 0.96 | mode `surface`, front keeps travelling along `n`, uncovering as it goes |
| Phase of the roll | `(g * 11 + seconds * 0.6) mod 10*pi`: driven by scroll, so it runs backwards on the way back |

Gap 0, final:

| g | pos | What happens |
|---|---|---|
| 0.00 to 0.32 | 0.270 to 0.417 | Name rises off the top: `lift = e(g / 0.32)`, same curve as Part A. Parked (hidden) from 0.32. No fade: the text stays in its glass until both are gone |
| below 0.30 | | pane parked above the screen, hidden, 56 x 56 |
| 0.30 to 0.46 | 0.408 to 0.482 | droplet: 56px circle (radius 28px) falls to the centre, `y = -(1 - q^2) * (H/2 + 28 + 120)`, `q = (g - 0.30) / 0.16` |
| 0.46 to 0.70 | 0.482 to 0.592 | pour, `a = (g - 0.46) / 0.24`: `w = lerp(56, S1.w, sm(a / 0.85))`, `h = lerp(56, S1.h, sm((a - 0.15) / 0.85))`, `r = lerp(min(w, h) / 2, 46, ss(0.30, 0.95, a))` |
| 0.70 to 0.97 | 0.592 to 0.716 | Projects surfaces, mode `surface`, `n = (0.330, 0.944)` (top to bottom, slightly left to right) |
| `roll` | | `ss(0.30, 0.34, g) * (1 - ss(0.90, 1, g))` |

Glass slots: one at Name, never more than two in gap 0, one at each stop, at most nine at
the Contact hand-off, as today.

### 5.4 Front, mask and lines (in `paneStage.ts`)

For the shown layer, with pane size `w x h` (equal to the layer's), mode and `t`:

```
c    = mode === 'sink' ? n : -n                 // calm side: ahead of the roll when sinking, behind it when surfacing
E    = abs(c.x) * w / 2 + abs(c.y) * h / 2
v    = mode === 'sink' ? t : 1 - t
at   = lerp(-(E + SOFT + FEATHER), E + SOFT, v) // v = 0: everything calm and visible; v = 1: everything liquid and hidden
```

- `heroPane.front = { cx: c.x, cy: c.y, at, soft: SOFT }`, `heroPane.calm = { x: padLeft, y: padTop }`
  (the layer's computed padding, 40 and 36 on desktop), `heroPane.wave = { nx: n.x, ny: n.y, phase }`.
- No layer shown (fall, pour, reshape): `front.at = 1e5`, `calm = null`. The whole body is liquid.
- At rest: `roll = 0`; the rest is ignored.
- Mask, only while some of the layer is hidden (`E + at + SOFT + FEATHER > 0.5`), written
  with `style.setProperty` on both `mask-image` and `-webkit-mask-image`:
  `linear-gradient(<deg>deg, transparent <E + at + SOFT>px, #000 <E + at + SOFT + FEATHER>px)`
  where `deg = atan2(c.x, -c.y)` in degrees. Removed otherwise. (A CSS gradient line runs
  through the box centre and has half-length `E`, so position `E + p` along it is the
  point with projection `p`. The layer box and the pane box are the same box here.)
- Lines: on entering a gap, before anything is written, measure each line's box relative
  to the layer's centre and clamp it to the layer box (the rail may have been scrolled;
  the rail arrows use their parent's box). Per frame, with `lo` and `hi` the smallest and
  largest projection of the box's corners onto `c`:
  `s = clamp01((hi - (at + SOFT)) / max(1, hi - lo))`.
  If `s >= 0.999`: remove `data-wet` and `--s`. Else set `data-wet` and `--s = s.toFixed(3)`.
- When a layer stops being shown, clear its mask, `data-wet` and `--s` once.

CSS (index.css, after the rules of 3.3):

```css
.pane-layer [data-line][data-wet]:not(.project-rail-arrow) {
  opacity: calc(0.35 + 0.65 * var(--s, 1));
  filter: blur(calc((1 - var(--s, 1)) * 5px));
  transform: translateY(calc((1 - var(--s, 1)) * 12px));
}
.pane-layer .project-rail-arrow[data-wet] { opacity: var(--s, 1); }
.pane-layer .project-rail-arrow[data-wet]:disabled { opacity: calc(var(--s, 1) * 0.25); }
```

The arrows keep their own `translateY(-50%)`, which is why they are left out of the first
rule. Under reduced motion `data-wet` is never set.

### 5.5 The glass shader (`LiquidGlassField.tsx`)

Only the shape section (lines 89 to 132), one new line after line 209, and the JS that
fills uniforms. Not edited: lines 136 to 150, 169 to 189, 196 to 250, `u_dye`,
`u_squircle`, the blur constants, `frost={0.55}`. No backtick anywhere inside the GLSL,
no `gl_FragCoord`, no `uv` attribute.

Declarations, after line 85, and the same four in the `uniforms` object:

```glsl
uniform float u_roll[10]; // hero pane only: 0 = still glass as before, 1 = rolling liquid
uniform vec4 u_calm;      // x, y, width, height in px, bottom-left origin: the glass holds still inside it
uniform vec4 u_front;     // xy = unit direction pointing at the calm side, z = where the front is along it from the pane centre (px), w = softness (px)
uniform vec3 u_wave;      // xy = unit direction the roll travels, z = phase
```

```ts
u_roll: { value: Array(10).fill(0.0) },
u_calm: { value: new THREE.Vector4(-1e6, -1e6, 0, 0) },
u_front: { value: new THREE.Vector4(1, 0, 1e5, 1) },
u_wave: { value: new THREE.Vector3(1, 0, 0) },
```

Line 89: `struct Pane { vec2 centre; vec2 size; float clear; float roll; };`

`roundedRectSDF` gains a fourth argument and one line after the existing `n` line:

```glsl
float roundedRectSDF(vec2 p, vec2 half_, float r, float soft) {
  // a fully round pane is a true circle, not a squircle
  float n = r >= min(half_.x, half_.y) - 0.5 ? 2.0 : u_squircle;
  // the rolling pane only: ease between circle and squircle, so a pouring shape never pops
  if (soft > 0.0) n = mix(u_squircle, 2.0, smoothstep(0.5, 1.0, r / max(min(half_.x, half_.y), 1e-3)));
```

In `field()`:
- line 109: `pane = Pane(p, vec2(40.0), 0.0, 0.0);`
- line 119: pass `u_roll[i]` as the fourth argument;
- line 120: `pane = Pane(c, h, u_clear[i], u_roll[i]);`
- after line 124 (the existing wave) and before the pointer droplet:

```glsl
  // rolling liquid: the outline swells outward only, so it can never uncover text
  if (pane.roll > 0.0) {
    vec2 q = (p - pane.centre) / px;
    float s = (dot(p - pane.centre, u_front.xy) - u_front.z) / u_front.w;
    float behind = 1.0 - smoothstep(-1.0, 1.0, s);
    float swell = 0.5 + 0.3 * sin(dot(q, u_wave.xy) * 0.020 - u_wave.z) + 0.2 * sin(dot(q, vec2(-u_wave.y, u_wave.x)) * 0.015 + u_wave.z * 0.6);
    float crest = exp(-s * s);
    float sizeGain = clamp(min(pane.size.x, pane.size.y) / (120.0 * px), 0.2, 1.0);
    d -= pane.roll * u_motion * sizeGain * px * (6.0 * swell * (0.35 + 0.65 * behind) + 6.0 * crest);
  }
```

(Naming trap: `filter`, `sample`, `input`, `output`, `active`, `half` and `fixed` are
reserved words in this GLSL version. Do not use them for new variables.)

Two helpers after `field()`:

```glsl
// 0 where the glass must hold still (under the content, ahead of the front), 1 where it may roll
float liveAt(vec2 p, vec2 centre) {
  vec2 e = abs(p - (u_calm.xy + u_calm.zw * 0.5)) - u_calm.zw * 0.5;
  float outside = smoothstep(0.0, 32.0 * u_dpr, length(max(e, 0.0)));
  float s = (dot(p - centre, u_front.xy) - u_front.z) / u_front.w;
  return max(outside, 1.0 - smoothstep(-1.0, 1.0, s));
}

// how far the rolling surface pushes the view: it only changes which part of the page shows through
vec2 rollShift(vec2 p, Pane pane) {
  float px = u_dpr;
  vec2 q = (p - pane.centre) / px;
  float s = (dot(p - pane.centre, u_front.xy) - u_front.z) / u_front.w;
  vec2 slosh = vec2(sin(q.y * 0.019 + dot(q, u_wave.xy) * 0.012 - u_wave.z), cos(q.x * 0.017 - u_wave.z * 0.6));
  vec2 ridge = u_front.xy * (2.0 * s * exp(-s * s));
  return pane.roll * u_motion * liveAt(p, pane.centre) * px * (6.0 * slosh + 16.0 * ridge);
}
```

Line 209 stays as it is. One new line after it:

```glsl
  if (pane.roll > 0.0) shift += rollShift(p, pane);
```

JS, inside `useFrame` (every frame, because the material is rebuilt on resize):
- in the `forEach`: `const isHero = el === heroPane.el`; push `isHero ? heroPane.roll : 0`
  into a `roll` list; if `isHero`, keep its `rect`.
- after the copy loop at lines 546 to 552:

```ts
for (let i = 0; i < rects.length; i++) U.u_roll.value[i] = roll[i]
const c = heroPane.calm
if (heroRect && c) U.u_calm.value.set((heroRect.left + c.x) * dpr, (vh - heroRect.bottom + c.y) * dpr, Math.max(0, heroRect.width - 2 * c.x) * dpr, Math.max(0, heroRect.height - 2 * c.y) * dpr)
else U.u_calm.value.set(-1e6, -1e6, 0, 0)
const f = heroPane.front
U.u_front.value.set(f.cx, -f.cy, f.at * dpr, Math.max(1, f.soft) * dpr)   // y flips: the shader's origin is bottom-left
U.u_wave.value.set(heroPane.wave.nx, -heroPane.wave.ny, heroPane.wave.phase)
```

`u_fluid` stays 1 for the pane, so the pointer droplet and the scroll jelly act as today.

Why the look is untouched: shadow, normal, bezel, dye, roll-off, edge light, fringes and
cover are the same functions of `d`, `n` and `pane` as today; a moved outline simply passes
through them. No colour is added anywhere. Why fluidity 0 is today's glass: with
`u_roll = 0` the three new blocks are skipped by their `if`, so every fragment runs today's
expressions on today's inputs. That is the case at every rest, on every other page, on
phones (`heroPane.el` is null) and under reduced motion.

Starting amplitudes: outline up to 12px outward (6 swell, 6 at the crest), scaled down to
a fifth on the droplet; face shift 6px slosh and up to about 14px at the ridge; calm
fall-off 32px. The outline's slope stays under about 0.2, below the 0.3 where the locked
edge light would start to change.

### 5.6 Part B checklist

Everything in Part A's list again (A2 and A3 named `partB`), plus:

| # | Check | How | Pass when |
|---|---|---|---|
| B1 | Fluidity 0 at rest | at each stop read `__heroPane.roll`; count `[data-wet]`; read the layers' `mask-image` | 0; none; `none` |
| B2 | Shader compiles | console during load and a full scrub | no errors; a glass pane on screen at each stop |
| B3 | Text only on still glass | the A4 scrub: read `__heroPane.front`, the layer's mask stops, and every line's opacity | the mask's clear stop equals `E + at + SOFT` within 0.5px at every step; never more than one readable thing |
| B4 | Both ways | same scrub back | pane box, radius, `roll`, `front.at` and every `--s` equal at the same pos |
| B5 | Entering a gap changes nothing | crops of the text at pos k + 0.265 and k + 0.275, k = 0..2 | identical |
| B6 | Looks | gallery of screenshots every 0.02 of each gap, both directions, opened and looked at | the outline rolls; the front is visible; no white, no haze, no new edge lines; text sharp ahead of the front; no corner pop in the pour |
| B7 | Pour-in | fine scrub 0.27 to 0.73 | Name gone before the drop is on screen; drop, pour, then Projects; reverses cleanly |
| B8 | Reduced motion | as A9 | `roll` always 0; never a mask or `data-wet` |
| B9 | Phone and old path | A10 and A1 again | unchanged |
| B10 | Glass slots | count on-screen glass rects through gap 0 and at the Contact hand-off | at most 2 in gap 0; 2, 3, 8, 8 at the hand-off |

Frame rate cannot be measured in the headless harness. Smoothness needs a look on the real laptop.

---

## 6. Risks and how each is handled

- The liquid on the face is only a change in which part of the background shows, so over
  dark areas it is faint. The outline, the crest and the swallowed text carry the effect.
  If it reads weak, raise the outline numbers (6, 6) and the ridge (16). Never add light.
- The front wipes through full-width lines with a soft edge rather than taking one whole
  line at a time. If it reads as text being cut, widen `FEATHER` or steepen the direction.
- The Name rises fast (about 980px over 0.15 of a screen of scroll). If it reads as flung,
  start the droplet later and shorten the Projects surfacing.
- The droplet falls behind the menu at the top centre for a moment.
- Blur on three or four cards with pictures may stutter on a slow machine. Fallback: no
  blur on cards (opacity and drop only).
- A dot jump across several stops plays the pour and both swallows inside 1.6 s. Correct,
  but busy. Not addressed in this stage.
- Reduced motion shows the empty glass change in one cut. A soft glass fade is not possible
  without touching the locked colour maths.
- Hidden contents are `inert`, so Tab no longer walks from Name into Projects; the dots and
  scrolling reach it. Focus is not moved after a dot click.
- Resizing across 768px swaps the tree and remounts the three contents (the rail's sideways
  position resets). Lenis is still decided once at load, as today.
- The preview-only box styles (smoke, veil, frost) get a box that reshapes; not designed for, not tested.
- The three desktop masks still roam on their own clock and can cross the pane. Unchanged; Stage 4.
- Shared checkout: another build can replace `site/dist` mid-test. Check the bundle name
  before trusting a capture. No commits, stashes, resets or branch changes by build agents.
- Known and left alone: the settle timer can replace a dot glide on a long frame (lands
  0.17 off, still at rest); React drops the `slime-on` class on dots when the active one changes.

## 7. For Melvin to confirm when he sees it

1. A "line" is a block (heading, paragraph, card, link), softened as the front crosses it.
   Wrapped text lines are not split apart.
2. Name leaves by rising off the top, then a drop falls in and pours out.
3. With reduced motion on: fade out, the empty glass changes in one cut, fade in.
4. Story's rest ends where Contact begins today (the finale stage extends it).

## 8. Deviations found while building Part A (2026-11-28)

Part A is built as designed (bundle `index--TyWseWX.js`). Where the design was wrong about
the code or the tools, or the build chose differently:

- `heroPane` carries only `el`, `roll` (always 0) and the test mirrors in Part A. `calm`,
  `front` and `wave`, and `dir`/`roll` in the scene, arrive with Part B. `paneScene` also
  returns `name.fade` (the reduced-motion Name fade) and is exported with `newPaneScene()`.
- The Name root keeps `translate3d(0px,0px,0)` at rest (lift 0), as the pan gave it, so its
  text is drawn as before. The CSS minifier turns the pane's parked
  `translate3d(0,-300vh,0)` into `translateY(-300vh)`; harmless, the loop overwrites it.
- A9 (reduced motion): index.css gives EVERY element `transition-duration: 0.01ms
  !important` and `transition-property` defaults to `all`, so each inline change is a 0.01ms
  transition and `getComputedStyle` reads the old value in the frame it lands. On screen
  that is one frame. The scrub waits 5 frames under reduced motion instead of 3.
- A11: "2, 3, 8, 8" is not fixed. The social beads revolve, so at scrollY 3400 the count is
  7 or 8 by the moment; `/` and `/?pane=old` both measured 7 in the same run.
- A7: fast keyboard Tab can exhaust WebGL contexts and kill the whole scene (three.js
  "reading 'alpha'"). This is not Stage 2: `slime.ts` makes a new context per focus
  engagement, and the identical check sequence on `?pane=old` fails the same way, with
  81 contexts made there against 27 on the new pane (hidden contents are inert now).
  Not fixed here. The check script runs A7 last so it cannot spoil the other sections.
- A10: `tools/phone-check` scripts use fixed debug ports (9377, 9392). The phone was
  checked with `.phone-out/bench/s2a-phone.mjs` instead: the `s2-base.mjs` measurement
  at the four stops against `s2-base/results.json`, plus finger drags with settle.
- Tools: `s2-rest.mjs` takes its debug port from `S2_PORT` (default 9961). The older
  desktop bench scripts (order, rail, hold, s2-map*, s2-wheel, s2-base, s2-deps*) now
  load `?pane=old`, since they measure the sliding frames.
- A reload always starts at the Name: PageShell scrolls to the top on mount, as before.

## 9. Deviations found while building Part B (2026-11-28)

Part B is built as designed (bundle `index-Cx8I4i_O.js`, css `index-BiQShgD0.css`). The shader
change is the one of 5.5, word for word; the numbers of 5.1, 5.3 and 5.5 are unchanged. Where
the build differs:

- `paneScene` takes the pane's CSS radius `R` as an argument instead of a fixed 46. `paneStage`
  reads it from the pane in every frame that has no inline radius on it, so the reshape and the
  pour end on whatever the box style gives (46px in glass).
- At stop 0 the pane now waits above the screen as the 56px droplet (radius 28, hidden), where
  its fall starts, instead of below at the Projects size. Reduced motion keeps Part A's place.
- 5.4 covered "sinking or surfacing" and "no content shown". A third case exists: a content
  shown at rest while the edges still roll (gaps 1 and 2 at g 0 to 0.04 and 0.96 to 1, gap 0 at
  0.97 to 1). There `front.at = -1e5` (everything calm) and `calm` is the content block, so the
  glass under the text holds still. Without it the front would read as all liquid.
- Outside reduced motion the layer carries no inline opacity any more; the mask and the lines
  do all the hiding. Reduced motion keeps Part A's opacity fade exactly.
- Line boxes are measured on entering a gap and again whenever a size observer fires, always
  after drying the layer, so no wet transform skews them. The rail arrows are measured by their
  own box (34px circles), not their parent's; the mask covers them too.
- Mask stops are written rounded to 0.1px and the angle to 0.01 degree, so the write cache
  holds; B3's 0.5px tolerance is met at every step.
- B5 cannot be checked with pixel crops: the particle masks and fact snakes move on their own
  clock. It is checked on the DOM instead (every line's computed opacity, filter, transform and
  place, and every mask, identical at k + 0.265 and k + 0.275), plus a look at the two shots.
- "Rest looks the same" is checked against `s2-base/desk/` with a difference image
  (`s2b-compare.mjs`): no bright text pixel of today's shots is dimmer now; the rest of the
  difference is the moving background.
- TypeScript: `heroRect` in `LiquidGlassField` is declared `null as DOMRect | null`, because it
  is assigned inside a `forEach` callback and a plain `= null` narrows it to `null`.
- Tools: `s2a-checks.mjs` and `s2a-phone.mjs` take `S2_OUT` and `S2_PORT` (part B ran them as
  `s2b-checks` on 9924 and `s2b-phone` on 9925); defaults unchanged.
- Re-checked after the part B agent was interrupted (2026-11-28, evening). No source changed. The
  rebuild gives the same bundle, `index-Cx8I4i_O.js`. Re-run and passing: both scrubs (normal and
  reduced), the filmstrip with its four rest shots (`s2-film/`), the difference against
  `s2-base/desk/`, `s2-rest` partB against today (SAME), the jump test, the phone and the desktop
  checks. `s2b-probe.mjs` asks a running headless page whether its main thread still answers. One
  `s2-rest` run hung once in the harness, before any command reached the page; a clean re-run
  passed.

## 10. Fixes after the first review (2026-11-28, late)

Bundle `index-CwtZe0EK.js`. Ten reviewer findings, all confirmed; nothing locked was touched (the
shader's colour maths, Loader, cursor, Halo, FerroName, social beads, order). Scripts and shots:
`.phone-out/bench/s2-fix-r1/`.

- **The first change is rebuilt (replaces gap 0 of 5.3).** The Name no longer rises at up to ten
  times the scroll speed through the menu, and no separate drop falls in from above. Now, as shares
  of gap 0: the Name drifts up with the page, never faster (lift = scrolled px); from 0.02 to 0.30 a
  front wipes its lines from the top down (one mask on the Name root, `[data-line]` on the
  links-and-name wrapper, the two paragraphs and the button row, softened like the swallows), so no
  Name text ever comes within 50px of the menu (highest visible text: y 289 at 1440x900, y 127 at
  1280x720, which is where its links sit at rest); from 0.30 to 0.44 its empty glass box gathers into
  the drop by a transform on `.hero-box` (scale, translate, radius; no layout change) and sets off
  towards the middle; at 0.44 the pane takes over in the same frame with the same shape (measured
  794.9,452.2 98.5x68.8 r34.42, then 792,451.4 98.7x68.8 r34.41 one step on); the drop (72px)
  stretches along its path with its speed, reaches the middle by 0.62 and pours out from 0.50 to 0.76;
  Projects surfaces from 0.76 to 0.97. There is no empty beat and never more than one glass rect.
  `heroPane.liquid` names the element whose glass rolls (the Name's box while it gathers, else the
  pane); the glass reads it instead of `el`. Reduced motion keeps the fade, cut, fade.
- **When the stage runs.** It also runs from r3f's before-render effects (`addEffect`), and whichever
  call comes first in a frame does the work (same frame time). After a round trip through another page,
  the glass used to read the front one frame late in every frame; now in none (`order.mjs`).
- **Calm zone exact.** The outline swell and crest are multiplied by `liveAt` (moved above `field()`).
  With time frozen, rolling against still glass inside the calm rect differs no more than two rolling
  captures do (`calmdiff.mjs`).
- **Edges.** The roll's view shift fades out through the bezel (`smoothstep(0.35, 0.9, t)`), the
  crest is low and wide (`4 * exp(-0.25 s^2)`), the outline swell is `10 * swell * (0.3 + 0.7 *
  behind)`, small shapes ripple at a shorter wavelength (`fm`, up to 3.5x) and `sizeGain` is
  `min(half) / 60px`, floor 0.4. The colour banding over particle masks in the bezel is the locked
  fringe: it shows the same with the roll forced to 0 (`edgefreeze.mjs`).
- **Rail and arrows.** Each rail arrow takes the `--s` of the card under it and blurs, fades and sinks
  with it (keeping its translateY(-50%)). The rail's clipped edges feather in (up to 56px) as the card
  at that edge softens; at rest the clip is crisp as before.
- **Still per block** (7, item 1): wrapped lines are not split; the mask gives the line-by-line wipe.
- Checks re-run on this bundle: both-ways scrub (415 steps, max one readable, max one glass rect,
  forward = backward, Name never in the nav band), the same under reduced motion, `s2-rest` against
  today (SAME at four sizes), the phone at 390x664 (same as baseline), no console problems.
