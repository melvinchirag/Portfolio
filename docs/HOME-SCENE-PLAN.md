# Home scene plan (final draft, 2026-11-28)

Status: PLAN ONLY, nothing built. Build starts on Melvin's go, one stage at a time,
each on a preview link, live only on his word.

## Locked (do not change while building this)

- The glass: its look, tint and lighting are approved as of the site state at
  commit 3cd7256. The ONLY thing that may vary is how fluid it is (shape and
  surface motion). No white, no haze, no new edge lines, no body colour.
- Halo lettering, the liquid name, the Prism cursor, the opening loader.
- Screen names and order: Name, Projects, Vision, Story, Contact. Menu keeps "Work".
- Revolving glass social buttons with the slow bloom.

## Decided 2026-11-28 (later)

- CALM ZONES: the glass is fluid at its edges and empty areas and always still
  where text and cards sit, at rest and during changes. Letters are never warped.
- The swallow therefore works from the edges inward: the liquid rolls in, each line
  softens and sinks as it is reached, and the new lines surface as it pulls back.
  Text stays real page text throughout; it is NOT redrawn inside the glass shader.
- PHONE IS PARKED: stages 1 to 5 are built and judged on desktop only. The phone
  keeps today's behaviour and gets its own round afterwards.

## The scene in one line

One mask, one pane of glass, one story: the mask shatters into a wave, the wave
becomes three masks, the three perform round a single pane whose contents are
swallowed and reborn in liquid as you scroll, one mask lights the pane, one inhales
its words and eats it, and the three burst and rain down into the Contact masks.

## Scroll map (one screen-height of scroll per stop)

| Scroll | Beat | Glass | Masks | Clock |
|---|---|---|---|---|
| 0.00 to 0.27 | NAME, rest | none | one big mask | rest |
| 0.27 to 0.40 | Shatter | none | the face breaks apart (style picked in the lab) | own clock, about 1 s, starts when you leave the rest zone |
| 0.40 to 0.73 | Wave | a droplet appears and pours out into the pane | particles ride a sine wave along the light ribbon and split into three streams | scroll |
| 0.73 to 1.27 | PROJECTS, rest | Projects contents surface; still | three masks finish forming; formation A (triangle round the pane); slow revolve, faces to viewer | rest |
| 1.27 to 1.73 | Swallow 1 | surface rolls left to right, contents sink, blob reshapes, Vision contents rise | move 1, the braid: the three weave across in front of the pane | scroll |
| 1.73 to 2.27 | VISION, rest | still; then lit | formation B: one mask directly behind the pane, eyes flare once, light fills the pane; other two at the sides, dimmed | rest; the flare runs once on arrival |
| 2.27 to 2.73 | Swallow 2 | flare fades, surface rolls right to left, contents sink, Story contents rise | move 2, the cascade: they drop down one side one after another and rise on the other | scroll |
| 2.73 to 3.27 | STORY, rest | still | formation C: a column at one side, slow revolve | rest |
| 3.27 onward | Finale | see below | see below | own clock, about 4 s, started by scroll |
| after | CONTACT | form panes | particles land as the small masks | rest |

Finale beats, in order:
1. Inhale (0.0 to 1.2 s): the Story words break into glyphs and stream into the
   lead mask. The pane is left empty.
2. Bite (1.2 to 2.0 s): that mask lunges forward, its jaw drops, the pane is pulled
   into the mouth as liquid and pinches shut; a burst of glyphs at the bite, a few
   drift upward and linger.
3. Three heads (2.0 to 2.8 s): the three line up side by side, facing the viewer.
4. Flare (2.8 to 3.3 s): all six eyes go very bright.
5. Burst and rain (3.3 to 4.0 s, then with the scroll): they explode to fill the
   screen; the page glides down to Contact and the particles race down with it and
   condense into the Contact masks.

Scrolling back up from Contact re-forms the three and returns the pane with the
Story contents, quickly and calmly, without replaying the eating in reverse.

## Rules

- Resting on a stop: masks only revolve slowly on a tilted ring, every face to the
  viewer. The pane is flat and its text is real, selectable page text.
- Between stops: the scroll position drives everything and reverses when you
  scroll back. If you stop mid-way, the page glides on to the stop ahead.
- Every content change except the last: the old content is swallowed by the liquid
  and the new content rises out of it.
- Reading comes first: masks never cover the text at rest, except the one behind
  the pane at Vision, which is seen through the glass.
- Nothing traps the scroll. The menu, "See the work" and the page dots always work,
  and the dots jump straight to a stop.

## Stages

### Stage 1. Projects contents
1. One sideways rail with all eight projects: Otto, ADE, Lingo, Manas, EventOS,
   Shadow, Osiris, Portfolio. Arrows, drag, swipe, keyboard.
2. Real images in place of the drawn covers; Osiris gets a designed
   "confidential" card.
3. Each card links to its place on the Work page.

Needs: image permission and an Otto screenshot from Melvin.
Done when: all eight show and scroll on desktop and phone, images load fast (each
under 150 KB), no layout shift.

### Stage 2. One pane, liquid contents
1. Replace the four sliding panes with one pinned pane; three contents stacked
   inside it; the scroll map above with rest zones and glide-to-stop.
2. Fluid shape: the pane flows between the three sizes; a "fluidity" control in
   the glass shader (0 = today's still glass, 1 = rolling liquid). Look and
   lighting untouched.
3. Swallow and surface: a fluidity map keeps the glass still under text; the
   liquid rolls in from the edges, lines soften and sink (CSS blur, fade and a
   small drop, timed to the liquid front), new lines surface as it retreats.
4. Pour-in from a droplet at the first arrival.
5. Page dots, keyboard and screen-reader order still work; reduced motion gets a
   plain cross-fade.

Done when: text at rest looks identical to today's glass; a slow scroll plays the
swallow smoothly both ways; no frame where two texts are readable at once.

### Stage 3. Shatter, wave, three masks
1. Shatter lab on the preview link: shockwave, peel and glass-break, switchable;
   Melvin picks one, the others are deleted.
2. Wave: particles follow a sine path tied to the light ribbon, scrubbed by
   scroll, splitting into three streams.
3. The three condense at Projects from their own streams (no block, no fade).
4. Scrolling back to Name flows them home into the big mask.

Done when: the particles on screen never visibly thin out, 60 frames a second on
the laptop, and the hand-off from wave to masks has no jump.

### Stage 4. Choreography
1. Shared scene clock (stop, blend, finale) read by desktop and phone mask code.
2. Rest revolve on a tilted ring, faces to viewer; formations A, B, C.
3. Move 1 (braid) and move 2 (cascade), scrubbed.
4. Vision: mask behind the pane, eye flare, the pane lit evenly in the page's warm
   orange; text edge strengthened while lit.
5. Preview-only scrub slider that plays the whole scene for review.

Done when: each stop is recognisable from a still screenshot; no mask over text
at rest; the flare never washes the text out.

### Stage 5. Finale
1. Inhale of the Story text as glyphs.
2. Jaw and mouth carved into the particles; lunge; the pane collapses into the
   mouth in the glass shader; bite burst and lingering glyphs.
3. Three heads, eye flare, burst.
4. Rain into Contact, landing as the existing small masks; calm return on
   scrolling back.

Done when: it runs start to finish without a dropped beat at 60 frames a second,
can be scrolled past or back at any moment, and Contact is usable the instant it
lands.

### Stage 6. Phone, access, speed, launch
1. Phone version of every beat with lower particle counts; touch scroll checked.
2. Reduced motion: still masks, cross-fades, no flight.
3. Speed: 60 on the laptop, 30 on a phone, measured; load time not worse than now.
4. Real iPhone and Android check by Melvin or a friend.
5. Remove preview-only tools (Box switch, scrub slider, lab); update CONTEXT.md.
6. Go live on Melvin's word.

## Order and size

| Stage | Depends on | Size |
|---|---|---|
| 1 Projects | images | small |
| 2 One pane | 1 | large; the text-in-liquid step is the hardest part |
| 3 Shatter and wave | 2 | large |
| 4 Choreography | 3 | large |
| 5 Finale | 4 | large |
| 6 Phone and launch | all | medium |

Parallel agents are worth their cost on stages 3 to 5 (one builds, others test
each beat on desktop and phone against this plan); not on 1, 2 or 6.

## Risks

- The mask model has no mouth. Mitigation: carve it in the particle shader.
- Phones may not hold the frame rate in the finale. Mitigation: fewer particles
  and a shorter burst on phones; measured in stage 6, not assumed.
- A long scene can hide the projects from a recruiter in a hurry. Mitigation:
  Projects is the first stop, one scroll away, and "See the work" stays.

## Technical notes for whoever builds it

- Today: MaskField.tsx (big mask, PEEL_GLSL break), DesktopTrio.tsx (three masks,
  clock-driven dance), PhoneSwarm.tsx (three moves keyed to frame position),
  ContactMaskSwarm.tsx (twelve small masks), desktopBreak.ts (timed break at
  progress 0.003), heroScroll.ts (framePan hold zones, DESK_HOLD 0.27),
  LiquidGlassField.tsx (SDF panes, u_fluid per pane, u_glow, u_clear).
- heroScroll stays the single contract between scroll and the scene.
- Pane collapse and reshape: animate the pane's rect and radius in
  LiquidGlassField; raise u_fluid and the wave amplitude during a change.
- Calm zones: pass the content block's rect to the glass shader and scale the
  wave amplitude and refraction wobble by distance outside it.
- Technique notes: Otto skill creative-ui-techniques (00 shared lessons: data
  textures, ping-pong buffers, quality tiers; 02 surface sampling; 03 smooth-min).
