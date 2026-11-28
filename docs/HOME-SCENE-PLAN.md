# Home scene plan (2026-11-28)

Status: PLAN ONLY. Nothing here is built. Melvin asked for one sorted plan for the
whole home page before any more changes. Build starts only on his go, one stage at
a time, each on a preview link.

## The scene in one line

One mask, one pane of glass, one continuous story: the mask shatters into a wave,
the wave becomes three masks, the three perform around a single glass pane whose
contents change as you scroll, one of them eats the pane, and the three burst and
rain down to become the masks of the Contact section.

## Scroll map

| Stop | On the glass | The masks | Driven by |
|---|---|---|---|
| 0. Name | no glass; name and intro | one big mask | rest |
| 0 to 1 | glass pours in from a droplet | shatter, then the particles ride a sine wave across the screen and condense into three | shatter runs on its own clock (about 1 s); the wave and the forming are scrubbed by scroll |
| 1. Projects | all projects, scrollable sideways | formation A, slow revolve, faces to the viewer | rest |
| 1 to 2 | contents change | move 1 (the braid) | scrubbed |
| 2. Vision | vision text and areas | formation B, slow revolve | rest |
| 2 to 3 | contents change | move 2 (the cascade) | scrubbed |
| 3. Story | story text | formation C, slow revolve | rest |
| 3 to Contact | lead mask eats the glass | bite, three heads in a row, eyes flare, burst, particles race down | runs on its own clock (about 3 s) once triggered; scrolling back reverses calmly |
| Contact | form and buttons | the particles land as the many small masks | rest |

Rules that make it scrollytelling:
- Resting on a stop: the three only revolve slowly on a tilted ring, every face to
  the viewer. No roaming.
- Between stops: the scroll position itself drives the move, and scrolling back
  plays it backwards.
- Each stop has its own formation, so a glance tells you where you are.

## Refinements to Melvin's ideas

1. One glass pane: yes. It also fixes "hard to stay on a tab" for good, because
   nothing slides off screen. The pane changes size between stops as liquid (the
   glass is already a shader shape, so it can stretch, not jump).
2. How the contents change (Melvin's call, 2026-11-28): THE LIQUID SWALLOWS THEM.
   Projects to Vision and Vision to Story: the pane's surface starts to roll, the
   contents bend, blur and sink under it, the pane becomes a pure liquid blob that
   flows into the next shape, and the new contents rise through it and sharpen as
   the surface stills. The second swallow rolls the opposite way. Scrubbed by
   scroll; the pane is flat and the text is real page text whenever it rests.
   Story to finale only: THE INHALE. The text breaks into the masks' glyphs and one
   mask draws them in, leaving the pane empty; that mask then eats the pane.
   Build note: during a transition the outgoing and incoming text are drawn into
   the glass shader (as a texture) so they truly distort; at rest the DOM text
   shows. All three texts stay in the page for screen readers and search.
   HARD RULE (Melvin): at every change except the last, the old content is
   swallowed by the liquid AND the new content rises out of it.
   VISION STOP, THE LIT PANE (Melvin, 2026-11-28): once the Vision text has
   surfaced, one mask moves directly behind the pane, face to the viewer, its eyes
   go very bright and the light fills the whole pane evenly so the glass turns
   brighter and more vibrant. The other two hold at the sides, dimmed. Plays once
   per visit to the stop and holds; fades as the next swallow starts. Light is the
   page's warm orange, never white (he rejected white haze twice); text gets a
   stronger dark edge while lit.
3. The shatter: three variants built side by side in a lab link, Melvin picks.
   a. Shockwave: a ring starts between the eyes and the face lifts off in its wake,
      eyes last.
   b. Peel: the face unwinds into ribbons from the edges inward.
   c. Glass break: the face cracks into shards of particles that hang for a beat,
      then go.
4. The wave: the particles join the page's own light ribbon, so the mask appears
   to become the light, and the light delivers it to the Projects stop.
5. The eating: the mask mesh has no mouth (earlier attempts to draw lips failed), so
   the mouth is an opening carved in the particles as the jaw drops, on a mask that
   lunges toward the viewer. The glass is not faded; it is pulled into the mouth as
   liquid and pinches shut, with a burst of glyphs at the bite and a few that drift
   up afterwards.
6. Three heads, eyes flare, burst, rain: the falling particles become the Contact
   section's existing field of small masks, so the ending lands on something real.

## Projects stop

- All eight projects from the Work data (Otto, ADE, Lingo, Manas, EventOS, Shadow,
  Osiris, Portfolio), in one sideways-scrolling rail with arrows, drag and swipe.
- Real images replace the drawn covers. Osiris is confidential, so it gets a
  designed "confidential" card with no image.

## Stages (stop and review after each)

| # | Stage | Result on the preview link |
|---|---|---|
| 1 | Projects rail: all eight, real images | usable on its own |
| 2 | One glass pane with changing contents, stop-by-stop scroll | replaces the sideways pan |
| 3 | Shatter lab (three variants), sine-wave travel, three masks forming | Melvin picks the shatter |
| 4 | Choreography: three formations, revolve at rest, two scrubbed moves | |
| 5 | Finale: eat, three heads, eye flare, burst, rain into Contact | |
| 6 | Phone version, reduced motion, speed, real-device check | ready to go live |

Stages 3 to 5 are where parallel agents (ultracode) help: one builds, others check
each beat on desktop and phone against this plan.

## What we have and what is missing

Have: the particle mask engine (desktop, phone, contact field), the liquid glass
shader, the light ribbon, GSAP ScrollTrigger and Lenis, the glyph layers, the
technique notes in Otto's creative-ui-techniques skill (surface sampling, ping-pong
buffers, smooth-min blending), a headless test harness.

Missing:
- Real project images (needs Melvin, or his permission to download from his Devpost
  and GitHub pages).
- A mouth on the mask (solved in the shader, see 5 above).
- A scrub tool for review: a preview-only slider that plays the whole scene, so each
  beat can be judged without scrolling.
- A real phone and Safari test.

## Guard rails

- The opening loader animation is not touched.
- Reduced motion: no shatter, no flight; the glass and three still masks, contents
  cross-fade.
- Budget: 60 frames a second on the laptop, 30 on a phone, measured, with lower
  particle counts on phones.
- The finale never traps the scroll; the menu and "See the work" always work.
- Live site changes only on Melvin's word.

## Technical notes for whoever builds it

- Today: MaskField.tsx (big mask, PEEL_GLSL break), DesktopTrio.tsx (three masks,
  clock-driven Lissajous dance), PhoneSwarm.tsx (three moves keyed to frame
  position), ContactMaskSwarm.tsx (twelve small masks), desktopBreak.ts (break is a
  timed event at progress 0.003), heroScroll.ts (framePan hold zones).
- The horizontal pan in HeroBeats.tsx is replaced by one pinned pane; heroScroll
  stays the single contract (progress, frame), so the scene files keep reading it.
- Add one shared "scene clock" object (stop index, blend to next stop, finale
  amount) written from scroll, read by desktop and phone mask files, so both follow
  the same choreography.
- Glass collapse for the eating: animate the pane's rect and radius toward the
  mouth point in LiquidGlassField (the SDF already supports per-rect data).
