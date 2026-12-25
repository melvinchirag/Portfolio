# CONTEXT — Portfolio project handoff

Last updated: 2026-10-29 · Owner: Melvin

## ⚡ THE OCTOBER SPRINT (2026-10-29) — READ THIS FIRST, everything below is older
Melvin restarted the site after a 2.5-month pause ("we are reaching the peak of
recognition now with HTN, Spark, GDG"). His verdict on the August build: the mask
is great, everything on top of it looks cheap ("my name looks cheap, the glass
looks cheap, the teal and gold is a rookie choice"). He wants an award-level site
and the concept that earns it is **computer vision in the browser** (the site
sees the visitor). Pace: hourly blocks, not weeks. Each block ends with: shown
running locally, logged here, committed.

**Decisions made 2026-10-29 (from a four-way direction board he picked from):**
- Direction **B "Graphite"** with the **Sand** tint. Ground `#0f1012`, light
  `#d9c9a9`. One light colour for everything light: name, text, particles,
  cursor. **No second colour. No glow anywhere. No glass in the hero.**
- Type: **Archivo** (variable, width axis) for everything; **JetBrains Mono** for
  labels. Both self-hosted via fontsource. General Sans + Inter are gone.
- The mask stays ("the mask cannot go, bro"). It is recoloured to sand.
- The name: idea 1 + idea 3 from the board combined, as one design: first name
  set enormous, assembling out of particles on load, with one thin running
  line of his real facts under it. (If he meant the camera-flashlight idea 2
  by "name appearing", it joins the camera block.)
- Camera layer is opt-in, on-device, and the site must be complete without it.

**Block log**
- ✅ Block 1: direction picked (board at claude.ai/artifact/MMPXeyA6MygFfMa6XMh2YK).
- ✅ Block 2: the system. `index.css` tokens rewritten (graphite/sand, one font
  family, `--color-white` remapped to sand so every legacy `text-white` is
  correct until pages are rewritten), every text-shadow/glow removed, `.glass-cta`
  is a solid sand button (+ `.is-secondary` outline), `.slide-glass` is a plain
  box, `sync-glass-rect` removed from the hero, mask + contact swarm + scene
  background recoloured. `tsc` and build clean. Fonts bundled, zero third-party
  font requests.
- ✅ Block 3: hero Identity frame rebuilt (`HeroBeats.tsx` IdentityFrame).
  Mask owns the left, name owns the right, bottom-aligned like a film title.
  "MELVIN" enormous in wide Archivo, assembles out of ~5k sand dots on load
  (`NameAssembly.tsx`, 2D canvas, waits for Loader + font, reduced-motion
  skips it), then the DOM text fades in. "Chirag Karupati" in the narrow cut.
  Mono ticker of real roles along the bottom (`.ticker` in index.css). Top
  meta row carries GitHub / LinkedIn / Résumé as mono text links; the icon row
  and the three pills are gone from the hero. One primary CTA ("See the work"),
  one secondary ("Contact"). Clock rail kept; content pads right to clear it.
  KNOWN: on phones the mask sits half off the left edge (MaskField's OFFSET
  is not responsive). Fix in the phone pass, by scaling the path's x with the
  viewport aspect, not by touching the crop or the poses.
- ✅ Block 3b (Melvin's first review): sand deepened to `#cdb78a` (particles
  `#c4a56c`), dust→solid is a 2.6s eased crossfade, the mask waits for the
  name (`heroIntro.nameExpected/nameDone`). Pushed; live on Vercel.
- ✅ Block 4: content, done with Melvin's safe defaults where he hadn't
  answered. Roles current everywhere (Work Leadership, About EMU card, hero
  ticker): HTN co-lead + finance lead, SPARC founder/president, GDG VP. Work
  page reordered Flagship → Hackathons → Personal → Leadership → Foundations,
  first two open. Real links: Lingo + EventOS Devpost, Manas + Portfolio
  GitHub; dead "GitHub" links removed (Lingo's SH13 mirror is empty, EventOS
  repo unknown). Two hackathon projects ADDED from Otto's records: **ADE**
  (Hack Dearborn 5, Oct 2026, Melvin's idea; written to the repo audit, no
  overclaim, no status chip because the Devpost result is unconfirmed) and
  **Shadow** (RocketHacks 2026, the seed of Osiris). Spidey hidden (`hidden`
  flag). "Demo & screenshots coming" boxes removed site-wide. About: both
  "Coming soon" squares removed, the yellow Pac-Man removed (second colour).
  Vision rewritten to the calmer Future framing, placeholder box gone.
  `NotFound.tsx` 404 route. `Footer.tsx` on every non-home page (résumé,
  email, socials, contact). index.html: real description + Open Graph tags
  (no og:image yet; make one in the ship block from the final hero).
  Defaults taken: contact email stays melvinchirag@gmail.com; résumé PDF
  unchanged (Melvin to send the current one).
- ✅ Block 5: motion. One language everywhere: a short fade plus a small
  rise on the site's one easing curve, nothing bounces or slides sideways.
  Pieces (all in `index.css` under MOTION SYSTEM, each with its own file):
  · `PageTransition.tsx`: routes render against a location that lags the
    real one by a 220ms fade-out, then the new page fades in over 650ms.
    OPACITY ONLY on that wrapper: a transform there would turn the fixed
    clock rail into a child of the page. Footer moved inside it so it fades
    with its page.
  · `Reveal.tsx` (`.reveal`): arrive-on-scroll for cards, headers,
    paragraphs, sections; one shared IntersectionObserver, one-shot per
    element, `delay` staggers siblings. Applied on Work, About, Vision,
    Contact, 404 and the footer.
  · Hero frames (`.frame-item`, `--fin`): the pan loop in HeroBeats writes
    how centred each frame is; a frame's title, prose and links fade and
    lift off that value with a per-item lag (`FI(k)`). Scrubbed by scroll,
    never timed, so it can't desync from the pan.
  · Nav: mono `.label` links with a hairline that draws in on hover and
    stays on the current page; graphite tint + hairline once scrolled (no
    blur); mobile menu links rise in one after another.
  · `PlusMinus.tsx`: every disclosure's +/− is now a drawn plus whose
    vertical bar rotates away (was a character swap). `.arrow-link`: arrows
    nudge right on hover (project links, skill repos, "Read the full story").
  · `Cursor.tsx`: sand dot on the pointer + a hairline ring that trails it
    and opens over anything clickable. Fine pointers only, native cursor
    hidden only once the dot is drawing. Easy to remove (one line in App).
  Also fixed on the way: the last amber (`rgba(243,198,127)`) glow dots in
  SkillDisclosure and the Contact toggle, and the brown search dropdown.
  Reduced motion: every piece is static, nothing is ever left at opacity 0.
  Verified in Chrome on the production build (preview server, port 4173):
  hero scrub, Work reveals + cursor ring, About; no console errors.
- ✅ Block 5b (Melvin's note from his phone): the facts ticker is gone;
  the facts are now **vertical snakes** behind every page (`FactSnakes.tsx`,
  data in `data/facts.json`). One 2D canvas between the scene and the
  content: one column per fact spaced across the width, odd columns travel
  down and even ones up, each sentence rotated to read along its travel,
  fading in on landing with a per-column stagger, and an arcade-pixel trail
  (3px squares on a grid, swaying on a slow sine) behind the tail. Wraps
  edge to edge forever. Fades out with `contactHandoff.t` so it is gone on
  Contact. Reduced motion: one still frame, no trails. His words: "take one
  fact, make it go from up to down, and then from down to up ... pixels
  dragging at the tail ... almost looks like a snake ... arcade style".
  TUNED same day on his second note: faster (30-44 px/s), a shorter and
  quieter tail, text always reads top-to-bottom (only the motion alternates),
  columns kept off the nav brand and the gutters, and the snakes are now the
  site's ONE COOL COLOUR, slate `rgb(139,155,180)` dim, against the warm
  sand of everything else (his point: one colour for everything is boring).
  Same warm/cool split the loader uses. The palette is otherwise unchanged.
  THIRD NOTE, same day: the slate colour is dead ("so bad"); snakes are sand
  again. Faster still (60-84 px/s). And the real change: **the mask feels the
  snakes.** `hooks/snakeField.ts` is a shared buffer FactSnakes writes each
  frame (every sentence's screen segment in clip space); MaskField's velocity
  shader reads it as `uSnakes[8]`, projects each particle with `uMVP`
  (projection x view x rayMesh.matrixWorld, so it follows the mask's path)
  and pushes particles sideways and a little forward within R=0.06 of a
  sentence, so a sentence passing through the face parts the dust and the
  spring brings it back behind it. His words: "if it touches the mask it
  should go through the shaders of the mask, so the physics is right". Knobs:
  R and the 0.0045 / 0.0015 forces in simVelocity. This is the first change
  to MaskField's sim shader since it was tuned; it adds only the snake block.
  FOURTH NOTE (2026-10-31, from his phone): "everything is going vertically,
  but what if we made some horizontal and they'd alternate." Done: facts now
  alternate orientation (fact 0 a column, fact 1 a row, ...). Columns are
  spread across the width as before; rows are spread down the height below
  the nav (`TOP_PX`/`BOTTOM_PX`), capped by height (`ROW_EVERY`). Within each
  orientation the motion still alternates (down/up, right/left) and the text
  always reads the natural way. `snakeField` is now a general line segment
  per slot (`seg` x0,y0,x1,y1 + `w`), and the mask shader does
  closest-point-on-segment, so rows part the dust up/down just as columns
  part it sideways. Laptop: 4 columns + 3 rows; phone: 1 + 1.
- ✅ Block 5c (2026-11-01, Melvin from his phone, "small changes to the UI"
  before the finishing tasks): the mask is a little brighter (base colour
  1.15x, resting alpha 0.04→0.06). **Pupils**: two dedicated sprites at the
  eye centres (`PUPIL_Z`, `PUPIL_PX` in MaskField) because the model's eye
  hollows are recessed and carry almost no surface particles; they blink with
  the lids. **Scroll glow**: one 0..1 activity value (`scrollMem.glow`, page
  scroll speed + the mask's own speed along its path, fast attack, slow
  decay) drives: eyes and pupils flare and settle, face glyphs glow, come
  out further (`uBurst`) and more of the pool lights (`uOnFrac` x1.9 at full
  scroll). **Free glyphs**: a CPU-simulated population (`FREE_MAX` 120) born
  on the face, inheriting the mask's velocity, then living in world space so
  the mask flies on without them (the inertia he asked for). Forces: buoyant
  wander, pushed out of the mask's ellipsoid if it moves into them, pushed
  aside by snake sentences (same segment test as the sim shader, in screen
  space). Birth rate 2.5/s idle, +38/s at full scroll. His words: "I want
  some of them to float around in the page ... physics is right so if a
  sentence collides with one it should move, same thing with the mask ...
  behave with inertia and come out ... a bright pupil in its eyes and then I
  want the eyes glow and de-glow as I scroll."
  PARKED from the same note: "we could probably use ASCII libraries, like
  ASCII elements, in some parts of the website". Candidate spots: the Vision
  centrepiece, the 404, the loader's no-WebGL fallback. Needs a pick-board.
- 🔁 2026-11-01, Melvin: "instead of polishing UI let's focus on finishing
  the website, in terms of content and functionality so that we can buy the
  domain and make it public ... I want compartmentalized tasks." The block
  list above is replaced by the FINISHING TASKS below. Camera v1 and the
  second mask are parked until the site is public.

### FINISHING TASKS (2026-11-01; one block each: build, check in Chrome, commit, deploy)
| # | Task | Needs from Melvin | Status |
|---|------|-------------------|--------|
| 1 | Launch kit: share image, per-page titles, canonical, robots + sitemap, dead code out | nothing | ✅ 2026-11-05 |
| 2 | Contact form that delivers (+ testimonials form), spam guard | which inbox receives | ⏭ |
| 3 | Work content final: copy checked, tentative flags cleared, links verified | EventOS repo, ADE result, images if wanted | ⏭ |
| 4 | About + Vision proofread | photo or "no photo" | ⏭ |
| 5 | Résumé | current PDF (site copy is 2026-07-29) | ⏭ |
| 6 | Phone pass: mask x-offset, snakes/glyphs on small screens, menu, speed | nothing | ⏭ |
| 7 | Go public: domain in Vercel, SITE_URL + index.html + robots + sitemap switched, GitHub About link | domain name (he buys) | ⏭ |

- ✅ Task 1 (2026-11-05): `public/og.jpg` (1200x630, the mask at the Future
  beat beside the name, rendered IN the page from the live WebGL canvas and
  the loaded Archivo/JetBrains fonts, best of 20 frames scored to avoid snake
  channels; the Chrome window could not be resized while the laptop was
  locked, so no screenshot route). index.html: canonical, og:image (+width,
  height, alt), twitter summary_large_image. `data/site.ts` holds SITE_URL /
  SITE_NAME / DEFAULT_DESCRIPTION; `hooks/usePageMeta.ts` sets per-route
  title ("Work · Melvin Chirag Karupati"), description, og/twitter tags and
  canonical by rewriting the tags index.html declares. `public/robots.txt`,
  `public/sitemap.xml` (4 pages). `pages/Chapter.tsx` deleted (unreferenced).
  FOUND AND FIXED on the way: MaskField read R3F's pointer, which never
  updates because page content covers the canvas, so it sat at the screen
  centre and the resting ray punched a permanent round hole in the face on
  every beat where the mask crosses the centre (visible on Past/Present).
  Now a window pointermove listener feeds the raycast and nothing is cast
  until the pointer has moved; cursor interaction actually works now.
  NOTE for task 6: on a 767px-wide viewport the free glyphs read as a dense
  starfield; consider halving FREE_MAX / rates below md.
- 🟡 Task 2 + hero notes (2026-11-05, Melvin from his phone). CONTACT: both
  forms now POST to FormSubmit's JSON endpoint for `PROFILE.email`
  (melvinchirag@gmail.com, which he confirmed as the official inbox), with
  a `_honey` honeypot, a "Sending…" state, "Sent. It is in my inbox." on
  success, and the old mailto: as the fallback if the request fails, so a
  message is never dropped. UNVERIFIED: formsubmit.co answered Cloudflare
  522 (origin down) during every probe, so the fallback is what was
  exercised. First successful submission triggers a one-time activation
  email to that inbox. If the service stays flaky, the robust path is
  Web3Forms (Melvin requests an access key at web3forms.com with his email,
  pastes it here) or a Vercel function + Resend key. HERO: top meta row
  removed ("Computer science · EMU" gone, he didn't like it); GitHub /
  LinkedIn / Résumé now sit inside the name lockup, right-aligned so they
  end above the N of MELVIN; "Chirag Karupati" is bigger (5vw, cap 3.4rem)
  and letter-spaced by measurement to EXACTLY MELVIN's width (effect in
  IdentityFrame; verified 545/545/545px). WIP NOTE (`WipNote.tsx`): "Work
  in progress. Things here still move, break and glow." in the Footer and
  under Contact's Return to Start. NAV: he called the menu bar "really
  bad"; per LESSONS #1 a three-option pick-board goes to him before any
  rebuild.

**Still owed by Melvin:** current résumé, Devpost/GitHub links (Lingo, EventOS,
Manas), Vision text choice, Spidey (hide or two lines), contact email, domain
name, the About "Coming soon" box (photo or remove).

**Operational:** dev server must be started as `npx vite --port 5173
--strictPort --host 127.0.0.1` from `site/`. `npm run dev -- --port` passes
the number as Vite's ROOT and serves a 404 (bit us 2026-10-29). The old
Vercel link on the GitHub repo (portfolio-iand-me) points at a Vercel login;
the real site is melvinchirag.vercel.app.

## 🔀 PARALLEL WORK IN PROGRESS (2026-07-31) — read this, AGY
Melvin is running **Claude on the HERO (Home) + all WebGL** and **AGY on the
other pages' content/UI** at the same time. To avoid collisions:
- **AGY owns:** `About`, `Work`, `Vision`, `Contact`, `Résumé` — content, copy,
  plain layout/UI. **Claude owns:** `Home`/hero, and ALL the shared WebGL.
- **AGY MUST NOT TOUCH** (Claude is actively editing these): `Home.tsx`,
  `HeroBeats.tsx`, `heroScroll.ts`, and everything under
  `components/scene/` — `GlobalScene.tsx`, `MaskField.tsx`, `LiquidGlassField.tsx`,
  `VideoBackground.tsx`. These are the shared global canvas + hero; editing them
  in parallel will conflict. (This matches PAGE-PLAN.md's DO-NOT-TOUCH list.)
- **Git:** both are committing to `main`. **Pull before you start and before you
  push**, keep commits small, and if you must change a shared file, say so in
  CONTEXT first. Consider a separate branch for big AGY changes.
- `.sync-glass-rect` on a card = it gets liquid-glass; that class is the ONLY
  hook AGY needs from the WebGL side — don't touch the shader to use it.

## 🗂️ WORK ON LATER (running list — Melvin's, 2026-08-06)
Deferred polish/tasks. Add here instead of doing mid-flow; clear when done.
- **Assets from Melvin:** confirm canonical email (code uses
  melvinchirag@gmail.com) · Manas's real scope + stack · the actual hackathon
  project · project preview images/video + real "Explore Project" links.
  (Résumé PDF EXISTS at /resume.pdf — Melvin confirmed. X + Instagram URLs
  filled 2026-08-10 — both no longer gaps.)
- **Social buttons UI:** Melvin likes them but wants them "a little better."
  Polish the icon-button look.
- **"Beyond" link feel:** the glow reads "okay, not wow" to him, and he's not
  fully sold on the display font in general (currently Times New Roman, which he
  chose — revisit the type treatment). Make Beyond feel more special.
- **Name lockup:** implemented equal-width "Melvin Chirag" / spread "KARUPATI".
  Fine-tune if the letter-spacing looks off at some widths.
- **SECOND HERO MASK — Melvin's concept, 2026-08-10, explicitly deferred:**
  "I wanna make changes to how the mask moves or perhaps I might have two
  different masks in the hero page, so this original one will follow the same
  trajectory and stay the same but the new one will be a mask and then break
  into matter and follow us and then only form on the left side of the future
  page and then on the right side is the first mask, the blue one." His own
  call: "we can implement this later ... prioritise finishing the site first."
  So: TWO masks on Future. Mask A = the current one, unchanged, on the RIGHT.
  Mask B = new — starts formed, breaks apart into loose particles ("matter"),
  those particles track scroll/the viewer through the earlier beats, then
  re-cohere into a second mask on the LEFT once Future arrives. This is a
  structural change to MaskField.tsx (a currently-protected, tuned file — see
  its own header) or a new sibling scene component; do not start it without
  re-reading his exact wording above first, and confirm which side / which
  mask is "blue" before touching anything, since that's still just his prose,
  not a spec.
- **Contact page:** form + restyle DONE 2026-08-07 (see log below). Still open:
  wire a real backend (Submit currently composes a `mailto:`, deliberately — see
  the log entry) and confirm the canonical email address.
- **OPEN QUESTION for Melvin: the orbit ring vs "Stalk me here."** He reported
  the label still isn't centred with the ring. Re-derived the box math and it
  provably IS centred (both are independently centred on the same flex
  cross-axis line regardless of width). The likely real cause: 6 icons
  rotating together in one direction are only bilaterally symmetric about a
  vertical axis 12 times per lap — the rest of the time the cluster is
  genuinely lopsided relative to a static label, which is inherent to
  single-direction rotation, not a CSS bug. Fixing THAT needs either mirrored
  pairs going opposite directions (breaks his explicit "counter clockwise"
  ask) or stopping the motion (breaks "orbiting"). Need his call before
  touching it further.
- **TESTIMONIALS (display label now "Kind Words", 2026-08-10 — internal ids
  still `testimonials` throughout the code) — Melvin's UI addendum, verbatim
  (pasted 2026-08-07).** Scoped out of the contact pass; this is the brief for
  its own pass. Do not water it down into a carousel.
  - **Core experience:** entering/scrolling into Testimonials should feel like
    revealing a *living archive* of previous collaborations. Approved
    testimonials live in the BACKGROUND, emerging from visual depth behind the
    form. Feeling: "memories, signals, smoke, depth, and voices gradually
    becoming visible."
  - **Background animation:** approved excerpts as floating text fragments /
    translucent cards / softly illuminated typographic layers. Start far away,
    partially hidden, blurred, small, low opacity; travel slowly FORWARD toward
    the viewer; briefly become readable, then dissolve, drift sideways, fade, or
    pass behind another layer. Like text out of smoke or a distant digital
    memory, NOT cards sliding in from the side. Staggered timing, never all at
    once. Vary speed, scale, blur, depth, opacity, rotation, trajectory so it
    feels organic. Slow, elegant, atmospheric, cinematic, not chaotic or
    game-like. Subtle emerald / warm gold / soft off-white glow; never so bright
    it hurts foreground contrast.
  - **Foreground vs background:** the form is the primary interaction and must
    stay easy to read and use. Background = ambient layer only. ALWAYS show one
    or more fully readable approved testimonial cards in an accessible
    foreground layer, with the complete approved text, name and relationship.
    Background excerpts may be shortened. Background animation must NEVER be the
    only way to reach testimonial content.
  - **Flow:** heading `Let's Build Something Meaningful.` → contact form first →
    then a visually distinct CTA `Work With Me?` with copy: "If we have built,
    learned, organized, or collaborated together, share a few words about the
    experience. Submitted testimonials may be reviewed and published on this
    site." → opening the testimonial area activates the background archive → the
    testimonial form enters cleanly, with NO competing motion near the fields →
    after submit, a polished confirmation that does NOT promise publication.
  - **Technical:** R3F / Three.js / WebGL (or WebGPU) for the depth layer if perf
    is good. Text as planes, particles, shader text, or light floating cards;
    prefer performant over heavy simulation. Depth of field, noise, drift, blur,
    opacity, soft bloom used SPARINGLY. The form and the complete readable
    testimonials must be real semantic DOM. Static fallback with no WebGL.
    Honour `prefers-reduced-motion` (calm static display / minimal fades).
    Responsive, touch friendly, non blocking on mobile. No autoplay audio.
  - **Optional polish:** hover a floating testimonial to slow it and sharpen it;
    click/tap opens the full one in the foreground, then it recedes; subtle
    cursor parallax on desktop but never required for the effect; show the
    author's relationship (teammate, classmate, collaborator, organizer, mentor,
    coworker) as a small metadata signal.
  - **Non-negotiable:** no generic static carousel as the sole experience; no
    unreadable text or excessive movement; NO automatic public publishing of
    submissions (manual approval); and no mention of the hidden computer-vision
    mask feature anywhere in visible copy.
  - Earlier notes still standing: testimonial form fields are Name, Email,
    Role/relationship, Organization (optional), Testimonial, Submit; the publish
    notice sits directly ABOVE submit and submitting IS the agreement (no
    separate checkbox). Backend wired LATER.
- **Resume reachability (raised by me, needs Melvin's call):** removing the nav
  Resume button means Resume is now only reachable from the hero and the contact
  section. On /work, /vision and /about there is NO resume link at all. If that
  matters for recruiters, put it in the mobile menu and page footers rather than
  reinstating the nav button (which is what caused the duplicate).
- ~~**ACCENT COLOUR SYSTEM**~~ DONE 2026-08-07, see log. Melvin chose mid amber
  `#f3c67f`, now the `--color-accent` token. Original note kept below for the
  reasoning.
- **ACCENT COLOUR SYSTEM (do this before more UI).** Melvin 2026-08-07: the site
  has no consistent accent. One accent colour must be defined as a token and
  applied to every "important" element site-wide: his name, the frame titles
  (The Past / The Present / The Future), and equivalent headings on every page.
  Currently `.name-gold` (#ffdcae), `.frame-title` (#f3c67f), `.beyond-link`
  (#ffdcae) and the `--color-gold` token (#f0b356) are four different warms that
  nobody chose together. Pick ONE, tokenise it, refactor all of them onto it.
  Foundational: everything built after inherits it, so it should come first.
- **CONTACT + TESTIMONIALS SLIDE (Melvin's spec, 2026-08-07).** It is ONE slide
  with a toggle, not two pages. Rename it "contact and testimonials".
  - **Toggle** at top CENTRE of the slide to switch between Contact and
    Testimonials. Each side has its OWN background (see below); they must not
    look the same.
  - **Socials must not show URLs.** Showing the full URL reads "very very
    amateur" to him. Icon buttons only, glowing AMBER on hover.
  - **Contact background: many small masks.** Go into MaskField/mask source,
    shrink the mask a lot, and fit about TEN of them across the contact side.
    Behaviour: they sit in FIXED positions and never travel. They only ANGLE
    toward the cursor, like a head turning while the body stays put. The turn
    LAGS the cursor by roughly 3 seconds. If the cursor is idle about 10
    seconds they all return to neutral and look straight ahead again.
  - **Testimonials background: ink.** Approved testimonials appear in the
    background as INK: letters bleeding/flowing in like a fountain pen or
    sharpie writing, resolving into clean readable sentences, holding for about
    30 to 40 seconds, then going. Melvin has an HTML reference for the ink
    effect (an artifact shown to him previously) and can supply it.
  - **Excerpt algorithm:** given a long testimonial, automatically pick the best
    three or four lines to show in the background, plus the author's name.
  - **Click to expand:** clicking a background testimonial opens it as a small
    window WITHIN the testimonials slide. It zooms open, everything behind it
    blurs, and you read the full testimonial plus details.
  - Still applies from the earlier addendum above: form fields, publish notice
    directly above submit, manual approval, no auto-publish, reduced-motion and
    no-WebGL fallbacks, and the foreground form always stays readable.
  - **PERF FLAG (mine, not his):** the mask is a GPGPU particle simulation. Ten
    independent instances would almost certainly not hold 60fps. The way to do
    this is ONE simulation drawn as ten instanced/repeated heads sharing a
    buffer, with per-instance rotation uniforms, not ten sims. Raise this before
    building.
- **Mask:** its 5 pose keyframes no longer align to the now-4 frame centres;
  re-key MaskField poses to 4 only if the drift reads wrong (untouched for now).
- **Present cards:** density/layout polish once real project art + links exist.

### [CLAUDE] THE LIQUID GLASS WAS NEVER RUNNING ON THE HERO (2026-08-12)
Melvin, repeatedly: the liquid glass "is not how I wanted it to be… I don't see
a fluidity and a liquidity… it should literally look like there's liquid glass
on the page," referencing iOS 26.

**Root cause, and it explains why every previous tuning attempt failed:** the
hero never ran the glass shader at all. Its panels were `.slide-glass`, a plain
CSS `backdrop-filter` rectangle whose own comment said "no sheen, no gradient
rim… just an even, barely tinted pane" — i.e. deliberately styled to be the
opposite of glass. And because nothing on Home carried `.sync-glass-rect`,
`LiquidGlassField` skipped the entire page (see the old GlobalScene comment:
"over the near-black mask a refraction has nothing to blur"). So retuning the
shader's uniforms changed literally nothing visible, which is exactly what
Melvin reported.

The premise behind switching it off was also wrong. Glass over a dark scene is
not hopeless; it just needs what real glass has: it LIFTS what is behind it, and
it carries light of its own.

Fixed:
- Hero panels + CTA buttons now carry `.sync-glass-rect`, so the WebGL shader
  actually renders there. `.slide-glass` rewritten to drop its backdrop-filter
  and heavy tint (both sat ON TOP of the shader's output and muted it); it now
  only carries geometry plus a faint no-WebGL safety tint.
- `glassLift()` added: luminance + saturation lift and a faint white material
  veil, so the pane is visibly a material even over near-black.
- Superellipse (squircle) corners via a p-norm SDF (`u_squircle`), matching the
  reference and Apple's continuous-curvature corners.
- Frost blur went from ~4px (a single 1px-spaced pass — not frost, just a soft
  edge) to ~24px via wider taps + 2 ping-pong iterations, at half resolution.
- **The pointer is now a light source:** the rim facing the cursor catches a
  specular highlight, the interior picks up a glow, and a ripple travels out
  from it — the "fluid, light entering and leaving" quality Melvin asked for.
- Scene-capture mode now draws ONLY the glass shapes (was a full-screen opaque
  quad, which with Home's new shapes would have painted over the particle mask).

**Verification caveat, important:** this could NOT be visually verified from
here. Browser automation runs the tab hidden, which pauses rAF, so the GPGPU
particle mask never renders in a screenshot (proved by A/B: the mask is absent
even with the glass pipeline disabled). Melvin has to be the eyes on this one.
Tuning knobs live in the `glassMat` uniforms; the reference
(liquid-glass-studio.vercel.app) can export a preset JSON to paste in.

### [CLAUDE] Present arrows recentred + OttoSys added + Work reorder (2026-08-12)
- **Arrows repositioned.** They were centred on the rail wrapper, so they sat low
  in the glass box and overlapped the cards. Now the glass box itself is
  `relative` and the rail wrapper is not, so the arrows position against the
  whole panel: vertically centred, out in the side gutters, clear of the cards.
- **Carousel made real (earlier this session):** both arrows always render (dim
  at the ends), and cards are sized to overflow the rail so there is always
  something to scroll. Note: on very wide screens the 3 cards used to fit exactly,
  which is why no arrows showed before.
- **OttoSys** added to Personal / For Fun (Melvin's call) with his full write-up,
  kept in his voice, no tech-stack section (he says it has none per se). It is a
  big system; flagged to Melvin it may deserve more prominence than "For Fun".
- **Work order:** Personal is now 1st, Flagship 2nd, Personal opens by default.

### [CLAUDE] Fixed: hero Present arrows did nothing (Lenis ate smooth scroll) (2026-08-12)
Reproduced live via browser automation on the deploy. Root cause: the project
rail's arrows call `el.scrollBy({ behavior: 'smooth' })`, but Lenis is active on
the page and swallows native smooth scrolls, so the call resolved to ZERO
movement. Proven in-page: `behavior:'instant'` scrolled 0→325px, `behavior:
'smooth'` stayed at 0, with `html.lenis` present and reduced-motion off. The
arrow buttons and keyboard both route through `scrollByCard`, so both were dead
whenever the rail overflowed. (At wide widths the 3 cards fit exactly, so no
arrows render at all — that is correct, nothing to scroll.)
Fix (HeroBeats.tsx `scrollByCard`): animate `scrollLeft` ourselves with a rAF
easeOutCubic tween, which Lenis does not touch (it only owns the root scroller).
Reduced motion gets an instant jump; a cancel-ref stops overlapping tweens; the
frame is cancelled on unmount. `npm run build` clean.

### [CLAUDE] Work page: Spidey, Osiris kept private, tech stack, reorder (2026-08-12)
Follow-up changes from Melvin after reviewing the deploy.
- **Osiris stays confidential.** No public write-up: it is a possible startup, so
  the page gives only that it works with computer vision, V-JEPA family models,
  and world models across domains, and says the rest waits for an NDA + patent.
  Status chip is now "Confidential".
- **Spidey** added as a Personal / For Fun project (placeholder, tentative).
- **Personal is now the 2nd section** (Flagship, Personal, Hackathons,
  Foundations, Leadership); search result grouping reordered to match.
- **Tech Stack is its own bolded section** in every project's detail (new
  `stack` field on WorkProject, rendered with each item bold). Tags alone were
  not enough (Melvin). Removed the old prose "Tech" blocks.
- EventOS spelling confirmed by Melvin; Portfolio confirmed under Skill Building.
- **Noted for later (PAGE-PLAN.md future phases):** full Work UI makeover, the
  expand format possibly becoming a horizontal parallax gallery with arrows, and
  insane three.js backgrounds rebuilt from public repos as a learning exercise.
  This is phase 1 of at least five.
- **Open bug (NOT yet fixed):** the project-rail arrows in the hero Present frame
  reportedly don't work. The ProjectRail code in HeroBeats.tsx reads correct on
  inspection (scrollByCard + canLeft/canRight edges), so the cause is likely
  runtime/environmental. Needs a real repro before touching hero pizzazz.

### [CLAUDE] Work page: real project content + Personal sub-sections (2026-08-11)
Melvin supplied real write-ups for Manas, EventOS, Lingo, and the Portfolio.
Rewrote all of it in his voice (melvin-voice skill: short, concrete, no
em-dashes) rather than shipping the Perplexity draft.
- **Structured write-ups.** Added a `DetailBlock` model to `data/work.ts`
  (optional heading + paragraphs + labelled points) so a case study has real
  structure, not one wall of text. `ProjectRow` renders it.
- **Content in:** Manas (four physics sims, the geometry-decides-the-signal
  principle, manifest architecture), EventOS (multi-agent platform, per-agent
  breakdown, asyncio/SSE orchestration), Lingo (how it works + engineering +
  result), and the Portfolio itself as a Personal project.
- **Personal sub-sections** (Melvin's ask): Personal now groups by PURPOSE tag —
  Manas under Domain Expansion, the Portfolio under Skill Building. Empty
  purposes don't render.
- **Fixes:** hero Manas card had a stray `'New'` tag + `React Vite`; corrected
  to TypeScript / WebGL2 / GLSL / Tauri 2 and a tighter blurb. Manas hackathon
  is Simathon (not IIT-M). New registry tags: GLSL, MongoDB.
- **Two things to confirm with Melvin:** the project is spelled "EventOS"
  throughout his write-up (records had "EventsOS") — used EventOS, flag it; and
  whether the Portfolio belongs under Skill Building or elsewhere.
- Still needed: Osiris write-up + media, all repo/Devpost links, project images/
  video. `npm run build` clean.

### [CLAUDE] Work page rebuilt: sections + 3-axis tags + search (2026-08-11)
Structure + content pass on the Work page (recruiter-critical). Aesthetics
(glass, background, motion) deliberately left for a later pass.
- **Fixed wrong content.** The old page called Manas an "AGI simulation engine";
  it is a physics-accurate space simulator. Manas is also NOT a flagship — it is
  a domain-expansion personal project (CS + Engineering + Astronomy). **Osiris**
  (computer vision, V-JEPA, model training/fine-tuning) added as the real
  flagship, currently placeholder copy pending Melvin's write-up.
- **New shape:** five collapsible sections — Flagship, Hackathons, **Personal**
  (new), Foundations, Leadership — all on one `Collapsible` primitive
  (`components/Collapsible.tsx`, the grid `0fr→1fr` height trick, now supports
  controlled open state). Projects are expandable rows; Foundations skills are
  individually expandable (empty until Melvin adds per-skill write-ups — an
  empty skill renders as a plain token, not a hollow panel).
- **Canonical tag registry** (`data/tags.ts`): one closed vocabulary across
  three axes (discipline / tech / purpose). Projects reference tags by id, so an
  off-registry tag is a type error. This is what makes search reliable, and is
  the groundwork for the future on-site AI bot.
- **Search** (`components/work/ProjectSearch.tsx`): matches tag labels + names,
  shows a count grouped by section with a "where used" note; clicking a result
  opens that section + project and scrolls to it (page owns the open state).
- **Data split kept clean:** `data/work.ts` is the Work page's rich project
  model, separate from `data/projects.ts` (the hero's exactly-three cards), so
  the hero coupling is untouched.
- Placeholders flagged in data (`tentative`, empty `href`) so unfinished rows
  render cleanly. Still needed from Melvin: Osiris/Manas/other real write-ups +
  media, per-skill Foundations content, real Devpost/repo links.
- Deferred on record (PAGE-PLAN.md): testimonials slide, second mask, live CV
  demo, and the on-site AI bot. `npm run build` clean.

### [CLAUDE] Contact + Testimonials toggle, socials fixed (2026-08-09)
Melvin: move fast, stop being pedantic, make changes. Built the next two items
off his list without asking further clarifying questions.
- **Socials no longer show URLs anywhere.** The Contact page's "Or find me
  here" list used to print the raw handle (github.com/melvinchirag etc,
  flagged as "very very amateur"). Replaced with icon-only buttons, reusing
  `<SocialLinks>` for GitHub/LinkedIn/X/Instagram plus two new icon buttons
  (Email, Resume) in the same `.social-btn` material: neutral at rest, accent
  plus a warm halo on hover/focus. Address/link still lives in href +
  aria-label/title, just not printed on screen.
- **Contact.tsx is now ONE slide with a centred toggle** between Contact and
  Testimonials (Melvin's spec), not two separate pages. Kept `id="contact"`
  on the OUTER wrapper in Home.tsx untouched, so the hero's Contact button
  still scrolls to the right place regardless of which tab is active.
  - Contact tab: unchanged form + the fixed icon-only "find me here" row.
  - Testimonials tab: NEW submission form (Name, Email, "How we worked
    together" — Teammate/Classmate/Collaborator/Organizer/Mentor/Coworker/
    Something else, Organization optional, Testimonial), publish notice
    directly ABOVE Submit, submitting IS the agreement (no checkbox),
    confirmation copy that does NOT promise publication. Heading "Work With
    Me?" and the supporting paragraph are Melvin's own words from the
    addendum, verbatim.
  - Sends via `mailto:`, same pattern as Contact — and for testimonials this
    doubles as the review step: "manual approval" just means Melvin reads the
    email before anything is published, which a plain inbox already gives us.
- **NOT built this pass, on purpose:** the atmospheric "ink" background
  archive of approved testimonials, and the visually distinct backgrounds per
  tab. Both were meant to come FROM the ink layer and the ten-mask contact
  background (neither exists yet) — faking a difference now would mean
  redoing it once those land. The ink layer also needs real approved
  testimonials to have anything to show, which this submission form is what
  starts collecting.
- Verified in Chrome: toggle switches views, active tab highlights amber,
  socials render icon-only, testimonial form fields and publish-notice
  placement all confirmed via screenshot. Build + oxlint clean.

### [CLAUDE] Buttons fixed: the fill didn't match the accent (2026-08-09)
Melvin, after the type fix: buttons still felt "vibe coded", and asked whether
the accent COLOUR itself was the cause.
- **Answered the colour question directly: no.** `#f3c67f` is deliberate and
  already documented as a considered choice (CLAUDE.md's own history: it
  replaced an earlier blue-violet placeholder that read as generic). The
  hue isn't the problem.
- **The actual bug, found by inspecting `.glass-cta`:** the fill was
  `rgba(255,240,220,...)`, an unrelated warm WHITE, while the rim and the
  label were the accent. Three separate decisions layered on one button
  instead of one material, at 5% opacity (barely visible), plus a soft
  blurred glow on hover, one of the most overused dark-mode-SaaS button
  patterns there is. Checked against Melvin's own references: Cyrillic's CTA
  is a solid tinted pill; Dieste barely uses buttons at all. Neither does the
  translucent-blur-glow thing.
- **Fix:** the fill IS the accent now (tinted, not a different colour bolted
  on), opacity raised so it reads as a real object at rest. Dropped
  `--glass-frost` entirely, no backdrop blur, this is a confident pressable
  object, not a lens. Hover/focus is a direct fill+border shift, no diffuse
  glow halo. Added `font-weight: 500` (was inheriting the body's default 300,
  which reads as uncommitted on something you're meant to press).
  `.glass-cta` is shared by Projects/Contact/Resume, Send message, and Return
  to Start, so all five picked up the fix at once.
- Verified in Chrome: rest state and hover state both screenshotted and
  zoomed, confirmed on the hero buttons and the Contact page buttons. Build +
  oxlint clean.

### [CLAUDE] Real typography: General Sans, at real display scale (2026-08-09)
Melvin gave two references he likes: eladiodieste.com and cyrillic.digital. I
browsed both in Chrome rather than guessing from the URLs.
- **Dieste**: a bespoke rounded grotesk (proprietary, licensed, cannot be
  reproduced) blown up to bleed off the viewport edge. No glass, no card
  borders, no shadows. A single hairline vertical thread with diamond node
  markers and year labels for its "life" content, images placed asymmetrically
  off it, real photography, not abstraction, this is structurally the same idea
  as our own "life in three tenses" thread motif.
- **Cyrillic Digital**: a single locked hero, no scroll. The huge wordmark
  turned out to be plain Inter at weight 900, no special font at all, scale and
  weight alone did the work. Second line sunk into the background by opacity,
  same two-tone move we already use for "Melvin Chirag" / "KARUPATI" (so our own
  structure was already right, just running at roughly half the confidence).
- Shared principles across both, despite looking very different: type runs at
  real uncomfortable scale, not a "nice size"; one accent used with total
  confidence; minimal chrome (no stacked card borders/shadows); ONE technique
  carries the wow per moment, not several small effects stacked on the same
  panel.
- Melvin picked the **Dieste lane**: quiet, huge, editorial.
- **Font: General Sans** (Fontshare / Indian Type Foundry, free for commercial
  use, verified the CDN endpoint resolves before wiring it in). Rounded,
  humanist, warm rather than geometric-cold; closest freely licensable match to
  Dieste's character. Replaces the Times New Roman placeholder AND removes the
  still-imported-but-unused Instrument Serif Google Fonts request (dead weight,
  and it was the earlier rejected face). `--font-display` now `'General Sans',
  'Inter', system-ui, sans-serif`.
- **Scale, real bump, not cosmetic:** hero name `clamp(2.8rem,8vw,5.8rem)` →
  `clamp(2.75rem,11vw,9rem)` (144px at desktop, was 93px), tracking -0.01em →
  -0.02em (huge letters read loose at the old tracking). Frame titles
  (Past/Present/Future) `clamp(2.2rem,5.5vw,3.6rem)` → `clamp(2.6rem,7vw,5.2rem)`
  with -0.015em tracking, all three occurrences.
- **Removed `max-w-2xl` from IdentityFrame's outer wrapper.** At the new scale
  it would force "Melvin Chirag" to wrap mid-word; the description paragraph
  already had its own independent `max-w-md` so body copy readability is
  unaffected. Verified the mobile floor (2.75rem) against a proper natural-width
  text measurement (not scrollWidth, which floors at container width and gave a
  false borderline reading first try): 260px of text vs 343px available at a
  360px viewport, 83px of margin.
- Loosened body copy spacing in the Past/Future panels (`space-y-4`→`space-y-5`,
  `mt-6`→`mt-7`) per the "spacing/density" pain point.
- **Buttons were flagged as a pain point too but NOT touched this pass** — type
  needed to land first since buttons inherit sizing/spacing decisions from it.
- Build + oxlint clean. Verified in Chrome: font resolves as `"General Sans"`
  (not a fallback), name renders at 144px, frame title bigger and confirmed via
  screenshot.

### [CLAUDE] Present frame overflowed the viewport — fixed with real measurement (2026-08-11)
Melvin, after seeing the previous round live: the Present card "is taking too
much of the space in the page in the desktop... to the point where I cannot
even see the tech stack because it's being truncated." Also asked for the
intro under the title to span the whole glass box, and said if that wasn't
enough, shorten the card blurbs. Explicitly asked me to use the Chrome
extension while working — first round in ~9 with a live browser.

- **CONFIRMED THE CAUSE BY MEASURING, and it was MY bug from last round.** The
  `.card-blurb { min-height: 16.5em }` I added was an ESTIMATE of the
  worst-case wrap (~10 lines). Measured live it renders 206px while the
  tallest blurb actually needed 142px — every card carried ~64px of dead
  space. Visible in the screenshot as three empty lines between Portfolio's
  blurb and its tag row. Total: Present's glass box was **774px tall against
  a 770px viewport**, so it clipped top and bottom, taking the tech stack
  with it.
- **Replaced the guessed constant with runtime measurement.** No single
  constant can be right here: how many lines a blurb wraps to depends on card
  width, which is itself a responsive formula. `equalizeRows()` in
  ProjectRail now releases any pinned height, measures the tallest
  `.card-name` / `.card-blurb` at the CURRENT width, and pins all of them to
  exactly that. Perfect alignment, zero wasted pixels, re-solves on resize.
  Width-gated in the ResizeObserver (it changes the rail's HEIGHT, which
  would otherwise re-trigger it and oscillate) and re-run on
  `document.fonts.ready` (web fonts land after first paint and re-wrap the
  text under the first measurement).
- **Blurbs shortened to a documented RULE** (his: "the project card summary
  needs to only cover the important parts and just give people the
  introduction... only in the detailed projects page people can read what
  actually it was"). ~180 chars / 2 short sentences, written into the
  projects.ts header so it survives future edits.
- **Intro spans the full glass box** (dropped `max-w-xl`). Measured saving:
  106px -> 85px at the tested width.
- **RESULT, measured live: 774px -> 648px, fits the viewport, all three tag
  rows start at the same Y (598), tech stack fully visible.** Verified by
  screenshot, not inference.
- **Phone, partially verified — be honest about this.** His window is
  OS-snapped and the extension's `resize_window` silently no-ops on it
  (reports success, `innerWidth` never changes), so phone could not be
  viewed. Measured instead by cloning the frames into an off-screen
  phone-width probe. That probe has a REAL LIMITATION worth remembering:
  media queries and `vw` units resolve against the actual viewport, not the
  clone, so it cannot see `sm:` variants at all and inflates `vw`-sized
  titles. Both frames were overflowing on phone even before this round, so
  applied uniform phone-only step-downs: `GLASS_BOX` padding
  (`px-6 py-7` under `sm`) and a new shared `PROSE_STACK` class for Past +
  Future (12.5px/tighter spacing under `sm`). Desktop is untouched by all of
  it. Estimated phone headroom after: Present ~80px, Future ~97px — an
  ESTIMATE, still unverified visually.
- Gotchas hit and worth not repeating: (1) `await requestAnimationFrame` in
  an injected script HANGS when the tab is backgrounded (rAF is throttled) —
  froze the renderer for 45s; use `void el.offsetHeight` to force sync
  layout instead. (2) That frozen script leaked its probe `<style>` into the
  page, and it silently poisoned the next three measurement rounds with
  `min-height: 0 !important` before I caught it. Purge injected styles at the
  start of any probe, or just reload.
- Build + tsc + oxlint clean. Verified in dist: old min-height rules gone,
  `equalizeRows` shipped, responsive classes present, old long blurb text
  gone. Local dev server used for iteration (mid-debugging exception) and
  confirmed killed afterward.

### [CLAUDE] Real project content + the tag-alignment fix + a responsive algorithm (2026-08-11)
Melvin came back with the hero layout editor artifact used for real: three
JSON exports (desktop 1440 / split-screen 860 / phone 390) with edited copy,
real project data, and per-width spacing values, plus prose notes on top. He
explicitly said to stop and ask if anything needed clarifying — three things
did (a stray-looking stack tag, a total project rewrite, a content/alignment
tradeoff), asked before writing any code, got clear answers, then built.

- **THE ALIGNMENT BUG, actually diagnosed.** His note: "the starting point of
  all bullet points needs to be the same in terms of the co-ordinates." The
  existing card used `flex-1` on the blurb to push the tag row down, but that
  only pins the BOTTOM of the card (via the rail's equal-height stretch), not
  the top of the tag row. Three cards forced to equal total height, with a
  flex-1 blurb absorbing "whatever's left after the tags": a card whose tags
  wrap to 3 lines and a card whose tags wrap to 1 line end up with DIFFERENT
  blurb heights (to compensate), so their tag rows start at DIFFERENT Y
  coordinates even though the cards themselves are the same height. Fixed by
  giving the blurb a fixed `min-height` instead (16.5em, ~10 lines) — the
  blurb's own size stops depending on tag count entirely, so every card's
  tags start at the same coordinate. Also added a smaller min-height guard on
  the project name for the same reason (one long name wrapping to 2 lines
  while others stay on 1 would offset everything below it on just that card).
- **RESPONSIVE ALGORITHM, not 3 breakpoints** (Melvin: "people wont split
  screen to perfectly 1/2 the screen... we need an algorithm that adjusts").
  Fit `clamp(min, A*vw + B, max)` formulas by ordinary two-point linear
  regression through his two REAL multi-card samples (1440px and 860px) for
  both card gap and card width:
  - gap: fit through (1440, 29) and (860, 8) -> `clamp(8px, 3.62vw - 23px, 30px)`
  - width: fit through (1440, 285) and (860, 225) -> `clamp(230px, 10.35vw + 136px, 320px)`
  Deliberately did NOT try to hit his 390px (phone) sample with the same
  curve: at that width the rail switches to one full-width card (his own
  separate ask: "make sure only one project card is showing"), where the
  exact gap/width barely matters since there's never a second card on screen
  to compare against. That's a real RULE change (100% width, no peek), not a
  point on the same curve, so it's an explicit `@media (max-width: 560px)`
  override, not folded into the formula. The blurb's min-height was sized off
  the same math: Manas's ~306-character blurb needs an estimated ~9 wrapped
  lines at the card-width formula's 230px floor (~6.5px/char at 12.5px body
  text), so 16.5em (10 lines) leaves a line of headroom — an ESTIMATE, not a
  browser measurement, worth a visual check once possible.
- **Arrows**: audited the existing logic rather than assuming it needed a
  fix. Found one real bug: `scrollByCard`'s scroll distance used a hardcoded
  `const gap = 20`, which is now WRONG since gap is a responsive clamp, not a
  fixed 20px. Fixed to read the live computed `column-gap` off the rail
  element instead. Everything else (canLeft/canRight via live scroll
  position, ResizeObserver for the box shrinking, keyboard handler) was
  already viewport-agnostic and needed no change.
- **Real content, per his three answers:**
  - Manas: full rewrite shipped as given (desktop cosmic simulation console,
    built for the IIT-M hackathon) — confirmed real, not exploratory typing.
    Dropped `tentative` accordingly. Kept "New" in its stack list — confirmed
    real, not a stray click.
  - "This Portfolio" -> "Portfolio (Melvin Chirag)" (added the missing space
    from his typed version — flagged to him, easy to revert if he'd rather
    keep the original name).
  - "Hackathon Project / TBD" placeholder replaced outright with Lingo, a
    real, won hackathon project. Blurb tightened per his instruction ("keep
    the winning parts remove others if needed"): kept what Lingo does and the
    SpartaHack 11 win, cut the "first hackathon" framing and the built-with
    sentence (redundant with the stack tags already shown right below it).
    Dropped `tentative`.
  - Present's intro paragraph: his new copy, with two typos fixed (Vl-JEPA ->
    V-JEPA, PAlM-E -> PaLM-E — both real published model names, not
    stylistic choices) and the exclamation mark removed (melvin-voice hard
    rule, no exceptions). Content and structure otherwise untouched.
  - Present's box max-width left at 1060, NOT nudged toward his ~1000
    sample — his three exports gave 1000/1060/900 for desktop/split/phone,
    which isn't a coherent trend (split-screen higher than desktop makes no
    sense as an intentional edit), and he never called box-width out as
    broken in his prose notes. Weak, inconsistent signal isn't enough to
    justify a change on its own.
- **Deferred, correctly:** "we can perhaps use these specs for all other
  pages too if permitted by code" and "this formatting needs to be cleanly
  applied to all other slides" — noted, not acted on yet. He himself
  sequenced hero first, other pages after; the alignment PRINCIPLE (fixed
  block heights, not flex-grow, wherever cards sit side by side) is the thing
  to carry forward when we get there, not a mechanical copy-paste of these
  exact numbers.
- Build (`tsc -b && vite build`) + oxlint clean. Verified in dist: both
  clamp() formulas intact, the 560px override intact, both min-heights
  intact, Lingo's/Manas's/V-JEPA's real text present, the old "Hackathon
  Project"/"TBD" placeholder text gone entirely.

### [CLAUDE] Project cards: no more separate Explore Project link (2026-08-10)
Melvin, after seeing the tag-thread pass: remove the golden hairline above the
stack list (he only wanted the accent color + dot, not a divider), and remove
the "Explore Project" button entirely - hovering the project's name or its
preview image should do what that button did, and dropping it should even out
card heights across the row.

- `.tag-thread::before` (the hairline) deleted. Padding-top that used to clear
  it cut down to match (1.05em/0.85em -> 0.5em/0.4em) so there isn't leftover
  dead air where the line used to be.
- Project cards: image + name are now wrapped in one `<a>` (only when `p.href`
  exists - `tentative` projects with no target stay inert, same as before, so
  nothing links to nowhere) using a named Tailwind group so hovering either
  one tints the image, colors the name accent, and fades in a small arrow
  glyph in the image's corner. That glyph is the SAME `↗` already used on the
  Resume link elsewhere in the hero, not a new affordance.
- Build + oxlint clean. Verified in dist: "Explore Project" string gone, the
  `::before` rule gone, the named-group hover rules compiled correctly
  (`group/card`, `group-hover/card:*`).

### [CLAUDE] Hero small-things + copy pass (2026-08-10)
Melvin: "focus on smaller things in the hero page + text and content." Asked
what "smaller things" meant rather than guessing across a page with this many
WebGL dependencies; his answer was a full punch list. All items below except
one are done; the exception is flagged, not silently skipped.

- **Nav links (Work/Vision/About) were never on-brand** — plain white/grey.
  Now `text-accent` (active) / `text-accent/55` (inactive), matching the name
  logo which already carried the accent. Desktop + mobile menu both.
- **Present slide broke on in-between widths** ("split screen on my laptop...
  same problem on phone"). Root cause: `md:grid-cols-3` is a binary switch —
  fine below `md`, forced to exactly 3 columns at/above it regardless of
  actual room, so a split-screened or landscape-narrow viewport crammed 3
  columns into space for maybe 1.5. No single breakpoint fixes a CONTINUOUS
  problem. Replaced the grid with `.project-rail`, a scroll-snap strip
  (HeroBeats.tsx's `ProjectRail`) — however many cards fit at the current
  width show, the rest scroll. On a normal desktop all 3 fit and there's
  nothing to scroll, so it looks identical to the old grid there; it only
  changes behaviour exactly where the grid was breaking.
- **Same component solved the arrow-key ask** ("a feature only for that glass
  box in the present slide to scroll like a left and right arrow key on the
  left and right side of the box respectively") rather than bolting on a
  second mechanism: two circular accent buttons sit on the rail's own
  left/right edges (kept INSIDE `.slide-glass`'s `overflow: hidden` — a
  negative-offset button hanging off the edge would just be clipped, so no
  carousel-style overhang here), each hidden when there's nothing left to
  scroll that direction (live scroll-position check + ResizeObserver, so
  entering split-screen mid-session updates it), and a real ArrowLeft/
  ArrowRight keydown handler on the rail itself. Checked first that nothing
  else in the app already binds those keys globally — nothing does.
- **Stack (Present) + Areas (Future) get real design, not just accent color.**
  He asked for accent color AND to "creatively place" both lists the same way
  in every box. Rather than invent a new decorative language, grounded it in
  the site's OWN stated motif — this project's CLAUDE.md literally names "a
  glowing timeline thread" as the thing that persists across every page.
  New shared `TagThread.tsx` + `.tag-thread` (index.css): a thin accent
  hairline (gradient-faded at both ends, so it reads as a thread laid across
  the box, not a rule dividing it) with each word preceded by a small glowing
  accent dot. Explicitly not pills/chips — CLAUDE.md already rules that look
  out, and a previous round ruled it out for these exact two lists. One
  component, one CSS block, used by both frames (`compact` prop turns it down
  for Present's narrower cards) so it reads as ONE considered treatment, not
  two different guesses.
- **Kicker labels removed everywhere** ("right about 'Lets Build something
  meaningful' there is 'Say Hello' I want things like that gone everywhere").
  Grepped for the pattern rather than trusting memory: found and removed 4 —
  Contact's `(Say Hello)`, Contact's `(Testimonials)`, Work's `(The Present)`,
  Vision's `(The Future)`. About.tsx never had one.
- **Headline rewrite.** "Let's Build Something Meaningful." -> "Let's Build
  What Comes Next." Kept his own "Let's Build" opener (his words, per the
  voice skill's rule to reuse rather than invent when in doubt) and swapped
  only the back half, forward-looking rather than generic, echoing the
  Past/Present/Future frame already established through the whole hero.
- **"Testimonials" renamed to "Kind Words"** in the one place it's user-facing
  (the toggle tab + its aria-label). Left every internal id/type/function name
  as `testimonials` throughout Contact.tsx on purpose — that's plumbing, never
  shown on screen, and renaming it would just be a large diff for no visible
  gain.
- **"Stalk me here" vs the ring — investigated, not blindly re-"fixed".**
  Re-derived the box math: `.orbit-ring` is 220px, `items-center` on a flex
  column centres both the label and the ring on the same cross-axis line
  independent of each other's width, so they are PROVABLY aligned as boxes.
  Added `text-align: center` on the label as harmless hardening, but that's
  not fixing anything measured broken. The likely real cause, if this still
  reads as off to him: 6 points rotating together in ONE direction are
  bilaterally symmetric about a vertical axis only 12 times per lap (every
  30deg) — the rest of the time the cluster is genuinely lopsided, which will
  always look "off" against a static label above it. That's an inherent
  property of a single-direction rotating ring, not a layout bug, and fixing
  it would mean either mirrored pairs going opposite directions (breaks his
  explicit "counter clockwise" instruction) or stopping the motion (breaks
  "orbiting" itself) — a call for him, not a guess. Flagged to him directly
  rather than silently picking one.
- **Not done, correctly out of scope this round:** filling in real content
  "perfectly for every page" — he himself sequenced this as hero-first, other
  pages after, so left for that phase. Manas/hackathon-project placeholders
  are unchanged (still blocked on his real specifics, see WORK ON LATER).
- Build (`tsc -b && vite build`) + oxlint clean. Verified in the built output:
  accent nav classes present, both `.tag-thread` rules present, `.project-rail`
  + `.project-rail-arrow` rules present, all 4 old kicker strings gone, new
  headline and "Kind Words" both present.

### [CLAUDE] Glyphs no longer cut off on Future -> Present (2026-08-10)
Melvin: verified round 8's ring is good. One remaining rough edge: "when we're
transitioning from the future to the present the glyphs disappear abruptly
instead of that I would prefer it if they disappeared gradually, the ones in
the visibility should just go up and then it needs to disappear."

- **Root cause: `useSwarmMounted` hard-unmounted `<ContactMaskSwarm>` the
  instant `heroScroll.frame` dropped below FUTURE.** React tears the whole
  WebGL draw down in one frame when a component unmounts — any glyph mid-arc
  just vanishes, no matter how good its own shader-side fade math is. The
  glyph's `vAlpha` life-cycle fade was never the problem; the component
  disappearing out from under it was.
- Fix: a new shared scalar, `swarmExit.fade` (contactVisibility.ts), same
  "mutable object read inside useFrame" pattern as `contactHandoff.t`. It's
  SNAPPED to 1 on entry (the existing staggered per-instance intro fade already
  handles arrival well — no need to layer a second ramp on top and slow it
  down) but RAMPED to 0 over 1.2 real seconds on exit, using clock time rather
  than scroll distance so a fast flick up still fades gently instead of
  snapping. `useSwarmMounted` now stays mounted for as long as this fade is
  above ~0, and only unmounts once it's actually reached zero.
  `ContactMaskSwarm` multiplies it into every material's `uFade` — position
  (the rise) is completely untouched, only opacity eases out, which is exactly
  "they go up, then disappear" rather than "they stop existing".
- Simulated the tick loop in Node to confirm timing before touching the real
  file: unmounts at t=1.18s against a 1.2s target, and scrolling back into
  Future mid-fade snaps the fade back up cleanly (it was already visible,
  just getting brighter again — not a pop-in).
- Build (`tsc -b && vite build`) + oxlint clean.
- Still unverified in a browser for THIS specific change — extension
  connection was available for round 8 but is untested for this one.

### [CLAUDE] X + Instagram URLs filled in (2026-08-10)
Melvin supplied the last two pending social links: X https://x.com/MelChirag,
Instagram https://www.instagram.com/chiragmelvin/. One-line change in
`data/profile.ts` — both `SocialLinks.tsx` (hero) and the Contact orbit ring
already branch on `href` being non-empty and already had brand-mark paths for
both platforms, so they go from dimmed "link coming soon" to live automatically,
no other file touched. Build + oxlint clean; confirmed both URLs present in the
built JS.

### [CLAUDE] Round 8: the socials are a circle now (2026-08-10)
Melvin: "The infinity thing is just not working, just make it circular and
please remove the trace. Also the socials need to be aligned in the center
right. make sure the path is counter clockwise."

- **Dropped the ∞ after five attempts.** Worth recording why, so nobody
  "restores" it later: the lemniscate was measurably correct every single time
  it was reported broken — right curve, right scale, six icons spread perfectly
  evenly, closest pair 81px. The round-7 diagnosis was also right (an unmarked
  path can't communicate its own shape, so stroking it made the ∞ legible). But
  he doesn't want a visible track, and those two facts together mean the
  figure-eight is simply not achievable here. A circle is: it's the one closed
  path whose shape is unambiguous from a few points on it, because every point
  sits the same distance from a centre the eye finds for free. **If anyone ever
  brings the lemniscate back, the track has to come back with it.**
- Path: 72-segment polyline, r=88 in a 220x220 box, generated with Node.
  **Counter-clockwise comes from the minus sign** in y=cy−r·sin t — screen y
  grows downward, so subtracting sin sweeps right → top → left → bottom.
  Increasing `offset-distance` then travels that way, so no
  `animation-direction: reverse` is needed. Verified: 6 icons at even arc
  length, 88px apart (52px clear between 36px icons), everything inside the box
  (x 4-216, y 16-204 of 220). Polyline error vs a true circle is 0.08px.
- Renamed `.infinity-loop*` → `.orbit-ring*` and `infinity-orbit` →
  `orbit-spin`; the old names would have been actively misleading. 22s per lap
  = 25px/s, a shade calmer than the old 32px/s.
- Dropped the 420px scale-down media query: 220px fits the content column even
  on a small phone, unlike the 340px figure-eight.
- "Center right": the right column now uses `flex flex-col items-center
  md:self-center`, so the ring sits on the form's vertical midline and the
  "Stalk me here" label is centred over it. A circular ring with a
  left-aligned label reads as a mistake.
- Build + oxlint clean. Verified in `dist`: path coordinates intact through
  Lightning CSS, zero occurrences of `infinity`, and the reduced-motion
  `animation:none` is still scoped inside its media query (a bare one would
  have silently frozen every icon).
- Still unverified in a browser — extension has been down 8 rounds.

### [CLAUDE] Round 7: the layout was never a randomness problem, and the ∞ was never a geometry problem (2026-08-10)
Melvin, after round 6: masks want "a more pleasing manner, not necessarily too
symmetrical but well placed from an aesthetic pov"; glyphs still too fast; and
the socials *still* don't read as an infinity loop (his words: we've tried
thrice, take the circle if you can't). Browser extension still disconnected —
seventh unverified round, all diagnosis is measurement.

- **THE ∞ — FOURTH REPORT, AND THE FIRST CORRECT DIAGNOSIS.** Re-measured the
  shipped path in Node: 831px long, a textbook figure-eight, six icons at even
  arc length (0/17/33/50/67/83%), closest pair 81px apart. Geometry *and* scale
  are both correct — so rounds 1-3 fixed the curve (fine) and round 6 fixed the
  size (fine) and none of it mattered, because **a moving dot does not draw its
  own path.** Six identical circles gliding at constant speed over a 26-second
  lap give the eye nothing to integrate into a shape. The ∞ only ever existed in
  the code. His original ask was that they *look like* an infinity symbol AND
  move along it; only the second half had ever been built.
  Fix: stroke the lemniscate on screen (`.infinity-loop-track`, hairline accent
  at 0.16 alpha, lifting to 0.30 on hover, which is also when the icons halt).
  `LOOP_PATH` in Contact.tsx is now the single source of truth — it feeds both
  the visible `<path>` and, via a `--loop-path` custom property, the icons'
  `offset-path`, so the drawn line and the travelled line cannot diverge.
  Kept the ∞ rather than falling back to the circle he offered: the shape was
  never wrong, only invisible.
- **MASK LAYOUT — round 6's method was the problem, not its randomness.** A
  jittered/stratified grid is the textbook answer to "irregular but evenly
  spread", and the offline search delivered exactly that (no overlaps, edge-to-
  edge coverage, no shared rows/columns). It still looked unconsidered because
  **even coverage IS the failure**: 18 faces spread uniformly is wallpaper — no
  focal point, no hierarchy, no relationship to what the section is for. More
  randomness could never have fixed that. So this round is HAND-COMPOSED, not
  searched: 17 faces that FRAME the reading column instead of sitting behind it
  (upper-right cluster → thinning descent down the right → anchored floor →
  sparse single file down the left margin), deliberately uneven density
  (x 6/1/4/6, y 5/3/3/6), and size used as depth (0.55-1.15, big low/outboard).
  Verified offline against real world-unit footprints (a scale-1.0 face is
  103×161px = 0.071×0.146 of the section rect): 0 overlapping pairs, tightest
  clearance 1.15×, 0 intrusions into headline / social loop / Return button.
- **GLYPH SPEED — the number that mattered wasn't the one being tuned.** Lit
  duration was already 13.3s, which sounds slow; but glyphs cover ~5.7 viewport
  heights over that life on a power curve, so nearly all of it happens at the
  END. Measured top-of-arc speed: ~0.86 viewport heights **per second** — a
  streak, not a drift. Fixed both terms: life 13.3s → 25s (ROVE_SPEED 0.0045 →
  0.0024) and rise exponent 2.0 → 1.6, landing at ~0.35. Density unchanged
  (ON_FRAC untouched, so the same share of the pool is lit at any instant).
- **Also:** faces are sized off the camera's visible extent, which tracks
  viewport HEIGHT — so on a phone they kept desktop size while the content
  column collapsed around them, putting them on top of the text. Added a
  width-driven fit factor (`FIT_REF_WIDTH`, floored at 0.5).
- Build clean, oxlint clean; confirmed `offset-path:var(--loop-path)`, the track
  rule and the path constant all survive Lightning CSS + the JS minifier.
- **Known debt:** `docs/CODEBASE.md` still describes the pre-`GlobalScene`
  structure (`SceneCanvas` / `ParticleField` / `PortraitTriptych`). Added the
  `ContactMaskSwarm` entry and a drift warning; a full pass is still owed.

### [CLAUDE] Round 6: organic mask layout + the infinity loop was just TOO SMALL (2026-08-10)
Melvin approved round 5's handoff ("I like this the most"). Two remaining:
masks too grid-like, and the socials still not reading as an infinity symbol.
- **THE INFINITY BUG WAS SCALE, NOT MATHS — and I'd misdiagnosed it twice.**
  Measured it instead of guessing: the container was 200x100, so after the
  18px icon inset each lobe was only ~88x40px, while the icons riding it are
  36px. **The icons were ~90% of the lobe height.** No arrangement of 36px
  circles on a 40px-tall lobe can read as a figure-eight — it can only look
  like a jostling cluster, which is exactly what his screenshots showed. Both
  earlier "fixes" (re-stitching arcs, then swapping to a true Gerono
  lemniscate) were fixing a curve that was already fine. The Gerono maths from
  round 3 was correct and is kept.
  FIX: container 200x100 → 340x155, so lobes are ~152x119 and the icons are
  ~30% of lobe height (was 90%); path length 409px → 831px, six icons ~139px
  apart; duration 18s → 26s so the linear speed stays calm over the longer
  path. Added a `transform: scale(0.8)` under 420px viewport since `path()`
  coordinates are absolute px and can't fluidly resize — safe here because
  `.social-btn` has no backdrop-filter, so this doesn't trip the
  transformed-ancestor trap documented at the top of index.css.
- **Masks: jittered (stratified) grid, replacing the strict 6x4.** Round 2's
  freehand scatter read as "uneven empty space"; rounds 3-4 over-corrected to
  a rigid grid, which he then called "too symmetrical... rows and columns".
  The standard answer to "irregular but evenly covering" is a jittered grid:
  start from 6x4 so coverage is guaranteed, push each point up to ±46% of a
  cell, drop 6 cells so the count is irregular too, vary scale per slot.
  Rather than eyeball it, I SEARCHED the parameter space offline (node, ~900
  candidates over seeds × jitter amounts) scoring on: no two faces
  overlapping, coverage touching all four edges, and an explicit penalty for
  any pair sharing a near-identical fx or fy — that last term is what
  actually kills the "rows and columns" read, and the first search pass
  (without it) still produced a visible bottom row. Winner: 18 masks, closest
  pair 1.16× their mean height apart (>1 = no overlap), spanning fx
  0.09–0.89 and fy 0.10–0.93, verified with an ASCII coverage map. Baked in
  as literals (not a runtime hash) so the layout is stable across loads and
  any single face can be nudged by hand later.
- Build clean, oxlint clean; confirmed the 1073-char path and the 340px
  container both survive Lightning CSS minification into dist.
- **VERIFICATION GAP, sixth round:** extension still disconnected. Both fixes
  here were derived from MEASUREMENT rather than eyeballing (icon-to-lobe
  ratio; overlap/alignment scoring), which is the best substitute available,
  but still not the same as seeing it.

### [CLAUDE] Round 5: the fade window was BACKWARDS — proved by arithmetic (2026-08-10)
Melvin: still overlapping. "Create layers perhaps. The big mask should not
come down into the contact page and needs to stay only in the future page.
The small masks should trigger... when i have completely reached contacts or
at atmost 1 sec earlier."
- **Found the real bug by TRACING THE ARITHMETIC instead of guessing.** Ran
  the round-3 leave-fade math over a scroll sweep (node one-liner, table in
  the transcript). Result: the big mask sat at **full opacity until Contact
  already covered 38% of the screen**, and was still 60% visible at 63%
  coverage. It only finished fading when Contact covered 100%. That is
  precisely the overlap in his screenshots — the fade window was inverted.
  The old code faded over the last 500px BEFORE the track bottom hit the
  viewport top, which is the WRONG END of the transition entirely.
- **Fix, and it's the "layers" idea he suggested:** one shared scalar,
  `contactHandoff.t`, published from contactVisibility.ts and read by BOTH
  layers, so they can't hold conflicting notions of "am I past the hero yet"
  (that disagreement is what every previous round of this bug actually was).
  t = heroTrack.bottom / viewportHeight, clamped: 1 = Future owns the screen,
  0 = Contact owns it, so `1 - t` is literally "fraction of the screen
  Contact has taken". Deliberately NOT heroScroll.progress — that clamps at 1
  across the whole post-track span and cannot distinguish "just left Future"
  from "deep in Contact", which is the exact distinction needed here.
  - BIG MASK: fades across the FIRST slice — fully gone at t = 0.8, i.e.
    once Contact covers 20%. Never mount-gated (mount-toggling is what made
    it pop), continuous in scroll position so it reverses cleanly upward.
  - SWARM: mount is now a LATCH, which is the part earlier rounds kept
    missing. Triggers at t <= 0.35 (Contact ~65% covered — "completely
    reached or at most 1 sec earlier"); STAYS mounted while frame === FUTURE
    so already-airborne glyphs keep floating if you scroll back up; resets
    only when frame < FUTURE (Present or earlier). A stateless threshold
    satisfies the trigger but breaks the scroll-back-up case; mounting on
    the Future frame (an earlier attempt) does the reverse. Only a latch
    does both — that's why this kept oscillating between two wrong fixes.
- **Verified by simulation, not by eye** (extension still down, 5th round):
  ran the full scroll journey — down through Past/Present/Future, into
  Contact, back up to Future, back to Present, forward again — against the
  real constants. All eight checkpoints match his spec exactly: big mask
  full through Future and zero before Contact arrives; swarm off in Future
  initially, on at ~65%, still on when scrolled back to Future, off at
  Present, and correctly does NOT re-appear in Future until Contact is
  reached again.
- MaskField.tsx touched again but the actual CODE delta is 3 lines (import,
  one constant, one replaced expression) — verified by diffing with comments
  filtered out. Everything else in that file is untouched.
- Build clean, oxlint clean.

### [CLAUDE] Round 4: found the ACTUAL collision bug + empty bottom (2026-08-10)
Melvin sent two screenshots (still couldn't check myself, extension still
down) — real evidence this time, and it changed the diagnosis.
- **What the screenshots show:** the big mask still fully overlapping the
  Contact form/social row, AND the bottom third of the section completely
  empty of masks ("the UI is confused").
- **On the big-mask overlap: likely a stale deployment, not a live bug.**
  Working through the geometry, the previous commit's leave-fade math checks
  out (reasoned through the exact scroll-position math by hand). The far more
  likely explanation: Vercel takes a minute or more to build this project
  (draco/wasm assets), and if Melvin checked shortly after that push landed,
  he'd have been looking at the PREVIOUS deployment — which had the wrongly-
  reverted Contact-only swarm and no leave-fade at all. That deployment would
  show EXACTLY these screenshots: small masks correctly confined near
  Contact (matches), big mask not fading at all (matches, because that fix
  didn't exist yet), bottom empty (matches, still the 2-row grid). Flagged to
  Melvin to hard-refresh / re-check after this push actually lands, since I
  still can't confirm the render myself.
- **Found a REAL bug regardless, in the swarm's own logic, from working
  through his clarification of what "should stay in one plane" actually
  means:** "when I come to the contacts page thats when the smaller masks
  should get triggered to fly in... if I scroll up and stay in the future
  slide, the glyphs from below should still be floating upwards unless I go
  to present or further back." Round 3.5 (the previous fix) narrowed the
  swarm to mount ONLY on `contactInView`, throwing away the Future-frame
  mounting — but that was the WRONG half to revert. The actual bug was never
  the wide mounting condition (Future OR Contact); it was that
  ContactMaskSwarm used to fall back to a VIEWPORT-sized anchor rect whenever
  `!contactInView`, which force-relocated the faces into the CURRENT
  (Future) viewport — that relocation is what put them on screen at the same
  time as the big mask. Fixed properly this time:
  - `showSwarm = frame===BEAT_COUNT-1 || contactInView` restored in
    GlobalScene.tsx (mounts across Future + Contact again).
  - The viewport-rect fallback is GONE from ContactMaskSwarm.tsx entirely —
    it now ALWAYS anchors to `#contact`'s real live rect, on-screen or not.
    During Future that rect is genuinely below the viewport (large positive
    `top`), so the FACES sit at their true off-screen position and are
    simply not visible — no force-relocation, no collision. Their GLYPHS
    still reach the visible Future viewport because they drift a large
    distance upward (the existing big `uDriftUp`) — far enough that some
    cross back into view even from an off-screen origin. This is exactly the
    effect described: faces only "fly in" once you've genuinely scrolled to
    Contact (their real position is on-screen for the first time), glyphs
    already in flight keep floating up if you scroll back to Future, and the
    whole thing stops existing once you scroll further back than that
    (component unmounts entirely below Future).
  - `contactInView` prop removed from ContactMaskSwarm — no longer needed
    now that layout never switches basis.
- **The empty bottom, a real, separate, simple bug:** the grid only had 2
  rows (fy 0.18/0.58), covering roughly the top 60% of the section. Now 4
  rows (fy 0.1/0.36/0.62/0.88), spread across nearly the section's full
  height. 24 slots total (was 12) — cheap, still one shared sim underneath.
- Build clean, oxlint clean, MaskField.tsx confirmed IDENTICAL to last
  commit (this round's fix lives entirely in GlobalScene.tsx and
  ContactMaskSwarm.tsx, the leave-fade from last round untouched).
- **VERIFICATION GAP, fourth round running:** extension still disconnected.
  Reasoned through this one more carefully than the last few given real
  screenshot evidence to work from, but still genuinely unseen by me.

### [CLAUDE] The real fix: the big mask fades on leave, doesn't just stay pinned (2026-08-10)
Melvin, on the previous fix, still unseen (extension still down): "the big
mask needs to stay at future slide and should not come up" — into Contact.
- **This reconciles his two seemingly-opposite complaints.** Earlier: "it
  disappears and reappears" (a hard pop was the bug). Just now: it shouldn't
  "come up" into Contact at all (round 3's fix of leaving it always-mounted
  was ALSO wrong, just a different wrong). The actual bug underneath both:
  MaskField's canvas is `position:fixed`, scroll-independent — once
  `heroScroll.progress` clamps at 1 (past the whole hero track),
  `MaskParticles` just freezes at its final pose and sits pinned on screen
  FOREVER, however far you scroll into Contact. Neither "always mounted" nor
  "hard unmount at the contactInView boundary" was ever going to fix that;
  both are binary toggles on top of a mask that doesn't actually know where
  the viewport is relative to the hero track.
- **Fix: a genuine scroll-driven fade, not a mount toggle.** One small,
  additive change to MaskField.tsx (see the diff — this is the ONLY line
  group touched, everything else in that file is untouched, still the
  policy): reads `#hero-track`'s own bottom edge each frame and fades the
  mask out smoothly over the last 500px before that edge reaches the
  viewport top. Full strength through the entire hero including Future, gone
  by the time Contact is actually on screen, and — because it's a continuous
  function of scroll position, not a state flag — reverses cleanly if you
  scroll back up, with no pop in either direction. This is the first time
  MaskField.tsx has been touched all session; the change is small, additive
  (existing `fade = eIntro` became `fade = eIntro * leaveFade`, nothing else
  moved), and confirmed via `git diff` before building.
- GlobalScene.tsx's own gating (swarm mounts on `contactInView`, big mask
  always mounted on `isHome`) is UNCHANGED — this fix lives entirely inside
  MaskField.tsx's own per-frame fade math, not in how/when the component
  mounts.
- **VERIFICATION GAP, third round running:** tried the extension again,
  still disconnected. Shipping on the same basis as the last two rounds:
  build+lint clean, the diff itself reviewed line by line before committing
  (given this is the file that's been protected from changes all session,
  extra care here specifically), but genuinely unseen.

### [CLAUDE] Fixing round 3's mistakes: swarm collision, dropdown, infinity path (2026-08-10)
Melvin, on round 3, still unseen by me at that point (extension still down):
- **"Same plane" was misread.** Round 3 mounted the swarm starting on the
  Future frame so it would be on screen at the same time as the big mask —
  Melvin clarifies that is NOT what he meant: "their effect should be shown
  simultaneously" meant the GLYPHS should read as reaching toward the big
  mask, not that the big mask and swarm should physically render together.
  Having both on screen at once on the Future frame was "colliding". Fixed:
  swarm is CONTACT-ONLY again (`isHome && contactInView`, the `contactInView`
  prop it still needs is for the viewport-vs-section layout basis, not for
  gating mount at all anymore — see GlobalScene.tsx). The big mask's
  always-mounted fix from round 3 stays (that solved a real disappear/
  reappear glitch he did confirm). Removed the now-dead `showSwarm`/
  `useHeroFrame`/`BEAT_COUNT` plumbing this created in GlobalScene.tsx.
- **Dropdown option list was rendering white.** `color-scheme: dark` on
  `.field` (added earlier) covers the select box itself but Chromium doesn't
  reliably extend it to the native option POPUP, which is its own OS-level
  surface. Fixed with an explicit, SOLID `background-color`/`color` on
  `.field-select option` — solid because the popup doesn't composite with the
  page behind it, a translucent value would just look grey/wrong there.
- **Infinity loop "flowing from two different directions".** The round-2
  path hand-stitched two circular arcs with manually chosen sweep flags —
  apparently that produced a real discontinuity (or at least read as one),
  exactly what "two streams instead of one" describes. Replaced with a
  genuine Lemniscate of Gerono, x(t)=cx+ax·cos(t), y(t)=cy+ay·sin(t)·cos(t),
  sampled at 60 points over one continuous 0→2π sweep via a Node one-liner
  (not hand-placed), so there is mathematically only one direction of travel,
  no seam. Noted for Melvin: a true figure-eight's two lobes necessarily curl
  in OPPOSITE senses relative to each other — that's what makes tracing it
  read as one flowing S through the centre rather than two circles side by
  side, so don't mistake that (correct) property for the bug again if it's
  still visible; if the OVERALL sense still reads backwards,
  `animation-direction: reverse` is a one-line fix.
- **VERIFICATION GAP, still open:** tried the Chrome extension again before
  this round and it's still disconnected. Same call as last round: shipped
  on build+lint cleanliness and the underlying reasoning (especially for the
  infinity path, verified mathematically via the generator script rather than
  eyeballed) rather than block further. Two rounds in a row now without a
  live check — flagging this pattern explicitly since it's no longer a
  one-off.

### [CLAUDE] Mask swarm round 3 + infinity-loop socials + Contact copy (2026-08-10)
Melvin, after seeing round 2 live — a big list, worked through all of it:
- **Facial features still not visible** → ported the hero's eye/nose
  brightening AND its blink cycle back in (round 2 had dropped both for
  scope). Blink now runs PER INSTANCE with its own random gap (not all twelve
  in lockstep) — reads as alive rather than mechanical.
- **Not symmetric, uneven empty space** → replaced round 2's organic scatter
  with a real 2-row × 6-col grid, mirrored left/right (fx values sum to 1.0
  in pairs, scale lists mirrored row-to-row). Count raised 10 → 12 per his
  "feel free to increase if you must."
- **Glyphs too fast, want them "more lived in"** → GLYPH_ROVE_SPEED slowed
  further (0.007→0.0045), GLYPH_ON_FRAC raised (0.05→0.06): lit duration
  ~7.1s → ~13.3s.
- **Glyphs should float "all the way to the top of the site"** → uDriftUp
  raised hugely (6.5→32 local units). At this scale that's several viewport
  heights of upward travel during the lit lifetime, not a local wobble. Exact
  "reaches the literal top of the document" would need each instance's real
  distance to y=0, which changes as page height changes — used one generous
  shared distance instead (same kind of tradeoff as round 2's border-drift).
- **They follow the cursor but don't look up/down** → added pitch
  (rotation.x) alongside yaw, same LOOK_LAG/idle behavior, capped tighter
  (±20deg vs yaw's ±40deg, real heads tilt less than they turn).
- **Masks vanishing and reappearing between Future and Contact — architecture
  fix in GlobalScene.tsx:**
  - The hero's single big mask now stays mounted for the ENTIRE home route
    (was: hidden whenever contactInView, causing the disappear/reappear).
  - The swarm now mounts starting on the FUTURE frame (`useHeroFrame() ===
    BEAT_COUNT-1`), not just once Contact is in view, and stays mounted
    continuously through Contact via `showSwarm = frame===3 || contactInView`
    — one continuous span, one mount, so the sim/glyph-roving/intro state
    never resets when crossing that boundary.
  - `ContactMaskSwarm` now takes a `contactInView` prop and switches its
    LAYOUT BASIS on it: full viewport rect while `!contactInView` (so it's
    actually visible immediately on the Future frame, not off-screen waiting
    for Contact to scroll up), `#contact`'s own rect once `contactInView`
    (so it scrolls naturally with the section). One deliberate position jump
    at that exact handoff instant — a truly seamless cross-fade between two
    coordinate bases was more engineering than this pass affords; staying
    MOUNTED across the jump (preserving sim/glyph/intro state) is what
    actually mattered per his complaint, and that part is real.
- **Infinity-loop social icons** on the Contact page's "Stalk me here" row
  (see below — renamed from "Or find me here"): six icons (GitHub, LinkedIn,
  X, Instagram, Email, Resume) orbiting a figure-eight via CSS Motion Path
  (`offset-path` + `offset-distance`, new `.infinity-loop`/`.infinity-loop-item`
  in index.css) rather than a hand-rolled JS/rAF loop — the browser drives it
  off the compositor, one shared `@keyframes` with each icon just starting at
  its own point along the path (`--start`), and "pause on hover" is a single
  `animation-play-state` rule. The path is two same-radius circular arcs
  sharing one crossing point, swept in OPPOSITE directions (what makes two
  circles read as one figure-eight instead of a pretzel). Exported
  `ICON_PATHS` from SocialLinks.tsx so this reuses the same brand marks
  rather than redefining them.
- **Contact page copy (his exact words, used verbatim):** removed the "Based
  in Michigan..." paragraph; "Or find me here" → "Stalk me here"; "What is
  this about" → "What is this about?"; REASONS dropdown gained "You have a
  serious crush on me" and "You have immeasurable resentment for me" — his
  own joke additions, not softened.
- **VERIFICATION GAP, flagged honestly:** the Chrome extension was
  disconnected for this whole round (three connection attempts, all failed) —
  per the tool guidance on not looping against a broken tool, stopped after
  three and shipped on build+lint cleanliness instead of a live check. Build
  clean, oxlint clean, MaskField.tsx confirmed zero diff, but NONE of this
  round's actual visual/behavioral results (grid symmetry, feature
  visibility, blink, glyph pacing/distance, pitch, the Future/Contact
  handoff, the infinity loop's direction and pause-on-hover) have been seen
  running. This is the first round this session shipped without that check —
  flagged clearly to Melvin rather than implied as verified.

### [CLAUDE] Mask swarm round 2: bigger, glyphs, real cursor-follow, real intro (2026-08-10)
Melvin, after seeing v1 live: too blurry, not following the cursor at all,
fade-in should be the hero's fly-from-the-deep not a flat fade, needs the
glyph layer too (traveling far, lingering longer), lag should be ONE second
(not three), and must stay contained inside the Contact section's frame.
- **Blurry, fixed.** The real cause: `gl_PointSize` doesn't shrink with the
  group's scale (it's driven by `-mv.z`, barely affected by x/y scale on a
  thin shell), so shrinking the WHOLE mask via BASE_SCALE while leaving dot
  size fixed made dots overlap and swallow the silhouette. Fixed by moving
  BOTH ends at once: BASE_SCALE 0.15→0.27 (bigger face) and uParticleSize
  1.1→0.65 (smaller dots), plus SIZE 56→84 (~2.25× more particles, still cheap
  for one shared sim). Bigger shape + relatively smaller dots = reads as a
  small SHARP face instead of a blob.
- **Cursor-follow was a real bug, found and fixed.** v1 used
  `useThree().pointer`, R3F's own NDC pointer — which only updates while the
  CANVAS ELEMENT is the topmost thing under the cursor. The Contact section is
  dense with real DOM content (form, buttons, text) sitting above the canvas
  in stacking order, so hovering any of it never reached the canvas and the
  pointer barely moved. Fixed with a raw `window.addEventListener('pointermove')`
  tracking clientX/clientY directly — not gated by DOM hit-testing, and
  already the exact approach MaskField.tsx's own drag-rotation uses. Verified
  the listener genuinely fires in this environment (confirmed via an injected
  counter) before trusting the fix.
- **YAW_LAG 3.0 → 1.0** per his correction after seeing it live.
- **Intro is now a real fly-in**, not an opacity ramp: each instance gets its
  own z-depth (`INTRO_Z_DEEP`) that eases toward 0 over `INTRO_SECS`, same
  easeOutCubic shape as the hero's own entrance. Staggered per instance
  (`INTRO_STAGGER`, time-since-mount gated, not wall-clock — a real bug I hit
  and fixed mid-build: comparing a stagger offset to `performance.now()`
  directly is nonsense since that's browser uptime, not time-since-mount) so
  the ten arrive one after another, reading as emerging from an abyss rather
  than a single synchronized pop-in.
- **Glyph layer ported over** (binary + Telugu, same mechanism as
  MaskField.tsx, duplicated not imported). Lit duration raised from the
  hero's ~2.2s to ~7.1s (`GLYPH_ON_FRAC`/`GLYPH_ROVE_SPEED` retuned), and drift
  distance raised hugely (`uDriftUp` 0.16→6.5 etc, LOCAL units, scales with
  each instance's BASE_SCALE) so a glyph travels well past its own tiny face
  before fading — an approximation of "reaches the section's edge and
  disappears there", not a precise per-instance distance-to-border
  calculation (that would need each slot's exact distance to its nearest
  edge; this uses one generous shared distance instead, tunable in one
  place if it still reads as too short/long once he watches it live).
- **Each instance now gets its own cloned ShaderMaterial** (both the base dot
  layer and the glyph layer) instead of one shared material — needed so each
  can run its own independent intro fade while all ten still read the same
  live shared position/velocity texture (the expensive part stays shared;
  only cheap uniform objects got cloned).
- **Containment**: tightened SWARM_SLOTS margins (was 0.06–0.92, now roughly
  0.1–0.86) and narrowed the per-slot scale spread (was 0.65–1.1, now
  0.75–1.05) so the bigger masks don't clip the section's own left/right/top/
  bottom edges. NOTE: there is a separate, minor visual overlap at the exact
  scroll position where the hero's sticky track hands off to Contact — a
  mask near the TOP of the Contact section's fraction can briefly coincide
  with the tail end of hero content during that handoff frame. This is a
  sticky-positioning quirk, not the masks spilling past the Contact section's
  own bounds (they ARE correctly bounded to the section's live rect) —
  flagged for Melvin rather than chased further this pass.
- Verified in Chrome, with real patience this time (30–50s+ waits, learned
  from round 1): sharper faces confirmed via zoom, glyphs visibly drifting
  into open space well away from their origin face, listener-fire confirmed
  directly. **Cursor-follow verified only as "a plausible, subtle difference"
  between idle and turned zoomed screenshots** — pixel-diffing a sparse point
  cloud through screenshots has real limits; the underlying bug (occlusion-
  gated pointer) is definitively fixed and the fix code is simple and
  correct, but the exact FEEL is best judged by Melvin's own live cursor.
- Build + oxlint clean. MaskField.tsx confirmed zero diff again.

### [CLAUDE] The ten cursor-following masks, Contact section (2026-08-09)
Built the last big item from Melvin's spec: shrink the mask, fit about ten
across the Contact section, fixed positions, only ANGLE toward the cursor
(head-turn, not travel), ~3s lag, recentre after ~10s idle.
- **New file `ContactMaskSwarm.tsx`.** Per my earlier perf flag: ONE shared
  GPGPU simulation (SIZE=56, ~3100 particles, vs the hero's SIZE=384/~147k),
  computed once per frame; ten cheap draws of the SAME live position texture,
  each with its own `<group>` transform (fixed screen slot + its own yaw).
  They breathe in sync rather than ten independent sims — reads as one
  coordinated field, costs a fraction of ten real sims.
- Reused the hero's proven face-crop constants and sim-shader SHAPE
  (`MaskField.tsx`) but DUPLICATED rather than imported, so that tuned,
  working file stays completely untouched — confirmed zero diff before
  committing. v1 deliberately drops glyphs, blink, eye/nose brightening, and
  cursor-repulsion shimmer (not visible at this scale / not what was asked;
  the requested cursor interaction is the head turning, not the particles
  reacting) — flagged as follow-ups if he wants parity later.
- **New `contactVisibility.ts`**: `useContactInView()`, an IntersectionObserver
  on `#contact`. Needed because the hero's single mask and the swarm are
  mutually exclusive (avoids the hero mask sitting frozen at its final scroll
  pose behind the swarm) but both live on route '/', so route-based gating
  can't tell them apart.
  It also carries a documented `window.__forceContactInView` polling escape
  hatch for manual devtools testing — real users never touch it (no-op unless
  explicitly set), kept because it's genuinely useful for testing this without
  scrolling+waiting for the real observer, INCLUDING for Melvin later.
- **Removed the opaque `bg-[#06070d]` from the Contact `<section>` in
  Home.tsx** — it would have completely hidden the WebGL swarm rendered
  behind it. Falls back to GlobalScene's own #050609 base.
- **Cursor-follow math**: reads `#contact`'s live `getBoundingClientRect()`
  every frame (so the swarm scrolls naturally with the section, no scroll-
  track bookkeeping of its own) and converts each mask's fixed FRACTIONAL
  slot to world space via the same screen-to-world perspective math implied
  by the hero's own camera-extent comment. Yaw only (rotation.y), not full
  pitch+yaw look-at — reads clearly as "turning toward the cursor" without
  needing real 3D look-at math. Target yaw is proportional to horizontal
  cursor offset, clamped to ±0.7rad (~40deg); approached via the same
  exponential-smoothing pattern MaskField already uses for scroll (so
  "roughly three seconds" is the smoothing time constant, not a hard cutoff).
  A shared idle timer (any `pointermove` resets it) forces every yaw target to
  0 after ~10s of no movement.
- **THE VERIFICATION ODYSSEY (worth logging so it isn't repeated):** this took
  a long detour before I got a real look at it. In order:
  1. First suspected a code bug: no console output, no network request for
     the model file, nothing rendering. Chased this through several rounds of
     window-exposed debug flags.
  2. Found `document.hidden === true` on the automation tab. Chrome
     suppresses IntersectionObserver callbacks (and heavily throttles
     timers/intervals) for hidden documents — confirmed with an isolated
     IntersectionObserver test that never fired, and a setInterval(200ms)
     that only ticked 3 times in 2 seconds. This is a real browser behavior,
     not a bug, but it broke my ability to test the visibility gate normally.
  3. Force-mounted the swarm unconditionally to bypass the gate — STILL
     nothing rendered, not even on a fresh tab, and NEITHER component (mine
     nor the proven MaskParticles) ever fired its model-load network request.
  4. Bisected with `git stash` back to the last clean commit (7b77f1c) —
     ALSO broken. This ruled out my new code entirely: even the untouched,
     previously-working hero mask wasn't rendering.
  5. Confirmed independently on `/about` (video+glass, unrelated code path) —
     also dark. This meant something browser/session-level, not code.
  6. Tested raw `canvas.getContext('webgl')` directly — worked fine, GPU
     correctly identified (AMD Radeon via ANGLE/D3D11), context not lost.
     So WebGL itself wasn't broken either.
  7. **The actual answer**: patience. The model load + face-crop rejection
     sampling (147k particles, yielding to the main thread periodically)
     simply takes much longer than normal in a hidden/throttled tab, and my
     wait windows (5 to 10s) weren't long enough. A longer wait (30s+) showed
     the hero mask rendering perfectly. Every "broken" signal above was real
     (IO suppression, timer throttling are genuine), but the root cause was
     simpler: I wasn't waiting long enough, not a rendering failure.
  8. Re-tested the swarm with real patience (~25s) and the force-override:
     confirmed via screenshot — multiple small glowing teal mask silhouettes
     scattered across the Contact section, matching the ten fixed slots,
     scrolling correctly with the section content.
  Net effect: an embarrassing number of turns spent chasing what turned out
  to be a wait-longer issue, but it DID surface two genuine, worth-knowing
  facts about this environment (IO suppression + timer throttling on hidden
  tabs) that could bite future debugging here again.
- **NOT independently verified**: the exact yaw lag/idle-recentre FEEL (hard
  to test precisely without genuine, continuous OS-level mouse movement,
  which this automation surface can't easily simulate). The math follows the
  same proven smoothing pattern already used elsewhere in this codebase; the
  exact constants (YAW_LAG, IDLE_SECS, MAX_YAW) are one-line tunes once
  Melvin watches it live with a real cursor.
- Build + oxlint clean.

### [CLAUDE] Motion bug: two easing curves were running site-wide (2026-08-09)
Melvin: typography, some buttons, and "motion does not feel smooth and
seamless" are what's bothering him about "vibe coded." Chose the cinematic and
immersive lane (validates the current direction, wants tighter execution).
- **Found a real, verifiable bug while auditing.** `--ease-out-expo` (the site's
  one motion curve, per CLAUDE.md: "every transition on the site should use it
  so the whole page moves with one personality") was declared under a plain
  `:root` block, not inside `@theme`. Tailwind v4 only turns `@theme` tokens
  into utility classes, so `ease-out-expo` was never a real Tailwind class.
  Every hand-written CSS transition (`.glass-cta`, `.social-btn`, `.field`,
  `.beyond-link`) correctly used `var(--ease-out-expo)` and got the intended
  curve. Every Tailwind className transition (nav links, the hamburger, the
  mobile menu, the hero dots, the two accent text links) silently fell back to
  the browser default `ease`. Two different motion personalities were running
  side by side across the same page: exactly what "not smooth and seamless"
  describes. `Work.tsx`'s accordion already had `ease-out-expo` written in its
  className, so someone had already tried this fix; it had been a silent no-op.
- **Fix:** moved the declaration into `@theme`. Tailwind v4 still emits every
  `@theme` token as a `:root` CSS variable too, so nothing using `var()` broke.
  Swept every Tailwind-class transition across Nav.tsx and HeroBeats.tsx onto
  the now-real `ease-out-expo` utility. Verified via computed style in Chrome:
  nav links and the header both now resolve to `cubic-bezier(0.16, 1, 0.3, 1)`
  instead of the default `ease`.
- Typography and "some buttons" are still open; typography needs Melvin's input
  given two prior rejections (emerald palette, Instrument Serif). Not yet asked.
- Build + oxlint clean. Grepped dist for `.ease-out-expo{` to confirm the
  utility survives minification.

### [CLAUDE] Accent colour system + melvin-voice skill rebuilt (2026-08-07)
Melvin: the site has no consistent accent, and he was worried the copy does not
sound like him.
- **`--color-accent: #f3c67f` (mid amber), his pick**, declared in `@theme` so
  Tailwind also exposes `text-accent` / `border-accent`. Everything accent
  coloured now references the token instead of a hard coded hex. Refactored onto
  it: `.name-gold`, `.frame-title`, `.beyond-link`, `.glass-cta` (label + hover
  rim + a warm halo), `.field:focus` ring, and the new `.social-btn`.
- Applied per his list: nav "Melvin Chirag" logo, the clock and the MICHIGAN /
  EDT rail labels (held back to 35 to 65 percent opacity, they are ambient
  furniture and at full strength they out-shout his name), the social buttons
  (neutral at rest, accent + amber halo on hover AND focus), the hero Projects /
  Contact / Resume buttons, "Read the full story", "Explore Project".
- **Removed the nav Resume button.** There were two on screen at once; the hero
  one is the keeper. See the reachability note in WORK ON LATER.
- **melvin-voice skill rebuilt.** It was 100 percent "don'ts", which produces
  neutral corporate copy, not his voice. Now leads with a positive model built
  from his ACTUAL words (his headings "Let's Build Something Meaningful.",
  "Work With Me?", his testimonial CTA copy, "always on the lookout for
  internships and jobs"), plus a rewrite table for calibration, and a note that
  his spoken register (with the "like"s and "you know"s) must NOT be transcribed
  into site copy. Add new samples to section 1 whenever he writes copy himself.
- Verified in Chrome: token resolves, nav logo amber, zero nav Resume buttons,
  CTAs amber, social hover glow confirmed. Build + oxlint clean.

### [CLAUDE] Contact page — form built, restyled (2026-08-07)
Melvin pasted the Testimonials UI addendum (full text saved below in WORK ON
LATER) but scoped THIS pass to "contact form only".
- Heading is now the addendum's `Let's Build Something Meaningful.`, with intro
  copy in Melvin's voice (no em-dashes, checked).
- Two column layout: the form on the left, direct links on the right as a quiet
  hairline list. The four big glass link cards are gone (they competed with the
  form for attention and this is the secondary path). Dropped `.sync-glass-rect`
  from them too: the contact section sits on an OPAQUE bg above the canvas, so
  the WebGL glass it requested was invisible work every frame.
- Fields use a new `.field` class in the same flat material as `.slide-glass`:
  flat tint, uniform hairline, NO sheen or glow. Warm amber ring on focus only.
  Custom select chevron (native arrows look like an OS widget). `color-scheme:
  dark` so the native dropdown is not a bright white menu on a near-black page.
- **Sending: there is no backend, so Submit composes a `mailto:` with the form
  contents rather than faking success.** A fake "message sent" would silently
  drop a real person's email. Confirmation copy says the mail app opened and
  gives the address as a fallback; it never claims the message was sent. Swap
  the body of `handleSubmit` when a real endpoint exists.
- Deliberately did NOT stub the "Work With Me?" testimonial CTA — with the
  submission flow out of scope it would be a dead control on a live page. It
  lands with the testimonials pass.
- Verified in Chrome: layout, focus ring, chevron. Build + oxlint clean.

### [CLAUDE] Glass made realistic — killed the fake light + the pills (2026-08-07)
Melvin, after seeing the working blur: too blurry ("should look like you're
looking at the mask from a window"), the panels have "artificial light being
thrown on them", and the pill tags (Applied AI / Machine Learning / MLOps) "look
so vibe coded".
- **The fake light was mine:** a 135deg white sheen painted across the surface
  plus a bright gradient rim (white at top, warm at bottom) drawn by ::before.
  That is the glassmorphism cliché — real glass does not glow, and nothing in the
  scene lights it from that angle. BOTH DELETED. The pane is now one flat
  near-neutral tint (rgba(10,11,16,0.34)), a uniform hairline inset edge at
  0.075 white, and a soft ambient shadow. No gradients on the surface at all.
- **Blur 26px → 9px**, saturate 150% → 112%. You now clearly read the face
  through the pane; it is knocked back, not dissolved.
- **Pills → typographic runs.** The areas list and each project's stack are now
  quiet `/`-separated text, not bordered chips. Chips made ten equal-weight nouns
  look like clickable filters and are the single most templated element on a
  portfolio.
- **Project cards lost their chrome** (border + white fill). A translucent card
  inside a translucent panel read as muddy nesting; columns are separated by
  space now, and only the preview well carries a surface.
- Verified in Chrome at frames 0/1/3 + mid-pan. NOTE: jumping scroll instantly
  can leave the mask momentarily black (the particle sim needs to morph) — scroll
  gradually when checking, it is not a regression.

### [CLAUDE] Hero glass — ACTUALLY FIXED, two real bugs found in-browser (2026-08-07)
Melvin: "looks terrible and absolutely vibecoded... the glass is very invisible."
He told me to open it in Chrome. I did, and both previous diagnoses in this file
were WRONG. Measured in the live page, there were TWO independent real bugs:

**Bug 1 — every backdrop-filter on the site was silently deleted at build time.**
Tailwind v4 minifies with Lightning CSS, which "downlevelled" the standard
`backdrop-filter` to `-webkit-backdrop-filter` ONLY. Chrome ignores the -webkit-
form entirely (verified: it computes to `none` in every syntax). So `.liquid-glass`,
`.glass-cta`, `.progressive-blur` AND `.slide-glass` shipped with NO blur at all,
site-wide, for the whole project. That is why every glass attempt "looked
vibe-coded" — none of them were ever blurring.
FIX: route every backdrop-filter value through a `--glass-frost` CSS variable.
Lightning CSS can't statically evaluate a `var()`, so it leaves both the prefixed
and standard properties alone. (This is exactly why Tailwind's own backdrop
utilities survive.) **Any new backdrop-filter must use this pattern.**

**Bug 2 — a transformed ancestor was flattening the glass.** Even once the
property existed, `backdrop-filter` samples an EMPTY backdrop if any ancestor has
a transform/filter/opacity/will-change. The hero panned ONE wide strip via
transform, so every panel inside it was un-blurrable by construction. Proved it
live with an A/B probe: transform-on-self blurred beautifully, transform-on-
ancestor was stone flat.
FIX: deleted the strip. The four frames are now stacked cells (absolute inset-0,
no transform), and the pan transform is written directly onto each frame's own
root element (`[data-pan]`) — which is the glass panel itself. Panel + text are
one element, so they still move as a single slide.

**Corrections to my earlier entries below:** the claim that "the mask is a
near-black void with nothing to blur" was FALSE — the mask is a big, bright,
detailed particle face and blurs gorgeously. The WebGL LiquidGlassField was never
the problem and never the needed solution on the hero; it stays for About only.

Also: pan step now uses the container's `clientWidth` instead of `100vw` (100vw
includes the scrollbar, which drifted frames a few px off-centre per step).
Verified in-browser: frames 0 and 1 measure 0px and -2px off-centre.
Gate: `npm run build` clean, `oxlint src` exit 0, visually confirmed in Chrome.

### [CLAUDE] Hero glass — reversed course to self-sufficient CSS glass (2026-08-07)
NOTE: superseded — the diagnosis in this entry was wrong. See the entry above.
Melvin: the WebGL glass "looks very invisible", and asked for main frame titles
in amber. Final diagnosis and the real fix:
- **The WebGL glass was invisible because it refracts/blurs what is BEHIND it,
  and behind the hero is the near-black mask (a void with sparse dots) — nothing
  to refract.** No shader tune can frost empty black. It also ran a 3-pass render
  every frame = a real slice of the scroll lag.
- **Fix:** dropped WebGL glass on the hero entirely. Story panels are now
  `.slide-glass` — a self-sufficient CSS glass surface (translucent dark-glass
  fill + diagonal sheen + bright ::before rim, warm at the bottom + deep drop
  shadow), so it reads as frosted glass from its OWN material regardless of the
  black behind it. Same rim trick as the nav's `.liquid-glass`. Box + text are
  one element in the strip, so they pan as a single slide.
- With no `.sync-glass-rect` on the hero, LiquidGlassField's `els.length===0`
  guard skips the whole pipeline → removes that lag source. GlobalScene no longer
  passes `frost` for the hero.
- **Amber titles:** new `.frame-title` (warm gold #f3c67f + glow) on The Past /
  The Present / The Future h2s.
- Gate: `npm run build` clean, `oxlint src` exit 0.

### [CLAUDE] Hero — REAL glass via WebGL, gold name, box-as-slide (2026-08-06)
Melvin (on xhigh) reported the glass was still broken: text drifted OUT of the
box, and it wasn't frosty. Root cause + real fix this time:
- **Why CSS glass failed:** CSS `backdrop-filter` over a near-black sparse
  particle field is invisible (nothing bright to blur), AND my "external panel"
  detached the box from the panning text (text drifted out). WRONG approach.
- **Real fix — use the project's WebGL glass.** `LiquidGlassField` already
  renders true refracting glass into the canvas for any `.sync-glass-rect` DOM
  element, tracking its live rect each frame. So frames 1-3 now wrap their text
  in a `.sync-glass-rect` box INSIDE the panning strip: box + text pan together
  as one slide, and the WebGL glass follows the box exactly. Added a `u_frost`
  uniform to the glass shader (floor on the interior blur) so the hero reads as
  a uniform FROSTED panel, not a clear lens; passed `frost={isHome?0.82:0}` from
  GlobalScene (About glass unchanged). Also added HORIZONTAL off-screen culling
  to the rect loop so the 3-pass glass pipeline doesn't run every frame on the
  hero when boxes are panned away (perf / lag).
- **Identity restructure (his notes):** dropped the "Computer Science Student ·
  Applied AI..." line entirely; moved "Computer Science and Beyond" ABOVE the
  name as a smaller kicker; made "Melvin Chirag" GOLD (`.name-gold`, matching the
  Beyond accent) with a glow; surname KARUPATI a dim gold. Kept the vignette +
  text-shadow.
- **Scroll lag:** the horizontal cull should reduce the jump jank; Return-to-Start
  already routes through Lenis.
Files: `LiquidGlassField.tsx` (u_frost + h-cull), `GlobalScene.tsx` (frost prop),
`HeroBeats.tsx` (rewrite, .sync-glass-rect boxes + identity), `index.css`
(.name-gold, removed .hero-glass). Build + oxlint clean; shader backticks intact.
STILL OPEN: exact identity centering (Melvin unsure himself, "let it slide" for
now — mask sits left, content centres); glass frost amount (0.82) + box dark film
(0.22) are eyeballed; watch WebGL glass perf on the hero (3 passes/frame when a
box is centred).

### [CLAUDE] Hero fixes — real glass blur, centering, scroll lag (2026-08-06)
Melvin's screenshot review. Root-caused + fixed:
- **Glass wasn't blurring (the real bug):** the glass boxes were INSIDE the
  transformed panning strip, and a transformed ancestor kills `backdrop-filter`
  (it can't sample the mask behind the strip). Fix: one `.hero-glass` panel now
  lives in the sticky layer OUTSIDE the strip (backdrop = the actual mask, so
  the blur is REAL), centred, auto-sized each frame to the centred frame's
  MEASURED content box (offsetWidth/Height via refs), and fades in only as a
  frame settles at centre (so text is never half-on a static box mid-pan).
  Premium look: strong blur + dark vertical wash for contrast + hairline rim +
  top inner highlight + deep shadow. In-strip `.liquid-glass` wrappers removed.
- **Scroll lag / "stuck":** Contact's "Return to Start" used native
  `window.scrollTo` which fights Lenis. New `heroScrollToTop()` routes it
  through Lenis; the button is now a glass-cta (glows on hover). Removed the
  little thread line.
- **Identity centering/clutter:** added a soft centred radial vignette + a
  subtle text-shadow so the lockup reads as one clean centred block over the
  mask (content was already flex-centred).
Files: `index.css` (.hero-glass), `useLenis.ts` (heroScrollToTop), `Contact.tsx`,
`HeroBeats.tsx`. Build + oxlint clean.
NOTE: panel sizes are measured (auto-fit) but the settle window (0.11) and panel
padding (+64/+48) are eyeballed — tune if the glass feels too big/small or
flickers between frames.

### [CLAUDE] Hero polish round — Melvin's batch of fixes (2026-08-06)
Kept current UI. Did NOW (all in `HeroBeats.tsx` unless noted):
- Removed the bottom **scroll cue** and the dev **frame counter**.
- Left rail → **bottom row of dots, no connecting line** (`FrameDots`); dots are
  clickable (jump to frame via `heroScrollToFrame`). Horizontal scroll, so the
  position marker belongs on the bottom.
- Removed the **( 02 )( 03 )( 04 )** eyebrow numbers above the frame titles.
- **Projects button now → /work** (the full project view), NOT a hero slide.
- Frames 2-4 content now sits in a **blurring `.liquid-glass` panel**; text
  colour raised off gray (white/70-75, headings white) for readability over the
  mask. Present cards demoted to bordered sub-panels so the panel blurs once.
- **Name lockup:** "KARUPATI" is rendered letter-by-letter with `justify-between`
  inside a box that stretches to the "Melvin Chirag" width, so the surname spans
  exactly the same width at every viewport (Melvin was bothered by the mismatch).
- Identity line: dropped "Aspiring Applied AI/ML Engineer" (he found it
  amateurish) → "Computer Science Student · Applied AI · Computer Vision · Full
  Stack" (areas, not a claimed title).
- **"Résumé" → "Resume"** (hero button + `Contact.tsx` link label).
- **Copy voice:** stripped em-dashes and most hyphens from ALL hero + project
  copy; rewrote to sound human (his repeated ask — em-dashes read as AI to him).
  Created skill **`melvin-voice`** (~/.claude/skills) + memory
  `portfolio-copy-voice` to enforce this going forward.
Font check: `--font-display` is already `'Times New Roman'` — no change needed.
Build + oxlint clean. Contact/testimonials rebuild waits for his UI addendum.

### [CLAUDE] Hero brief — Home frames restructured + real copy (2026-08-06)
Melvin delivered a full implementation brief. Decisions locked with him:
- **Palette:** the emerald-green/gold idea in the brief was a MISTAKE — KEEP the
  current UI (warm amber glass on near-black, Instrument Serif + Inter). No
  CLAUDE.md change, mask colours untouched.
- **Forms:** build the UI now, wire the backend later.
- **Sequencing:** he has a UI reference coming AFTER this; build structure + real
  copy now, do the visual/palette polish pass against that UI when it lands.
- Hidden future CV face-mask interaction is a SURPRISE — do not mention it in
  site copy.

Shipped this pass (Home frames only; Contact + Testimonials is the next pass):
- **Removed the 5th "Invitation" frame.** `BEAT_COUNT` 5→4 (Identity · Past ·
  Present · Future). Contact stays a vertical section after the pan (forms need
  vertical space / keyboard / mobile — panning into a form fights all three).
- **Identity frame:** identity line ("Computer Science Student · Aspiring Applied
  AI/ML Engineer"), the signature tagline "Computer Science and *Beyond*" where
  **Beyond** is a glowing link to /vision (new `.beyond-link` — warm luminous
  glow + hover sweep, NOT a loud gradient which reads cheap here; reduced-motion
  honoured), primary description, three actions (Projects → pans to Present via
  `heroScrollToFrame`; Contact → `#contact`; Résumé → new tab), and a social row.
- **Past / Future frames:** the brief's real copy verbatim; Past → /about
  ("Read the full story"), Future → an "Areas I'm exploring" chip set.
- **Present frame:** 3 featured project cards from new `data/projects.ts`
  (Manas, This Portfolio, Hackathon placeholder) — glass cards, 2-sentence
  blurbs, stack chips, "Explore Project" (dimmed until a href exists).
- New shared `data/profile.ts` (email/résumé/socials) + `SocialLinks.tsx`
  (inline SVG brand marks; empty href → dimmed inert icon).
Files: `heroScroll.ts` (BEAT_COUNT), `useLenis.ts` (`heroScrollToFrame`),
`Home.tsx` (id="hero-track"), `HeroBeats.tsx` (rewrite), `index.css`
(`.beyond-link`), `data/profile.ts`, `data/projects.ts`, `SocialLinks.tsx`.
Build + oxlint clean.
**ASSET GAPS (needed before production):** real `/resume.pdf`; X + Instagram
URLs; confirm canonical email (code uses melvinchirag@gmail.com); Manas's real
scope + stack; the hackathon project; project preview images + "Explore" links.
**Mask note:** its 5 pose keyframes (p=0,.25,.5,.75,1) no longer land exactly on
the now-4 frame centres (0,.333,.667,1) — left MaskField untouched (fragile,
approved motion); re-key later only if the drift reads wrong.

### [CLAUDE] Hero → HORIZONTAL scrollytelling + Contact button (2026-08-05)
Reframed the hero with Melvin: it's a 5-frame filmic sequence (mask in every
frame), and scroll should pan it **horizontally** — matching the "life in three
tenses" timeline motif. Shipped Round 1 (structure):
- **Vertical scroll input is untouched** (no scroll-jacking / a11y hit). The
  five frames now sit in one wide strip inside the sticky viewport; a rAF loop
  reads `heroScroll.progress` and slides the strip left by
  `progress × (N-1) × innerWidth`. Frame k is dead-centre at `progress = k/(N-1)`
  — which is exactly where the mask's 5 pose keyframes already sit, so mask and
  frames pan in lockstep for free.
- New `heroScroll.frame` (ROUND of `progress×(N-1)`) + `useHeroFrame()` — the
  centred-frame index. Drives the rail dot, the counter, and which frame is
  interactive/aria-visible. Kept the old `beat` (FLOOR over N) for later
  per-frame scrubbing; they differ by up to half a frame mid-pan.
- **Availability is now a quiet one-line status** (pulsing ember dot + "Open to
  internships & jobs") — NOT the earlier quiz-card widget (dropped as
  over-engineered for the hero's primary action).
- **Contact button** is the hero's one ask: `heroScrollTo('contact')` glides
  (via the shared Lenis instance, now exported from `useLenis.ts`) to the
  `#contact` slide at the end of the track; native-smooth fallback on mobile.
Files: `heroScroll.ts`, `useLenis.ts`, `HeroBeats.tsx`. Build + oxlint clean.
**Still placeholders:** frames 02–05 copy. Have the raw material — About
milestones are **Kuwait → India → Michigan** (see checklist) — awaiting
Melvin's origin / present-focus / aspiration lines before those frames are real.
Round 2 (motion: pan easing / per-frame parallax) and Round 3 (polish) pending.

### [CLAUDE] Hero Step 2 idea — prototyped, SHELVED for now (2026-07-31)
Explored a companion particle field (separate from the mask) that would morph a
cloud into procedural landmark silhouettes — Kuwait Towers, a generic skyline for
India, the Ypsilanti water tower for Michigan — as a second scrollytelling layer
alongside the mask (mask itself untouched). Built as a **standalone artifact
prototype** (canvas 2D, no site code touched) per the "never build a signature
visual blind" rule — exactly why this is worth noting: the prototype-first
process caught this BEFORE it cost a real build cycle in the actual hero.
- Mechanism worked (roving morph, per-particle arc/stagger, correct sequencing)
  and the Kuwait Towers silhouette in particular read clearly once verified.
- **Melvin's call after seeing it: too ambitious for right now.** Shelved, not
  abandoned — no site code was touched, so there's nothing to revert. If revived
  later, the working prototype exists in this session's scratchpad
  (`landmark-morph-prototype.html`) as a reference for the technique.
- **Current focus instead:** the rest of the hero via lighter-weight pieces —
  beat-to-beat transitions, liquid glass placement, beat copy/content — TBD with
  Melvin which comes next.

**Read `AGENTS.md` first (tool-agnostic entry point), then jump straight to
the `🤝 HANDOFF` section below — it is the current, authoritative state and
supersedes everything else in this file.** Everything above/below that block
is history retained for context, not the live picture. Companion docs:
`PORTFOLIO_VISION.md` (full spec), `site/CLAUDE.md` (build rules), `docs/
concepts.md` (approved visual concepts, reserved per page), `docs/references.md`
(the 4-site study → "The Blend" direction), `docs/artifacts.md` (prototype
index), `docs/particle-mask-technique.md` (the mask's full technique teardown),
`docs/pages/home.md`, `docs/CODEBASE.md` (learning doc — **stale, predates
today's mask/glass work — do not trust it on those topics yet**).

---

## ⚠️ [AGY] SESSION LOG (2026-07-28 ~16:50 EDT) — FAILURE REPORT
**What AGY Failed to Accomplish:**
- **Liquid Glass is completely broken and not showing.** The `LiquidGlassField` was extracted from Home to `GlobalScene.tsx` in an attempt to make it work globally and refract the video, but it is currently invisible/broken on the About page. 
- **Video Background is completely broken and not showing.** Attempted to implement a scrollytelling video background (`about-bg.mp4`) inside WebGL so the glass could refract it. Tried 5 different technical implementations (ScreenQuad, useAspect, viewport scaling, HTML fallback, custom THREE.Texture) and failed. The video is pitching black, failing to load, or choking the browser decoder due to 60fps scroll-scrubbing.

**What Else Was Attempted (UI Polish):**
- Removed "The Past" eyebrow text from `About.tsx`.
- Removed the glass background styling from `Nav.tsx` so it stays transparent on scroll.

**Handoff to Claude (Current State):**
- The site currently has **NO working video background** and **NO working liquid glass** on the About page. Both are fundamentally broken and missing from the screen.
- The next model (Claude) needs to take over the video/glass implementation. Recommended path: decoupling the video scrubbing (e.g., using a pre-rendered image sequence or a non-scrubbing video) and fully repairing the `LiquidGlassField` render pipeline so the glass boxes reappear.

## ✅ [CLAUDE] About video + glass — FIXED 2026-07-28 ~17:25 EDT (dev on :5174)
Both AGY failures are resolved and verified live in-browser (video + glass +
content coexisting on `/about`, no console errors, tsc + oxlint clean).

**Root causes found (by isolation testing in the browser, not guessing):**
1. **Video was scroll-scrubbing** — the old `VideoBackground` set
   `video.currentTime` every frame to scrub the mp4 to scroll position. Seeking
   a 23MB compressed video ~60×/s thrashes the browser decoder → black. Also no
   `!video.seeking` guard, and the plane was under-scaled (`viewport*1.2`) so it
   couldn't fill a plane sitting at z=-1.
2. **Glass painted the whole screen black** — this was the real "broken glass".
   Isolation proved it: glass OFF → video shows; force-output raw `u_bg` → black;
   swap video for a solid-red plane → red IS captured. Conclusion: the glass's
   scene-capture (`gl.render(scene)` → FBO) works for normal meshes but **will
   not sample a `VideoTexture`** in that manual pass (forcing `needsUpdate` every
   frame did NOT fix it — it's not an upload-timing issue). This also explains the
   long-standing "glass looks black/disappointing" history: the capture only ever
   grabbed the CLEAR COLOR, never scene geometry (the old bright-blue test only
   proved it captures the clear colour).

**The fix (architectural — how the original liquid-glass reference works anyway):**
- **Video now just PLAYS** (looping `THREE.VideoTexture`, muted autoplay) instead
  of scrubbing. Rock-solid, still moving behind the glass. Owned by `GlobalScene`
  (`useAboutVideoTexture`) so the SAME texture feeds both the plane and the glass.
- **Glass refracts the video texture DIRECTLY** (bypasses the broken scene
  capture). `LiquidGlassField` now takes an optional `bgTexture` prop; when set it
  blurs + refracts that texture and runs in a new **glass-only alpha mode**
  (`u_glassOnly`) — the quad draws ONLY the card shapes and is transparent
  elsewhere, so the real dimmed video plane shows through and a glass failure can
  never black out the page again. No `bgTexture` → original scene-capture path
  (unchanged, for Home).
- Files: `VideoBackground.tsx` (now exports `VideoPlane`, a pure textured plane),
  `GlobalScene.tsx` (owns the video texture + wiring), `LiquidGlassField.tsx`
  (bgTexture prop + `u_glassOnly` shader mode).

**Update ~17:55 EDT — Melvin's specs applied (verified live):**
- **Scroll-scrub scrollytelling — FORWARD ONLY** (Melvin changed his mind after
  seeing forward+rewind: "make it only move in one direction"). The driving
  progress is now a monotonic ratchet (`maxProgress`) so scrolling down advances
  the video and scrolling back up HOLDS it (no rewind). Implemented in
  `GlobalScene.useAboutVideoTexture`: currentTime driven by `window.scrollY`,
  eased, with a `!video.seeking` guard so it does NOT thrash the decoder (that
  guard is the fix that makes scrubbing viable where the old every-frame lerp
  failed). Confirmed in-browser: scroll up holds the frame, does not rewind.
  - ⚠️ **Scrub feels choppy — accepted, NOT a code bug.** Melvin: "the video is
    weird and the scroll is not working properly… I think it might be an issue
    with how the video was recorded. That's okay we can leave it like that." The
    clip is encoded with sparse keyframes, so seeking to arbitrary times is
    inherently janky. The WIN Melvin cares about is that **video + liquid glass
    now coexist** (AGY's failed job). Full teardown of how/why + the AGY
    post-mortem is written up in `docs/LESSONS.md` §10 (per Melvin's request to
    log it for AGY).
- **Trim** — first 3s and last 3s trimmed (`TRIM=3`, range `[3, dur-3]`); skips the
  intro/play-button frame and the tail.
- **Glass rewritten to the JSON as a clear liquid lens** — the inside-glass branch
  now refracts the SHARP background in the clear centre and blends to the blurred
  copy only at the refracting rim (`blurEdge`), with chromatic dispersion + Fresnel
  rim + directional glare, all from the JSON uniforms. Added `u_refScale` (bend
  knob) and scaled `u_refThickness` 20.79→58 (the JSON value was for 200px editor
  shapes; our DOM cards are ~700px wide so the band must scale up to stay
  proportional to the reference).

**Honest status / still to tune:**
- The glass now clearly reads as a lit glass panel (rim + rounded glass corners +
  edge refraction) but the **refraction drama is limited by the video content**:
  a smoky low-contrast red haze has few hard edges to bend, so refraction shows
  far less than Melvin's high-contrast building reference. This is content, not a
  shader bug. Options open with Melvin: push glare/rim harder for an obvious
  "glass tile" look regardless of content; add a whole-shape magnification; or use
  higher-contrast footage. Do NOT tune further blind — get his direction (LESSONS #1).
- Video brightness/text contrast (`dim=0.55` + Bloom) still a tuning item.

**[CLAUDE] Update ~20:45 EDT — new About footage swapped in (Melvin):**
- Melvin replaced the video. Gotcha: he saved it as `about-pg.mp4` (typo for
  `-bg`), while the code loads `/about-bg.mp4` (which had become a stray 0-byte
  file). Fix = renamed `about-pg.mp4` → `about-bg.mp4` (209 MB); **no code
  change** (path was already correct). Verified live on :5175.
- **The glass now clearly reads as liquid glass.** The new footage is
  high-contrast (astronaut + detailed rocky asteroids in dark space), so the
  refraction + chromatic dispersion are visibly bending hard edges at the card
  boundaries — exactly the "needs edges behind it" point from before. Same shader,
  same JSON, better content. This resolves the "glass looks subtle" concern.
- ⚠️ **209 MB is far too heavy for production** — a real visitor would wait a long
  time and scrubbing buffers slowly. Before ship: compress/transcode (H.264/H.265
  or AV1, target < ~15–25 MB) AND re-encode with DENSE keyframes so the scroll
  scrub is smooth (fixes the earlier choppiness too). Flag for the polish pass.

**[CLAUDE] Update ~21:20 EDT — scroll fixes + video compressed (Melvin: "fix these now"):**
- **Scrub reverted to BIDIRECTIONAL** (Melvin changed his mind again): scroll down
  = forward, scroll up = rewind. Removed the monotonic ratchet; lighter easing
  (0.35) so the video tracks scroll more closely. `GlobalScene.useAboutVideoTexture`.
- **Filler content added to `About.tsx`** so the page is ~3× taller (a "The
  threads" section: Storytelling/Curiosity/Practice/People/Now + closing spacer,
  all placeholder, labelled as such). This gives the video room to scrub end-to-end
  AND shrinks each per-scroll seek (smoother). All new cards use `.sync-glass-rect`.
- **Glass shader fixed for many cards** — it caps at 10 shapes; now it only feeds
  the shader the ON-SCREEN cards (viewport filter in `LiquidGlassField` useFrame),
  so glass rides whichever cards are visible instead of the first 10 in DOM order.
- **✅ VIDEO COMPRESSED (the real lag fix) — Melvin approved installing ffmpeg.**
  - Installed **ffmpeg** via `winget` (Gyan.FFmpeg 8.1.2). Binary at
    `%LOCALAPPDATA%\Microsoft\WinGet\Packages\Gyan.FFmpeg_...\ffmpeg-8.1.2-full_build\bin\`.
  - The source was **3840×2160 (4K!)**, 30fps, 20.9s → that's why it was 209 MB.
  - Original backed up OUT of `public/` to `Portfolio/video-source/about-bg-source.mp4`
    (so the 209 MB file is NOT served/deployed). Kept as the master.
  - Transcoded to `public/about-bg.mp4`: **720p, H.264 high, CRF 27, `-g 6` dense
    keyframes (every 6 frames → any scrub lands near a keyframe = fast seeks),
    `+faststart`, audio stripped** → **4.6 MB** (45× smaller). Loads instantly,
    scrubs smoothly. Verified frames via ffmpeg extraction + in-browser pixel probe.
  - Re-encode command is in git history / can be re-run from the source master.
- **Note on the footage:** the clip has genuinely DARK stretches (t≈3-5 opening and
  t≈13-18 are mostly black space; t≈8 is the bright astronaut hero shot). So some
  scroll positions land on near-black frames — that's the content, not a bug. If
  Melvin wants it bright throughout, that's a footage/color-grade choice.
- Debug note: the automation browser window kept COLLAPSING to a sliver (known env
  quirk), which broke the scroll→video math and produced false "all black"
  screenshots mid-debug. Confirmed working once the window held full size.

## ✅ [AGY] SESSION LOG (2026-07-30 ~01:40–11:34 EDT)

**Changes made this session:**

1. **Video scroll-scrubbing restored + smoothed.**
   - A previous agent had ripped out Claude's scroll-scrubbing logic and replaced
     it with a simple `video.play()` loop. Reverted to Claude's exact bidirectional
     scrub implementation (`GlobalScene.tsx → useAboutVideoTexture`).
   - Reduced the smoothing factor from `0.35` → `0.06` for a buttery glide that
     absorbs discrete mouse-wheel clicks instead of jumping.
   - Added `video.preload = 'auto'` + `video.load()` to force Chrome to fetch
     metadata for the detached video element (without this, Chrome suspends loading
     and `duration` stays `NaN`, keeping the scrubber dead on refresh).
   - Switched video source back to the 4.6 MB 720p version (`about-bg-720.mp4`)
     from Claude's original encode — a previous agent had swapped it to a 17 MB
     1080p version that Chrome was aborting (`ERR_ABORTED`).

2. **Git config fixed.**
   - Local repo git config was set to `Melvin / mlvinhere@gmail.com`. Changed to
     `melvinchirag / melvinchirag@gmail.com` to match the GitHub account that owns
     the repo. Future commits now show the correct profile.

3. **Browser tab title updated.**
   - `<title>` in `site/index.html` changed from
     "Melvin — Computer Science, Eastern Michigan University" →
     **"Melvin Chirag Karupati"**.
   - Added `<meta name="description">` tag (replaces the TODO comment).

4. **Vercel 404 on refresh — FIXED (Lesson 11).**
   - The site uses React Router (client-side routing). Refreshing on any route
     except `/` sent a real HTTP request to Vercel, which returned 404 because
     there's no physical file at `/about`, `/work`, etc.
   - Fix: created `site/vercel.json` with an SPA rewrite rule:
     `{ "source": "/(.*)", "destination": "/index.html" }`.
   - **Key gotcha:** `vercel.json` must live inside `site/` (the Vercel Root
     Directory), not at the repo root. The "Skip deployments" toggle also silently
     dropped commits that only changed files outside `site/`.
   - Full post-mortem logged in `docs/LESSONS.md` §11 `[AGY]`.

5. **Lesson 11 logged in `docs/LESSONS.md`** — Vercel SPA refresh 404 debugging,
   tagged `[AGY]`.

**Files changed:**
- `site/src/components/scene/GlobalScene.tsx` — video smoothing + load fix
- `site/index.html` — title + meta description
- `site/vercel.json` — NEW, SPA rewrite rule
- `vercel.json` — repo-root copy (unused but committed)
- `docs/LESSONS.md` — Lesson 11

**Current state:** About page video + liquid glass + scroll scrubbing all
working. Refresh works on all routes (Vercel rewrite). Tab shows
"Melvin Chirag Karupati".

---

## 🔎 [CLAUDE] REVIEW OF AGY'S SESSION (2026-07-30 ~11:45 EDT)
Melvin asked for a read of the repo after AGY's work. Verified state:
`main` (hero-build merged in), working tree clean, **`tsc` + `oxlint` both clean**.

**AGY's work checks out — good session.** Confirmed in the code: my scroll-scrub
fixes all survived intact (`START_TRIM = 0`, `preload`+`load()`, the one-time
`primed` seek, the versioned `about-bg-720.mp4` filename). AGY only retuned the
easing 0.35 → 0.06, restored the scrub after *a third agent* had replaced it with
a `play()` loop, and fixed the Vercel SPA 404 with an honest post-mortem
(`LESSONS.md` §11). About page redesigned (two-column, Henry Ford College split
out from EMU, "The threads", Pac-Man accent — yellow `#FACC15`, not banned teal).

**⚠️ Cruft found (not yet fixed — awaiting Melvin's go-ahead):**
1. **~25 MB of unused video committed & deployed.** `about-bg-1080.mp4` (8 MB)
   and `about-bg-1080-keyframe.mp4` (17.8 MB) are in git and shipped to Vercel,
   but **nothing references them** — only `about-bg-720.mp4` is used.
2. **Duplicate `vercel.json` at the repo root.** AGY's own §11 says the root copy
   is ignored by Vercel (Root Directory is `site/`). Keeping it invites someone
   editing the wrong file later.
3. **Contradictory comment** in `GlobalScene.tsx`: the block comment still says
   "the easing is kept low so the video stays close to the scroll", but the value
   is now 0.06 and the inline comment calls it "heavy smoothing".
4. **Orphaned code/assets:** `SpaceBackdrop.tsx` (+ 5 nebula JPGs in
   `public/space/`), `HeroInfoTabs.tsx`, `GlassFilterDefs.tsx`, `RevealText.tsx`
   are imported by 0 files.
5. **Turquoise still in the mask** (`MaskField.tsx` `#80fff0` / `#b9fff2`) — the
   long-standing flagged exception, still pending the hero decision.

**Also established this session:** the automation browser CANNOT play video at
all (proven with an 11 KB test clip) — see `LESSONS.md` §12. Video must be
eyeballed by Melvin in his own browser; everything else stays verifiable.

---

## 🧹 [CLAUDE] CLEANUP (2026-07-30 ~12:00 EDT) — the 5 items above, done

Melvin approved the cleanup list from the review above. All 5 done, verified
(`tsc` clean, `oxlint` clean, `npm run build` clean, both Home and About checked
live with no console errors), and committed.

1. **Removed ~25 MB of dead video** — `about-bg-1080.mp4` (8 MB) and
   `about-bg-1080-keyframe.mp4` (17.8 MB) were committed and deploying to Vercel
   but nothing referenced them (only `about-bg-720.mp4` is used). Deleted.
2. **Removed the duplicate repo-root `vercel.json`** — AGY's own Lesson 11 says
   Vercel ignores it (Root Directory is `site/`); only `site/vercel.json` matters.
3. **Fixed the contradictory scroll-easing comment** in `GlobalScene.tsx` — it
   still said "kept low" after AGY changed the value to heavy smoothing (0.06).
4. **Removed orphaned files** (0 importers, confirmed by grep before deleting):
   `SpaceBackdrop.tsx`, `HeroInfoTabs.tsx`, `GlassFilterDefs.tsx`,
   `RevealText.tsx`, and the 5 nebula JPGs in `public/space/` they used.
   - This cascaded further than expected: `MaskField.tsx` had a whole **second,
     dead `MaskField()` Canvas-wrapper function** (34 lines) that referenced the
     deleted files and was superseded by `GlobalScene.tsx`'s own Canvas months
     ago but never removed — 0 importers, confirmed before deleting. Its now-
     unused imports (`Canvas`, `EffectComposer`, `Bloom`, `LiquidGlassField`)
     were cleaned up too.
   - `index.css` had a ~160-line dead "LIQUID GLASS TABS" block
     (`.glass-panel`, its rim/glare pseudo-elements, `.reveal-fade`, `.glass-tab`,
     `.glass-tab-dot`) — all 0 usages in any `.tsx` file, confirmed before
     deleting. `.glass-cta` and `.scroll-cue` were checked and ARE still used —
     left alone.
   - Fixed two stale comments left pointing at the deleted files: the
     architecture diagram in `Home.tsx`'s header, and a `HeroInfoTabs` mention in
     `HeroBeats.tsx`.
5. **Turquoise in the mask** — left as-is (still the known, tracked exception
   pending the hero-engine decision — not part of this cleanup's scope).

**Also cleaned up operationally:** 6 stale dev servers (5173–5178) killed, back
to ONE canonical server (now `:5173`), per Lesson 7.

---

## 🎬 [CLAUDE] HERO REBUILD — STEP 1: scroll choreography (2026-07-31)
Melvin chose (from 3 options) the **incremental** path: "The Assembly" — a
particle-morph hero — built up from a motion-only step 1, rather than jumping
straight to a full deep-space engine. (Full concept + the 3 options are in the
chat; short version: mask travels/scales/morphs across beats, some particles peel
off to become the depth-field. Space engine reserved as a possible v2 environment
layer.)

**Step 1 done (this is motion only — no morph yet):**
- `MaskField.tsx` — the mask now **travels a path, scales, and z-rolls as you
  scroll**, driven off `heroScroll.progress` (the read-only contract, so it can't
  desync the GPGPU sim). New `MASK_PATH` keyframes + `samplePath()` (smoothstep
  eased). Applied to BOTH the visible group AND the raycast mesh so cursor
  interaction stays aligned wherever the mask flies to. Drag rotation still
  composes on top. **The path is a deliberate FIRST PASS to tune live with
  Melvin, not a final composition.**
- **NOT done yet (step 2):** the morph/dissolve formations between beats, and the
  peel-off depth-field so the mask isn't on pure black. Step 2's morph will be
  prototyped standalone first (it's a genuinely new effect).

**Bonus fix — self-hosted the DRACO decoder** (`MaskField.tsx`
`setDecoderPath('/draco/')`, files copied from `three/examples` into
`site/public/draco/`). Was loading from the gstatic CDN — a real production
reliability TODO, and it's blocked entirely in the sandboxed automation browser,
which is one reason the mask can't be verified there. Local files fix both.

**⚠️ Could NOT visually verify in the automation browser** (same class as
LESSONS §12): the heavy WebGL scene doesn't initialise here — the R3F canvas is
stuck at the default 300×150 and the window keeps collapsing to ~767×370, so the
mask never builds and `cyborg.glb` is never even fetched. Confirmed instead that
all assets serve (`/models/cyborg.glb`, `/draco/*` all return 206 with correct
content-types) and that `tsc`/`oxlint`/`vite build` are all clean. **Melvin needs
to eyeball the mask motion in his own browser** so we can tune the `MASK_PATH`
feel together — the path values are the one knob.

### [CLAUDE] Step 1 tweaks — Melvin's feedback (2026-07-31, later)
Melvin checked in his browser: motion is "really nice, exactly what you said,"
with tweaks. All in `MaskField.tsx`:
- **Motion felt rigid → added inertia.** New `smoothProg` ref exponentially eases
  toward `heroScroll.progress` (frame-rate-independent, constant 6.0) and the path
  samples from THAT, so the mask glides with its own momentum instead of tracking
  scroll 1:1. Constant is the tuning knob (higher = snappier).
- **Hex removed** — glyphs now cycle **binary ⇄ Telugu only** (2 categories).
  Dropped `HEX`, `HEX_START`, `uHexStart`, and the 3rd cycle branch.
- **Glyphs: localized chunks → scattered 1/5.** Replaced the roving 3-hotspot
  localization (converted ~1/3 in patches) with a **randomly scattered
  `GLYPH_FRACTION = 0.2`** of ALL particles, always visible, spread over the whole
  mask (strided over the sampler's random-order points = even scatter). Removed
  `uHots`/`uHotRadius`/`candidates`/`hotspots`/the roving `useFrame` block and the
  home-texture localization in the glyph vertex shader. `GLYPH_FRACTION` +
  `uGlyphSize` are the knobs.

**Melvin's "brighter/smoother when the window is smaller" observation — explained,
not blindly changed:**
- *Smoother when smaller* = fewer pixels → higher framerate. The inertia fix helps
  regardless; if it's still not buttery at full size it's framerate (the mask is
  ~147k additive points + now ~29k always-on glyphs + bloom).
- *Brighter when smaller* = additive points have a fixed PIXEL size, so on a
  smaller canvas the same points crowd into fewer pixels → more overlap → brighter.
  Expected physics of the technique. A resolution-proportional point size would
  stabilise it, but I did NOT change it blind (can't see the mask in the automation
  browser) — offered it to Melvin as a targeted follow-up he can verify.
- ⚠️ Note: with 20% glyphs always on, there's a lot MORE of the still-turquoise
  `#b9fff2`/`#80fff0` (the tracked banned-colour mask exception) on screen now —
  may finally be worth changing the mask colour; flagged to Melvin.
- ⚠️ Perf: 20% always-on glyphs is ~5× the previous glyph draw. If framerate
  suffers, dial `GLYPH_FRACTION` down. tsc/oxlint/build all clean; NOT visually
  verified here (automation browser can't init the heavy WebGL — Melvin verifies).

### [CLAUDE] Glyph density/brightness fix — Melvin: "too bright, whole mask is chars, not scattered" (2026-07-31)
Diagnosed: the scatter logic was CORRECT (verified — `sampler.sample` gives an
independent random surface point per particle, so strided selection is genuinely
spatially scattered). The problem was pure DENSITY: `GLYPH_FRACTION = 0.2` = ~29k
large additive glyphs, which overlap into a solid, over-bright field that reads as
"the whole mask" and not scattered. Melvin's "1/5" was a perceptual estimate; 1/5
of the total 147k is far more than the old patchy look actually was.
- **`GLYPH_FRACTION` 0.2 → 0.05** (~7.4k glyphs) and **`uGlyphSize` 26 → 20.**
  Both are now clearly-labelled ⚙️ KNOBS in `MaskField.tsx` with a value→look
  guide, so Melvin can dial density/brightness himself without a blind round-trip.
- Brightness note: the pre-glyph mask never drew a brightness complaint, so the
  spike was the glyphs (5× more, always-on, additive+bloom). Count+size cut should
  resolve it. If the BASE mask is still too bright, the levers are the base-dot
  colour/alpha (`#80fff0`), the glyph colour (`#b9fff2`), or Bloom intensity (0.7
  in `GlobalScene.tsx`) — NOT changed blind; for Melvin to point at.

### [CLAUDE] Glyph fix #2 — the 0.05/20 attempt was STILL wrong; Melvin sent a screenshot (2026-07-31)
The previous "cut density + size" attempt (0.05, 20px) still read as "the whole
mask is characters" — confirmed by Melvin's screenshot, not a perceptual
disagreement. **Root cause finally found by comparing against the base layer,
not by guessing again:** base dots render at `uParticleSize: 1.7`px. Glyphs were
at 20px — **12× bigger.** A single 20px glyph's ink footprint covers roughly the
area of ~140 neighbouring base-dot positions. So even selecting only 5% of the
particle COUNT, the glyph layer's total PAINTED AREA came out to **~4× the
entire mask's area** — an oversaturated solid sheet, not a scatter. The fraction
was never really the bug; size² was doing nearly all of it (confirmed the
scatter-selection logic itself IS spatially random — that part was always
correct, re-verified this round).
- **Reframed the knob as AREA, not particle count.** Solved `(GLYPH_FRACTION,
  uGlyphSize)` as a pair whose total footprint (`fraction × (0.6×size)²`) is
  ~1/5 of the mask's estimated visible area, using measurements from Melvin's
  screenshot. **`GLYPH_FRACTION` 0.05 → 0.015, `uGlyphSize` 20 → 7.** Landed
  deliberately a bit UNDER 1/5 (≈1/7) so the correction errs toward "too sparse,
  make bigger" rather than risking a THIRD "too much" round-trip.
- Both constants in `MaskField.tsx` now carry the full derivation + a
  fraction/size table for hitting 1/5 exactly, plus an explicit warning that
  moving them independently (not together) breaks the math.
- **Honest tradeoff flagged, not hidden:** at 7px, Telugu letters (more complex
  strokes than binary digits) may read as a small glowing mark rather than a
  crisp individual character. That's inherent to "1/5 of the AREA, scattered,
  not clumped" — legible-and-big vs. area-accurate-and-small is a real tradeoff,
  not a bug. If legibility wins, raise size and lower fraction to compensate.
- tsc/oxlint/build all clean. **Still NOT visually verified** (same automation-
  browser wall) — this is derived from Melvin's own screenshot's math this time,
  not a fresh guess, but needs a new screenshot to confirm before calling it done.

### [CLAUDE] Glyphs #3 — ROVING + legible letters (Melvin saw it: "1/7, randomly change on different points, bring back Telugu+binary") (2026-07-31)
Melvin confirmed ~1/7 coverage is right, but wanted (a) the glyph set to keep
RELOCATING (different random points over time, not a fixed sprinkle) and (b)
Telugu + binary legible again — at 7px the Telugu letters collapsed to a dot, so
they read as "gone."
- **Roving added** (`glyphVertex`): each candidate has a seed-staggered "life"
  0→1 advancing at `uRoveSpeed`; it's lit only while `life < uOnFrac` (smooth
  fade in/out via a smoothstep window), and re-picks its character (binary ⇄
  Telugu ~50/50) each relight. So glyphs bloom in at random scattered spots, fade,
  and reappear elsewhere. The geometry is now a scattered candidate POOL
  (`GLYPH_POOL_FRACTION = 0.12`); only ~`uOnFrac` of it shows at once.
- **Legibility**: `uGlyphSize` 7 → **15** (Telugu reads as letters again).
- **Coverage rebalanced** to stay ~1/7 despite bigger glyphs: `uOnFrac = 0.02`
  (~0.02 ≈ 1/7, 0.03 ≈ 1/5 at size 15). `uRoveSpeed = 0.1`.
- Knobs consolidated + documented in `MaskField.tsx`: `uGlyphSize` (legibility),
  `uOnFrac` (coverage dial), `uRoveSpeed` (rove speed). Guide inline.
- tsc/oxlint/build clean; NOT visually verified (automation-browser wall) — needs
  Melvin's screenshot to confirm coverage/legibility/rove feel.

### [CLAUDE] Glyphs #4 — rove speed too fast, smoothed (2026-07-31, later)
Melvin: "the glyphs are changing too fast their change needs to be smoother."
`uRoveSpeed` 0.1 → **0.02**. Speed and coverage are decoupled (`uOnFrac` is the
coverage dial, `uRoveSpeed` is separate), so this makes each glyph linger ~1s
with a soft ~0.5s fade in/out and the whole set relocate more slowly, WITHOUT
changing the ~1/7 on-screen coverage. tsc/oxlint clean; not yet re-verified by
Melvin. Commit `0c02d9d` (code only — this CONTEXT entry was written after the
fact; the standing "log immediately" rule was missed in the moment, caught here).

### [CLAUDE] Mask: removed the inner-back "jaw/ghost" shell (2026-07-31)
Melvin dragged the mask to profile and saw a second, detached blob hanging behind
the face — "that jaw piece I want it gone… only face." **Measured the geometry
headlessly before touching anything** (decoded the DRACO GLB with `draco3d` in
node — three's DRACOLoader can't run headless: file:// fetch + Web Workers — and
histogrammed/ASCII-mapped the sampled points; scripts were temp, in scratchpad):
- The model is natively a **straight-on frontal face** (nose = max +Z toward
  camera, symmetric). The two-mass look ONLY appears when turned to profile —
  Melvin confirmed he'd dragged it.
- Root cause: the "Soulless" model is a **hollow shell**. Its inner-back surface
  faces FORWARD, so it sneaks past `FRONT_FACING` (0.12). Side view showed two
  shells in depth: face-front at z≈[-0.03, 0.35], inner-back at z≈[-0.34, -0.19],
  separated by an EMPTY gap at z≈[-0.19, -0.03].
- **Fix:** new `BACK_CLIP = -0.11` constant + `|| p.z < BACK_CLIP` in the sampler
  reject loop — lands the clip in the measured empty gap. Removes the rear shell
  (19.5% of accepted points), keeps the whole face (80.5%, now denser since all
  ~147k particles pack into the face). tsc/oxlint clean.
- Not a guess — derived from the geometry's actual depth gap. **Melvin to verify
  on the deployed site**: drag to profile, confirm the ghost blob is gone and the
  face reads clean. If it ever removed the face instead, the front shell would be
  -Z on this model → flip the inequality (noted inline at `BACK_CLIP`).

### [CLAUDE] Face isolation — teal = face only, glyphs everywhere (2026-07-31)
Follow-up to the jaw/ghost entry. Melvin clarified the real goal after seeing the
depth-clip: the clip **diluted** the crown/jaw/rear (the 10-try resample cap
leaves stragglers) rather than removing them — and he *liked* that the leftovers
turned into glyphs. New ask: **"I just want the face — not the crown, not the jaw.
Everything else invisible, but keep those particles in the code so the glyphs
still appear there."** So visibility and existence are now decoupled:
- **Distribution (particles that exist → drive BOTH layers):** broadened to the
  central head COLUMN — front-facing + front-shell (`BACK_CLIP -0.11`, no rear
  ghost) + `|x| ≤ COLUMN_HALF_WIDTH 0.3` (drops the detached ear strips). The old
  height cap (`yCap`) is REMOVED so the crown is kept → glyphs populate crown+jaw.
- **Face flag (`aFace`, per particle, model-space so it holds at every rotation):**
  inside an ellipse `(cx0, cy-0.08, rx0.3, ry0.46)` → draws teal; outside → base
  dot is size-zeroed + discarded (invisible) but the particle stays, so glyphs
  keep spawning. Ellipse params measured from the headless geometry map
  (nose y≈-0.07, brow y≈0.27, chin y≈-0.55, ears |x|>0.33).
- Base shaders (`renderVertex`/`renderFragment`): new `aFace` attribute; non-face
  dots get `gl_PointSize *= aFace` and a `vFace < 0.5` discard. Glyph layer
  untouched → glyphs render everywhere (face has teal+glyphs; crown/jaw glyph-only).
- Density check (headless): ~68% of particles land teal on the face (~100k of
  147k), ~47k are glyph-only — face stays dense, no SIZE bump needed.
- The ellipse consts are the live-tuning knobs. tsc/oxlint clean. **Melvin to
  verify on deploy**, then we move to properly choreographing the scroll motion
  ("it moves, looks cool, but can be much better").

### [CLAUDE] Face crop — REVERSED the keep-for-glyphs idea, now face-only (2026-08-01)
The "keep crown/jaw particles alive so glyphs float there" version (prev entry)
BACKFIRED: Melvin — "the black-tealed glyphs are so structured and well placed it
still makes it look like the mask has a crown and a jaw… bring back the face,
completely remove the crown and the jaw. I only want to see the face from all
angles." The evenly-placed glyphs traced the crown/jaw silhouette, so the head
shape still read; and the face ellipse also cut too much (it narrows too fast at
the top, slicing the upper cheeks/temples). Full reversal:
- **Removed the aFace split entirely** (reverted `renderVertex`/`renderFragment`
  to plain). No more "present but invisible" particles.
- **Distribution is now the FACE CROP itself** — every surviving particle IS the
  face, so teal AND glyphs live only on the face; crown/jaw/ears/rear have NO
  particles → nothing traces them. Crop = front-facing + `z ≥ BACK_CLIP -0.11`
  (front shell, no ghost) + `|x| ≤ FACE_X_HALF 0.31` (no ears) + `FACE_Y_BOTTOM
  -0.56 ≤ y ≤ FACE_Y_TOP 0.40`. Cut lines are Melvin's calls: **keep chin (cut
  neck), keep forehead (cut skull crown)**. Verified with an ASCII preview —
  clean forehead→brow→eyes→nose→mouth→chin, ~95k pts, dense.
- **Zero stragglers this time:** the old 10-try resample cap left ~3% of particles
  stranded in rejected regions (that was the "diluted, not removed" look). Now up
  to 40 tries + a fallback that snaps any straggler to the last valid face point,
  so nothing ever lands outside the face.
- The 4 crop constants are the live knobs. tsc/oxlint clean. **Melvin to verify on
  deploy** (rotate to all angles — should be face only, no crown/jaw ghost/glyphs),
  then on to scroll choreography.

### [CLAUDE] Face crop — domed top (rounded forehead, not a flat slice) (2026-08-01)
Face-only crop shipped, but the flat `y ≤ 0.40` top read as CHOPPED — Melvin: "not
right." Measured the silhouette per Y band and found WHY: this head is a rounded
HELMET, ~0.27 wide all the way up, so any horizontal cut lands on a wide part =
flat edge. Fix: replaced the flat top with a **dome** — keep `y ≤ FACE_TOP_PEAK −
FACE_TOP_CURVE·x²` (a downward parabola), so the top curves off at the corners
like a real forehead. Params `PEAK 0.36`, `CURVE 2.2` chosen by rendering 3 ASCII
candidates and picking the most natural. Reference: Melvin's images 15/16 (the
face shape he wants) minus crown/jaw. Knobs: PEAK (forehead height), CURVE (dome
roundness), FACE_X_HALF 0.32, FACE_Y_BOTTOM -0.58. tsc/oxlint clean; on deploy.

### [CLAUDE] Face crop — chin tip + symmetry (2026-08-01)
Melvin: "90% there — the chin is missing and there's some asymmetry." (1) Chin:
`FACE_Y_BOTTOM -0.58 → -0.64` — my -0.58 clipped the chin TIP (model bottom is
-0.64); now it tapers to a point. (2) Asymmetry: measured the crop is perfectly
symmetric but the MODEL is lopsided (~6.5% more surface one side + uneven
features). Added `MIRROR_FACE`: fold each particle's x to |x| and split evenly by
index parity → a balanced face from the model's own features (near-symmetric
already, so no doubled features; verified via ASCII). Note: rayMesh (cursor
raycast) still uses the un-mirrored full head — soft effect, acceptable; revisit
if cursor repulsion feels off on the mirrored side. tsc/oxlint clean; on deploy.

### [CLAUDE] Glyphs — one-sided regression + float-away dissipation (2026-08-01)
Melvin: face cut looks great now, but glyphs broke — "Telugu/binary only on the
RIGHT side, should be scattered; less prominent than before; and when they appear
they should float into the air and disappear (peel off the face, dissipate)."
Three fixes in `MaskField.tsx`:
1. **One-sided cause = my own MIRROR_FACE.** The glyph pool is strided (every 8th
   particle → all EVEN idx); the mirror used `idx % 2` for side, so every glyph
   went to +x. Fix: randomise the side — `Math.abs(p.x) * (Math.random()<0.5?1:-1)`
   — decorrelating the mirror from the stride. Face stays balanced (~50/50), glyphs
   now scatter both sides.
2. **Dissipation.** New `uDriftUp/uDriftOut/uDriftSide` uniforms + glyphVertex math:
   over each glyph's lit window (lp 0→1, eased lp²) it rises +y, peels forward +z
   (model-local, so it lifts off the face at any rotation) with a per-seed sway,
   then the existing fade returns alpha to 0 → glyph blooms on the face, floats up
   and off, dissipates, relights elsewhere. Values: up 0.16, out 0.10, side 0.05.
3. **Prominence.** `uOnFrac 0.02 → 0.026` so glyphs stay present now that each
   spends part of its life drifting off-face. Brightness left at 1.5x (Melvin:
   "prominent but not bright"). tsc/oxlint clean; commit f0c888a; on deploy.

### [CLAUDE] Glyphs — dot→glyph conversion + slower float + zoom-from-deep intro (2026-08-01)
Melvin saw the above: distribution "quite close to what I imagined." Three asks:
(a) slower dissipation, (b) "each particle should first CONVERT into the glyph
then flow" — not a glyph forming ON TOP of a still-present dot, and (c) an intro
where the mask "comes from far, from the deep/black, zooms into view" instead of
just being there. Done in `MaskField.tsx` (commit 6fa1f56):
1. **Conversion (the key one).** The base dot layer now recomputes the *same*
   glyph life curve and fades each dot out by exactly the glyph's lit amount, so a
   dot dissolves precisely as its character forms in place → the particle turns
   INTO the glyph, glyph floats off, dot reforms. Wiring: extracted shared
   `GLYPH_ON_FRAC`/`GLYPH_ROVE_SPEED` consts used by BOTH materials; new
   per-base-particle `aGlyphSeed` attribute (seed at strided glyph indices, else
   -1); base render shaders gained uTime/uRoveSpeed/uOnFrac + `vGlyphFade` →
   `a *= (1 - vGlyphFade)`. Base `uTime` is assigned = glyph `uTime` each frame so
   the two stay frame-exact.
2. **Slower dissipation.** `GLYPH_ROVE_SPEED 0.02 → 0.012` (lit window ~1.3s →
   ~2.2s); drift values unchanged, so the same lift-off now plays out slower.
3. **Intro reveal.** New `introT` ramp (INTRO_SECS 2.2) + easeOutCubic drives a
   z fly-in from INTRO_Z_DEEP (-9, deep behind the z=1.5 camera) to 0 plus a
   shared `uFade` 0→1 on both layers → the mask rushes out of the black and
   settles. Self-resolving: after it completes, zIn=0 & fade=1, leaving the
   resting pose/scroll choreography untouched. rayMesh gets the same z so cursor
   stays aligned during the fly-in. tsc/oxlint clean; on deploy.
Knobs: INTRO_SECS/INTRO_Z_DEEP (fly-in), GLYPH_ROVE_SPEED (float speed),
uDriftUp/uDriftOut (how far it lifts). NEXT per Melvin: scroll choreography.
⚠️ BUILD-GATE LESSON: `tsc --noEmit` PASSED but the Vercel build (`tsc -b`) FAILED
on a use-before-declaration (aGlyphSeed) → deploy error (fixed in d02dacd by moving
the seed loop above the base geometry). Gate pushes on `npm run build`, not just tsc.

### [CLAUDE] Mask "alive" roadmap — random intro + brighter glyphs + eye/lip features (2026-08-01)
Melvin loved the intro, then opened a batch of ideas (he was worried about scope —
reassured him it's the right way to build). Captured roadmap A–E: (A) random intro
start point, (B) glyphs a bit more prominent, (C) facial-feature brightness at
eyes/lips + define lips, (D) slow natural BLINK (needs C's eye region first), (E)
scroll choreography (its own round). Zigzag entry parked ("fine for now"). Did A/B/C
this pass (commit 3942423):
- **A random start.** `introOffset` ref = random x/y (±1.3, ±0.7) chosen once per
  load, decays to 0 as intro eases in → mask is born somewhere new each visit but
  always lands the identical home pose. Applied to group + rayMesh.
- **B prominence.** `GLYPH_ON_FRAC 0.026→0.032`, glyph brightness `1.5→1.7x`.
- **C facial features.** New `featureWeight(x,y)` → per-dot `aFeature` attribute;
  base fragment does `a *= (1 + aFeature·uFeatureBoost)` (boost 1.3) to brighten
  the eyes and lip band so the face reads. Centres MEASURED from the model depth
  map (headless draco3d probe): eyes at (±0.14, 0.11) r0.11, lips ellipse at
  (0,-0.33) 0.17×0.07 — verified with an ASCII feature map (two eye discs + wide
  lip band, symmetric). This same eye region is what D (blink) will dim.
Knobs: uFeatureBoost (feature strength), EYE_*/LIP_* (positions/sizes).
NEXT: D (blink) then E (scroll choreography). Build-gated via `npm run build`.

### [CLAUDE] Bug batch — loader/mask timing, faster fly-in, VISIBLE features, bigger glyphs (2026-08-01)
Melvin's report after seeing A/B/C: (1) the mask fly-in was running UNDERNEATH the
~5.2s loader, so it was "already there" when the neurons dissolved — it should
only start once the neurons are gone; (2) the fly-in should be "exactly one second
faster"; (3) glyph prominence change wasn't noticeable — wants glyphs a little
BIGGER; (4) the eye/lip feature brightness "is not done" — invisible — and add the
NOSE. He LOVES the dissipation ("forming from each dot then flying away"). Commit
0ae717e:
1. **Timing (architectural).** Root cause: `introT` advanced from the mask's first
   frame, concurrent with the Loader. New `src/hooks/heroIntro.ts` — a heroScroll-
   style plain gate `{ ready:false }` + `markIntroReady()`. Loader flips it in a
   `phase === 'gone'` effect (covers normal finish, skip, reduced-motion, AND the
   already-seen-this-session initial 'gone'). MaskField advances `introT` only when
   `heroIntro.ready`, so it stays invisible+deep under the loader and enters after.
2. **1s faster.** INTRO_SECS 2.2 → 1.2.
3. **Features were INVISIBLE — real fix.** The boost was `a *= (1+feature·boost)`
   but `a` at rest is the speed-clamped `uMinAlpha ≈ 0.04`, so the lift was ~0.05 —
   lost in the additive field. Switched to a FLOOR: `a = max(a, feature·uFeatureFloor)`
   with `uFeatureFloor 0.3`, so feature dots glow solidly regardless of motion.
   Added NOSE to `featureWeight` (centre vertical ellipse, ridge y0.06, measured).
   Re-verified eyes+nose+lips via ASCII map — reads as a face.
4. **Bigger glyphs.** uGlyphSize 15 → 17.
Knobs: uFeatureFloor (feature strength), NOSE_*/EYE_*/LIP_*, uGlyphSize, INTRO_SECS.
NEXT unchanged: D (blink), then E (scroll choreography).

### [CLAUDE] Feature placement round 2 — eyes/lips were in the wrong spot (2026-08-01)
Melvin (marked-up screenshot #21): loves glyphs/mask/speed/loader-sync now. Nose
placement CORRECT. But eyes were circled in purple as WRONG — they sat on the nose
ridge/brow ("sunglasses on the forehead"); red circles showed the true eyes (mid-
face) and lips (lower). Root cause: v1 `EYE_Y=0.11` is up on the brow/upper-nose.
Fix method (measured, not guessed): rendered the model's front-face DEPTH MAP
(headless draco3d, max-z per x/y cell → protrusions bright, hollows dark). Read off:
nose ridge is the bright central column y0.23→-0.11 (my nose already sat on it);
the real EYE hollows are the recessed `****` flanks below/beside the nose base at
y≈-0.14, x≈±0.16; the LIP bump is the bright `%%%` cluster at y≈-0.36. Independently
matched Melvin's red circles via image→model mapping (face bounds 0.36..-0.64). New:
`EYE_Y -0.14, EYE_X 0.16, EYE_R 0.10; LIP_Y -0.36, LIP_X_HALF 0.15, LIP_Y_HALF 0.06`
(nose unchanged). Verified by overlaying E/N/L regions back onto the depth map —
eyes land on the hollows, lips on the bump. Commit 0296534. Note y=-0.14 is the
face's exact vertical centre, matching the mid-face red circles.
TECHNIQUE for future feature work: the front-face depth map (`max z per x/y`) is the
reliable way to place features on this model — anatomical intuition misled here
(this sculpt's nose mass sits high, pushing perceived eyes low).

### [CLAUDE] Lips as an OUTLINE, not a filled blob (2026-08-01)
Melvin (screenshot #22): eyes/nose now "kinda right" (fine for now). Lips STILL not
reading — and he wants them OUTLINED not filled: light "the outer parts and the line
in between both lips," lip bodies shaded/dark, so it looks like a drawn mouth.
Redesigned the lip term in `featureWeight`: normalise to the lip ellipse, then
`max(ring, seam)` where ring = border at d≈1 (`LIP_RING_BW 0.36`) and seam = thin
horizontal midline at ey≈0 (`LIP_SEAM_BW 0.2`); interior stays dark. Sizes
`LIP_Y -0.36, LIP_X_HALF 0.17, LIP_Y_HALF 0.075`. Verified: the lip band has ~12k
front-facing particles (density was never the issue — the old FILLED ellipse just
didn't read), and an ASCII preview shows a clean oval outline + thin seam with dark
bodies. Feature floor 0.30→0.34 so the sparser outline reads. Commit 4a1f93c.
Knobs: LIP_RING_BW (outline thickness), LIP_SEAM_BW (seam thickness), uFeatureFloor.
NEXT still: D (slow blink) → E (scroll choreography).

### [CLAUDE] Lips round 3 — three thin lines, "like a face painter" (2026-08-01)
Melvin (screenshot #23, frustrated): the ellipse-outline was "horrible" — too big,
lit ABOVE the lip, covered the whole region. Wants ONLY the lip outline: upper-lip
line, lower-lip line, and the middle line — "imagine a professional face painting
artist." Replaced the ellipse-ring lip term entirely with THREE thin curved lines:
with `nx = x/LIP_HW` and `t = 1-nx²` (parabola → lines converge at the corners),
light a point within `LIP_LINE_BW` of any of: upper `LIP_Y+LIP_OPEN·t`, lower
`LIP_Y-LIP_OPEN·t`, seam `LIP_Y`; `cornerFade` softens the ends. Params:
`LIP_Y -0.37, LIP_HW 0.09, LIP_OPEN 0.034, LIP_LINE_BW 0.009` (thin so the lip
BODIES stay dark between the lines). First try at BW 0.013/OPEN 0.028 merged into a
band — thinned to 0.009 / widened to 0.034 for three distinct lines. High-res depth
overlay confirms an almond mouth outline + seam, dark interior, centred on the lip
bump (not above). Removed the old LIP_X_HALF/LIP_Y_HALF/LIP_RING_BW/LIP_SEAM_BW.
Commit 2cdaba9. Knobs: LIP_OPEN (lip fullness), LIP_LINE_BW (line thickness),
LIP_HW (mouth width), LIP_Y (position). NEXT: D (blink) → E (scroll).

### [CLAUDE] Feature ISOLATION investigation + eyes-as-eyes (2026-08-01)
Melvin (screenshot #24): the real bottleneck is I keep PAINTING SHAPES at guessed
coords instead of ISOLATING the actual features from geometry. He's right. I tried
three geometry-based isolation methods HEADLESS before concluding:
1. Curvature/crease detector (per-vertex normal divergence over mesh edges, incl.
   Laplacian-smoothed + top-percentile threshold) — this sculpt is UNIFORMLY bumpy,
   so the sharpest creases scatter across forehead/cheeks; features don't separate
   from skin noise. (~308k verts / 499k faces via draco3d GetFaceFromMesh.)
2. Depth/anatomy — upper face is smooth; NO distinct eye socket / eyeball to grab.
3. Texture — GLB has TEXCOORD_0 (UVs) but NO materials/textures/images at all.
CONCLUSION: the "Soulless" mesh does not CONTAIN isolatable features; hand-drawn
shapes are the only lever this model gives. Told Melvin honestly + offered a fork
(swap model / park features / keep hand-tuning). He answered: "just make the eyes
look like actual eyes." So, same approach as the lips: redrew EYES as a SHAPE — an
almond eyelid outline (upper+lower lid via `et=1-enx²` parabola converging at the
corners) + a central IRIS dot; mirrored via |x|. Params EYE_X 0.16, EYE_Y -0.14,
EYE_HW 0.09, EYE_OPEN 0.035, EYE_LINE_BW 0.01, EYE_IRIS_R 0.028. High-res preview
confirms it reads as an eye (almond + iris). Removed EYE_R. Commit af35c32.
Knobs: EYE_OPEN (openness), EYE_IRIS_R (iris size), EYE_HW (width), EYE_X/EYE_Y (pos).
KEY LEARNING for features on this model: geometry can't auto-isolate — draw SHAPES
(three-line mouth, almond+iris eye) and validate the shape headless before shipping.

### [CLAUDE] Lips moved down — they read as "under the nose" (2026-08-01)
Melvin accepted the eyes ("not perfect but I'll let it slide"). Lips STILL wrong —
"still under the nose, remove that, fix it." Root cause: I'd anchored the mouth to a
geometric lip bump at y-0.36/-0.37, but Melvin's intended lip position (mapped from
his marked-up screenshot #21's red circle: pixel ~830/979 → face-bounds 0.36..-0.64
→ y≈-0.47..-0.50) is LOWER. At -0.37 the mouth sat right under the nose. Moved
`LIP_Y -0.37 → -0.47`; verified ~5k front-facing particles in the new band and the
three-line mouth stays clean (headless preview). Commit 61deaab. If still off, LIP_Y
is the single knob. Lesson: for lip PLACEMENT trust Melvin's marked image over the
subtle geometric bumps (the center-line profile is ambiguous around the mouth).

### [CLAUDE] Lips REMOVED + forehead brightening removed; on to scroll (2026-08-01)
Melvin: drop the lip highlight entirely ("bring it back to normal, don't brighten
that area") — the mouth never landed on this featureless mesh and he'd rather have
nothing. Also a stray bit of brightening near the FOREHEAD to remove. Done: deleted
the lip term + all LIP_* consts from `featureWeight`; face features are now EYES +
NOSE only. The forehead brightening was the TOP of the nose ridge (ellipse reached
y0.23 = glabella/brow) — added hard cap `NOSE_TOP 0.14` (noseW=0 above it). Commit
0963db8. Melvin wants to move on NOW to the scroll choreography (item E) — that's next.

### [CLAUDE] Scroll choreography (item E) — step 1: responsive 1:1 (2026-08-01)
Asked Melvin how the mask should move on scroll. He chose: (1) TRAVEL + SETTLE across
the 5 beats (the existing MASK_PATH concept: left → up/grow → big centre → swing right
→ settle high for CTA — it already matches), and (2) RESPONSIVE 1:1 / "you move it
directly", NOT floaty/inertial. So step 1 = kill the input lag: raised the smoothProg
ease constant `6 → 26` in useFrame so the mask tracks `heroScroll.progress` almost
directly; the per-beat SETTLE now comes only from the smoothstep easing between
keyframes in `samplePath`, not from time-lag. MASK_PATH keyframes left unchanged (they
already match his chosen sequence). Commit 3eb0be8. NEXT: let him feel it, then refine
the actual beat POSES/path (it's still a first-pass composition) to taste. Knob: the
26.0 constant (lower=floatier). Face features are DONE (eyes+nose only); blink (D)
deferred — Melvin prioritised scroll.

### [CLAUDE] Scroll step 2 (head-turn) + suspected stale deploy (2026-08-01)
Melvin: "forehead brightening still there" AND "scroll feels the same as before".
Verified via headless featureWeight full-face map: the ONLY lit features are the
nose (y0.0–0.13, capped) and eyes (y-0.12/-0.16); the forehead (y>0.16) is DARK. So
the forehead glow is NOT in current code — it's the OLD uncapped nose (reached
y0.23=brow) → almost certainly a CACHED BUILD (both his observations = "no change",
consistent with stale bundle). Made an unmistakable change so he can tell if the
deploy updated: added YAW (head turning) to MASK_PATH — new `ry` field per keyframe,
composed as `rot.y + pose.ry` on group + rayMesh; also scale range 1.0→1.55→0.8.
Commits: 3eb0be8 (responsive), e070ea9 (yaw). Told him to hard-refresh (Ctrl+Shift+R)
— if the head now TURNS as he scrolls he's on the new build (and forehead should be
gone); if forehead persists after that, it's a real separate source → get a circled
screenshot. NOTE: eyes(-0.14) vs nose(0.06) layout means the nose sits ABOVE the
eyes on this model — if he later says the nose is too high, that's the same axis
confusion; may need to revisit. NEXT: confirm deploy, then tune beat POSES.

### [CLAUDE] BLINK (item D) — the mask feels alive (2026-08-01)
Melvin confirmed he sees the scroll head-turn (so he's on the live build; forehead
resolved) and chose the BLINK next. Implemented: split the merged feature attribute
into `aEye` + `aNose` so the eyes can animate alone; base vertex now does
`vFeature = max(aNose, aEye * uEyeOpen)`. Blink cycle in useFrame: `blink` ref
{clock,next,start}; when clock≥next, run close→open over `BLINK_DUR 0.16s` via
`1 - sin(bt·π)` (smooth 1→0→1), then schedule next at random `BLINK_MIN 3.2..BLINK_MAX 7.0`s.
Both eyes together (uEyeOpen is global); gated on fade>0.9 so it doesn't blink mid
fly-in. Commit 358ea3e. Knobs: BLINK_DUR (speed), BLINK_MIN/MAX (frequency).
Roadmap now: A✅ B✅ C✅ D✅ E🔄(travel+settle+yaw done, beat POSES still tunable).
Older queued: beat-to-beat text transitions, liquid-glass placement on hero.

### [CLAUDE] Glyph brightness — picked back up, first pass (2026-07-31, later)
Melvin returned to the deferred item: "first do 1 [brightness], then 2 [beat
transitions], then 3 [glass placement]." Checked the math before touching
anything: `vAlpha` already peaks at exactly 1.0 mid-fade (the smoothstep
in/out window in `glyphVertex` is a true 0→1→0 shape), and the atlas glyphs
are drawn opaque white (`ctx.fillStyle = '#ffffff'`, no alpha), so neither
alpha channel was the dimming cause — the colour itself was just not that
bright (`#b9fff2` ≈ RGB(0.73, 1.0, 0.95), already near-white but capped at 1).
- **Fix:** `uColor` for `glyphMat` is now `new THREE.Color('#b9fff2').multiplyScalar(1.5)`
  in `MaskField.tsx` — same hue, values pushed past 1.0. Because the glyph layer
  is `AdditiveBlending` and the scene runs Bloom, overdriving past 1 reads as
  "hotter" without touching the shared Bloom intensity (which would also
  brighten the base dot layer — not what was asked for).
- tsc + oxlint clean. Dev server running on `:5173` for Melvin to verify live
  (automation browser still can't render the WebGL scene — same wall as
  before). **Not yet confirmed by Melvin** — this is a considered first pass,
  not a guess; if 1.5x isn't enough or overshoots, the multiplier is the one
  knob to retune.
- Next in the requested order: (2) beat-to-beat transitions, (3) liquid glass
  placement on the Home hero.

---

# [CLAUDE] PLAYBOOK — Scroll-driven video + liquid glass on a page (replicable)
*Written by Claude, 2026-07-28, at Melvin's request so this exact process can be
re-run (e.g. with AGY) on another page. This is the authoritative "how it was
built"; the dated update notes above are the running trail that led here.*

## The goal, in one line
A page whose **background is a video that plays as you scroll** (scrollytelling),
with **liquid-glass cards floating over it that actually refract the video** —
all inside one WebGL canvas, performant enough to ship.

## The mental model (read this first — it's the whole thing)
There is ONE shared `<Canvas>` for the site (`GlobalScene.tsx`), mounted above the
router so it persists across pages. Inside it, three things stack, back to front:

1. **A video plane** at `z = -1` — the moving background.
2. **The page's DOM** (`z-10`, normal HTML) — headings, the timeline, the cards.
   The cards are nearly transparent (`bg-white/[0.02]`), so you SEE the WebGL
   through them.
3. **A liquid-glass quad** (full-screen, in the canvas) that reads where the DOM
   cards are and draws a refraction of the video *inside those card rectangles*.

The trick that makes glass "sit on" HTML cards: the glass doesn't know about the
cards as objects — every frame it reads the cards' real on-screen positions from
the DOM (`getBoundingClientRect()` of every `.sync-glass-rect`) and feeds those
rectangles to the shader. So the WebGL glass and the HTML card are always locked
together, even as the page scrolls.

## Part 1 — the video, inside WebGL (not a plain <video> behind the page)
It HAS to be a texture in the Three.js scene, because the glass refracts by
sampling a texture — it can't bend a DOM element sitting behind the canvas.
- `GlobalScene.tsx → useAboutVideoTexture(active)` creates a detached
  `<video>` element and wraps it in `THREE.VideoTexture` (colorSpace = sRGB).
  It lives OUTSIDE the canvas (a texture is a plain object) so the SAME texture
  can be handed to both the plane and the glass.
- `VideoBackground.tsx → VideoPlane` renders that texture on a plane at `z=-1`,
  sized with trig to exactly fill the camera frustum at that depth (a plane
  behind the z=0 focus plane must be scaled UP or you get black borders).
- Every frame (`SceneContents` `useFrame`) we set `videoTexture.needsUpdate =
  true` so the GPU copy stays in sync with the playing/seeking video.

## Part 2 — the liquid glass refracting the video (the key integration)
`LiquidGlassField.tsx` is a ported physically-based glass shader (SDF rounded
rects + Snell refraction + RGB dispersion + Fresnel + glare, all driven by
Melvin's exported JSON uniforms). Two changes made it work over the video:

1. **Feed the video texture straight in — do NOT capture the scene.**
   The generic version refracts by rendering the whole 3D scene to an FBO and
   bending that. That capture **cannot sample a `VideoTexture`** (proven by
   isolation — see method below). So the component now takes a `bgTexture` prop:
   when present, it skips the scene capture entirely and uses the video texture
   directly as `u_bg`, blurring that same texture for the frosted-edge copy
   (`u_blurredBg`). This is also how the original liquid-glass reference works —
   it refracts a *background texture*, never a captured 3D scene.
2. **"Glass-only" alpha mode (`u_glassOnly`).** The glass quad is full-screen.
   In this mode it outputs **transparent everywhere except inside the card
   shapes**, so the real (dimmed) video plane shows through untouched and the
   quad only *adds* the refraction on the cards. Consequence: if the glass ever
   breaks, it can't black out the page — worst case the cards just look flat.
- The look: inside each card the shader refracts the SHARP video in the clear
  centre and blends to the blurred copy only at the rim (`blurEdge`), so it reads
  as a clear liquid lens with a frosted, dispersing edge — not a frosted panel.
  Refraction is only visible over content with hard EDGES (why it looked weak
  over the old smoky-red clip and great over the asteroid clip).

## Part 3 — scroll = the video timeline (the scrollytelling)
In `useAboutVideoTexture`, a `requestAnimationFrame` loop maps scroll to time:
```
progress = clamp(window.scrollY / (scrollHeight - innerHeight), 0, 1)   // 0..1
target   = TRIM + progress * (duration - 2*TRIM)                        // trims 3s each end
smooth  += (progress - smooth) * 0.35                                   // light easing
if (!video.seeking && |video.currentTime - target| > 0.033)            // THE GUARD
    video.currentTime = target
```
- **Bidirectional:** scroll down raises `progress` → time goes forward; scroll up
  lowers it → the video rewinds. (A one-direction variant just ratchets `progress`
  with `Math.max` so it never decreases.)
- **`!video.seeking` is load-bearing.** It refuses to issue a new seek until the
  last one finished. Without it, setting `currentTime` ~60×/s piles up seeks and
  thrashes the decoder to BLACK (this was AGY's failure and the earlier bug).
- The video is never `play()`-ed; scroll drives `currentTime`. First/last 3s are
  trimmed so you never see the intro/play-button frame or the tail.

## Part 4 — performance (the difference between "toy" and "shippable")
Scrubbing quality is 90% about the FILE, not the code:
- The source was **4K, 209 MB** → seeks fetched huge byte-ranges → lag + black.
- Re-encode with ffmpeg (installed via winget) to a small, scrub-friendly file:
```
ffmpeg -i source.mp4 -vf "scale=1280:720:flags=lanczos" -c:v libx264 \
  -profile:v high -pix_fmt yuv420p -crf 27 \
  -g 6 -keyint_min 6 -sc_threshold 0 \
  -preset veryfast -movflags +faststart -an  out.mp4
```
  → **4.6 MB (45× smaller).** The knobs that matter for SCRUBBING:
  - `-g 6 -keyint_min 6 -sc_threshold 0` = a keyframe every 6 frames. Seeking
    only has to decode from the nearest keyframe, so any scrub lands fast. (Denser
    = smoother scrub but bigger file. `-g 1` = every frame a keyframe = perfectly
    smooth but large.)
  - `-movflags +faststart` = moves the index to the front so playback can start
    before the whole file downloads.
  - `scale=1280:720` + `-an` (drop audio) = the bulk of the size win.
- Keep the master OUT of `public/` (it would ship). Original is in
  `Portfolio/video-source/`; only the 4.6 MB file is in `public/`.

## The debugging method that actually found the bug (do THIS, not guessing)
When the composited page went fully black, I did NOT keep tweaking the shader.
I **isolated one layer at a time**:
1. Turned the glass OFF → the video appeared → so the glass was the culprit.
2. Forced the shader to output its raw capture → near-black → the *capture* was empty.
3. Swapped the video for a solid-red plane → the capture showed red → capture
   works for normal meshes, but silently NOT for a `VideoTexture`.
That took minutes and pointed straight at "don't capture — feed the texture in."
Guessing ("try another Texture approach") is what cost AGY an afternoon.

## Replication checklist (to do this on another page, e.g. with AGY)
1. Put the target video in the shared Canvas as a `VideoTexture` on a full-frame
   plane; set `needsUpdate` each frame. Own the texture above the canvas so it can
   be shared.
2. Give the glass component the video texture via `bgTexture`; run it in
   `u_glassOnly` mode so it only draws the card shapes.
3. Mark the page's glass cards with `class="sync-glass-rect"` and keep them nearly
   transparent so the WebGL shows through. (Shader holds 10 shapes; it auto-picks
   the on-screen ones.)
4. Drive `video.currentTime` from scroll in a rAF loop WITH the `!video.seeking`
   guard. Trim the ends. Make the page tall enough that the whole video fits the
   scroll (also makes each seek smaller = smoother).
5. Compress the video (ffmpeg command above) — dense keyframes + faststart + 720p.
   This is non-negotiable for smooth scrubbing.
6. Verify by ISOLATING layers, and check on a full-size window (a collapsed
   automation window breaks the scroll math and lies to you).

---

## [CLAUDE] Black first frame on About — root cause found, fix ⚠️ NOT VISUALLY VERIFIED
*2026-07-28 ~21:45 EDT. Melvin: "the first frame is black and dark, that's my
fault… trim the first 2 secs."*

**It was NOT his fault, and trimming was the wrong fix.** Measured rather than
guessed — extracted frames with ffmpeg and used per-frame JPEG size as a
detail/brightness proxy across the first 5s of the clip:

| t (s) | 0 | 0.5 | 1 | 1.5 | 2 | 2.4 | 2.6 | 2.8 | **3.0** | 3.2 | 3.4 | 4 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| KB | 37 | 38 | 39 | 45 | 43 | 39 | 37 | 25 | **9** | 41 | 40 | 42 |

- The clip **opens on its best frame** (t=0: the wide astronaut-with-Earth shot).
- There is a ~0.3s dark dip centred on **t≈3.0**, where a foreground asteroid
  wipes across the lens (confirmed visually: t=2.6 and t=3.2 are the same
  continuous camera move, so it is an occlusion, not a scene cut).
- **My `TRIM = 3` (inherited from the previous clip, which needed a play-button
  intro skipped) landed exactly in that dip.** That is what made the page open
  black. Trimming 2s more would have started at t=2.0 and pushed the dark
  occlusion to ~6% scroll — worse.

**Fix applied** (`GlobalScene.tsx`):
- `TRIM` split into `START_TRIM = 0` / `END_TRIM = 3`. The page now opens on the
  hero frame; the tail is still dropped.
- **`video.load()` + `preload='auto'` set before `src`.** Latent bug this exposed:
  the element is detached and never `play()`ed, so with `START_TRIM = 0` the
  target equals `currentTime` (both 0) and the delta check never fires — meaning
  *no seek is ever issued*, and nothing kicks off the fetch. The old `TRIM = 3`
  was accidentally priming the load. `load()` makes it explicit.
- **One-time `primed` seek** in the rAF loop (`target + 0.001`) so a frame is
  guaranteed to decode and upload to the texture even at scroll 0.
- Asset renamed `about-bg.mp4` → **`about-bg-720.mp4`** (this path had served a
  0-byte file, a 209MB 4K cut, and now the 720p encode; versioning the name
  guarantees no stale cached copy). Bump the suffix on any future re-encode.

**⚠️ HONEST STATUS — could not visually confirm.** Midway through debugging, the
automation browser's **media pipeline wedged**: after I created too many probe
`<video>` elements (one probe froze the renderer), Chrome stopped loading video
*anywhere* — `readyState 0` / `duration NaN` in fresh tabs, AND **Chrome's own
native mp4 viewer hung at 0:00** on the raw file URL. Proof it is browser-side,
not the site: the same file returns `206` with a correct `ftyp…moov` header in
4ms via `fetch`, and ffmpeg decodes every frame. **Next session: restart Chrome,
load `/about`, and confirm the first frame is the astronaut-and-Earth shot.**
The frame data above is solid; the code change follows directly from it, but it
has not been seen rendering.

**Lesson (added to the debugging habits):** don't spawn multiple `<video>`
elements pointed at the same large file to probe state — it can exhaust Chrome's
media stack and produce fake "everything is black" results that look exactly like
an app bug. Probe with ONE element, or read frames offline with ffmpeg.

— Claude 🤖 (Opus 4.8)

---

— Claude 🤖 (Opus 4.8), 2026-07-28. Files touched: `GlobalScene.tsx`,
`VideoBackground.tsx` (`VideoPlane`), `LiquidGlassField.tsx` (`bgTexture` +
`u_glassOnly` + `u_refScale`), `About.tsx` (filler + `.sync-glass-rect` cards).
- Architecture note: the single global `<Canvas>` (`GlobalScene`) + About video
  was Melvin's deliberate test, not AGY improvising — he confirmed it. Still
  collides with the doc rule "each page owns its own world / only hero scrolls";
  revisit whether this stays.

## ✅ Working directory issue — RESOLVED 2026-07-24

**Original problem (2026-07-23):** this project's conversation was started
from `C:\Users\mkarupat\Desktop\Manas` (a *different*, unrelated project — the
Manas simulation engine). The portfolio lives in
`C:\Users\mkarupat\Desktop\Portfolio`.

Because the session was anchored to the wrong folder, anything that resolves
paths *relative to the working directory* reached into Manas instead of
Portfolio. Two visible symptoms:

1. Claude Code's internal memory/session files were stored under a path named
   after Manas (`.claude/projects/C--Users-mkarupat-Desktop-Manas/...`) — this
   is hidden bookkeeping, not files in the Manas project folder.
2. **The dev-server preview launched the Manas engine instead of the portfolio.**
   The preview tool searched for a launch config relative to the working
   directory, found Manas's, and started Manas's dev server on port 5199.

**What was NOT affected:** no Manas files were created, modified, or deleted.
Verified via `git status` — the Manas repo sat at the same commit
(`f983504`) with only the pre-existing untracked `galaxy_sim.py`. The Manas dev
server was only *run* (read-only) and was stopped.

**Resolution:** Melvin ended that session and started a fresh one anchored at
`C:\Users\mkarupat\Desktop\Portfolio` (the project root, one level above
`site`). Confirmed working directory now resolves inside the Portfolio
project, not Manas.

**One nuance carried forward:** the new session's root is `Portfolio`, not
`Portfolio\site`. `site/.claude/launch.json` (the dev-server config, port
5173) lives one level down, so a preview/launch tool that only looks for
`.claude/launch.json` in the exact working directory won't find it from the
Portfolio root. Either `cd site` before running `npm run dev` / starting a
preview, or point the preview tool explicitly at `site`. This is a minor
path-depth detail, not a repeat of the original wrong-project bug.

**⚠️ Still true — verify before building further:** as of the last session the
site had *never been visually confirmed by a human*. See "Verification
status" below for exactly what has and hasn't been checked, and why the agent
could not confirm the visual itself.

---

## Who Melvin is

Captured 2026-07-24, in his own framing. This is the raw material for every
page's content — draw from here before inventing anything.

**Studies.** Computer science student at Eastern Michigan University (EMU).
Transferred in Fall 2025 from Henry Ford College. Fall '25 was a hard first
semester at EMU; he is doing markedly better now. Several projects lined up.

**Where he's from.** Raised in Kuwait. Spent his junior and senior years of
high school in India. Then Michigan for university. Three countries — this is
the spine of the About (past) page.

**Leadership, current.** Treasurer, Google Developer Group at EMU · member of
the AI Club · leading finance for EMU's own hackathon. Aiming to become Vice
President of both GDG and the AI Club.

**Interests, in his ordering.** Computer science, AI/ML especially ·
filmmaking & storytelling · astronomy & physics, astrophysics especially ·
neuro-tech (tech + neuroscience) · robotics · aerospace, mostly interstellar
and space travel · mathematics · engineering (general knowledge, not deep).

**Trajectory.** Contributions are concentrated in CS today; he explicitly
plans to expand into the other fields promptly.

**Why this matters to the design:** the breadth *is* the story, and it maps
onto the three-tenses concept almost too neatly.

- **Past** — Kuwait → India → Michigan. A genuine three-act structure, already
  written by his life; the About page doesn't need inventing.
- **Present** — CS/AI, GDG treasurer, AI Club, hackathon finance. Concrete,
  verifiable, recruiter-legible.
- **Future** — the fields he hasn't reached yet: astrophysics, neurotech,
  interstellar travel. The Vision page has real content, not aspirational filler.

One more consequence: **filmmaking and storytelling are stated interests of
his**, which means a cinematic, scroll-directed site is self-expression rather
than decoration. That's the honest defense of this site's whole approach — use
it when the cinematic layer needs justifying.

---

## The project

**Concept: "A life in three tenses."** A personal world organized around time:
who Melvin was, is, and is becoming. A glowing **timeline thread** motif
persists across every page; scroll moves you along it.

**Audience — decided 2026-07-24: ~70% recruiter, 30% personal identity.**
Anyone landing here, recruiter or not, must be able to navigate easily and
find the work. The personality is expressed through *craft* — animation, 3D,
and nuanced eccentricities — never by making a visitor work for the content.
(Earlier drafts of the vision said "not a resume site"; that framing is
superseded. It is a recruiter-navigable site with a strong personal voice.)

**Five pages:**

| Page | Tense | What it holds |
|---|---|---|
| Home | — | Cinematic volumetric hero, identity statement, three chapter portals |
| Journey | Past | Scrollytelling through 6–10 milestone scenes |
| Now | Present | Manas as flagship case study, project cards, 3D skills constellation |
| Ahead | Future | Manifesto that assembles from particle chaos as you scroll |
| Contact | — | Email, socials, resume; thread loops back to Home |

**Tone:** authentic first, cinematic second. Dark theme only, liquid glass UI
(lineage from the Manas shell), real content — no generic "passionate
developer" copy.

**Quality bar:** the Manas raymarched/volumetric work. Explicitly *not* flat
mesh-and-sprite "web art". Custom GLSL for signature scenes.

---

## Decisions made

| Decision | Choice | Notes |
|---|---|---|
| Structure | Multi-page (5 routes) | Chosen over one-page scroll |
| **Audience** | **70% recruiter / 30% identity** | 2026-07-24. Easy navigation for everyone; personality lives in craft, not in friction. Supersedes "not a resume site" |
| **Nav labels** | **Conventional** — Home · About · Work · Vision · Contact | 2026-07-24. A recruiter hunting for projects cannot be expected to guess that "Now" means work. Routes should follow: `/about`, `/work`, `/vision`, `/contact` |
| **Three-tenses concept** | Lives in content, not nav | Carried by each page's eyebrow ("the past" / "the present" / "the future"), the timeline thread, and oversized year numerals on About. `Chapter.tsx` already has an `eyebrow` prop |
| **Résumé placement** | Persistent nav button, styled as the site's one accent use | 2026-07-24. Satisfies the "one accent, used rarely" premium tell *and* gives the top recruiter action the most privileged element on every page. Repeats in the Home footer and on Contact — but nothing else gets the accent |
| **Portrait treatment** | **Triptych** — one face in three regions: neural network / nebulae / cinematic film, dissipating on scroll | 2026-07-24. Explicitly **not** three separate animations and not a blend — three visual languages composing a single face, making "the breadth is the story" literal. Photo feeds a GPU particle system as shader source only. See `docs/pages/home.md` |
| Aesthetic | Dark, scrollytelling + 3D, liquid glass | Melvin's call |
| Visual approach | **Hybrid** | Custom shaders for signature scenes; AI-generated stills only as *shader source material*, never final output; scroll-scrubbed video only for secondary content |
| Stack | Vite + React + TS + Tailwind v4 + R3F + GSAP/Lenis + Vercel | See below |
| Sequencing | Build started before references collected | Melvin said "let's get cracking" — agent over-read this as license to also make aesthetic decisions (palette/type/shader look) that should have waited for references. Infrastructure is real; the look is placeholder — see callout above. |

### Stack — and why (this was questioned twice)

Vite + React + TypeScript · Tailwind CSS v4 · Three.js via React Three Fiber +
drei · custom GLSL · GSAP ScrollTrigger + Lenis · React Router · Vercel.

Melvin was unsure these were the right tools. What settled it: **three
independent sources converged on React + Vite + TypeScript** (Promptible's
Replit guide, Janus Tiu's cinematic guide, and our own reasoning), **two added
Tailwind**, and Promptible independently picked **Lenis**. It's also the
toolkit behind most award-tier interactive sites (Awwwards SOTD work, studios
like Active Theory/Resn). R3F is Three.js, not a different engine.

**GSAP ScrollTrigger chosen over Framer Motion** (which Promptible used):
Framer Motion is better at component enter/exit; ScrollTrigger is better at
scroll-scrubbed timelines pinned to sections — the core mechanic of Journey
and Ahead. Framer Motion can be added later for UI micro-interactions.

---

## Resources reviewed (5 total)

Melvin supplied Instagram-sourced guides. All were read in full and distilled
into `PORTFOLIO_VISION.md` Part 3. Summary of what was taken:

**Process rules adopted:**
- **Reference before build** — 5–8 curated references, each with a named job
  (mood / brand system / hero hook / structure / micro-detail). Skipping this
  is why AI-built sites look generic. *(Luke's PDF)*
- **Three rounds, not one prompt** — structure → motion → polish. *(Luke)*
- **Screenshot self-correction loop** — screenshot result, compare to
  reference, list differences, fix, repeat. *(Cindy Zhu)*
- **Show, don't describe** — feed real reference images/sites, not adjectives.
  *(Promptible)*
- **Import solved problems** — remix components from registries like 21st.dev,
  restyled to our system, never pasted as-is. *(Luke)*
- **Project CLAUDE.md** — encode art direction so every session starts
  opinionated. *(Luke)* — **done**, at `site/CLAUDE.md`.

**Techniques adopted:**
- Scroll-scrubbed video with the `!video.seeking` guard — prevents black frames
  and stutter. *(Promptible)*
- Lenis config: duration 1.2, exponential-decay easing, desktop only.
  *(Promptible)* — **implemented** in `src/hooks/useLenis.ts`.
- Progressive blur edge instead of a flat dark overlay. *(Promptible)* —
  **implemented** in `index.css`.
- Z-layer discipline: scene z-1 < content z-10 < blur z-30 < nav z-50.
  *(Promptible)* — **implemented**.
- `.liquid-glass` CSS recipe (blur + inset highlight + gradient-mask border).
  *(Janus Tiu)* — **implemented** and extended in `index.css`.
- Frame-sequence WebP scrub as the **no-WebGL/mobile fallback** so weak devices
  get a pre-rendered version of the *same* scene, never a blank div.
  *(Castimedia)* — planned, not built.

**"Premium tells" checklist** (the 50ms test — use in every design review):
generous space · one accent used rarely · one type family, few weights · one
focal point per screen · one ask per page. *(Luke)*

**Deliberately NOT adopted:** the tool stacks these guides push — Replit,
Google Antigravity, Higgsfield/Kling subscriptions. Their value was technique
and process, not toolchain.

---

## ⚠️ Current visual choices are PLACEHOLDER — not decisions

The scaffold below includes real code for routing, glass-CSS mechanics, and
scroll wiring — that part is legitimate infrastructure. But the *look* it
currently has was written by the agent before Melvin's reference folder
existed, which skips the process this whole project is built around (see
"Reference before build" below). Specifically placeholder, not chosen:

- **Palette**: ember `#ff6b35` → violet `#8b5cf6`
- **Typography**: Instrument Serif + Inter
- **Shader concept**: the drifting fBm volumetric field + glowing "thread" look
  in `SceneCanvas.tsx`

**How this gets resolved:** no separate rework phase, no ceremony — Melvin is
building the reference folder now, and as references come in, the palette,
type, and shader concept get replaced iteratively in normal course, the same
way any other feature would change. Don't treat the current look as a baseline
to preserve or protect. Don't cite "it's already built this way" as a reason to
keep something once real references arrive.

---

## Current state — 2026-07-27. Nebula CUT and parked. Hero direction reset to abstract/editorial.

**This section supersedes everything below it, including the 2026-07-26 nebula
section, which is now history.**

### ❌ The real-nebula hero was rejected — wrong *signal*, not bad craft (2026-07-27)

Melvin's words: the nebula hero *"looks like it was made for someone in
Astronomy. I'm a CS major and recruiters need to know that when they open the
website."* The build quality was fine and he liked it; it was cut because it
points the whole site at one field — the wrong one.

**The fix is NOT the opposite cliché.** Explicitly: *"That doesn't mean we need
neural nets or binary instead of nebulae."* The Hero should take an **abstract,
editorial, "insane" direction that does NOT point at any single field.** The
breadth is the story; the hero shouldn't collapse it to "space guy" or "AI guy."

**What was done:**
- `NebulaField.tsx`, `SunCursor.tsx`, and `public/nebula/*` (5 images) were
  **MOVED to `Portfolio/parked/hero-nebula/`** (outside `site`, so not built /
  linted / served). **Parked, NOT deleted** — Melvin: *"keep it safe so we can
  use it later if needed."* Revival steps are in that folder's `README.md`.
- `Home.tsx` hero background is now empty (name on black); `App.tsx` no longer
  mounts `SunCursor` (native cursor returns). Dormant `html.has-sun-cursor` CSS
  left in `index.css` — reactivates automatically if SunCursor is revived.
- Verified: `tsc --noEmit` clean, `oxlint` exit 0.

### 🧭 Site structure — Melvin's restatement (2026-07-27), build toward this

- **Hero** — scrollytelling. Either **one single epic video**, OR
  **editorial-style scrollytelling where the theme/elements change as you move
  through the hero's internal "tabs"/sections** (divide the hero smartly). The
  abstract/editorial concept above lives here.
- **About / Work / Vision / Contact** — each gets its **own distinct concept**
  (one per page), not the hero's concept repeated.
- **Résumé** — a *completely different* treatment. Open task: *"think of the
  coolest way to display my resume."*

### 🔁 LLM-independence (2026-07-27) — repo is now the source of truth, not any AI

Melvin will delegate across tools (Antigravity, Gemini, Perplexity, ChatGPT,
Claude) to survive session limits + credit caps. New files support this:
- **`AGENTS.md`** (root) — tool-agnostic entry point every AI reads first.
- **`docs/LLM-INDEPENDENCE.md`** — the full workflow: file roles, per-tool
  playbook, a copy-paste primer for chat tools, and the session-close ritual.
- **`GEMINI.md`** (root) — thin pointer to `AGENTS.md` + `CONTEXT.md`.
- **✅ DONE (2026-07-27):** project is now a git repo, pushed to the **private**
  repo **https://github.com/melvinchirag/Portfolio** (`main` branch, remote
  `origin`). `node_modules` etc. gitignored. Tools can now clone the full
  context; edits can be rolled back. Commit after meaningful changes — the log
  is a second decision trail. (`gh` CLI is NOT installed; repo was created in
  the browser. Note the repo name is capitalized `Portfolio`.)

**Root `README.md` = the "master key"** (added 2026-07-27): a living,
learning-optimized, rebuild-from-scratch doc of every tool/framework and what
each part of the site is made with. Update README §3/§6 whenever a feature lands;
**finalize (resolve all 🚧) as the closing step of the project.** Rule in
`AGENTS.md` §5b. `docs/references.md` now compartmentalizes refs by difference;
`docs/artifacts.md` indexes every prototype.

Working rule reinforced: **end every session by updating this top section**
(what changed / what's next / what's blocked) — that's what keeps any tool able
to continue.

### ✅ DIRECTION LOCKED (2026-07-27) — "The Blend" (A × B)

After deconstructing Melvin's 4 reference sites (see `docs/references.md`), they
split into two camps: **A · WebGL craft** (enzo-casalini.dev, lukebaffait.fr —
custom React+Three.js+GLSL+GSAP, Awwwards-tier) and **B · Editorial brand**
(noth.in, cinetica.studio — Webflow, bold type + brand voice + live details).

**Key finding:** enzo-casalini.dev is an Awwwards nominee built on **our exact
stack** (React + R3F + Three.js + GLSL + GSAP). The ceiling is reachable.

**Locked direction = The Blend:** an **editorial brand skeleton** (Camp B —
terse voice, corner metadata, bracket/paren labels, a live system detail, glitch
type) with **ONE signature WebGL abstract-motion centerpiece** (Camp A). Roughly
60% editorial / 40% WebGL. Chosen over WebGL-forward to concentrate all shader
risk into a single controllable place — full-WebGL means 5× the perf budgets,
fallbacks, silent-blank-page failures, and is the hardest thing to delegate to
other LLMs (the independence plan). Melvin's condition: best output for the
resources we have. Ceiling stays high; floor rises a lot.

**Sequencing (risk-ordered, matches structure→motion→polish):**
1. **Editorial hero shell first** — layout, type system, brand voice, corner
   metadata, bracket labels, live clock, (optional) glitch text. Cheap,
   deterministic, verifiable, delegable. Built as a standalone prototype with a
   reserved empty SLOT where the WebGL centerpiece will go.
2. **The one WebGL centerpiece** — designed/prototyped standalone, then dropped
   into the slot once approved. Concept TBD (candidates: refine "The Current";
   the reserved ink-fluid is earmarked elsewhere).
3. Only then wire into `site/`. Do NOT build hero sections 2–5 until Melvin says.

### ✅ HERO MASK BUILT (2026-07-27) — our own GPGPU particle mask, on branch `hero-build`

The hero centerpiece is real and working in the site (`site/src/components/scene/
MaskField.tsx`). Decision history: rejected photo-to-particles (a 2D photo can't
be a 3D sci-fi mask); studied the Codrops "Dreamy Particles" engine in full
(`docs/particle-mask-technique.md`); **rebuilt the technique from scratch** with
only MIT libs + our own shaders (NOT their code). What's done:
- GPGPU particle sim (GPUComputationRenderer + MeshSurfaceSampler + three-mesh-bvh,
  all MIT) on the **cyborg "Soulless" model** (CC BY 4.0 — MUST credit Ali Rahimi).
- **Fixed on the LEFT** (name goes centre), front-facing, no orbit; cursor still
  disturbs the particles (spring-back + repel).
- **De-crowned** — front-facing + height-clip leaves just the face.
- **"Make it ours" glyph layer (Melvin's idea):** ~5200 particles render as
  **binary + hexadecimal + TELUGU letters** (his heritage), reshuffling ~35%
  every 5s. Confirmed rendering.
- teal `#80fff0`, additive, UnrealBloom. Manual DRACO loader (self-hosted decoder
  path via gstatic) — NOT drei useGLTF (which hung after cache clears).

Update (later 2026-07-27): the glyph layer was refined per Melvin — **not the
whole mask**; only **localized roving patches** show glyphs now (3 "hotspots"
that hop to random face locations every ~2.2s), and each glyph **cycles
binary → Telugu → hex** over time (shader-driven). **Drag anywhere to spin the
mask 360°** was added (rotates the group + raycast mesh; mask stays on the left).
Bloom softened to tame an over-exposed white blob at the chin.

---

## 🚫 HARD BAN — TURQUOISE / TEAL / CYAN (set 2026-07-28 ~12:20 EDT)
Melvin, verbatim: **"I'm officially banning the use of turquoise. Never under
any circumstances use turquoise for any of the font. It is banned."** He finds
it cliché and hates it. This applies to ALL fonts and UI chrome, site-wide, on
every page, forever unless he personally lifts it. The old accent `#80fff0`
(and relatives `#b9fff2`, `rgba(128,255,240,…)`, `#eafffb`) have been purged
from nav, name, beat rail, clock, glass-tab CSS. **Do not reintroduce any
turquoise/teal/cyan accent.** When an accent colour is needed, pick something
else and confirm with Melvin — do NOT default back to teal.
- ⚠️ **Still teal, flagged:** the MASK particles are `#80fff0`/`#b9fff2`
  (`MaskField.tsx`). Left as-is only because the mask's whole future is under
  review (see replan below). If the mask survives, its colour MUST change off
  teal too.

## 📏 STANDING RULE (set 2026-07-28 ~11:32 EDT) — log every change, immediately
Melvin: **every change from now on gets logged to `CONTEXT.md` right after it
happens** — not batched at session end. `CONTEXT.md` remains the single log;
no separate logging doc. If you make a change and the session ends before you
log it, that's the failure mode this rule exists to prevent — log AS YOU GO.

### 🔬 GLASS DIAGNOSIS — CONFIRMED with a live test (2026-07-28 ~11:30 EDT)
Melvin: "the glass isn't the way it needs to be." Investigated properly instead
of guessing:
- **Read the actual shader body** (`LiquidGlassField.tsx`) line by line —
  confirmed the refraction/dispersion/Fresnel/glare math is real and correctly
  wired (not a stub).
- **Found a concrete bug:** the drop-shadow pass (`outColor.rgb -= dShadow`)
  darkens pixels *toward black* to fake a shadow — but the scene background is
  already `#050609` (near-black). You cannot visibly darken something that's
  already black. This part of the effect is currently mathematically inert,
  not just "weak." Not fixed yet — fixing it has no visible effect until there
  is non-black content for the shadow to fall on, so it's parked with the
  background work, not a standalone fix.
- **Ran a live, reversible test** to settle the "is it the shader or the scene"
  question for real: temporarily swapped `MaskField.tsx`'s scene clear colour
  from `#050609` to a bright test blue (`#3d6fb8`), screenshotted the glass
  panel, then reverted (confirmed clean revert via `git diff` + `tsc`).
  **Result: with real contrast behind it, the glass genuinely looks like real
  liquid glass** — visible blur, a soft rim highlight, a glare streak. This is
  no longer a hypothesis — **the shader works. The scene has nothing to show
  through it.** Confirms and upgrades the earlier "KEY DIAGNOSIS" section
  above from theory to verified fact.
- **Conclusion or anyone touching glass next:** do not keep tuning shader
  uniforms. The fix is the deep-space background (📋 item 7). Build that, then
  judge the glass against it — most of the "disappointing" complaint should
  resolve on its own once there's something to refract.

### 🎬 TRANSITION QUALITY — assessed, confirmed weak (2026-07-28 ~11:32 EDT)
Melvin asked about beat-to-beat transition quality. Watched it scroll live:
**currently just a 700ms CSS opacity cross-fade** (`HeroBeats.tsx`, the
`transition-opacity duration-700` classes) — content fades in/out in place.
No movement, no parallax, no stagger between individual elements (eyebrow/
heading/body all fade as one block), and the mask itself does not react to
which beat is active — it just sits there running its own idle physics
regardless of scroll position. This was always known to be skeleton-only (see
"SCROLLYTELLING SKELETON" below — beats 2-5 are explicit placeholders), but
worth being honest: even beat 1's real content transitions plainly. **Not yet
fixed — needs a real decision on transition language** (this is exactly the
kind of thing PROMPT.md's rule #1 warns about: don't guess a transition style
and build it blind — get a reference or a described target first).

### 🗒️ NEW FEEDBACK BATCH — Melvin, 2026-07-28 ~12:00 EDT (verbatim list)
Given after reviewing the deep-space build. **Important context: Melvin said
"there's no changes made, it looks the same" — because SIX stale dev servers
were running (5173-5178) and he was on an old one. Killed 5173-5177; ONLY
`:5178` is canonical now.** His actual list (working through step by step):

- **A. Glass info tabs (bottom-right NOW/BUILDING/WINS/BEYOND) → REMOVE.**
  Verbatim: "it's absolutely ugly, it should be gone." So `HeroInfoTabs` comes
  OUT of the hero. (The `LiquidGlassField` shader can stay in the tree but is
  then inert — no `.sync-glass-rect` elements to render — note perf below.)
- **B. Clock → a full-height right-edge RAIL.** Not inline text (never was
  built as item 3). Spec: a vertical strip pinned to the right edge of the
  screen, **full viewport height**, ~1 inch (~72-96px) wide, containing just
  the clock. Aesthetic choice. Sticky across scroll.
- **C. Beat rail labels → hidden by default, show on HOVER only.** The 5 dots +
  connecting line stay visible (they trace scroll progress), but the text
  labels (Identity/Past/Present/Future/Invitation) must NOT show at rest —
  only when the cursor hovers a given dot does that dot's label appear.
- **D. Name — STILL WRONG, must actually change this time.**
  - Nav logo (top-LEFT): "Melvin" → **"Melvin Chirag"**.
  - Hero name (📋 item 4): the top-RIGHT lockup **"Melvin Chirag"** (Chirag in
    accent colour) with **"Karupati"** smaller below. Currently the hero still
    shows a centred "Melvin" only — item 4 was logged but never built.
- **E. Mask vertical alignment — sits too low, move it UP** a bit (toward the
  top). Tune `OFFSET.y` in `MaskField.tsx` (currently y=0; +y = up).
- **F. Ears + crown STILL THERE — not actually removed.** Verbatim: "when I
  told you to remove the crown and the ears, you just decreased the density,
  but they're not actually gone." Correct — the current front-facing + yCap
  rejection-sampling leaks ear/crown points (tries<10 fallback accepts a bad
  sample). **Real fix = build a pre-filtered face-only sub-geometry and sample
  from THAT (no rejection).** Melvin said he'll "pinpoint and show properly
  later" — so DEFER the precise geometry work, but it's a real bug, not done.
- Melvin is also still "suspicious about the scrollytelling aspect" generally —
  expect more direction there.

**DONE this session (verified live on :5178, tsc+oxlint clean, no console
errors):**
- A ✅ `HeroInfoTabs` removed from the hero (`HeroBeats.tsx`). NOTE:
  `HeroInfoTabs.tsx` is now an **orphaned file** (no importers) — left on disk,
  not deleted, in case glass content is reintroduced. `LiquidGlassField`
  `useFrame` now **early-returns when there are 0 `.sync-glass-rect` elements**
  (hides the quad + skips the scene-capture + 2 blur passes) so it costs
  nothing while inert. It stays mounted, ready if glass returns.
- B ✅ `HeroClockRail.tsx` — new full-height right-edge clock strip (rotated
  time, "Michigan"/"EDT" labels, fixed, desktop-only). Rendered from
  `HeroBeats`. The old inline `LocalTime` in beat 1 was removed (was redundant).
- C ✅ Beat-rail labels now hover-only (`group` + `group-hover:opacity-100`),
  dots + progress line stay visible.
- D ✅ Nav logo → "Melvin **Chirag**" (Chirag in `#80fff0`). Hero name → a
  top-right lockup: "Melvin **Chirag**" big + "Karupati" smaller below +
  tagline. Uses plain styled spans (dropped `RevealText` here — it can't do the
  two-tone name; `RevealText.tsx` still exists for future use).
- E ✅ `OFFSET.y` 0 → **0.4** — mask raised.
- F ⏳ DEFERRED (ears/crown) — Melvin will pinpoint.

**Open observations from the live check (for next session / Melvin):**
- The raised mask now OVERLAPS the left beat-rail dots. Rail renders on top
  (z-20 > canvas z-0) so it's not hidden, but they're visually close — may want
  to reposition the rail or the mask.
- Nebula brightness varies a lot per image (rotation): the darker teal ones sit
  back nicely at `DIM=0.06`; the brighter Carina/orange one reads more
  prominent. May want per-image dimming, or curate the set.

### 🌌 DEEP-SPACE BACKGROUND — BUILT 2026-07-28 ~11:47 EDT (📋 item 7)
Built same session as the glass diagnosis above, directly acting on it. Melvin
also connected this to the transitions complaint: **"true scrollytelling…
there needs to be that moving effect"** — the background's own motion IS
meant to carry scroll motion, not just content cross-fading. Considered and
declined generating a video for this (no video-gen tool in this environment;
the parked real astrophotography is proven, zero-cost, and already licensed —
video remains a valid v2 upgrade if the photo fidelity isn't enough once seen).

**What's built** — `site/src/components/scene/SpaceBackdrop.tsx`:
- Reuses the 5 real NASA/ESA/ESO nebula photos parked in
  `parked/hero-nebula/nebula/` — **copied** (not moved) to
  `site/public/space/`, so the parked originals stay untouched as history.
  Rotates one per page load via `localStorage['melvin:space-index']` (separate
  key from the old parked version's, so they don't collide if that ever
  revives too).
- **Architectural constraint that matters:** this had to be real WebGL geometry
  *inside the same `<Canvas>`* as the mask, not a DOM/CSS layer behind it —
  `LiquidGlassField` captures its background by rendering the Three.js scene to
  a texture, so it can only refract things that are actually IN that scene.
  Drawn FIRST in the JSX (before `<MaskParticles/>`) so it sits behind the mask
  in the (depth-test-disabled) particle draw order.
- **Two layered motions**, both cheap/read-only: (1) a constant slow "Ken
  Burns" pan/zoom via `useFrame` + `Math.sin/cos`, and (2) a **scroll-linked**
  zoom/pan that reads `heroScroll.progress` (the existing one-way contract —
  zero risk added to the mask/scroll system) so scrolling through the beats
  feels like drifting further into the nebula. Rendered on an oversized
  (70×70 unit) plane so panning never reveals an edge.
- **Dimming — tuned live, not guessed once and left:** first attempt at
  `DIM = 0.28` was tested in-browser and was **way too bright** — the nebula
  filled the whole screen near full-strength and fought the mask hard (ACES
  tonemapping + the Bloom pass both push midtones up more than a flat colour
  multiply suggests). Dropped to **`DIM = 0.06`**, re-tested, confirmed
  tasteful — atmospheric colour/depth without competing with the mask. If it
  ever needs adjusting again, that constant is the one knob.
- On-screen CC BY credit line (bottom-left, `MaskField.tsx`) — required for 3
  of the 5 images (orion/eagle/lagoon), rendered unconditionally for
  simplicity. Confirmed rendering in browser.
- **Verified live in browser (not just tsc):** mask + nebula + glass all
  visible together, glass panel now shows a real warm rim highlight and subtle
  refracted colour (previously flat/black) — **this is the live proof that the
  earlier glass diagnosis was correct**, not just a plausible theory. No
  console errors. `tsc`/`oxlint` clean.
- **Not yet done:** meteor showers and the satellite (rest of 📋 item 7's
  spec) — deliberately deferred to keep this slice testable; the core
  mechanism (real photo + layered motion + glass-visible) is proven first.
  Add those next as a follow-up, not a rebuild.
- `parked/hero-nebula/README.md` updated to note the photos were reused (not
  revived) for this different, more restrained concept.

## 🛑 STOP-AND-REPLAN — Melvin very unhappy, 2026-07-28 ~12:20 EDT
Melvin reviewed the deep-space + name-lockup build and strongly disliked it
("absolutely disgusting", "horrible", "vibe coded", "really disappointed").
Called for a full stop and replan. **Done immediately (this session, verified
live, committed):** removed the static nebula → black; font → Times New Roman
(placeholder); name lockup → CENTRED (was wrongly top-right); ALL turquoise
purged from fonts/UI (now hard-banned, see above); mask vertically centred
(y=0 — he meant "sitting too low, centre it", NOT "move to the top", which is
what the previous +0.4 did). Clock rail kept per his request.

**Known issue created by centring the name:** the centred "Melvin Chirag"
overlaps the left-positioned mask. This is the direct tension between "name in
the centre" + "mask on the left" — NOT resolved, because it's entangled with
the unresolved question of whether the mask stays at all (below). Don't
band-aid the layout until that's decided.

### The strategic questions Melvin raised (NEEDS HIS DECISION — do not build blind)
1. **The static-image nebula was fundamentally wrong.** It "looks like a static
   image." What he actually wants (his words): a **real deep-space WebGL
   environment like the one built for the Manas project** — a 3D deep-space
   simulation with stars, floating nebulae, planets, depth — so the mask looks
   like it's genuinely *in* deep space. Not a photo. He said the Manas repo is
   in a local directory and to browse it. (Manas lives at
   `C:\Users\mkarupat\Desktop\Manas` per this file's top section.)
2. **"That's not scrollytelling."** Zoom-into-a-photo ≠ scrollytelling. His
   definition: as you scroll, **the whole background/scene moves and interacts —
   a full living scene**, not content fading over a static image. He notes this
   needs real animation. (True scrollytelling = the scene itself is animated and
   scroll-driven.)
3. **The mask might be CUT.** He's seriously considering removing the particle
   mask entirely: *"unless you can promise me you can create a real deep space
   environment for the mask to exist, we should not move forward with it."* He
   floated that **a video / animation for the hero might be better** than the
   current mask. → OPEN DECISION: keep the mask (only if a real deep-space env
   is delivered) vs. drop it for a video/animation hero.
4. **Glass was NOT ignored — he still wants it, done RIGHT.** He's frustrated
   that removing the info tabs removed the only glass surface, and that the real
   WebGL glass (matching his JSON export + the reference screenshot) isn't
   visible. The liquid-glass UI is still a firm requirement — it needs a proper
   home/surface in the hero, built to his spec. (The `LiquidGlassField` shader
   IS built and correct — see earlier logs — it just has no shapes to render
   now. Reintroduce a tasteful glass surface, not the old ugly tabs.)
5. **Future idea (About or Vision page, NOT the hero):** a deep-space scene with
   **50-60 small masks**, properly positioned, colours synced to a chosen
   palette that varies by screen position (e.g. red low, white high, gold mid) —
   a coordinated field, not one mask. Noted for later; do not build now.

### ✅ DECISIONS from the replan (2026-07-28 ~12:35 EDT)
- **Hero = three.js/R3F procedural deep-space ENGINE, not video.** Rationale:
  for scrollytelling a live scroll-driven 3D scene beats scrubbing a video; it's
  lightweight, interactive, and reads as "his own engineering" (shock-and-awe).
  **Confirmed achievable** — studied the Manas repo (`C:\Users\mkarupat\Desktop\
  Manas`): pure three.js v0.178, fully procedural (deterministic starfield via a
  point-shader, soft nebula gradient-blobs on canvas, procedural planet textures,
  UnrealBloom). Same engine family as our R3F. So the promise is grounded, not
  hopeful. The engine will be STYLISED (like Manas), not photoreal — that ceiling
  is real and Melvin's own reference is stylised, so it matches.
- **The mask stays** (its survival was conditional on a real deep-space env; that
  condition is now met). Mask + engine could ALSO anchor About/Vision later.
- **Workflow split (Melvin's plan, adopted):** FOUNDATIONS (page content,
  structure, plain UI, planning) → Melvin + Antigravity/cheaper tools; PIZZAZZ
  (deep-space engine, mask, scrollytelling motion, real liquid glass, shaders) →
  strongest model (Claude) in focused sessions. Foundations first, then pizzazz.
- **New docs created this session for the handoff:** `docs/LESSONS.md` (honest
  retrospective of every mistake + what to do better — Melvin explicitly asked
  for this) and `docs/PAGE-PLAN.md` (all 5 pages' structure + drafted content +
  the foundations-vs-pizzazz fidelity boundary AGY must respect). Both added to
  the `AGENTS.md` read-list.
- Deep-space engine itself = NOT started (deliberately — it's Claude/pizzazz
  work for a fresh-credit session; this session set up the foundations handoff).

**Recommended replan stance (for the assistant): do NOT keep iterating on the
current single-mask-on-black hero.** The honest fork is (a) commit to building
a real animated deep-space WebGL environment (feasible as a STYLISED scene —
procedural starfield + depth + parallax + volumetric-ish clouds + planets +
scroll-driven camera; NOT photoreal, that ceiling is real and known), then the
mask can live in it; or (b) pivot the hero to a video/animation. This is
Melvin's call — present both honestly with the Manas repo as evidence of what's
achievable. Study `Manas` before promising anything.

## 🤝 HANDOFF — continue here with any AI (state as of 2026-07-28 ~11:19 EDT)

**Read `AGENTS.md` then this file. Work is on git branch `hero-build`
(not merged to main, but pushed to origin).** Everything below is the live
picture — the sections further down this file (nebula, old loader rounds,
face-triptych) are HISTORY, already superseded, kept only for the reasoning
trail. Melvin is switching AI tools soon (session-limit reasons) — this block
exists so a new tool can pick up with zero re-explanation.

### How to run + SEE it (important gotchas — read before touching code)
```bash
cd site && npm run dev          # opens on :5176 (or next free port)
npx tsc --noEmit && npx oxlint  # must both be clean before committing
```
- **After editing, open a FRESH browser tab** on the localhost URL. Vite HMR
  gets *poisoned* if a component throws mid-edit → black screen that persists in
  that tab; a brand-new tab loads clean. If black persists everywhere: stop the
  dev server, `rm -rf site/node_modules/.vite`, restart, new tab.
- The model + shaders take longer than you'd think to build (GPU sampling +
  DRACO decode) — **wait ~10–15s before judging a "blank" load.**
- Neural-net loader plays ~5s once per tab session before the hero.
- **Browser-window-collapses-tiny is a known environment quirk** (not a code
  bug) — if screenshots come back ~150–400px tall, try `resize_window` a couple
  times (it's flaky, sometimes takes 2-3 tries) or just trust `tsc`/console
  + ask Melvin to eyeball full-size.

### What's built and WORKING right now on Home (`/`)
Full pipeline: `App.tsx` mounts `<Nav/>` + `<Loader/>`; `Home.tsx` is now a
**5-beat scroll track** (see "SCROLLYTELLING SKELETON" below) whose beat 1
renders `<MaskField/>` (background, persists across all beats) + centred name/
tagline + `<HeroInfoTabs/>` (right side, glass). `GlassFilterDefs` is **no
longer mounted** — see item 3 below, its approach was superseded.

1. **The GPGPU particle mask** — `site/src/components/scene/MaskField.tsx`.
   Our own clean-room build (MIT libs: GPUComputationRenderer, MeshSurfaceSampler,
   three-mesh-bvh; NOT the Codrops repo's code — see `docs/particle-mask-
   technique.md` for the full study). Cyborg "Soulless" model, CC BY 4.0.
   - **Fixed on the LEFT** of the screen (`OFFSET = (-0.62,0,0)`), de-crowned to
     just the face (`FRONT_FACING` normal-facing filter + `yCap` height clip).
   - **Drag anywhere to rotate 360°** (added this session — was missing before).
   - **Glyph layer, Melvin's idea, refined this session:** NOT the whole mask —
     **3 roving hotspot patches** (`N_HOTSPOTS`, hop to a new random face point
     every 2.2s) show particles as glyphs that **cycle binary → Telugu → hex**
     over time (all in the `glyphVertex`/`glyphFragment` shaders). Rest of the
     face is plain dots.
   - Known minor remnant: a small disconnected glyph cluster sometimes appears
     near the ear/side (leftover geometry past the face clip) — cosmetic, not
     urgent, same root cause as the "push density up via pre-filtered mesh"
     TODO below (a proper pre-filtered sub-geometry fixes both at once).
   - Tunable knobs: `SIZE` (384, ~147k particles — raising freezes mount via
     rejection-sampling cost; fix = pre-filter mesh first, then sample without
     rejection, lets you go 512–768+), glyph colour `#b9fff2`, base dots
     `#80fff0`, `uForce` 0.72, Bloom intensity 0.7 (lowered this session — was
     blowing out to a white blob at the chin).
   - DRACO decoder loads from gstatic CDN — **self-host before production**
     (offline/reliability).

2. **The hero copy layer** — `Home.tsx`. Name "Melvin" (RevealText, centred per
   Melvin's explicit layout call), tagline **"CS, and beyond"**, a slim caption
   line (Computer Science · EMU · live clock via `LocalTime`). Outer wrapper is
   `pointer-events-none` so mouse still reaches the WebGL canvas to disturb the
   mask; the tabs re-enable `pointer-events-auto` for themselves.

3. **Liquid-glass info tabs** — `site/src/components/HeroInfoTabs.tsx`.
   Right side of the hero, reusing the "Hero Current" artifact's beat-card
   layout (eyebrow/heading/body). Four pill tabs (Now/Building/Wins/Beyond),
   auto-advance every 6s (restarts on manual click), each showing a glass
   content panel. **The glass RENDERING TECHNIQUE has changed since it was
   first built — read this in full before touching glass code:**

   **Attempt 1 (superseded, kept as dead code, do not resurrect):**
   an SVG `feDisplacementMap` CSS filter (`GlassFilterDefs.tsx`, id
   `glass-distort`, class `.uses-glass-distort`) chained via `backdrop-filter`,
   animated via a `requestAnimationFrame` loop. Built because a full WebGL port
   of the reference repo seemed too risky under time pressure. Melvin's verdict
   after seeing it: **"the liquid glass is shit."** `GlassFilterDefs.tsx` is
   **still on disk but no longer imported anywhere** (not in `App.tsx`) — dead
   code, same category as the old `SceneCanvas`/`ParticleField` orphans. Its
   `.uses-glass-distort` CSS class in `index.css` is likewise unused in any JSX.

   **Attempt 2 (current, live) — a REAL WebGL port:**
   `site/src/components/scene/LiquidGlassField.tsx` (379 lines), mounted
   inside `MaskField.tsx`'s `<Canvas>` (after `<MaskParticles/>`, before
   `<EffectComposer><Bloom/></EffectComposer>` — so Bloom applies to the
   composited result including the glass). This is a genuine, complete,
   physically-based port of `iyinchao/liquid-glass-studio`'s shader (MIT
   license) — confirmed by direct code read, not a stub:
   - **Full pipeline per frame:** hides the glass quad → renders the R3F scene
     to an FBO (`sceneFBO`) → two-pass Gaussian blur (vertical then horizontal,
     separate FBOs) → shows the glass quad again → draws a full-screen shader
     that reads both the sharp and blurred captures.
   - **The fragment shader has:** an SDF rounded-rect (`roundedRectSDF`) merged
     across up to 10 shapes with a metaball `smin` blend (matches the
     reference's "shapes merge" behaviour), a real per-pixel surface normal via
     finite differences, **Snell's-law refraction** (`safeAsin`/`thetaI`/
     `thetaT`/`edgeFactor`), **RGB chromatic dispersion**
     (`getTextureDispersion`, tri-channel sampling offset), a **Fresnel edge**
     term, and an **angle-based glare** term (`vec2ToAngle`, `glareConvergence`).
     This is the real physics, not an approximation.
   - **Already parameterized to Melvin's exported spec.** His Liquid Glass
     Studio JSON export (`C:\Users\mkarupat\Downloads\liquid-glass-2026-07-27T
     22-12-22.json`) is hard-coded into the uniforms almost verbatim: e.g.
     `u_tint` alpha is `0.0` (tint intentionally OFF — don't "fix" this),
     `u_shadowExpand 21.08`, `u_glareAngle -45°`. Cross-check the uniform block
     (top of the file) against the JSON before changing any value — most of
     the work of matching his spec is already done.
   - **Shapes come from real DOM elements, not hardcoded positions:** each
     frame it queries `document.querySelectorAll('.sync-glass-rect')` (applied
     to both `.glass-tab` and `.glass-panel` in `HeroInfoTabs.tsx`), reads each
     element's live `getBoundingClientRect()` + computed `border-radius`, and
     feeds up to 10 of them into the shader's `u_rects`/`u_radii` arrays. This
     means the glass shapes automatically track wherever the DOM tabs/panel
     actually are on screen — including through the new scrollytelling beats,
     though that hasn't been tested since beats were added.
   - **⚠️ THE ROOT CAUSE OF "IT STILL LOOKS BAD" (found 2026-07-28, read the
     "KEY DIAGNOSIS" section right below this list) — it is very likely NOT a
     shader bug.** The shader refracts/blurs whatever the R3F scene actually
     contains, which right now is: pure black + the particle mask. Real
     refraction over a black void necessarily renders as a dark, low-contrast
     rectangle — that is correct optics, not broken code. **Do not "fix" the
     shader further before the deep-space background exists** — verify the
     diagnosis by temporarily testing the glass over something visually busy
     (e.g. the DOM's own colourful content, or a test texture) before assuming
     more shader tuning is needed.
   - **Not yet re-verified working after the scrollytelling skeleton landed**
     (both were built same session, glass wasn't re-screenshotted after). Given
     it reads live DOM rects every frame it SHOULD keep working across beats,
     but confirm before trusting that.
   - Content is REAL, sourced from `C:\Users\mkarupat\Desktop\Otto_sys\
     NOTES.md` (Melvin's separate automation-project context file — read it for
     full bio detail). **Load-bearing rule from that file, followed here:**
     Melvin is *actively building* in CS/AI-ML only; astrophysics/neurotech/
     aerospace/robotics/quantum/filmmaking are **stated interests**, never
     implied as active work. The "Beyond" tab keeps that line honest ("fields
     he reads into, not fields he's building in. Yet."). Tab facts: **Now** =
     AI/ML @ EMU, GDG Treasurer, CS50P. **Building** = Osiris (touchless CV
     device control) + Manas (astrophysics sim engine, in-progress). **Wins** =
     Lingo (SpartaHack 11) + EventsOS (GrizHacks, Oakland University).
     **Beyond** = the interest list, explicitly framed as curiosity. If
     Melvin's real facts change, this is the file to update — hand-authored
     content, not fetched.
   - The DOM-side `.glass-panel`/`.glass-tab` CSS (shape, hover states,
     `.reveal-fade` text transitions) in `index.css` is still live and used —
     only the *distortion rendering* moved from CSS/SVG to WebGL, not the
     panel layout/shape/interaction styling.

### ✅ NATIVE FOUNDATIONS BUILT (About, Work, Vision, Contact) — 2026-07-28

Built out the 4 inner pages natively using React + Tailwind, replacing the placeholder `Chapter.tsx`. This is the structural content pass — WebGL interactions / scrollytelling for these pages are reserved for later.

1. **`/about`**: Vertical milestone timeline (Kuwait → India → Michigan).
2. **`/work`**: Case study cards (Osiris, Manas), Hackathon wins (Lingo, EventsOS), and Leadership roles. Includes a placeholder for the "3D skills constellation".
3. **`/vision`**: Manifesto text for AI Engineering role + Interests section making clear distinction between active building and curiosity. Placeholder left for future Navier-Stokes sim.
4. **`/contact`**: Link layout (Email, LinkedIn, GitHub, Resume) looping back to home.

### ✅ SCROLLYTELLING SKELETON — BUILT 2026-07-28 (~01:30 EDT)

The hero now actually scrolls. Structure only — beats 2-5 are labelled
placeholders by design; their concepts/styling are still Melvin's to decide.

**Architecture (the important part — read before touching scroll):**
- `site/src/hooks/heroScroll.ts` — **the ONE contract.** A tall scroll track
  publishes `{progress 0→1, beat 0-4, beatProgress 0→1}` into a plain mutable
  object. Everything else READS it; nothing writes back. Deliberately NOT React
  state (scroll fires ~60fps; state would re-render the hero every frame).
  `useHeroBeat()` is the React-facing hook and only re-renders on beat CHANGE.
  **This is why scroll work cannot break the mask** — the mask's GPGPU internals
  were never touched.
- `site/src/pages/Home.tsx` — the scroll track: a `500vh` section wrapping a
  `sticky top-0 h-screen` viewport. `MaskField` mounts ONCE inside the sticky
  container so it never remounts/reloads while scrolling. Uses CSS `sticky`
  rather than GSAP pinning (one line, can't desync, plays well with Lenis).
  GSAP ScrollTrigger stays available for per-beat scrubbed animation later.
- `site/src/components/HeroBeats.tsx` — beat content + the left beat rail
  (dots + a fill line driven straight from `heroScroll.progress` via rAF) +
  a bottom-right `01 / 05` counter. Beat 1 = the real hero (name, tagline,
  glass tabs). Beats 2-5 = explicit placeholders.
- Only change to `MaskField.tsx`: wrapper `fixed inset-0` → `absolute inset-0`
  so it's scoped to the sticky hero instead of escaping it.

**Verified in browser:** all 5 beats advance, rail + counter track correctly,
content cross-fades, **the mask persists across every beat without reloading**,
tsc + oxlint clean, no console errors.

**Also applied:** tagline copy fix "CS, and beyond" → **"Computer Science and
Beyond"** (was 📋 item 2 below).

### 🔬 KEY DIAGNOSIS — why the liquid glass STILL looks disappointing (2026-07-28)

The WebGL port (item 3 above, `LiquidGlassField.tsx`) is a genuine, complete,
physically-based shader — confirmed by direct code read, not a guess. Melvin
still called the result disappointing after it was built. **Read this before
touching the shader again — the likely explanation is optics, not a bug:**

**There is nothing behind the glass to refract.** The glass panel sits
bottom-right over pure black; the mask is on the left. Refraction, dispersion,
and Fresnel are all *distortions of what's behind the glass* — over a black
void they necessarily render as a dark, low-contrast rectangle, no matter how
correct the shader is. Compare Melvin's own reference screenshot: that glass
sits over a vivid photo of colourful buildings, which is exactly why it reads
as glass there.

**Consequence: the deep-space background (📋 item 7 below) is a PREREQUISITE
for the glass to look good, not a later polish item.** Build the background
FIRST, then evaluate/tune the glass against it. Continuing to tune the shader
before the background exists risks another round of "still doesn't look right"
for a reason no shader change can fix.

**Before spending more time on the shader itself:** sanity-check this
diagnosis by temporarily pointing the glass at something visually busy (a test
texture, or the DOM's own colour) — if it suddenly looks right, the diagnosis
is confirmed and the fix is 100% "add the background", zero shader work needed.

### ⚠️ NEW ISSUE FOUND — mask takes ~20 seconds to appear

On a cold load the hero is blank for roughly 20s before the mask renders
(DRACO decode + surface sampling + GPGPU setup on the main thread). A recruiter
will not wait that long. Not fixed. Likely fixes: pre-filter the mask mesh
offline so sampling is cheap, lower `SIZE` for first paint then upgrade,
self-host the DRACO decoder, and/or show the loader until the mask is ready.

### 📋 NEXT CHANGES — Melvin's spec, given 2026-07-27 ~17:06 EDT
### (item 2 done; item 3-8 still OPEN)

Full itemized feedback from Melvin's last message this session. **None of this
is implemented yet** — capturing it precisely here so nothing is lost across
the tool switch. Treat this as the priority queue, ahead of the "Immediate NEXT
steps" list below it (which was written before this feedback landed).

1. **STILL OPEN — the liquid glass isn't good enough, even after a real fix
   attempt.** Melvin's words, first round: "the liquid glass is shit" (about
   the CSS/SVG version). **Action taken:** a genuine, complete WebGL2 port of
   `iyinchao/liquid-glass-studio`'s shader into React Three Fiber
   (`LiquidGlassField.tsx`) — SDF rounded-rects, Snell's-law refraction, RGB
   dispersion, real Fresnel, angular glare, over a 2-pass Gaussian-blurred
   scene capture; DOM text stays on top, WebGL shapes track the DOM elements'
   real bounding boxes every frame. **Melvin's next-session feedback was still
   "really disappointing."** Per the KEY DIAGNOSIS section above, the most
   likely cause is NOT the shader — it's that the shader has nothing but black
   to refract. **Do not assume the shader itself needs more work until the
   deep-space background (item 7) exists and has been tried against it.**

2. **Tagline copy:** "CS, and beyond" → **"Computer Science and Beyond"**
   (spelled out, not the CS abbreviation). File: `Home.tsx`.

3. **The clock becomes a persistent sticky sidebar, not inline text.** Move off
   the centered caption line entirely. New spec: pinned to the **right edge of
   the screen**, **spans the full height of the viewport**, and stays fixed
   there **regardless of scroll position** — i.e. it survives across all future
   scrollytelling sections once those exist, not just the hero. This is a new
   dedicated component (a tall vertical strip), not a repositioned `<LocalTime>`
   — `LocalTime`'s clock logic can be reused, but the layout is new.

4. **Name lockup redesigned, moved to top-right.** Currently the hero shows
   centered "Melvin" only. New spec:
   - Position: **top-right** of the hero (not center — center is freed up).
   - Big line: **"Melvin Chirag"** — with **"Chirag" in a different (accent)
     colour** than "Melvin".
   - Smaller line below: **"Karupati"**.
   - (Note: this is the HERO's name display, separate from `Nav.tsx`'s existing
     small top-left "Melvin" logo — that logo can stay as-is unless Melvin says
     otherwise; confirm if unsure.)

5. **Glyph patches too big — shrink from ~1/3 of the mask to ~1/8.** Reduce
   `GLYPH_COUNT` and/or `hotRadius` and/or `N_HOTSPOTS` in `MaskField.tsx` so
   the total glyph-covered area is much sparser. This is a tuning pass, not a
   rebuild — the mechanism (roving hotspots, binary→Telugu→hex cycle) is right,
   just the current visual coverage is judged too dense.

6. **A control panel — Phase 2, but now with a concrete position and scope.**
   Position: **center-left of the screen**. Functions:
   - Toggle **OFF** the camera-mirror option (the opt-in webcam-tracking feature
     from earlier this session's plan — was never built yet, still Phase 2, but
     now has a concrete toggle location).
   - Change the mask's **visual parameters** (the "curated tinker panel" idea —
     color, density, etc., NOT the raw dev/Leva panel).
   - **New consideration:** Melvin may introduce **a second face/mask
     variant** — the control panel's scope should account for possibly
     switching between multiple masks, not just tuning one. Don't over-build
     this now; just don't paint the panel into a single-mask-only corner.

7. **🟡 PARTIALLY DONE (2026-07-28) — see "DEEP-SPACE BACKGROUND" above.**
   Real nebula photo + layered motion (ambient drift + scroll-linked parallax)
   is live and verified. Still missing: meteor showers, galaxies, the
   satellite. Original spec below, kept for the remaining scope —
   **Background becomes deep space — nebulae, meteor showers, galaxies, a
   satellite — all faded, atmospheric, behind the mask.** Melvin's framing:
   *"the mask is in space — actual space."* Currently the background is flat
   `#050609`.
   - **⚠️ Flag, not a block — read before building:** this consciously reopens
     the earlier hard decision to drop the nebula background (parked
     2026-07-27 in `parked/hero-nebula/`, rejected then because it read as
     *"made for someone in Astronomy"* rather than a CS student). **The
     reasoning is different this time and should hold, but confirm with Melvin
     if it feels off when built:** the mask (with its binary/Telugu/hex CS
     signal) is now the strong identity anchor; a *faded, atmospheric* space
     backdrop behind it is scenery, not the subject — closer to "he happens to
     be in space" than "he is a space person." That distinction is the whole
     ballgame — keep it VERY faded/dim, never competing with the mask for
     attention.
   - **Reuse opportunity:** `parked/hero-nebula/` already has 5 real NASA/ESA/
     ESO nebula photographs, already downsampled, with licenses sorted out
     (2 public domain, 3 CC BY 4.0 — attribution required, see that folder's
     README). These could be the nebula layer directly, heavily dimmed/blurred,
     instead of sourcing new imagery.
   - Meteor showers ≈ the "shooting stars" idea from Melvin's own earlier
     layered-mask brainstorm this session (back layer = stars/shooting stars,
     not the old wave/current effect) — this is consistent with, not new
     versus, that plan.
   - New element not previously discussed: **a satellite** (faded, presumably
     small/distant, reinforcing "space" without being a focal object).

8. **A real plan is still needed for About / Work / Vision / Contact /
   Résumé.** Melvin's own words: *"I need to work out an actual plan."* This
   is explicitly open — none of these pages have a concept yet beyond
   `docs/concepts.md`'s reservation of the ink-fluid sim (candidate for
   Vision). Don't invent concepts for these unprompted; this needs a
   references-first pass (same method as the hero) when Melvin is ready for it.

### ~~Immediate NEXT steps~~ — RETIRED, folded into "📋 NEXT CHANGES" above
This block used to duplicate the priority queue and had gone stale (it still
said scrollytelling wasn't built after it was). Everything still open now
lives in the single "📋 NEXT CHANGES" list above — check there, not here.

### Credits owed (must appear on the site + README before shipping)
- Cyborg "Soulless" 3D model — **Ali Rahimi (@Free-Radical-666), CC BY 4.0**.
- Particle-mask technique learned from Codrops "Dreamy Particles" by Dominik
  Fojcik (our code is a clean-room reimplementation using MIT libs — see
  `docs/particle-mask-technique.md`).
- Liquid-glass technique referenced from `iyinchao/liquid-glass-studio` (MIT) —
  our implementation is CSS/SVG, not their code, but the physical concept
  (refraction/dispersion/fresnel/glare) is credited inspiration.

### Constraints reminder
Dark only; comment non-obvious code (Melvin reads it); update this file + the
README master key when things change; confirm before deploy/delete; don't ship
unlicensed code. Repo: private github.com/melvinchirag/Portfolio, branch
`hero-build` pushed to origin.

### ⏹️ FULLY SUPERSEDED — kept for history only, do not treat as live
The two sub-sections immediately below ("Hero direction — look first" and
"Open questions") predate the reference study, "The Blend" direction lock, the
built mask, scrollytelling skeleton, and the glass work — every question in
them has since been answered and every blocker resolved. They're left as-is
below only so the reasoning trail isn't lost. **Do not act on anything in them.**

### 🎨 ~~Hero direction — "look first", references studied~~ (RESOLVED)

- Melvin's steer: **get the LOOK right before worrying about font/content.**
- A field-agnostic hero **prototype ("The Current")** was built as a standalone
  artifact (scrollytelling + kinetic type + a curl-noise "light current"):
  https://claude.ai/code/artifact/dfabfa71-13fe-48d6-a619-825987bf081f · source
  `scratchpad/hero-current.html`. Melvin: *"it's good but it can use massive
  improvements."* Directionally OK, not the target yet.
- ~~BLOCKED on Melvin's reference sites.~~ **Resolved** — he supplied them, they
  were studied (see "DIRECTION LOCKED" above), and the resulting direction
  ("The Blend") is what everything since has been built toward.

### ❓ ~~Open questions to resolve with Melvin~~ (BOTH ANSWERED)

1. **"Under construction" launch version?** ~~Melvin leans NO~~ — **settled: no
   holding page**, build and ship the real thing directly.
2. ~~The direction itself is still unchosen.~~ **Resolved — "The Blend" locked**
   (see "DIRECTION LOCKED" section above), and the hero mask + scrollytelling
   skeleton + glass tabs are the direct result of that decision.

---

## Superseded 2026-07-27 — the nebula hero (kept for history)

## Current state — 2026-07-26. Loader shipped + fixed. Hero §1 rebuilt on real NASA/ESA imagery.

**Read this whole section before touching Home or the loader — it supersedes
everything below it in this file that talks about the particle field.**

Other four pages (About/Work/Vision/Contact) are still placeholders.

### ✅ Loader bug fixed (2026-07-26)

Melvin reported the loader was invisible (blank screen for the full sequence,
then straight to hero). Root cause: `site/src/components/Loader.tsx`'s cleanup
called `gl.getExtension('WEBGL_lose_context')?.loseContext()`. **React
StrictMode runs every effect twice in dev** (mount → cleanup → mount) —
`loseContext()` is *permanent* for that canvas, so the second mount got a dead
context back and every draw silently no-op'd. Fixed by removing that call
(context is released anyway when the canvas unmounts); left a comment
explaining why so it isn't re-added. **Verify this still displays correctly
next session** — it was fixed but not re-watched by Melvin afterward.

### 🎨 Hero §1 background — REBUILT on real photographs, not procedural noise (2026-07-26)

**What happened:** the procedural nebula shader (ridged-multifractal noise,
described further down this file) was shown to Melvin and rejected again —
*"it doesn't look like a picture from a NASA satellite… from a human
perspective, that just looks like a poorly done nebula."* Also flagged: the
sun cursor was *"too big… looks like Cartoon Network… too much flaring
plasma."*

**Diagnosis — same lesson as the face triptych, hit a third time.**
Procedural code cannot produce a photograph. Real nebula images are turbulent
physics evolved over millions of years, captured at extreme dynamic range,
processed by scientists for hours — no noise function reproduces that. Melvin
independently proposed the fix himself: *"we should directly reference
satellite images of NASA."* That is now the architecture.

**What's built now:**
- **`site/src/components/scene/NebulaField.tsx`** — full-screen WebGL shader
  that displays a REAL JWST/Hubble/ESO photograph as the background (cover-fit,
  slow drift, pointer parallax), and layers on interaction a still image can't
  provide: the sun-cursor **pushes** the gas radially, **swirls** it at the
  cavity wall, **clears**/dims it near the cursor, and **lights** the
  surrounding gas with warm scattered light (physically motivated — hot young
  stars really do blow cavities into their birth nebulae via radiation
  pressure and stellar wind).
- **Five real images ship in `site/public/nebula/`** (~800KB–1.2MB each,
  downsampled from originals up to 123 MP via a one-off script,
  `scratchpad/prep-neb.js`, which needed jpeg-js's decode limits raised —
  `maxResolutionInMP`/`maxMemoryUsageInMB` — to handle the JWST originals):
  - `carina.jpg` — Cosmic Cliffs (NASA/ESA/CSA/STScI, JWST) — public domain
  - `orion.jpg` — Orion Nebula (ESO/VISTA) — **CC BY 4.0, attribution required**
  - `tarantula.jpg` — Tarantula Nebula (NASA/ESA/CSA/STScI, JWST) — public domain
  - `eagle.jpg` — Pillars of Creation (NASA/ESA/Hubble) — **CC BY 4.0**
  - `lagoon.jpg` — Lagoon Nebula (NASA/ESA/Hubble) — **CC BY 4.0**
  - **A small on-screen credit line (bottom-right) is required by the CC BY
    images and is rendered by `NebulaField`. Do not remove it.**
- **Rotation:** one nebula per page load, advancing through all five via
  `localStorage` (`melvin:nebula-index`), so reload → next nebula. This is
  Melvin's stated long-term vision (*"every time somebody opens the website...
  we should have five different nebulas"*) already fully implemented, not a
  stub.
- **`site/src/components/SunCursor.tsx`** — completely rebuilt, smaller and
  restrained per Melvin's notes: real limb darkening (brighter centre, cooler
  edge — the single detail that sells "star" over "circle"), three
  exponential glow layers at different falloff rates instead of one, a
  **static** (not animated) faint diffraction cross, no more animated flares.
  Grows and brightens on hover of `a, button, [role=button], [data-glow]`.

**Architecture change:** the global `<SceneCanvas>` was removed from `App.tsx`
entirely. Per Melvin's *"each page can have a concept"* direction, the nebula
is mounted **inside `Home.tsx` only** — other pages currently render on plain
black until they get their own concepts.

**⚠️ DEAD CODE — not yet deleted, do not resurrect by accident:**
`site/src/components/SceneCanvas.tsx`, `site/src/components/scene/ParticleField.tsx`,
`site/src/components/scene/particles.glsl.ts`, and `site/src/components/scene/noise.ts`
are still on disk but **no longer imported anywhere**. They were the old
global procedural field, superseded by `NebulaField.tsx`. `Cursor.tsx` (the
old lerped-dot cursor, pre-sun) has already been deleted. Clean up the four
remaining orphans next session unless Melvin wants the procedural field kept
as a reference/fallback.

**Also fixed:** `NEBULAS` array in `NebulaField.tsx` was made non-exported
(oxlint fast-refresh warning) — no other file needs it.

**Verified this pass:** `npx tsc --noEmit` clean, `oxlint` clean, dev server
serves clean, all five `/nebula/*.jpg` return 200. **NOT yet re-confirmed
visually by Melvin after the rebuild** — he watched an early version
("impressed, but a caveat") right as this file was being updated; the caveat
itself was not yet stated when this section was written. Get that caveat
first thing next session.

### 🏗️ Still the standing architecture (unchanged, keep building toward this)

- **The hero page is the ONLY page with scrollytelling.** Hard rule.
- Hero is **five scroll sections**, each its own theme/transition — not one
  continuous effect.
- **The nebula belongs to Section 1 only**; sections 2–5 undesigned. Melvin
  wants to try **anime.js** (not installed) and add elements himself before
  the full 5-section scroll is built. **Do not build sections 2–5 until he
  says so.**
- **Comment every important aspect of the code** — Melvin reads it and edits
  it himself. Both new files above are heavily commented for this reason.
  Keep `docs/CODEBASE.md` + its artifact current with these changes (not yet
  done as of this update — do next).

---

## Superseded below — kept for history only

Everything from here to the next `---` describes the OLD procedural-noise
nebula attempt (ridged multifractal, domain warping, ionisation colour) and
the old global `SceneCanvas`/`ParticleField` system. **It has been replaced by
the real-imagery system described above.** Left in place so the reasoning
trail isn't lost, not because it's current.

**The face triptych is DROPPED (2026-07-25).** History for context: the
particle-assembled face failed (yellow blob); we pivoted to an *image* triptych
(neural / film / contour treatments of his real photo). Melvin looked at the
wired-in version and rejected it — too small, floating in a busy field, reads
unfinished. He officially dropped the face idea for now ("will look into it
later"). `PortraitTriptych.tsx` and `site/public/portrait/*` were deleted. The
`scratchpad/portrait-bake/` tools (`triptych.js`, `bake.js`) still exist for if
it returns. **Do not rebuild the face without Melvin re-opening it.**

**The lasting lesson (now in `docs/CODEBASE.md` §7c):** representational art (a
real face) needs real tools — photo / 3D / generative-AI image. Abstract
generative motion (particles, growing networks, fields) is code's home turf.
Getting this line wrong cost several rounds.

**New hero direction — Melvin's vision (2026-07-25):**
- A **loading sequence** first: black screen → a neuron appears → it grows and
  connects, a neural network building itself → dissolves into the hero. Built in
  **code, not video** (Melvin considered Google Flow/Veo; we established code is
  right here — precise timing, seamless dissolve into the LIVE hero, KB not MB,
  full control). Reasoning written up in `docs/CODEBASE.md` §7c.
- Keep **scrollytelling**. The hero itself (what the loader dissolves into) is
  still just the clean name-on-field placeholder — to be designed next.

### ⚠️ Loader: FOUR rejected renditions, then a process fix (2026-07-25)

Melvin liked v1's *behaviour* (B&W, ~5s, accelerating, random origin — all
keepers) but rejected v2–v4 on **look**. Every rendition read as a microscope /
CT image:

| # | What was built | Why it failed |
|---|---|---|
| 2 | Accurate dendrite growth, thin white ink | "Looks like a neuron culture / scanner" |
| 3 | + bloom, sparks, signals, birth flashes | Same, plus washed out |
| 4 | + 3-layer depth-of-field, camera, haze, grain | **Blurry and cluttered** — the DOF blur made it muddy |
| 5 | Lichtenberg/electric: sharp, angular, sparse, 3D | Over-corrected — thin, spindly, unbalanced. "Looks terrible" |

**THE REAL DIAGNOSIS (this is the important part).** It was never a rendering
problem. **There was no agreed visual target.** Melvin had an image in his head;
I had no reference, so each round I guessed, built ~250 lines against the guess,
and got rejected — oscillating between "too dense/soft" and "too sparse/sharp".
Note the irony: the project's own **"reference before build"** rule was followed
for the *site* (8 reference sites) and skipped entirely for the *loader*.

**THE PROCESS FIX — use this for any future visual work.** Stop building one
guess at a time. Build a **concept explorer**: one artifact with 5–6 genuinely
different directions animating side by side, let Melvin point at one in 30
seconds, *then* go deep on the winner. Converts guess→build→reject into
pick→refine. Explorer artifact:
https://claude.ai/code/artifact/5752aa81-6bec-4447-9ba2-2afe24df14cd
**Corollary: probe new visuals as a standalone artifact FIRST; only wire into
the site once approved.** Wiring an unapproved concept in wastes a full cycle.

**Result:** Melvin picked #1 (ink/fluid) — but **not for the loader**. See below.

### 🎨 NEW ARCHITECTURAL DECISION — one page, one concept (2026-07-25)

Melvin, on seeing the ink sim: *"we shouldn't use it as a loading page. I have
bigger plans for this kind of thing… each page can have a concept."* So the
site's variety comes from **each page having its own visual world**, not one
effect repeated everywhere. Approved concepts get **reserved** in
`docs/concepts.md` rather than spent on the first surface that needs something.

Corollary worth remembering: **match the concept's weight to the surface's
dwell time.** A loader is glanced at for 5 seconds; a page is sat with. Don't
burn the best idea on the shortest moment.

**Reserved so far:** the **ink fluid simulation** — a real Navier-Stokes GPU sim
(vorticity confinement, 28-iteration pressure solve), luminous ink in black
water. Melvin: *"very, very pretty… reads as a fluid… a nice Chinese art / comic
style feel. I really love it."* Artifact:
https://claude.ai/code/artifact/0c2546e1-2b6d-4137-9000-88c39653e3c2 · source
`scratchpad/ink-fluid.html`. **Page assignment still open** — Vision (manifesto)
is the strongest candidate.

### 🏗️ HERO ARCHITECTURE — Melvin's direction, 2026-07-25 (build toward this)

- **The hero page is the ONLY page with scrollytelling.** About / Work / Vision
  / Contact must NOT have it. This is a hard rule.
- The hero is **five scroll sections**, each with its **own theme and its own
  transition** between them. It is explicitly *not* one continuous effect.
- **The particle/nebula field belongs to SECTION 1 ONLY.** On arrival you see
  it; as you scroll it transitions into something else. Do not extend it across
  the whole hero.
- **Section 1 = name + identity line over the nebula.** That is the current
  work; sections 2–5 are undesigned.
- Melvin wants to try **anime.js** for some of this — not installed yet, and he
  wants to add elements himself before we build the full 5-section scroll. Do
  not build sections 2–5 until he says.

**Section 1 brief (current task):**
- The field currently *"looks too much like just random particles"*. It must
  read as a **nebula — specifically Orion, a gaseous cluster**, not points.
- **Mouse-interactive.**
- **Custom cursor = a miniature SUN**, built in WebGL: it should glow and look
  like a sun, and **glow brighter when hovering anything important**.
- **Comment every important aspect of the code** — Melvin reads it and will
  make changes himself. Keep `docs/CODEBASE.md` + its artifact current.

### ✅ LOADER — SOLVED AND SHIPPED (2026-07-25)

Rendition #6 was **approved outright**: *"That's exactly what I wanted. That's
literally what I wanted. Perfect. Lock it, fix it. We're using it."*

It is live in `site/src/components/Loader.tsx` — raw WebGL: neuron cell bodies
igniting in a cascade, growing dendrites, arcing across to connect, rendered as
**volumetric point clouds with multi-pass bloom** in real 3D with a camera
pushing through. Cool blue dendrites, warm gold cell bodies. 5.2s, once per tab
session, skippable, fresh network every visit, reduced-motion and no-WebGL safe,
full GPU cleanup on unmount. Verified: tsc + lint clean, serving clean.
**Do not restyle without Melvin re-opening it.** Full detail in
`docs/concepts.md`.

**THE TRANSFERABLE LESSON — why #6 worked when #2–#5 failed.** All four failures
were 2D canvas **line drawings**, and flat line art reads as a diagram or a scan
no matter how it is graded. CGI reads as CGI because of: **volumetric mass**
(overlapping soft sprites, never wireframe) + **real multi-pass bloom** +
**real 3D with a moving camera** + **atmosphere** (fog, dust) + **filmic finish**
(tone mapping, chromatic aberration, vignette, grain). Reach for that stack
whenever the brief is "make it look like VFX".

**Hero field contrast pass (2026-07-25):** the field kept reading as a flat,
bright orange wall. Reduced particle counts (~120k→62k high), made density
sampling far more selective (exp 2.1→3.0) to carve real black voids, trimmed
the buffer instead of uniform-filling, and lowered bloom (0.55→0.4, threshold
→0.62) + deepened vignette. Goal: deep field with voids and bright cores, not a
uniform sheet. Needs Melvin's eyes.

**Codebase learning doc** now exists: `docs/CODEBASE.md` (source of truth) +
artifact at https://claude.ai/code/artifact/06f5580e-4945-4653-9978-015275579359.
Keep both current when code changes — **NOT yet updated for the 2026-07-26
nebula rebuild above; do that next.** Per-line comments were tried and
reversed — see `site/CLAUDE.md` "Comments and documentation".

**File tree below is STALE** (pre-dates the 2026-07-26 rebuild — no
`NebulaField.tsx`/`SunCursor.tsx`/`public/nebula/`, and still lists the
now-orphaned `ParticleField.tsx`/`particles.glsl.ts`/`noise.ts` as if they were
live). Kept for history only.

```
Desktop\Portfolio\
├── PORTFOLIO_VISION.md          spine: vision, phases, resource playbook
├── CONTEXT.md                   this file
├── .claude\launch.json          dev server, runs `npm --prefix site run dev`
├── docs\
│   ├── references.md            8 reference sites, each with a named job
│   └── pages\home.md            the Home spec — 5 beats, current truth
└── site\
    ├── CLAUDE.md                art direction + hard rules
    ├── .claude\launch.json      older config, only works if cwd is site\
    └── src\
        ├── App.tsx              routes /about /work /vision /contact
        ├── index.css            tokens, .liquid-glass, accent CTA, reveals, cursor
        ├── components\
        │   ├── Nav.tsx          top bar, accent Résumé button, hide/show on scroll
        │   ├── SceneCanvas.tsx  canvas host, post-processing, camera parallax,
        │   │                    no-WebGL fallback
        │   ├── Loader.tsx       counts in, skippable, first visit only
        │   ├── Cursor.tsx       lerped glow dot, desktop only
        │   ├── RevealText.tsx   per-character reveal, accessible
        │   └── scene\
        │       ├── ParticleField.tsx   fBm-sampled filamentary distribution
        │       ├── particles.glsl.ts   vertex/fragment shaders + simplex noise
        │       └── noise.ts            CPU value-noise fBm for the distribution
        ├── hooks\
        │   ├── useLenis.ts             tuned — don't change casually
        │   ├── useQualityTier.ts       particle count + DPR by device
        │   └── usePrefersReducedMotion.ts
        └── pages\
            ├── Home.tsx        hero: centre stack + corner metadata + live clock
            └── Chapter.tsx     shared placeholder for the other 4 routes
```

**Architecture note that matters:** particles carry two positions — `position`
(chaos) and `aTarget` — and resolve via a single `uResolve` uniform. Beat 2's
portrait fills `aTarget` from Melvin's photo and animates that uniform. **No
GPGPU, and no rewrite required.** `aTarget` currently holds a placeholder
sphere so the mechanism is wired and testable.

### Verification status

**Confirmed (2026-07-24):**
- `npx tsc --noEmit` passes; `oxlint` clean.
- Dev server starts clean from the repo root via the new `.claude/launch.json`.
- Page loads with **zero console errors or warnings**.
- DOM correct: nav renders Melvin/About/Work/Vision/Contact/Résumé; hero name
  renders as 6 animated characters plus an `sr-only` full string; corner
  metadata and the live clock render; routes resolve.
- WebGL context is created and alive at full viewport size.
- Accessibility: the collapsed mobile menu is `inert`, so its links are no
  longer in the tab order (this was a real bug, found and fixed).

**NOT confirmed — needs Melvin to look:**
- **Whether the particle field renders at all**, and whether it reads as deep
  and volumetric rather than as flat dots.
- Whether drift feels organic, and whether pointer parallax reads as depth.
- Whether the name reveal glides without bouncing.
- Whether the nav is legible over the scene without a dark overlay.
- Frame rate.
- Typography, spacing, colour balance — the entire aesthetic judgement.

**Why the agent cannot self-verify — confirmed again 2026-07-24.** The
automated browser pane does not composite. `document.visibilityState` reports
`"visible"` and a WebGL context is created at the correct size, **but
`requestAnimationFrame` never fires** — verified directly: a rAF-based probe
timed out after 30s without a single callback. React Three Fiber's render loop
runs on rAF, so the scene has never drawn a frame in that environment, and
`gl.readPixels` therefore proves nothing.

**This is a limitation of the verification environment, not a defect in the
code.** Do not "fix" canvas sizing or the render loop based on a blank
screenshot from the pane. Verify in a real browser first.

**How to verify properly:**
```bash
cd site; npm run dev
```
Then open the printed localhost URL in a normal browser window.

---

## What's next

**Immediate — Melvin looks at Beat 1 and reacts:**
1. Run the dev server, open Home in a real browser.
2. Judge it against `docs/references.md`, list what's visually wrong.
3. Then the screenshot self-correction loop: compare, list differences, fix,
   repeat. **This is where the look actually gets found** — not in a spec.

**Then Beat 2** — the field resolves into the triptych portrait. Blocked on
Melvin's photo. The `aTarget` mechanism is already wired for it.

**Content still owed by Melvin:**
- [ ] Identity line (the hero currently ships a visible placeholder)
- [ ] "Who I am" — 3–4 sentences, real voice
- [ ] A portrait photo to feed the particle system
- [x] Featured projects: Manas + 2 — name, one-liner, stack, role, links
- [x] 6–10 About milestones (Kuwait → India → Michigan)
- [ ] Skills grouped into constellations
- [x] Vision: the manifesto (bullets are fine)
- [ ] Résumé PDF (nav links `/resume.pdf`, which does not exist yet), email,
      socials, domain name

**Still-open decisions:** accent palette + type pair (ember `#ff6b35` → violet
`#8b5cf6`, Instrument Serif + Inter — **placeholder, not locked**) · the
field's character · which language sits left/centre/right in the triptych ·
domain name · sound in/out.

**Known issues:**
- `npm audit` reports a high-severity advisory in `react-router` (RSC-mode CSRF
  bypass). **Not reachable here** — this is a client-only SPA with no server
  actions. The fix is a breaking downgrade, so it is knowingly deferred.
- `/resume.pdf` is linked from the nav but not yet present — it 404s.

- ✅ 2026-11-05 NAV: Melvin picked option A from the board ("but think of
  something more unique ... surprise me"). Built THE DETECTION DOCK
  (`Nav.tsx`): a capsule of Home / Work / Vision / About where the
  indicator is a computer-vision bounding box (four corner brackets) that
  locks onto the current page; hover/focus re-targets it, a scan line sweeps
  through (`.dock-scan` in index.css) and a tag reads "WORK 0.97" with the
  confidence counting up (fixed per page). Laptop: top-centre, brand alone
  top-left (brand hides on scroll down, dock never does). Phone: thumb bar
  at the bottom, hamburger and mobile menu removed. Reduced motion: box
  jumps, no scan, no count-up. Verified at 767px in Chrome; the md+ top
  position is the same component with md: classes (window could not be
  resized while the laptop was locked).
- 🔴 CONTACT DELIVERY STILL UNVERIFIED (2026-11-05): FormSubmit returned
  Cloudflare 522 on every probe including a re-probe after the nav build.
  The mailto fallback covers visitors. Recommended fix: Web3Forms access key
  from Melvin.
- ✅ Task 3 partial (2026-11-05, bea5e97): ADE marked Winner (Melvin
  confirmed; prize name still to come, no award line yet). Spidey deleted
  from work.ts (never built). Melvin's decisions the same message:
  Web3Forms key is his, at the end; he buys the domain; résumé = update the
  2026-07-29 PDF (missing ADE, the site itself, inflated wording); About
  becomes an ASCII portrait + short paragraph, click to reveal the real
  photo (needs his photo); phone gets its own vertical layout (smaller
  mask, beats run top to bottom); second mask is pulled forward to today;
  camera stays parked. Pick-boards owed per LESSONS #1 before the phone,
  About and second-mask builds.
- ✅ Content (2026-11-05, 844eca3): ADE award line = Main Track (Ideation
  Matrix), Best Use of ElevenLabs, the CTF, "Applied to Y Combinator with
  it" (from his LinkedIn post). HTN title now "vice president and finance
  lead" everywhere (hero, About, Work, meta, facts). Facts gain "Three
  wins, Hack Dearborn 5". Melvin's order: ASCII About → second mask →
  vertical phone → everything else. Résumé: list BOTH emails; old PDF's
  LinkedIn URL (linkedin.com/in/melvin-chirag) is a 404, real one is
  /in/melvin-chirag-karupati-a34452380. LinkedIn headline also lists
  Founder & President SPARC, VP GDG EMU, "3x Hackathon Winner".
- 🟡 About ASCII pick-board sent: https://claude.ai/artifact/Yc1Xt6YfNmrUnCZS3PFTNi
  Photo (Drive 1M53pah7..., 1247x1261 jpg) in scratchpad/photo; styles A
  density / B name / C mask glyphs, reveals 1 scan / 2 dissolve, drafted
  3-paragraph intro. Waiting on his pick.
- ✅ MERCURY MENU, two forms (2026-11-09, later): Melvin: "only use 2
  different styles, for Home and about let's use the same style and then
  for work and vision let's use one style." Now Home + About = ROW, Work +
  Vision = ISLAND, phone = ROW. The STACK form stays in Nav.tsx unused
  (formFor no longer returns it).
- ✅ MERCURY MENU BUILT (2026-11-09). Melvin, on the second board: "Let's
  use all 3 ... when we're in home we use stack A, and then the other 2
  when we're on the other pages." Mapping chosen: Home = ROW (words across
  the top, no container), Work = ISLAND (one drop holding the page name,
  hover opens it; the cards need the width), Vision + About = STACK (top
  right on the lockup's edge), phone = ROW at the bottom on every page.
  Files: `components/mercury.ts` (raw WebGL raymarcher: two ellipsoids +
  smooth-min, optional island body, 40 steps, sand-only shading, AA edge,
  premultiplied; context-loss guarded; dispose must NOT loseContext because
  StrictMode remounts on the same canvas) and `components/Nav.tsx`
  (MercuryMenu replaces DetectionDock; form from route + md media query;
  labels are NavLinks in the display cut; rAF loop measures the labels each
  frame, `b` leads at 0.16, `a` lags at 0.085, island open amount `e` at
  0.14, bloom `grow` at 0.12 after a form change; `.is-under` turns the
  covered word graphite; reduced motion = all lerps 1 and still surface; no
  WebGL = CSS sand pill). `.dock-scan` CSS removed. Verified on 127.0.0.1
  (window could not be resized, laptop locked; phone checked through a
  390px iframe): row/island/stack all draw sand and the drop travels; the
  island collapses to the centred active word (others opacity 0) and opens
  on hover; no console errors on a fresh load. Phone row items padded
  px-3 so four words fit 94vw. tsc clean, build clean.
  KNOWN: when the route changes the drop blooms in place on the new word
  rather than gliding across the screen (the canvas is only the menu's
  box). A full-screen glide would cost 60x the pixels; parked.
- 🟡 MENU FORM second board (2026-11-09): Melvin picked the MERCURY liquid
  (option A of the liquid board) but "I dont like the menu itself ... it
  does not look as good as it is supposed to." Diagnosis given: the capsule
  is a borrowed app component (border, translucent fill, mono uppercase,
  focus-ring indicator) floating above a lockup it shares no rules with.
  Fix in all options: no container, display face (wide Archivo), aligned to
  the name, liquid as the only decoration. Board (live, same shader with
  generalised radii/axis/body uniforms): A Open row (words across the top,
  drop behind the current one), B Mercury island (at rest one drop holding
  the current page name, hover stretches it into a bar revealing the
  others, click closes it around the new word), C Right stack (pages
  stacked top-right on the lockup's edge, drop flows vertically). Verified
  on 127.0.0.1: all three draw and travel; island expands (label opacity
  follows e). Waiting on his pick. The bracket DetectionDock in Nav.tsx is
  to be replaced, not tuned.
- 🟡 LIQUID DOCK pick-board sent (2026-11-09): https://claude.ai/artifact/Fih1v6k3GBihSDFpK7TFUn
  Melvin: "retain the liquid ray marching thing. Can we use it on my menu
  tab?" Answer: yes. The board runs three LIVE raymarched liquid docks
  (raw WebGL, 360x88 canvas, 40 steps, ellipsoid + rounded-box SDFs with
  polynomial smooth-min, sand-only shading: compressed diffuse, Blinn-Phong
  36, fresnel rim; alpha edge from the min distance; premultiplied output).
  A Mercury pill (indicator is a drop that stretches between items), B
  Liquid capsule (whole bar is liquid, bulges toward hover), C Meniscus
  (keeps the brackets, a film + drip clings under the active page). Verified
  on 127.0.0.1: all three draw sand (avg rgb 187,167,126), the drop travels
  on hover. Build plan when picked: a small standalone WebGL canvas inside
  Nav.tsx (not in the R3F scene), labels stay DOM, reduced motion jumps, no
  WebGL = today's bracket dock. Study notes that led here are in Melvin's private
  notes (five Codrops repos read).
- ✅ Task 7 GO PUBLIC (2026-11-05, f12251a): melvinchirag.com bought on
  Namecheap (account mkarupat; domain auto-renew ON, privacy ON, expires
  2027-11-05). Nameservers = Custom DNS ns1/ns2.vercel-dns.com (so DNS
  records live in Vercel now, not Namecheap; Namecheap email forwarding no
  longer applies). Vercel team iand-me, project portfolio: apex primary,
  www → apex 308. SITE_URL, canonical, og/twitter image, robots, sitemap
  switched; GitHub repo homepage = https://melvinchirag.com. Verified:
  https 200 on /, /about, /og.jpg; www 308 → apex; vercel.app still 200.
  🔴 Melvin must click Namecheap's registrant verification email sent to
  mkarupat@emich.edu within 15 days or the domain is suspended (ICANN).

## 2026-11-17 DOMAIN REDIRECT
melvinchirag.vercel.app served a duplicate of melvinchirag.com (www already 308s). Added a host-matched permanent redirect in site/vercel.json (exact host only, so preview URLs still work). Canonical tag already points to melvinchirag.com.

## 2026-11-18 FASTER INTRO
Name assembly was ~5s before the mask even began. Now: dots fly 0.7s + 0.3s stagger (name formed at 1.0s), text crossfade 0.5s (was 2.6s), mask released 1.0s after the name forms (t=2.0s), mask fly-in 1.0s (was 1.2s). Files: NameAssembly.tsx (FLY/STAGGER/HOLD/SOLIDIFY/MASK_AFTER_NAME_SECS), MaskField.tsx INTRO_SECS. Reduced motion unchanged (still, no canvas).

## 2026-11-18 INTRO FASTER AGAIN
Melvin: still a bit slow. Name now starts while the Loader is fading out (heroIntro.leaving), dots 0.5s + 0.2s stagger (formed 0.7s), text crossfade 0.35s, mask released 0.6s after the name, mask fly-in 0.8s. Remaining fixed cost: the 5.2s neuron Loader (first visit per session only).

## 2026-11-19 PLAN written: Phase 1 and 2
docs/PLAN-phase-1-2.md. Findings: contact form is FormSubmit (not Web3Forms) and activation status unknown; resume.pdf is the 2026-07-29 copy with the wrong LinkedIn and no ADE/HTN; phone mask offset is a fixed -0.62 x; no analytics; zero project media (player already supports video). Next: Melvin runs /goal on the plan.

## 2026-11-19 PLAN v2 (docs/PLAN-phase-1-2.md rewritten)
Melvin: footage is last, structure and UI first; phone version needs a real rethink (mask may not belong on phone); analytics wants a private stats.melvinchirag.com; resume facts given (HTN VP and Finance Lead, SPARC Founder and President, GDG VP, ADE won Hack Dearborn x2 + applied to YC, phone stays on PDF). Audit: /contact 404s (contact is only a Home slide + footer), mask cut off at left edge on phone, snake glyph rails cross text on Work/Vision/About, About cards overlap the video, no shared page skeleton.

## 2026-11-19 STAGE 1a: analytics + stats redirect
@vercel/analytics installed (--legacy-peer-deps; plain npm i hits an existing peer conflict, lockfile is in sync, npm ci dry run OK) and mounted in main.tsx. vercel.json: host stats.melvinchirag.com redirects (307) to https://vercel.com/iand-me/portfolio/analytics. Melvin still has to: enable Web Analytics in Vercel, add the stats.melvinchirag.com domain to the project.

## 2026-11-19 STAGE 1b: RESUME rewritten (site/public/resume.pdf)
One page, plain text (ATS safe), built from LinkedIn (read only): SPARC Founder and President Aug 2026-, HTN Vice President and Finance Lead Aug 2026-, GDG VP (Treasurer May-Aug 2026), CATE Lab Apr 2026- (old PDF said Aug 2024; LinkedIn wins), ADE (Hack Dearborn: Main Track Ideation Matrix, Best Use of ElevenLabs, CTF; YC applied), EventOS, Lingo, Osiris (details kept private on purpose, matches the Work page), Manas, OttoSys. Correct LinkedIn, both emails, phone. Source HTML in parked/resume/resume-source.html (print with Chrome headless); old PDF parked. No sponsor names or amounts (rules 13, 42).

## 2026-11-19 PLAN: two Phase 1 additions
Melvin: (1) liquid effect on ALL hero buttons, fluid; (2) Contact as a fifth menu word. Plan now has 1.4 Liquid hero buttons (board A pool / B bridge / C press ripple, then build in tiers: CTAs, rail arrows and frame dots, text links) and 1.5 Contact page + fifth menu word (needs a real /contact route, which 404s today).

## 2026-11-19 STAGE 1c: CONTACT PAGE + FIFTH MENU WORD (plan step 1.5)
New /contact route (ContactPage in pages/Contact.tsx: same ContactView/TestimonialsView + toggle as the Home slide, no scroll hand-off, own title/canonical, footer follows). Menu now Home, Work, Vision, About, Contact. Contact uses the island form (like Work and Vision; Home and About stay open row). Row/island box widened 440 to 560 (min 97vw on phone), phone label 10px tracking 0.04em, desktop unchanged 12px. Footer Contact link now /contact; sitemap has /contact. Home hero Contact button still scrolls to the Home slide. Verified on 127.0.0.1: five words fit at 360 and 390 widths and at 1280; no tsc errors; dev server stopped.

## 2026-11-19 STAGE 1d: LIQUID BUTTON PICK-BOARD sent (plan step 1.4) https://claude.ai/artifact/DV9VCyqQsNHH42S3HdGydb
Three live behaviours on the two hero buttons, same raymarch shader as the menu (pill = capsule extruded with rounded z; springs K190/C16 for hover, K420/C26 for press; drops chase the cursor kb 11/s, ka 5.4/s): A Pool (drop at cursor swells and floods the outline button via smooth-max with a sphere; filled button bulges toward the cursor), B Bridge (leader + lagger drops merge into the button), C Press ripple (calm surface, highlight tilts to cursor, click sends a ring, squash). Verified on 127.0.0.1: all three draw, hover and leave work, no console errors; server stopped. Source copy parked/liquid-buttons-board.html. WAITING ON MELVIN: pick A, B or C. Build plan after pick: tiers (CTAs full pill, rail arrows and frame dots small drop, text links thin liquid underline), canvas created on first hover and released after settle, no WebGL = today's glass-cta hover, reduced motion = instant fill.

## 2026-11-19 STAGE 1e: HERO SLIME BUILT (plan step 1.4), direction changed by Melvin
Melvin saw the per-button fills (pool/bridge/ripple, built then replaced) and said: "I need it to be like ferrofluid, it needs to move like a slime to the button I'm hovering over." Rebuilt as shared SLIME GROUPS (site/src/components/slime.ts, replaces liquid.ts): one body per group of buttons, same two-ellipsoid smooth-min leader/lagger as the menu, plus ferrofluid spikes (hex lattice of cone bumps inflating the surface at the head, strongest while it travels, relax on arrival; a press fires a burst). Groups: cta (rests on See the work, flows to Contact, returns on leave; both buttons become outlines, `.slime-on`/`.is-under` CSS), links (GitHub/LinkedIn/Resume: thin slime underline spawns at cursor and travels between words), dots (rests on the active dot, pulled to the hovered one; dots draw as inset-shadow discs while up), arrow (each rail arrow: drop swells to fill, spikes), line (Read the full story). Markup: items `data-slime`, home `data-slime-home` or aria-current="true". Groups with a home keep one canvas alive; others create on first touch and release after retracting. No WebGL = original CSS (class only added after the shader compiles). Reduced motion = snap, no wobble, no spikes. Verified on 127.0.0.1: slime rests on See the work, travels to Contact with spikes, settles with the label turning graphite; links underline travels GitHub to Resume; dot swells; arrow fills; no console errors; tsc and build clean; dev server stopped. The ring seen around the cursor in screenshots is the site's own custom Cursor, not the slime. The A/B/C board (DV9VCyqQsNHH42S3HdGydb) is superseded.

## 2026-11-19 CONTACT FORM FAILURE FOUND AND FIXED
Melvin: the form "said sent" but opened another Chrome window and not his email. Cause: FormSubmit had never been activated (two "Action Required: Activate FormSubmit" emails from submissions@formsubmit.co sit unread in melvinchirag@gmail.com, 2026-11-19 22:36 UTC). Every send failed, and the old code then opened a mailto: (Gmail handler window) and showed "ready to send", which read like success. Fix: no automatic mailto any more. Failure now shows an inline notice ("That did not send, and what you typed is still here...") with a mailto link the visitor can click themselves; success state only when FormSubmit returns success. Melvin still has to click Activate Form once. Also: Melvin added stats.melvinchirag.com in Vercel (production) and asked about removing melvinchirag.vercel.app (advice: keep, the redirect already forwards it).

## 2026-11-19 FORM: FormSubmit is too fragile, Web3Forms wired (key pending)
Diagnosis: FormSubmit treats each referring page URL as its own form needing activation (Home "melvinchirag.com/" and "/contact" are separate), and every unactivated send emails a fresh link that invalidates older ones. That is why Melvin's Activate click said "invalid". (My one diagnostic curl also created a fresh "/contact" activation email; harmless.) Fix: deliver() in pages/Contact.tsx posts to Web3Forms (api.web3forms.com/submit, JSON, no activation) as soon as WEB3FORMS_KEY in data/site.ts is non-empty; FormSubmit stays as the fallback while it is empty. WAITING ON MELVIN: get a free key at web3forms.com (enter melvinchirag@gmail.com, they email the key) and paste it; then set WEB3FORMS_KEY, build, push, and he sends one test.

## 2026-11-19 WEB3FORMS KEY SET
Melvin created the form (label url https://melvinchirag.com/contact) and gave the access key; WEB3FORMS_KEY set in data/site.ts (public by design). Contact and testimonial forms now post to api.web3forms.com directly. WAITING: Melvin sends one test from the live site and confirms it lands in melvinchirag@gmail.com.

## 2026-11-19 PHASE 1 DONE; PHASE 2 STEP 2.1 SHARED SKELETON built
Phase 1 closed: resume, analytics (+ stats.melvinchirag.com redirect, Web Analytics on), Contact page + fifth menu word, hero slime, and the contact form (FormSubmit abandoned: it treats each page URL as a separate form needing activation and each unactivated send invalidates older links; Web3Forms key set, Melvin confirmed it delivers). The two-agent split Melvin asked for was launched then stopped by him ("wait actually stop"); nothing was left behind.
2.1 SKELETON (site/src): components/PageShell.tsx (eyebrow, title, intro, one vertical rhythm, two widths text 768 / wide 896) now used by Work and Vision; hooks/readingColumn.ts publishes the column half-width; FactSnakes.tsx on any page with a column builds ONLY vertical snakes in the margins either side (>=56px margin, none otherwise), rebuilt on route change via a window event; ContactPage publishes half=512; Work text-white/40 and /50 raised to /60 and /65 for contrast. About and Home unchanged (About is step 2.5, Home keeps full-screen snakes). Verified on 127.0.0.1 at 1267 and 360 wide: headers match, no snake crosses text, no console errors; tsc and build clean; server stopped.

## 2026-11-20 PHONE HERO BUILT (plan 2.2, Melvin's own idea, variant A of the scroll prototype board CLBBSD6PdvUwsrFcuQi8Ap)
Melvin: use the Contact section's small masks as the phone hero; on scroll only three remain and the rest dissipate into glyphs (Star Trek); the three should circle together as he scrolls, then dance and bounce around the page, interactive. Built as components/scene/PhoneSwarm.tsx (new; ContactMaskSwarm and MaskField untouched), hooks/useIsPhone.ts (max-width 767px), and GlobalScene.tsx now mounts PhoneSwarm on Home for phones INSTEAD of the big mask and the Contact swarm (desktop and tablet unchanged, verified).
Design: 12 faces x 1,600 dots (about 19,000 dots total vs about 147,000 for the big mask), no GPGPU (vertex shimmer), one draw call per face. Dots are importance-sampled toward eyes and nose and drawn larger so a 50px face reads as a face. Nine faces dissolve by heroScroll.progress (start 0.004 + rank*0.011, span 0.075; reversible): a dissolving dot becomes a Telugu/binary glyph that keeps changing, rises and fades. Three keepers: home slot, then circle (p 0.07 to 0.15, one revolution over the pan), then Lissajous dance with hop, scale pulse and roll (p 0.36 to 0.46), then park in the right margin at 0.93W and shrink 22 percent as Contact scrolls in; they follow a finger or pointer, a tap kicks them away from the touch, scroll speed speeds the dance up, a focused form field freezes it. Underdamped spring (K62, C9.5). Reduced motion: three still faces parked in the margin, no dissolve animation. Intro gated on heroIntro like the mask.
Verified on 127.0.0.1 in a 390px iframe: faces render, dissolve at 6 percent, three remain at 12 percent, circle at 24 percent, dance at 55 percent, parked beside the form at Contact; no console errors; desktop hero unchanged. NOT verified: real phone performance, battery, touch feel, and the real devicePixelRatio (iframe on a desktop is ratio 1). Open: the old About page snakes etc. untouched.

## 2026-11-20 PHONE FIXES + FERROFLUID EVERYWHERE (Melvin's notes after trying the phone hero)
Melvin loved the dance and the dissolve, then asked for: (1) phone buttons above the name, no overlap with the bottom menu; (2) mini masks identical in quality to the desktop mask; (3) the break must be an EVENT (live glyphs, not half-dissolved if he stops scrolling), faces regenerate on scroll back up while released glyphs keep flying; (4) desktop v2 (big mask breaks from the bottom into 3 masks that circle and dance, far more magical, moving without scroll); (5) no ring around Contact, liquid only on hover; (6) ferrofluid on EVERYTHING (menu, links, Read the full story); (7) the name MELVIN itself as ferrofluid the pointer can part.
DONE here (main): HeroBeats phone layout (links, buttons, name, sentence via flex order; wrapper display:contents below md), page dots moved to bottom-[92px] on phones and hero bottom padding 19vh on phones; index.css: no ring on any slime-on CTA (selector specificity fixed); slime.ts: spikes on all groups (links, line, dots, arrows) tuned per size with a hover spike amount; mercury.ts + Nav.tsx: ferrofluid spikes on the menu drop while it travels; PhoneSwarm.tsx REWRITTEN on the desktop swarm's own pipeline (shared GPGPU sim 84x84, 7,056 dots per face, same crop/features/blink/alpha/roving glyphs) plus an event-driven break (BREAK_AT 0.012 / FORM_AT 0.004 of hero progress, per-face form ramp 1.1s, burst glyph layer on its own clock GLYPH_LIFE 5.5s that keeps flying after the face re-forms), keepers circle for CIRCLE_SECS 4.5 then dance on their own clock (no scroll needed), park at Contact. Verified in a 390px iframe: layout, break plays out with scroll stopped, regeneration with old glyphs still flying, no console errors. Burst was too dense first (stride 3, size 11): now stride 8, size 8.5, alpha 0.7.
IN FLIGHT: two agents in git worktrees: C:\Users\mkarupat\Desktop\Portfolio-trio (branch desktop-trio, port 5174) = desktop mask breaks into three dancing masks; C:\Users\mkarupat\Desktop\Portfolio-name (branch ferro-name, port 5175) = ferrofluid MELVIN. Merge into main when they report. NOT verified: real phone performance, touch feel, real DPR.
## 2026-11-20 DESKTOP HERO: BREAK INTO THREE (branch desktop-trio)
Desktop/tablet (768+): the big mask breaks bottom-up once heroScroll.progress passes 0.012 (re-forms under 0.004; hysteresis) into three mid-size masks (30 percent of viewport height each, same GPGPU sim and shaders as the hero mask, first N particles so density per area matches). The break is an event: hooks/desktopBreak.ts runs a time-driven amount (2.6s break, 1.8s merge). Files: components/scene/DesktopTrio.tsx (new: trio, glyph ribbons, ring/helix, haze, shimmer, pointer look), MaskField.tsx (uBreak peel in the dot and glyph shaders, exports, held pose on desktop, hands shared sim to the trio). Phone path, Contact swarm and reduced motion (big mask only, as before) unchanged. Knobs at the top of DesktopTrio.tsx and desktopBreak.ts. About 78k trio particles plus up to 2.5k glyph sprites (over the 60k target to keep density and size; lower TRIO_VH to trim).

## 2026-11-20 FERROFLUID MELVIN merged (branch ferro-name, 01243b5) + desktop trio merged
site/src/components/ferro.ts (engine, TUNING block) + FerroName.tsx: the hero MELVIN is a glossy sand ferrofluid word drawn by a WebGL canvas over the DOM span (DOM text kept, transparent once the canvas is ready). The pointer or a finger opens round holes with a thick rim and a hex lattice of spike dimples; a trail of holes follows the pointer and they close with a settle. Not a true fluid sim (the first GPU sim went grainy): a deterministic area-preserving radial map per hole, inverted per pixel against a hi-res text mask, so the word is crisp at rest and deformed. Fallbacks: no WebGL2 or float targets = DOM text; reduced motion = same shaded word, static. Pauses off screen. Merge note: HeroBeats name wrapper is `contents md:relative md:block md:w-fit` (phone flex reorder keeps working; the canvas and the span both measure from the same positioned ancestor). Guard added in ferro.setShape for a zero-sized span (console exception seen once in a 390px iframe). Tuning: ferro.ts TUNING (holeRadiusEm, close/open stiffness and damping, spikeHeightEm/PitchEm/ZoneEm, domeEm, simWidth). Verified desktop and a 390px iframe by synthetic pointer events; real-GPU feel NOT verified. Both agents' worktrees were removed after the merge.

## 2026-11-20 PHONE ROUND 3 (Melvin: masks too dim, buttons below the links, glyphs vanish, cluttered)
Done on main: (1) hero order on phones is now buttons, THEN the GitHub/LinkedIn/Resume row (right-aligned above the name as before), then the name; (2) masks brighter: particle size 0.65 to 0.95, min alpha 0.05 to 0.17, max 0.8 to 1.0, feature floor 0.34 to 0.8, colour #d9bb7c; (3) ATMOSPHERE: 560 glyph points that leave the nine dissolving faces drift to random places across the screen and then wander and twinkle there for good (own clock, uStart = first break; strength 1 while broken, 0.45 after the faces re-form; none under reduced motion); (4) cleaner phone: no fact snakes on the phone Home (FactSnakes), roving glyph pool 14 to 7 percent, faces moved out from behind the copy (top band, second row, and x 0.09/0.91 edges), more space around the buttons and links. Test browser runs the page at about 1 fps so timings were checked by long waits; the intro stalls look like bugs there (faces mid fly-in appear displaced and small): they are not.
IN FLIGHT (worktrees): Portfolio-trio2 (branch desktop-trio2, agent resumed): desktop break becomes an explosion into dust that sweeps across the page like a wave into the Past frame and forms the three masks, fast, triggered at the first scroll, trio under 60k particles. Portfolio-ferro2 (branch ferro2, agent resumed): real Rosensweig ferrofluid structure (hex array of sharp cones, field falloff, lean toward the magnet, glossy shading) for the MELVIN title, CTAs, links, dots, arrows and the menu.
## 2026-11-20 DESKTOP BREAK ROUND 2: EXPLODE, WAVE, THREE MASKS (branch desktop-trio2)
Melvin: no bottom-up peel; explode into dust, sweep across the page like a wave into the Past frame, form three masks, all fast and ahead of the scroll. Now: hooks/desktopBreak.ts fires on the first wheel/touch/key nudge at the top (installBreakKick) or progress above 0.003 (off below 0.001); BREAK_SECS 1.8 (explode 0 to 0.3, wave 0.16 to 0.74 rightmost first with a sinusoidal ripple, dust fades and the trio condenses 0.6 to 0.96), MERGE_SECS 1.2. MaskField.tsx burstPos() in the dot and glyph shaders (uBreak clock, uBTarget = where the trio forms). DesktopTrio.tsx: TRIO_VH 0.26 (about 58k particles), trio steers to the side the text is not on (SIDE table by hero progress), glyph burst rides the wave.

## 2026-11-20 FERROFLUID ROUND 2 merged (branch ferro2, 0165b1b)
Real Rosensweig structure shared by the menu drop, hero CTAs, link underlines, dots, rail arrows and the MELVIN title: new components/spikes.ts (shared GLSL hex cone-lattice SDF over the 4 nearest cells, uniforms, spring helper, reference notes at the top). Cones with a narrow base (0.32 of pitch), a field threshold so they vanish at the field edge, a smooth-min fillet into the liquid, lean toward the magnet, a weaker second pole at the lagging drop, underdamped growth and critically damped collapse, tight specular (power 160) for razor highlights, an oblique camera tilt so tips rise and read as 3D, tetrahedron normals. Title (ferro.ts + FerroName.tsx): each pointer dent is a magnet, cones rendered as a height field through the oblique camera so the silhouette really spikes, hole 0.26em, wake of decaying dents on fast sweeps. Tuning: ferro.ts TUNING (holeRadiusEm, spikeZoneEm, spikePitchEm, spikeHeightEm, spikeTilt), slime.ts (spS, spH, spR, hov), Nav.tsx (pitch 8px, height 13px, zone 40px), spikes.ts (base 0.32, lean, tilt 0.6, smooth-min 0.2, spikeSpring). Unverified: real-time feel (test browser ~1.3 fps), small cones at dpr 1 or 2 (raise spS and spH if they read as mush), phones, reduced-motion paths for menu and slime after the change. No meniscus climbing modelled.
## 2026-11-20 DESKTOP BREAK ROUND 3: MURMURATION, WHOLE-SCREEN DANCE (branch desktop-trio3)
Melvin: no square before the masks; flow like starlings; masks formed before the Past is centred; dance on all sides; calmer. Now: the trio masks are the same particles as the hero mask (mask i = particles [i*N,(i+1)*N)); the vertex shader flockWorld() in MaskField.tsx flies every particle through an explosion, then one of three braided bezier streams (thin, thick, twisting, one shared flow field) and spirals it into its own home point on its mask, so there is no block and no cross-fade. BREAK_SECS 1.6, MERGE_SECS 1.2. SIDE table removed; DesktopTrio.tsx choreography roams the whole viewport (Lissajous, gather and circle, split to corners, keep-out, bounce, z depth). Snakes are switched off for the whole break (uSnakeN 0). Ring removed, glyph pool 1200 (about half), trails and haze faint.

## 2026-11-20 VISION PLAN written (docs/VISION-PLAN.md)
Melvin rejected the flat-colour palette boards and sent 17 saved reels (analysed read-only by three agents). Vision Lab (artifact BzxWYSp1SpZJUYqzg6gxVf: eyes, garden, descent) and Light Lab (QhhAtk58AH8Rk62c4xUEPJ: grain ribbon, light ring, chromatic edge; rebuilt from the agent log after Lab B overwrote Lab A's file) are mock-ups only. His feedback: use ALL the references, not three; Work stays CLEAN with a moving gradient background; flowers do not go on Work, they become a garden on Contact that grows; he likes the eye (place it). Plan: Intro = opening eye; Work = clean + gradient; About = eye and portrait; Vision = Mariana descent with the lure as a real light; Contact = growing garden tied to the form; global grain and chromatic fringe; colour rule: Graphite and Sand carry UI, the loud colour only on living things.

## 2026-11-21: red and amber look is LIVE (replaces graphite and sand)

- Melvin tuned the look himself in the look lab and asked for it on melvinchirag.com. The live default is now: near-black red ground, one light sheet (deep red body, orange-hot crest) behind every page except About, amber particle masks, pale amber text, title, menu and buttons.
- All values live in `site/src/velvetLab.ts` (`LAB_DEFAULTS` = his pick). `/?lab=1` opens the tuning panel on any page; "Copy settings" gives the values to paste back. `/?velvet=0` shows the old graphite and sand for the tab.
- The light sheet is `site/src/components/scene/RibbonBackdrop.tsx` (name is historical: it was ribbons first, rebuilt after reel 4). Phones get a lighter version of the shader (`lite`).
- The big mask is lit by the sheet and the sheet's particles bend round the face (`maskScreen`, `SHEET` in velvetLab.ts; MaskField.tsx).
- Superseded: the "opening eye" intro in docs/VISION-PLAN.md. The neuron loader stays; the eye is kept only as an About idea.
- Domain: melvinchirag.com was suspended by Namecheap on Nov 20 for unverified contact email; verified Nov 21 and nameservers restored to Vercel.

## 2026-11-22: FIXED menu clicks blanking the site (live Nov 21 to Nov 22)

- Symptom (Melvin: "certain parts and pages of the website didn't work"): any menu click, on desktop or phone, turned the whole site black. Direct page loads worked.
- Cause: the look-lab bloom in GlobalScene.tsx passed a `ref` to `<Bloom>`; the library stringifies its props, the ref became circular after first render, and the next re-render (every route change) threw and unmounted the app.
- Fix (main 65f4ada): `TunedBloom` builds one `BloomEffect` and renders it as a primitive. Same settings, still follows the look lab.
- Verified on melvinchirag.com and locally: Home, Work (row expand, search), Vision, About, Contact through the menu; Home scrolled to the Contact section and back; phone width menu and scroll; no console errors. See docs/LESSONS.md 5 and 6.
- Open, not a bug: on Home the bright crest of the light runs through the Present cards and the Contact form. Offer made to Melvin to dim the light once the page scrolls past the top.

## 2026-11-24: PHONE HERO FIXED (friends reported "the phone version breaks and it's not functional")

Found with a new phone emulation harness (`tools/phone-check/`, headless Chrome as a phone with real finger drags). No crash and no errors; the faults were layout and motion, on the Home hero only:

1. **Frames rested half off the screen.** The pan was linear in scroll, so a frame was centred at exactly one scroll position. A thumb scroll stops anywhere: 8 of 19 test rests had text cut off. Now on phones (`hooks/heroScroll.ts`): `phonePan` holds each frame centred for 30 percent of a step either side and slides only in the gap; `usePhoneFrameSettle` glides the page out of the gap when a scroll stops inside it (not while a finger is down, not in the Contact section). After: 0 of 19, at 390x664, 360x640 and 390x844.
2. **Frames were taller than a real phone screen.** At the 664px an iPhone shows with Safari's bars up, The Present lost its title off the top and its tags under the menu. Now: pinned box is `h-svh` on phones (Home.tsx); phone titles are one line (2.2rem), box padding and the project preview are shorter (HeroBeats.tsx); and the pan loop centres each text frame between the logo and the page dots and scales it down only if it is still too tall (`FIT_TOP`, `FIT_BOTTOM`, `FIT_FLOOR` = 0.72).
3. **Light ran through the text.** On phones the light sheet now falls to 45 percent once the hero scrolls past its first frame (`scrollDim` on RibbonBackdrop).
4. **Safety net for slow phones.** `PhoneQualityGuard` in GlobalScene.tsx lowers the canvas resolution a step (2x, 1.5x, 1x) after two slow readings under 30 fps. Verified it steps down under a 20x CPU slowdown with no errors.

Desktop is unchanged (checked at 1440x900: same linear pan, no scaling). NOT verified: a real iPhone or Android, Safari itself, in-app browsers (Instagram, LinkedIn), real GPU speed. Waiting on Melvin or a friend to confirm on a device, and to say what exactly they saw if anything is still wrong.

## 2026-11-25: PHONE REDESIGN (Melvin's brief, three branches merged as phone-redesign)

Melvin, by voice: the bottom page menu "looks down, not good"; wants a liquid CM in the top right that opens the pages; remove the masks from the phone first screen, keep the glyphs, three masks form in The Past and keep dancing, "dance needs to be better"; buttons under the paragraph, page dots at the bottom; the intro paragraph must stop saying he only builds computer vision and machine learning. Phones only (below 768px) unless noted.

1. **CM menu** (`Nav.tsx` `CmMenu`, `mercury.ts` optional `wobble` and `clip`, marked block at the end of `index.css`). A 46px liquid blob top right with CM. Tap: the blob pours a drop to the current page's word and Home, Work, Vision, About, Contact list under it over a dark shade. Tap a word, CM, outside, or Escape to close. Real button and links, closed links not focusable, reduced-motion and no-WebGL fallbacks. Desktop `MercuryMenu` untouched. Nothing is fixed at the bottom any more.
2. **Hero layout and copy** (`HeroBeats.tsx`). Order on phones: links, MELVIN, sentence, the two buttons, then the page dots at the very bottom. Fit band is now 66px from the top and 52px from the bottom. New sentence, on every screen size: "I build whatever the idea needs: AI agents, vision systems, a space simulator, this site. Some of it has won hackathons. I'm also vice president of Hack The Nest, EMU's first hackathon." Two alternatives were offered to Melvin; he has not picked.
3. **Masks and dance** (`PhoneSwarm.tsx`, rewritten; knobs in one block at the top). First screen: no masks, a sparse field of Telugu letters and binary digits. When the first frame starts to leave, glyphs fly in and condense into three masks in about 1.2 seconds, on time, not scrubbed; scrolling back to the top loosens them again. The Past: all three chase each other round one tall figure-eight, heads turned into the direction of travel. The Present: a triangle round the text that breathes and steps a sixth of a turn. The Future: each rises in turn, swings out round the text, and slips back down. Moves cross-fade, tempo follows scroll speed, a tap bursts a mask into glyphs and it re-forms, masks dim and shrink over text. Contact: half faces peek from the edges. Load fell from 12 masks (about 85,000 dots, 37 draw calls) to 3 (about 21,000 dots, 7 draw calls).

Test scripts added to `tools/phone-check/`: `menu.mjs`, `menu-desktop.mjs`, `dance.mjs` (film strips and trails; `?dancedebug` publishes mask positions and is inert otherwise). Scripts that run at the same time must use different debugging ports (`phone({port})`): two helpers hung for ten minutes sharing 9377.

Frame-rate readings from the harness swing between 30 and 60 for the same stage and even read 30 with the CPU unthrottled and 60 throttled, so they are not evidence either way. NOT verified: a real phone, Safari, in-app browsers, real GPU speed, how the dance feels at full speed (judged from stills and trails), reduced motion on the new masks.

## 2026-11-26: benchmark fixes (branch phone-redesign, PREVIEW only)
Melvin approved: intro about 2s with his name; featured Otto, ADE, Lingo, Manas; availability line
(2027 internships and full-time roles, open to collaborations); a new intro sentence.
Done: intro shortened (ends ~2.6s after navigation, min 1s) with a static first paint in index.html;
veil under the header; About video dimmed; desktop pan settles on frames; facts avoid [data-quiet];
Otto moved to Flagship and rewritten (public-safe facts only); cover art in site/public/work/.
Local measurement: home visible ~3.1-3.4s fast, ~5.6-6.5s throttled phone (targets 3 and 5, not met on slow).
Open: real project screenshots (Manas repo has screenshot.png), photo, split the JS bundle for speed.
Not live until Melvin says so.

2026-11-26, later: Melvin rejected the name-on-intro change ("change it back to old and scrap the new idea"),
so Loader.tsx is the original 5.2s neuron sequence and the first-paint name is gone. Do not shorten or add
a name to the opening without asking. Hero paragraph now follows his outline (fields in his order, no
roles or titles). Arrival time is back to about 9s fast / 13s slow.

## 2026-11-27: text boxes (preview)
Every text body now has a box (`.text-box`). Three materials via <html data-box>: glass (default), frost,
clay; preview hosts get a corner button and ?box=. The liquid glass shader had NEVER drawn: it read `uv`
from drei's ScreenQuad, which has none. Fixed in LiquidGlassField's vertex shader. Rim toned down and
warmed. Untested on a real phone; the glass adds a scene capture and blur passes per frame.
Melvin: changes go to preview links; live only when he says.

2026-11-27, later: first working glass rejected ("does not have the liquid glass feel"). Shader rebuilt:
squircle bezel with Snell refraction, clear middle, colour fringes, one thin highlight, jelly spring on
scroll, breathing outline, pointer/finger droplet that merges. Preview switch now Liquid, Smoke, Veil,
Frost (clay removed). Apple's HIG says not to use Liquid Glass on the content layer; recommended: Smoke
behind text, liquid kept for controls. Awaiting his pick. Frame rate seen only in headless emulation.

2026-11-27, later again: Melvin likes the liquid effect, disliked the white haze, wanted darker glass, less
wobble, and a still contact area. Done: tint darker, no white lift/sheen, edge light sampled from the page
just outside the pane (warm), ripple/jelly/droplet reduced, u_fluid = 0 inside #contact and tab panels,
dark form fields, About now uses scene capture (the glass samples what is actually shown).

2026-11-27: "Stalk me here" is a still glass pane; the six social buttons are 44px glass beads with a staggered
slow bloom (CSS, .social-glass), so they read as clickable.

2026-11-27: the trailing dot-and-ring cursor was rejected as annoying. Cursor.tsx now offers ember (our
arrow and hand as CSS cursor images, preview default), glow (system cursor plus soft light) and system.
Preview has a "Cursor" corner button and ?cursor=. If he likes neither, ship system.

2026-11-27, futuristic pass (preview): Melvin wants "2099", utopian, not retro/DVD.
- Social beads: no pane around them; each is a shader glass circle (u_glow gives a slow 6s staggered bloom).
- Cursor: "Prism", a vector blade that morphs into a hand (DOM, written in pointermove, no easing). Ember and
  Glow removed. ?cursor=system for the standard pointer.
- Lettering: src/typeStyle.ts, halo (preview default, thin wide Archivo), nova (Unbounded from Google Fonts,
  self-host if chosen), classic. FerroName and pixel snake trails only in classic.
Still retro-leaning and untouched: mercury menu pill, glass-cta buttons, clock rail.

## 2026-11-27 (late): tinted glass, still social beads, liquid Halo name
- Melvin: dark glass looked like "black paint on it"; glass must be tinted itself. LiquidGlassField shader rebuilt as dyed glass (absorption `u_dye`, ambient-lit body from a wide blur `u_ambient`, two glints, edge pooling, 5-tap dispersion, dither). No CSS fill over glass panes.
- Social buttons: revolving ring removed ("looks cheap"); six still crystal beads (`u_clear` = no dye), slow bloom kept.
- Lettering: Halo approved and now fixed (`<html data-type="halo">` in index.html; typeStyle.ts, Nova and the Letters switch removed). FerroName (liquid name) runs in Halo with a white-to-orange shade.
- Cursor: Prism approved; the Cursor switch is removed.

## 2026-11-28: glass back to the first working version, lightly tinted
- Melvin rejected the dyed-glass rebuild ("looks fake", borders had their own thickness). He wants the first working liquid glass (commit 3e0680e) with only a light tint. LiquidGlassField main() now uses those optics again; `u_dye` (0.62, 0.4, 0.36) multiplies the face only, fading to none at the rim. Do not add body colour, extra glints or inner bezel lines.
- 2026-11-28 (2): the white haze came back with the restore and the tint sat only in the centre. Now the dye and bright-light roll-off are uniform rim to rim, nothing pale is added, and the highlight takes the page's colour. Never add white or a constant lift to the glass.
- 2026-11-28 (3): social buttons REVOLVE again (Melvin never wanted the rotation removed); bloom is premultiplied added light, no shadow under beads (fixed a dark ring). Hero pan on wide screens now holds each frame (DESK_HOLD 0.27, framePan in heroScroll.ts) and settles forward out of the gap. Open question with Melvin: reorder home frames so projects come first (proposal: Identity, Work, Next, Origin; drop Past/Present/Future names).
- 2026-11-28 (4): home screens are now Name, Projects, Vision, Story (Melvin's names; Past/Present/Future dropped everywhere). "Projects" on home = highlight shortcut; the menu's "Work" page = the full record of everything, so the menu keeps "Work". Next agreed topic: a planned, scroll-driven mask story (one picture per screen), not built yet.
- 2026-11-28 (5): the home scene plan is docs/HOME-SCENE-PLAN.md (one pane, liquid swallow, mask story, finale). Stage 1 built: Projects rail holds all eight (data/projects.ts), holding covers where no picture exists; real images are deferred by Melvin. Phone version of the scene is parked. Next: stage 2 (one pinned pane with liquid contents), on his go.
- 2026-11-28 (5): the home scene plan is docs/HOME-SCENE-PLAN.md (one pane, liquid swallow, mask story, finale). Melvin said Execute. Stage 1 built: Projects rail holds all eight (data/projects.ts) with holding covers; real images deferred by Melvin. Phone version of the scene is parked. Stage 2 (one pinned pane with liquid contents) is next.

## 2026-11-29: home stage 2 built (one pinned pane, liquid contents), first change made sideways
- Stage 2 of docs/HOME-SCENE-PLAN.md is in: on screens 768px and wider the three sliding panes are ONE pinned glass pane (site/src/hooks/heroPane.ts = the pure scroll-to-scene function, site/src/components/paneStage.ts = the loop that writes the DOM; design notes in docs/STAGE-2-DESIGN.md). Contents are swallowed by a liquid front and surface again; the pane reshapes between sizes. Phones keep the sliding frames. Preview-only switch ?pane=old shows the old desktop pan.
- Melvin's review on the local build: he likes the glass and the swipe. He asked why the first change ran up and down: the plan never gave a direction and the builders chose vertical. Changed the same day: the Name slides out LEFT and is wiped from its left edge; its glass box gathers into a drop that swings out to the right and comes in level from the right, then pours; Projects surfaces left to right. Everything on the home scene runs sideways; do not add vertical moves.
- Still to come (he asked about it): the mask behind the pane with glowing eyes at the Vision stop is stage 4, not built.
- Known and open: the drop is hard to see over the darkest parts of the page (the locked glass is faint on black); a fast-Tab WebGL context problem in slime.ts that predates this work.
- How it was built: an agent run of 70 agents, 7.3 agent-hours. Melvin found it slow; from stage 3 on the building is done in chat with an early look, and agents are used for checks. Notes on this are kept privately.
- 2026-11-29 (2): CONTACT ARRIVES SIDEWAYS on wide screens (Melvin: "it doesn't have to go down"). The hero track is one screen longer than its stops (heroScroll.ts "THE EXIT": exitScreens, heroScroll.exit 0..1; progress and the stops are measured without that screen). In the exit the pane leaves left and #contact, pulled up one screen by a negative margin in Home.tsx, is held level by a transform and slides in from the right (paneStage.ts). contactHandoff.t is measured one screen earlier on wide screens. Phones and ?pane=old are unchanged (Contact rolls up from below). The finale (stage 5) must therefore sweep sideways, not rain down. Test script: .phone-out/bench/s2x.mjs. The older scrub scripts (s2b-scrub, s2b-film) assume a four-screen track and need their scroll mapping changed before reuse.
- 2026-11-29 (3): STAGE 3 first build (desktop). The break is two clocks now (hooks/desktopBreak.ts): `shatter` runs in time once the page leaves the Name's rest zone (pos > 0.285), `travel` follows the scroll from pos 0.30 to 0.70; `amt` = 0.2 shatter + 0.8 travel so older readers still work; `charge` makes the whole face tremble while still at rest. Three shatter styles in MaskField's PEEL_GLSL (shatterPos: shockwave ring, peel into ribbons, glass shards), chosen by hooks/shatterStyle.ts: preview button "Shatter: ..." or ?shatter=shock|peel|glass; ?slow plays it five times slower. The flock rides one sine wave to the right in three braided streams and condenses into three masks. DesktopTrio no longer roams: the three hold FORMATION A, a triangle round the pane. Melvin still has to pick the shatter; then delete the other two. The scouts' map of the mask code, with the plan for stages 4 and 5, is docs/MASK-BRIEF.md. Test scripts: .phone-out/bench/s3.mjs, s3slow.mjs.
- 2026-11-29 (4): THE MASK BREAK and STAGE 4. Melvin picked the glass break and asked for "mask break ... pieces ... like nerves connected ... Age of Ultron": the face cracks into plates from between the eyes; about one particle in six is a nerve, strung in three-fibre bundles between neighbouring plates (or to the core at the rim) with a pulse of light running along it (MaskField PEEL_GLSL: plateAt, shatterPos, gNerve). The shockwave and peel styles, hooks/shatterStyle.ts and the Shatter button are deleted. ?slow still plays the break five times slower.
  STAGE 4 (DesktopTrio.tsx): a formation per stop from the scroll, no more screen-wide roam, pointer shove or keep-out. Projects: the three revolve on a tilted ring round the pane. Vision: mask 0 stands behind the glass at 1.7x, its eyes flare once on arrival (uFlare on the dot and pupil materials) and the pane is lit from behind (heroPane.lit -> u_lit in LiquidGlassField: it multiplies what is behind the glass, lowers the frost and the bright roll-off for that pane only, zero cost at 0; a first try with a flat added orange read as brown paint, do not go back to it); masks 1 and 2 wait at the sides, dimmed. Story: a column down the left. Between stops: the braid (gap 1) and the cascade (gap 2), scrubbed. paneStage mirrors the pane's place into heroPane.rect and writes --lit for the text edge. On wide screens the trio now fades late in the exit (heroScroll.exit 0.62 to 0.95), not on contactHandoff. Test script: .phone-out/bench/s4.mjs. Stage 5 (finale in the exit screen) is next.
- 2026-11-29 (5): VISION LIGHT and STAGE 5. Vision: the light now comes out of the eyes of the mask behind the pane (heroPane.eyes, u_eyes) with slow rays, and spreads over the pane (heroPane.spread, u_spread); each block of the Vision text is at about a quarter opacity until that light reaches it (paneStage writes --lite; spread -1 = no such light, text simply clear: reduced motion, phones).
  STAGE 5, THE FINALE (hooks/heroFinale.ts holds the clock and the beat times FIN): starts when the page scrolls on from a REST on Story, then runs about 4.3 s on its own clock: the Story lines are inhaled toward the lead mask (the middle of the column; CSS on the lines plus glyphs flying in the scene), that mask swells, opens a mouth carved into its dots (uMouth in MaskField's renderVertex: jaw drop plus dots pushed to the rim of the opening) and the pane is drawn into it as liquid (paneStage shrinks the pane onto heroFinale.mouth); the three line up, all six eyes flare, they burst and sweep off to the right (uBurstOut), and Contact, held off to the right meanwhile even though the page is already there, comes in (heroFinale.land also fades the Contact masks in). It never traps the scroll: scrolling well into Contact skips it, a jump from elsewhere (menu, Contact button) never starts it, scrolling back to Story calls it off. After it has played the exit is plain scroll again (pane slides back in from the left). Test: .phone-out/bench/s5.mjs. All of stages 1 to 5 are now built on desktop; the phone version, real project images and the About page are still to do.
- 2026-11-29 (6): SECOND TAKE on stages 4 and 5 after Melvin's review ("the choreography of the dance is just terrible", the light "can be cooler", the eating looked like "a mummy movie", the burst should "rush like a Star Trek effect, the glyphs should move right").
  THE DANCE (DesktopTrio.tsx): on a BEAT. Every 3.4 s the three step into the next one's place (1.3 s), then hold; in the hold a gesture in canon (a nod with the eyes flashing; a full turn every third beat). Three slots per stop plus a long way back behind the glass (function `cycle`): Projects = left, bottom (in front, big), right, back over the top; Story = a turning column on the left. Between stops, from the scroll: the braid is now a real figure of eight through the pane, the cascade became a spiral once round the pane. Springs stiffer (95 / 12.5), faces bank into travel.
  THE SCAN (Vision): the light is a bright line thrown by two fans from the mask's eyes that crosses the pane left to right in 1.3 s (LiquidGlassField lit block; heroPane.spread is the line's progress); the Vision text is faint ahead of the line and clear behind it (a CSS mask on the layer, paneStage).
  THE MAW: the lead mask no longer drops a jaw; its face splits open on plates round the mouth with nerves strung across the opening (uMouth block in MaskField). THE SLURP: the pane is drawn out into a thin drop toward the mouth, then gone in one pull (paneStage). Inhaled glyphs spiral in.
  THE WARP: after the burst every dot is drawn into a streak (vStreak: long point sprites shaped in renderFragment) and runs off to the right, with warp glyphs across the screen (kind 3 in DesktopTrio); Contact rides in on the rush FROM THE LEFT in the finale (the plain scroll path is unchanged: it enters from the right). Finale now 4.6 s (FIN in heroFinale.ts). ?slow on a preview link plays the finale four times slower (and the opening break five times slower). Test scripts: s4.mjs, s4v.mjs, s5.mjs, s5slow.mjs in .phone-out/bench.
- 2026-11-29 (7): third take after Melvin ("open its mouth wide and then eat the glass", the slide after the burst "is supposed to come from the right", "too fast ... even the choreography ... it needs that storytelling thing"). The MOUTH is now a real gape (uMouth block in MaskField): a wide ellipse, dots inside pushed to a lit rim, jaw dropped, a few glowing strands between the lips; it opens fully and holds before the glass goes in (FIN.MOUTH 1.7-2.7 open, EAT 2.9-4.2, close 4.3-4.9). Do not go back to the split-plate starburst (read as an explosion, not a mouth). Contact comes in from the RIGHT in the finale too. Finale stretched to 9.3 s (FIN in heroFinale.ts). The dance is slower: beat 6.2 s with 2.5 s steps, slower nods and turns, softer springs (48 / 10). The desktop glide to the next stop is 1.6 s (was 0.7), so every change between stops plays out.
- 2026-11-29 (8): BUG FIXED, the burst and warp were being skipped. Cause: anyone still scrolling when the finale started went past the end of the track, and the old rule skipped the finale once the page was 0.22 of a screen into Contact; with the 9.3 s finale nearly everyone hit it. Now the page is HELD while the finale plays (holdScroll in useLenis.ts stops Lenis), scrolling on makes it run 2.2x faster (heroFinale.hurry), scrolling up or ArrowUp/PageUp/Home calls it off and glides back to Story, and at the end the page is put at Contact (jumpTo the track end). window.__heroFinale on preview links. Test: .phone-out/bench/s5keep.mjs (a visitor who never stops scrolling).
- 2026-11-29 (9): REAL-BROWSER BUG. In Melvin's Chrome the glass vanished at the start of the finale and was never eaten. Cause: the finale held the page with lenis.stop(), which sets overflow hidden on <html> (index.css .lenis.lenis-stopped), which breaks position: sticky, so the pinned hero jumped about 2,500px off screen. The headless tests never measured that. Now the page is pinned with an immediate scrollTo each frame (pinScroll in useLenis.ts). Never use lenis.stop() on the home page. Checked in real Chrome: the pane stays on screen and is eaten at the mouth.
  ALSO FOUND in real Chrome at 1036x766 (125% scaling): the Projects pane fills almost the whole screen, so the three masks have no room and dance behind the glass or off screen. The dance was only ever tuned at a simulated 1440x900. Next: fit the formations to the free margins at every window size.
- 2026-11-29 (10): SCROLLYTELLING ONLY (Melvin: "the entire storytelling is only scrollytelling ... even from end to start, it should be doing the same stuff"). Nothing in the scene runs on a clock any more except the idle dance at a rest:
  - the break: desktopBreak.shatter follows the scroll from pos 0.27 to 0.42, the flight from 0.38 to 0.72 (no timed shatter, no easing);
  - the Vision flare and scan follow the scroll over pos 1.73 to 2.0 (sv in DesktopTrio) and run backwards when leaving backwards; the desktop settle now lands exactly ON a stop so the scan completes;
  - the finale is a map, not a clock: heroFinale.F = the exit's scroll position (FIN_FROM 0.09 to FIN_TO 0.97) times FIN.END. The exit is three screens on wide screens (exitScreens = 3), there is no glide inside it, no page hold, no hurry or cancel. Contact is pulled up exactly one screen (Home.tsx) and held level by -(track bottom - H).
  Checked in real Chrome (1036x766): the same finale position at the same scroll point going down and coming back up; the glass is eaten at the mouth both ways. Still open: the dance's formations do not fit smaller windows (the Projects glass fills the screen at 1036x766).
- 2026-11-29 (11): Contact overlap fixed (Melvin thought it was a server or loading issue; it was a real bug, seen in real Chrome). After the finale the pane was hidden, but (1) its shown text layer kept visibility: visible, which shows through a hidden parent, so the Story text sat on top of Contact; (2) the glass shader still drew the hidden pane's rect, so a glass box showed behind Contact. Now a hidden pane turns its layers off and is moved two screens off to the left.

## 2026-11-29 (evening): masks fit every window, even pacing, the warp forms the Contact masks (preview)
- Fit: DesktopTrio lays out every formation in screen space (`place` undoes the perspective) and fits each mask to the free margin beside the pane at that stop. Projects is narrower on laptop screens (`max(60vw, 100vw - 42vh)`) so a mask fits each side. Story stays a column of three on the left. Checked in Chrome at 1036x799.
- Pacing (Melvin: "some parts are fast, some are slow ... one scene perfectly timed"): DESK_HOLD 0.27 -> 0.15, so each change gets 70% of a screen instead of 46%; the break, the braid and the Vision scan are derived from it; the exit is 3.5 screens so each finale beat gets about as much scroll as a pane change.
- Warp into Contact: `heroFinale.arrive` (FIN.ARRIVE 7.3..9.15). ContactMaskSwarm draws each dot as a rightward streak that slows into its place on its mask; scrolling back un-forms them. The swarm mounts when the exit begins so it is ready before the burst.
- Bug found and fixed on the way: pow(0, y) gave NaN on this GPU and the bloom spread it to a black screen; the streak shader now clamps and drops any NaN alpha.
- Story, second take (Melvin: "the story tab is not fixed"): the three no longer trade places (one always passed behind another and two overlapped). Each keeps its own row in the left margin, sized so all three fit with a gap, and they dance in place: a slow wave down the column plus the beat's nods and turns. The middle one is still the lead in the finale. Checked in Chrome at 1036x799.
- Story, third take (Melvin: "the 3 masks end up on 1 side of the page ... bad choreography"): the three now go round the pane like clock hands, a third of a turn apart, one turn in 42 s, on a rounded-square path through the side margins and corners; behind the glass over the top, a little forward along the bottom. The orbit stands still while the finale plays. The finale's lead is whichever mask is nearest a side when it starts, and it bites that side of the pane. Checked in Chrome at 1036x743.
## 2026-11-30: DECISION LOCKED, realms (Melvin)
Melvin: "Let's lock the realms idea then all we have to do is further refine the existing themes of the portfolio."
- The main pages keep their current look (graphite and sand, the glass pane, the masks) and get refined, not re-themed. The five-elements re-theme of the main pages is dropped.
- The wild ideas live in realms: each is its own page, opened from one small door on a page (a found object, not a row of buttons), loaded only when clicked, with a plain way back. They cost a normal visitor nothing.
- Candidate realms, none picked yet: the Leviathan abyss (water), a black hole (space; its door would sit on About), an ASCII world. The Kraken overlaps the Leviathan, so pick one. The five elements can come back as an optional set of realms.
- Still open: which page gets which door, how a door looks, and which realm comes first. Nothing gets built until Melvin picks.
- Proposed order: go live with the home scene (waiting on his "go live"), then the traffic check (10,000 visitors at once), then refine the pages, then realms one at a time.
## 2026-11-30: went live; `?tour` for recording the hero
- Melvin said "Go Live": `phone-redesign` merged into main as 450e1c3 (48 commits), production deploy green, live bundle checked for the new code.
- `?tour` (hooks/heroTour.ts, wired in Home.tsx): after the loader, the name and the mask's entrance, the page scrolls itself through Projects, Vision, Story, the finale and the warp into Contact, holding on each; `?tour=1.3` plays it slower. Cursor hidden; any wheel, key, click or touch stops it. For his LinkedIn video. Recording is done by Melvin on his own screen (Windows Snipping Tool); stills get cut from that video.
- Held arrow keys (hooks/heldKeyScroll.ts, Melvin: "hold the down arrow and it will scroll with the same consistent speed"): on wide screens on Home, holding Down or Up moves the page at a constant 0.32 screens per second (about 2.2 s per pane change, about 11 s for the finale), easing in on press and out on release, instead of the browser's 40 px jumps. Typing in the form and phones are untouched; letting go in a gap still settles to the next stop.
- Contact shake fixed at the cause (Melvin: "when I scroll to the contact page there's shakiness"): Lenis moved the page from the GSAP ticker, which ran after the pane stage, the scroll track and the scene, so all of them placed things for the previous frame's scroll; Contact, held level against the scroll during the exit, wobbled by each frame's step. useLenis.ts now has a frame head: a loop requested at import, first in every frame, that runs the held-key scroll, the tour and then Lenis, so every reader sees this frame's scroll (`onFrameHead`).
- ContactMaskSwarm no longer draws during the finale before the warp arrives (group hidden while F > 0 and arrive = 0; a dot that has not set off gets point size 0). Before, each dot was a streak-sized transparent sprite and the GPU paid for every pixel through the whole finale.
- Not yet checked by eye: the test Chrome window was stuck at phone width and the laptop was at about 1 fps (low memory, a call running). Melvin checks on the preview.
- Finale shortened (Melvin: "Let's try 8 seconds"): EXIT_SCREENS 3.5 -> 2.5, so with an arrow key held the part after Story (eat, heads, flare, explosion, warp, masks forming) takes about 8 s instead of 11. Every beat keeps its order and share; each now moves a little faster than a pane change. The tour's finale step is 8.5 s.
- Shipped (Melvin: "8 is the sweet spot ship it"): merged into main as 0337b28, production deploy green.
- Tour fix (Melvin: "when I pressed F5 ... it does not scroll on its own"): any key, click or wheel used to cancel the tour, including F5 repeats reaching the reloaded page and a resting trackpad during the opening. Now nothing cancels it until it is moving, and then only a wheel, click, touch or a scroll key (arrows, Page, Home, End, Space, Esc). It starts 2.6 s after the name forms (was 3.2). In tour mode the loader renders at 1x pixel ratio so a screen recorder doesn't make it stutter. Checked on the local build: synthetic F5 repeats, clicks and wheel during the opening, then the tour ran Name to Contact and ended at 5.5 screens.
- Tour moved off the public site (Melvin: "I don't want the website to have the auto tour option ... we click tour and then it should activate"): `?tour` is gone. On preview links only, a small "Tour" button sits beside the Box switch; clicking it reloads the page and plays one take (opening, name, mask, then every stop to Contact), with the cursor and preview buttons hidden (`html[data-tour]`). melvinchirag.com never shows it (`isPreview`). Checked on the local build: click, reload, opening, scroll from about 13 s, end at 5.5 screens, buttons back. The live site still has the old `?tour` until Melvin says go live.
- Site icon (Melvin picked it over about 40 concepts; final choice "3H"): his hair and head shape drawn from his LinkedIn photo, a web of linked points in the face with CM as the constellation that lights up, the horizon behind, hair lit by the constellation. Files: `site/public/favicon.svg` (tab crop: hair and CM only, no border, so the head reads at 16 px; Melvin: "the silhouette part I can barely see it"), `favicon.ico` (16/32/48 fallback), `apple-touch-icon.png` (180 px, the full icon). Masters, every concept sheet and the size exports are in `Desktop/Portfolio Icon`; editable copy in Figma file "Site Icon" (MTYqJ96OiQ4duEIzFolZ5b), page "Finished mark". Built filter-free (shapes and gradients only).
- Shipped (Melvin: "Make the changes live"): icon, tab crop, the load/hero speed fixes and the preview-only Tour button merged into main as 61de34a, production deploy green, melvinchirag.com serves the new favicon.
- Icon address fix (Melvin: the bolt still showed left of the URL): the page links `/icon-cm.svg` and versioned fallbacks, because browsers keep a saved icon while its address is unchanged. Shipped as 26b9eb8 (Melvin: "go ahead").
- Otto is CONFIDENTIAL on the site (Melvin, 2026-12-01: "we cannot reveal too much in that"): its Work entry, its home card and its cover picture now say only what it does and what it has done. Never how it is built or structured, its rules or safety limits, or its tools; no tech stack. Notes in this repo that named its internal files were reworded too. Osiris is confidential in the same way. Older versions of the text remain in this repo's git history.
- Otto rewrite shipped as d7d1272 (Melvin: "go ahead, make it live").
- PHONE VERSION PLAN (2026-12-02, proposed, waiting on Melvin's three decisions; nothing built yet). Melvin: the phone version is nice as it is; on phones the social buttons at the end must not circle, "regular buttons but with the same specs"; and it must be right on ALL phones, not tuned to one model ("im sure there is some sort of algorithm to follow"). Method: (1) every size is a range that scales with the SHORT side of the screen, 320 to 430 px (side margin 16-22, body 14-16, small labels 11-12.5, card title 28-36, card padding 18-24, tap target 44-48); (2) height picks the layout: tall >= 780, regular 640-779, short < 640, sideways < 500, and anything taller than the screen scrolls; (3) form text 16 px so iPhones do not zoom; nothing under the notch or home bar. Found on the live site: at 320x568 the top links overlap the brand; at 430x932 text stays 11-13 px; form fields ~13 px; sideways cards are cut off; a large phone sideways (844 wide) gets the desktop layout. Build order: still social buttons, size rules on Home, short and sideways, the other four pages, real-phone check. The reference page is Melvin's private artifact "Phone Version Plan". Capture tool for six screen sizes was a scratch script (headless Chrome, mobile emulation).
- Phone plan step 1 built (Melvin: "I like what u did with the buttons but make sure to use the actual logos"): on phones the six social buttons stand still, CSS only in index.css under `.orbit-ring` (two rows of three below 410 px wide, one row of six from 410 to 767). Same buttons, logos, glass and glow; computers keep the ring. Checked locally at 320x568, 390x844 and 430x932.
- Phone plan step 2 built (Melvin: "go ahead make changes and commit"; he took the suggested defaults: body text 14 to 16 px, a real compact layout for sideways). (a) SIZE TOKENS in index.css (`--ph-body`, `--ph-small`, `--ph-title`, `--ph-tap`), each `clamp(small, small + (large - small) x (100vmin - 320px) / 110, large)`, applied under 768 px to `.hero-box p`, `.ph-prose` (new hook on the cards' paragraphs), `.card-blurb`, `.arrow-link`, `.frame-title`, `.tag-thread-item`, `.glass-cta` (44 px min height) and `.field` (16 px text, 48 px tall, so iPhones do not zoom). (b) TALL CARDS SLIDE, NOT SHRINK: measured, the Vision card was scaled to 0.72-0.80 on every short screen (a real iPhone with its bars up included), so bigger text was only shrunk again. `FIT_FLOOR` is now 0.94 and a card still taller than the band travels top-to-bottom through it during its hold (`runPan` in HeroBeats.tsx, uses `PHONE_HOLD`), with a fade mask on what has left the band (`[data-pan][data-tall]`). (c) SHORT PHONES (under 640 px tall): tighter gaps on the first screen so the three links no longer ride onto the name. Checked locally at 320x568, 375x667, 390x844 and 430x932 (24 scroll positions on the two short ones). Not yet done: first screen when sideways, large phones sideways getting the desktop layout, the other four pages, a real-phone check.
- Phone plan steps 3 and 4 built (2026-12-24, branch `phone-steps-3-5`, local only, NOT reviewed by Melvin). STEP 3, short and sideways: one test for what a phone is (`PHONE_QUERY` in hooks/useIsPhone.ts, and the same test behind Tailwind's `md:`, `phone:` and `side:` in index.css): under 768px wide, or a touch screen under 500px tall and under 1024px wide. Never matched by a computer with a mouse. Home sideways has its own layout (name, links, buttons left; words right; low, wide cards with the picture beside the words). The project arrows moved from the middle of the card (they sat on the description) to the name line, phones only. The bottom blur is lower on phones. STEP 4, the other four pages plus the 404: new ranges `--ph-side`, `--ph-pad`, `--ph-page`; classes `ph-*` in index.css; faint text lifted with `phone:text-white/70`; footer links in two rows of three. Fixed there: on phones under 368px wide About was wider than the screen and pushed the CM menu half off it. STEP 5, the real-phone check, is NOT done: it needs a person with a phone (five-minute list in tools/phone-check/README.md). What a laptop can check of it is: finger drags, turning the phone on each stop (the page now keeps its stop), reduced motion. Computer layout compared element by element at 1440x900, 1036x766 and 800x480: identical.

## 2026-11-30: load-time and hero lag fixed (Melvin: "the first 15 secs is always lagging ... the hero page is lagged too")
Measured with a headless Chrome on his laptop's chip (AMD Radeon integrated, 1.25x screen), `?perf` readout on preview links (src/perfProbe.ts):
- Before: 1-3 fps for the first 4 s, 4.4 s of freezes in the first 7 s, hero about 30 fps.
- After: first visit 30-60 fps from second 1, 2.1 s of freezes; repeat visit 0.9 s of freezes; hero 52-60 fps; finale and warp 55-60 fps.
What changed:
- renderQuality.ts: reads the graphics chip (remembered after the first visit). Built-in laptop chips cap the big layers (main scene, opening, button slime) at 1x; QualityGuard in GlobalScene steps resolution down when the hero runs under 48 fps and back up when there is room, never back to a step that proved slow. The main scene now uses it (it ignored the old quality tier), has no 8x MSAA on built-in chips, no canvas antialias (everything goes through the composer), and asks for the stronger GPU.
- glProgram.ts: the opening's neighbours (menu beads, button slime, liquid name) build shaders in the background and draw from the frame they are ready, instead of making the page wait (~1.2 s of waits gone).
- GlobalScene WarmStart: the main scene stays paused under the opening while three.js builds every shader in the background (compileAsync, for the off-screen target it really draws into), then starts. MaskField does the same for its sim before its first draw.
- MaskField samples only the triangles that reach the face crop (same dots, nearly all on the first try) and builds its cursor BVH on that smaller mesh.
- The About video is fetched only when About is opened, not on every page.
Left as is: each separate WebGL canvas still costs ~0.1-0.25 s to create; merging them is the bigger job (stage 3), only if needed.

## 2026-12-24: FIXED Home's stops drawn on top of each other while loading (branch `phone-steps-3-5`)

- Real, and older than this branch: the live site has it too. On phones, on a reload in the same tab or on coming back to Home from another page, the Name, Projects, Vision and Story text were all drawn in the middle of the screen at once until the page finished starting: 0.4 to 0.7 s on a fast laptop, 0.7 to 2 s with the processor slowed 4 times. A first visit is covered by the opening; computers use the pinned pane, which waits off screen.
- Cause: only the pan loop (`runPan`, HeroBeats.tsx) puts the frames side by side, and its first run comes after the first picture of the page, behind all the WebGL starting up.
- Fix: each sliding frame starts in its own place (`WAITING` in HeroBeats.tsx); the loop overwrites it. Nothing else changes.
- Check: `tools/phone-check/first-frames.mjs` fails on the old build and passes on the new one. Headless Chrome only, not a real phone.

## 2026-12-24: smoothness pass (branch `phone-steps-3-5`, preview only)

Melvin: smooth, no lag or jitter on phones and laptops, and do not over-test. Fixed what a check could show, one commit each:
- Page dots on phones: with the browser bar showing they landed short of a stop and glided a second time. Stops are now measured against the pinned box (`trackSpan`, hooks/heroScroll.ts), which the bar does not change.
- The background was rebuilt at a new size, and jumped, each time a phone's browser bar hid or came back. `.scene-layer` in GlobalScene.tsx now stays 100vh tall on phones; the glass counts from the canvas's bottom and the masks keep to the part always in view.
- The computer menu on Work, Vision and Contact made the browser work out styles three times a frame; now once.
- The font is preloaded in index.html: it arrived after the first picture and Home's first screen jumped (layout shift 0.178 before, 0 after).
- Checks: `tools/phone-check/browser-bar.mjs` (new) and `first-frames.mjs`. Not proven: a real iPhone, Android, Mac or Safari. Frame rates were not usable on the day (a render job shared the graphics chip).
- Seen, left alone: if a phone drops the site's graphics while it is in the background, everything comes back except the liquid in the CM button, which stays a flat disc until a reload.

## 2026-12-25: PHONE VERSION LIVE (`phone-steps-3-5` merged into main as d8d66cf)

- Melvin: "If it's good, just make it live." Phone plan steps 1 to 4, the loading fix and the smoothness pass are on melvinchirag.com. Production deploy green; the live script is the checked build.
- Checked before: build, lint, and in `tools/phone-check` sizes (320x568, 390x844, 430x932, 844x390), turn, first-frames, browser-bar, same-on-computer (three window sizes against the old live site: identical). Checked after, on the live site: sizes at 320x568, 390x844, 844x390 and a 1440x900 computer, and same-on-computer at 1440x900.
- Not done: step 5, a real phone (list in `tools/phone-check/README.md`). Safari and real phone speed are unproven.
- Open, Melvin to say: large phones held sideways used to get the computer layout with the big face on Home's first screen. They now get the phone layout, without it, like a phone held upright; the small masks still pass behind the cards.
- For whoever runs the checks: never run two copies of `sizes.mjs` at once. Both use browser port 9510 and end up driving the same browser. Name several sizes in one command instead.

## 2026-12-03: Vision-page scene, concept stage

- A new scene for the Vision page is being designed (working title Identity Error). Concept art only so far; nothing is built and nothing in this repo has changed for it.
- The brief, the frames and a handoff file are kept outside this repo, in `Desktop/Portfolio Vision/` (start with `HANDOFF.md` there). Concept frames are made with image models through the Otto skill `concept-art-relay`.
- Build starts only when Melvin says the concept is settled, after a search for the right 3D tools.
- Unchanged and still pending from this session: phone plan steps 1 and 2 are on `phone-redesign` and not live; steps 3 to 5 not started. (Out of date: live since 2026-12-25, see above; only step 5 is open.)
