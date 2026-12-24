/* ============================================================================
 * HeroBeats.tsx: the home page's four stops (Name, Projects, Vision, Story)
 * ----------------------------------------------------------------------------
 * You scroll VERTICALLY (native wheel via Lenis on desktop); the stops change
 * in place and the page itself never scrolls sideways.
 *
 * TWO LAYOUTS (2026-11-28, Stage 2 of docs/HOME-SCENE-PLAN.md):
 *   - Wide screens (768px and up): the Name, then ONE glass pane pinned in the
 *     middle of the screen, with the Projects, Vision and Story contents
 *     stacked inside it and changing as you scroll. The loop is paneStage.ts,
 *     the timeline hooks/heroPane.ts.
 *   - Phones, and wide screens with `?pane=old` on a preview link: the four
 *     frames side by side, slid sideways by `runPan` below. The phone keeps
 *     this until it gets its own round.
 * The content of each stop is one body component used by both layouts.
 *
 * THE GLASS is the WebGL layer (scene/LiquidGlassField.tsx). Every frame it
 * reads the rect and corner radius of each `.text-box` on screen (or within
 * 50px of it). It cannot see CSS opacity or visibility, so anything that should
 * lose its glass has to leave the screen.
 *
 * Still a rule: never add `transform`, `filter`, `opacity < 1` or
 * `will-change` to the wrapper cells, the sticky box or `#hero-track`. It began
 * when the glass was a CSS backdrop-filter (a transformed or faded ancestor
 * flattens one). Today it still matters because a transformed ancestor turns
 * the fixed clock rail into part of the page, and the preview box styles
 * (smoke, frost) still use a real backdrop-filter. Transforms live on each
 * frame's own root, the Name root and the pane.
 *
 * Perf: both layouts are written imperatively in one rAF loop. React state
 * (`useHeroFrame`) only swaps which stop is interactive.
 * ========================================================================= */

import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { BEAT_COUNT, heroScroll, useHeroFrame, isPhoneWidth, framePan, PHONE_HOLD } from '../hooks/heroScroll'
import { heroScrollTo, heroScrollToFrame } from '../hooks/useLenis'
import { PROJECTS } from '../data/projects'
import { HeroClockRail } from './HeroClockRail'
import { FerroName } from './FerroName'
import { NameAssembly, SOLIDIFY_SECS } from './NameAssembly'
import { slime } from './slime'
import { TagThread } from './TagThread'
import { runPaneStage } from './paneStage'
import { useIsPhone } from '../hooks/useIsPhone'
import { isPreview } from '../boxStyle'

/** Inline `--k` for a `.frame-item`: how late (0..0.3) it arrives after the
 *  frame's title as the frame pans to centre. See the motion system in
 *  index.css; `--fin` itself is written per frame by the pan loop below. */
const FI = (k: number) => ({ '--k': k }) as CSSProperties

/** Where a sliding frame waits until the pan loop first runs: its own place, one
 *  screen along per stop. Without it all the frames were drawn on top of each
 *  other in the middle of the screen while the page was busy starting (0.4 to 2 s
 *  on a reload or on coming back to Home, 2026-12-24). The loop overwrites this. */
const WAITING = (index: number): CSSProperties => ({ transform: `translate3d(${index * 100}vw,0,0)` })

const FRAMES = [
  { id: 'identity', label: 'Identity' },
  // Melvin, 2026-11-28: projects first, and plain names. "Projects" here is the
  // shortcut to the highlights; the Work page in the menu is the full record.
  { id: 'projects', label: 'Projects' },
  { id: 'vision', label: 'Vision' },
  { id: 'story', label: 'Story' },
]

/** Areas Melvin is EXPLORING — framed as directions, not titles he claims. */
const AREAS = [
  'Applied AI',
  'Machine Learning',
  'MLOps',
  'Computer Vision',
  'Full Stack',
  'World Models',
  'Vision, Language, Action',
  'Robotics',
  'Neurotechnology',
  'Aerospace',
]

/** Shared class for the glass boxes round each stop's content. `text-box` is the
 *  hook the WebGL glass reads (and, in the glass style, gives the radius and the
 *  text-shadow); `.slide-glass` (index.css) is only an unpainted clipping box.
 *  PANE_PAD is the padding alone, worn by the desktop pane's contents. */
/* Padding steps DOWN on phones. These frames are pinned to one viewport with
 * `overflow: hidden`, so anything taller than the screen is silently clipped
 * rather than scrollable — vertical space is the scarcest resource on this
 * slide, and box padding is the cheapest place to find some. Smaller padding
 * also widens the content column, which costs the long intro paragraph a
 * wrapped line or two on its own. Measured on a simulated 390px phone: this
 * takes the Present box from ~31px of headroom to ~70px. */
// History: glass left the hero on 2026-10-29 and came back on 2026-11-27 as the
// `text-box` hook (boxStyle.ts), so these boxes are liquid glass again.
const PANE_PAD = 'px-6 py-4 sm:px-8 sm:py-9 md:px-10'
const GLASS_BOX = 'slide-glass text-box ' + PANE_PAD

/* The prose block inside Past and Future, as ONE shared class so the two
 * frames can't drift apart (Melvin, 2026-08-11: "this formatting needs to be
 * cleanly applied to all other slides... there needs to be uniformity
 * throughout").
 *
 * Steps down on phones for the same reason GLASS_BOX does: these frames are
 * pinned to a single viewport with `overflow: hidden`, so overflow is silent
 * clipping, not a scrollbar. Measured on a simulated 390px phone, Future's
 * three paragraphs alone ran 450px, which was the single line item pushing
 * that frame off screen. Desktop is untouched — everything below `sm:` only
 * applies under 640px. */
const PROSE_STACK =
  'ph-prose mt-5 space-y-3.5 text-[12.5px] leading-[1.6] sm:mt-7 sm:space-y-5 sm:text-[14px] sm:leading-relaxed text-sand/85'

/* ---------------------------------------------------------------------------
 * Bottom frame indicator: dots only, no connecting line. Each jumps to a frame.
 * ------------------------------------------------------------------------ */
function FrameDots({ active }: { active: number }) {
  return (
    // bottom-3: low, out of the way of the name block and the fact snakes.
    // Phones (Melvin, 2026-11-25): the page menu moved to the CM button in the top
    // right corner, so the dots take the very bottom of the screen.
    <div ref={slime.dots} className="frame-dots absolute bottom-[calc(18px+env(safe-area-inset-bottom,0px))] left-1/2 z-20 flex -translate-x-1/2 items-center gap-3 md:bottom-3">
      {FRAMES.map((f, i) => (
        <button
          key={f.id}
          data-slime
          type="button"
          onClick={() => heroScrollToFrame(i)}
          aria-label={`Go to ${f.label}`}
          aria-current={i === active}
          className={`frame-dot ease-out-expo block rounded-full transition-all duration-500 ${
            i === active
              ? 'h-[9px] w-[9px] bg-sand'
              : 'h-[7px] w-[7px] bg-sand/25 hover:bg-sand/50'
          }`}
        />
      ))}
    </div>
  )
}

/* ---------------------------------------------------------------------------
 * Frame 0 — Identity. Tagline kicker on top, the name in gold, then the pitch.
 * A soft vignette lifts it off the mask so it reads as one clean centred block.
 * ------------------------------------------------------------------------ */
/* 2026-10-29 REBUILD. The old frame was a centred stack (kicker, name with
 * glow, spaced-out surname, paragraph, three pills, four icons) sitting ON TOP
 * of the mask. Now: the mask owns the left of the screen untouched, and the
 * name owns the right, bottom-aligned, the way a film title sits in a frame.
 * The first name is enormous and assembles out of particles on load
 * (NameAssembly); under it the second line is the quiet narrow cut. One
 * primary action, one secondary. The socials become three mono text links in
 * the top-right meta row. The facts (board idea 3) were a horizontal ticker
 * along the bottom until 2026-10-29; they are now the vertical snakes behind
 * every page (FactSnakes.tsx, data in data/facts.json). */
function IdentityFrame({ index }: { index: number }) {
  const rootRef = useRef<HTMLDivElement>(null)
  const firstNameRef = useRef<HTMLSpanElement>(null)
  // The DOM name stays invisible until the particles have formed it, then
  // fades in as they fade out. Reduced motion: NameAssembly fires onDone at
  // once, so the name is simply there.
  const [nameShown, setNameShown] = useState(false)
  const reveal = useCallback(() => setNameShown(true), [])
  // FerroName (the liquid word) reports true once WebGL is up; the DOM text then
  // goes transparent (kept for screen readers, selection, SEO). False = DOM text.
  const [ferro, setFerro] = useState(false)

  const link =
    'ease-out-expo text-sand-dim transition-colors duration-300 hover:text-sand focus-visible:text-sand focus-visible:outline-none'

  // "Chirag Karupati" is tracked out to EXACTLY the width of MELVIN (Melvin,
  // 2026-11-05: "it should be a little bigger ... and as long as the word
  // Melvin"). Measured, not guessed: letter-spacing = (first-name width −
  // surname natural width) / characters, re-measured on resize and once the
  // fonts are in. The trailing letter-space is pulled back with a negative
  // margin so the last glyph lands on the N's right edge.
  const surnameRef = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const first = firstNameRef.current
    const sub = surnameRef.current
    if (!first || !sub) return
    const fit = () => {
      sub.style.letterSpacing = '0px'
      sub.style.marginRight = '0px'
      const target = first.getBoundingClientRect().width
      // The paragraph and the "Open to" line under the name span the same width
      // (Melvin, 2026-11-27: "it can span out as wide as the name").
      rootRef.current?.style.setProperty('--name-w', `${target}px`)
      const natural = sub.getBoundingClientRect().width
      const n = (sub.textContent ?? '').length
      const ls = Math.max(0, (target - natural) / n)
      sub.style.letterSpacing = `${ls}px`
      sub.style.marginRight = `${-ls}px`
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(first)
    document.fonts?.ready.then(fit)
    return () => ro.disconnect()
  }, [])

  return (
    // data-pan marks this as a panned root — the rAF loop writes its transform.
    // Full-bleed: the frame IS the viewport cell, and the layout inside it is a
    // 12-column grid so the name can sit in the right half, clear of the mask.
    <div
      ref={rootRef}
      data-pan={index}
      // Right padding on md+ clears the fixed 76px clock rail (HeroClockRail).
      className="hero-id relative grid h-full w-full grid-cols-12 items-end pb-[calc(64px+env(safe-area-inset-bottom,0px))] md:px-10 md:pb-[12vh] md:pr-[100px] lg:px-14 lg:pr-[110px]"
    >
      <NameAssembly rootRef={rootRef} targetRef={firstNameRef} onDone={reveal} />

      {/* The name block: right half on laptops, full width on phones.

          2026-11-05 (Melvin): the top meta row is gone. "Computer science ·
          Eastern Michigan University" was clutter he didn't like, and the
          three links fought the nav in the top-right corner. The links now
          sit inside the name lockup, right-aligned so they end exactly above
          the N of MELVIN, and the surname is tracked out to MELVIN's width
          (see the effect above), so the whole lockup is one aligned block. */}
      <div data-quiet className="frame-item relative col-span-12 flex flex-col hero-id-block phone:w-[var(--name-w,100%)] phone:justify-self-center md:col-span-7 md:col-start-6 md:block" style={FI(0)}>
        {/* On a phone the wrapper below is display:contents so the links, the name,
            the sentence and the two buttons can be ordered freely. Order since
            2026-11-25 (Melvin): links, name, sentence, then the buttons UNDER the
            sentence where the page dots used to be, and the dots at the very bottom.

            `data-line` (wide screens, first change): the blocks the wipe softens
            as it crosses them, from the top down (paneStage.ts). This wrapper is
            one block so the liquid name's canvas softens with its text. */}
        <div data-line className="contents md:relative md:block md:w-fit">
          <div ref={slime.links} className="label hero-links order-2 mb-5 flex items-center justify-end gap-5">
            <a data-slime href="https://github.com/melvinchirag" target="_blank" rel="noopener noreferrer" className={link}>
              GitHub
            </a>
            <a
              data-slime
              href="https://linkedin.com/in/melvin-chirag-karupati-a34452380"
              target="_blank"
              rel="noopener noreferrer"
              className={link}
            >
              LinkedIn
            </a>
            <a data-slime href="/resume.pdf" target="_blank" rel="noopener noreferrer" className={link}>
              Résumé ↗
            </a>
          </div>
          <h1 className="order-3 flex flex-col">
            <span
              ref={firstNameRef}
              // Opacity transition length = NameAssembly's SOLIDIFY_SECS, so the
              // text comes up at exactly the pace the dust thins out.
              style={{
                transitionDuration: `${SOLIDIFY_SECS}s`,
                transitionTimingFunction: 'ease-in-out',
                color: ferro ? 'transparent' : undefined,
                // Halo paints the text with a clipped gradient: drop that too,
                // or it shows through underneath the liquid.
                backgroundImage: ferro ? 'none' : undefined,
                filter: ferro ? 'none' : undefined,
              }}
              className={`name-gold display-wide w-fit font-display text-[clamp(4rem,15vw,9rem)] leading-[0.86] font-extrabold tracking-[-0.03em] uppercase transition-opacity md:text-[clamp(5rem,9.4vw,12rem)] ${
                nameShown ? 'opacity-100' : 'opacity-0'
              }`}
            >
              Melvin
            </span>
            <span
              ref={surnameRef}
              className="display-narrow mt-3 self-start font-display text-[clamp(1.5rem,5vw,3.4rem)] leading-none font-medium whitespace-nowrap text-sand-dim"
            >
              Chirag Karupati
            </span>
          </h1>
          <FerroName targetRef={firstNameRef} shown={nameShown} onActive={setFerro} />
        </div>

        {/* On wide screens this glass box, once its text is wiped, gathers into the
            drop that pours out into the pinned pane (paneStage.ts, by a transform). */}
        <div className="text-box hero-box order-4 mt-5 w-[var(--name-w,100%)] max-w-full p-4 md:p-5">
          <p data-line className="text-[14px] leading-relaxed text-sand/90 sm:text-[15.5px]">
            {/* Melvin's own outline, 2026-11-26: who he is, the fields in HIS order,
                bringing them together. No titles or roles in this paragraph. */}
            I’m a computer science undergraduate focused on AI, machine learning and software
            engineering, while developing expertise in brain-computer interfaces, robotics and
            computer vision. My goal is to bring fields together, these and beyond, to build new
            solutions. This site can{' '}
            <Link to="/vision" className="beyond-link" aria-label="Beyond — explore my Vision">
              see further
            </Link>
            .
          </p>

          <p data-line className="open-to mt-3 text-[12.5px] leading-relaxed text-sand">
            Open to <strong>2027 internships and full-time roles</strong>. Always up to collaborate on
            new projects and startups.
          </p>
        </div>

        <div ref={slime.cta} data-line className="hero-cta order-5 mt-6 flex flex-wrap items-center gap-3 md:order-none md:mt-8">
          <Link data-slime data-slime-home to="/work" className="glass-cta rounded-full px-6 py-2.5 text-sm tracking-wide">
            See the work
          </Link>
          <button
            data-slime
            type="button"
            onClick={() => heroScrollTo('contact')}
            className="glass-cta is-secondary rounded-full px-6 py-2.5 text-sm tracking-wide"
          >
            Contact
          </button>
        </div>
      </div>

    </div>
  )
}

/* ---------------------------------------------------------------------------
 * Frame 1 — The Past. Short origin, not a timeline (that's About).
 * ------------------------------------------------------------------------ */
/* The content of each stop is a BODY (a fragment), shared by the phone frame and
 * the desktop pane's layer (2026-11-28), so the two can never drift apart.
 * `data-line` marks each block (heading, paragraph, card, link) that the liquid
 * softens one at a time as its front crosses it on wide screens (paneStage.ts
 * sets `data-wet` and `--s`, index.css styles them); at rest, on phones and
 * under reduced motion it changes nothing. Never put one `data-line` inside
 * another. */
function StoryBody() {
  return (
    <>
      <h2
        data-line
        className="frame-title frame-item font-display text-[2.2rem] tracking-[-0.015em] leading-[0.95] sm:text-[clamp(2.6rem,7vw,5.2rem)]"
        style={FI(0)}
      >
        Story
      </h2>
      <div className={`${PROSE_STACK} frame-item`} style={FI(0.12)}>
        <p data-line>
          Born in Hyderabad and raised in Kuwait, I later continued my education in India before
          moving to Michigan for computer science.
        </p>
        <p data-line>
          I first thought about engineering because I wanted to build things with my hands. Then I
          found computer science, where an idea can turn into a real tool, system, or experience
          at the speed of your own curiosity.
        </p>
        <p data-line>
          That was the shift. I wasn't looking for a single job title. I was looking for a way to
          keep creating.
        </p>
      </div>
      <Link
        ref={slime.line}
        data-slime
        data-line
        to="/about"
        className="arrow-link frame-item mt-7 inline-block text-[13px] tracking-wide"
        style={FI(0.24)}
      >
        Read the full story{' '}
        <span className="arrow" aria-hidden>
          →
        </span>
      </Link>
    </>
  )
}

function PastFrame({ index }: { index: number }) {
  return (
      <div data-quiet data-pan={index} className={`${GLASS_BOX} w-[min(88vw,600px)]`} style={WAITING(index)}>
        <StoryBody />
      </div>
  )
}

/* ---------------------------------------------------------------------------
 * The project rail — Present's three cards, as a horizontally scrollable strip
 * rather than a fixed 3-column grid (Melvin, 2026-08-10: "in the present slide
 * the adjustment is weird when I split screen on my laptop... same problem on
 * phone, we need to figure something out for it").
 *
 * WHY A GRID BROKE ON THOSE WIDTHS: `md:grid-cols-3` is a binary switch — below
 * `md` it's one column (fine), at/above `md` it's forced to exactly three
 * columns regardless of how much room there actually is. A split-screened
 * laptop or a landscape phone can land ABOVE the `md` breakpoint while still
 * being too narrow for three real columns, so the grid crammed them anyway.
 * There is no single breakpoint that fixes this — the failure is continuous,
 * not discrete.
 *
 * So this isn't a grid: it's an `overflow-x: auto` strip with scroll-snap
 * (`.project-rail`). However much width is actually available, that many
 * cards (or fractions of a card, snapped) show at once, and the rest is a
 * normal horizontal scroll — the same fix at every width, not a table of
 * breakpoints. On a wide desktop viewport all three cards fit and there is
 * nothing to scroll, so this looks IDENTICAL to the old grid there; it only
 * changes behaviour exactly where the grid was breaking.
 *
 * ARROW CONTROLS: also the explicit ask ("a feature only for that glass box in
 * the present slide to scroll like a left and right arrow key on the left and
 * right side of the box respectively") — solved by the SAME mechanism as the
 * responsive fix, not a separate feature bolted on. Two circular buttons sit
 * on the rail's own left/right edges (kept INSIDE `.slide-glass`'s
 * `overflow: hidden`, not hanging off it — see index.css) and each scrolls by
 * one card width; a real ArrowLeft/ArrowRight keydown handler on the rail does
 * the same. Both are hidden at the end they'd scroll toward, via a live
 * scroll-position check, so you're never shown a control that does nothing.
 * ------------------------------------------------------------------------ */
function ProjectRail() {
  const railRef = useRef<HTMLDivElement>(null)
  // Holds the in-flight scroll animation frame so a new click cancels the old
  // one instead of two tweens fighting over scrollLeft.
  const scrollAnimRef = useRef<number | null>(null)
  const [canLeft, setCanLeft] = useState(false)
  const [canRight, setCanRight] = useState(false)

  const updateEdges = () => {
    const el = railRef.current
    if (!el) return
    // 2px slop absorbs sub-pixel scroll-end rounding some browsers produce.
    setCanLeft(el.scrollLeft > 2)
    setCanRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 2)
  }

  /* THE ALIGNMENT RULE, measured at runtime instead of hardcoded.
   *
   * Melvin's requirement: every card's tag row must START at the same Y, "even
   * if one card has more space". Two earlier attempts got this wrong:
   *   - `flex-1` on the blurb only pins the card's BOTTOM, so cards whose tag
   *     lists wrap to different line counts still started their tags at
   *     different heights.
   *   - a fixed `min-height: 16.5em` in CSS did align them, but the value was
   *     an ESTIMATE of the worst case. Measured live it was 206px while the
   *     tallest blurb actually needed ~142px, so every card carried ~64px of
   *     dead space — which is what pushed the whole box past the viewport and
   *     clipped the tech stack off the bottom on his laptop.
   *
   * A single constant cannot be right at every width, because how many lines
   * a blurb wraps to depends on the card width, which is itself a responsive
   * formula. So: measure the tallest blurb at the CURRENT width and pin all
   * of them to exactly that. Perfect alignment, zero wasted pixels, and it
   * re-solves itself whenever the box resizes. */
  const equalizeRows = () => {
    const el = railRef.current
    if (!el) return
    for (const sel of ['.card-name', '.card-blurb']) {
      const nodes = [...el.querySelectorAll<HTMLElement>(sel)]
      if (!nodes.length) continue
      // Release first, so the measurement reads natural height rather than
      // whatever we pinned on the previous pass.
      for (const n of nodes) n.style.minHeight = ''
      const tallest = Math.max(...nodes.map((n) => n.getBoundingClientRect().height))
      for (const n of nodes) n.style.minHeight = `${Math.ceil(tallest)}px`
    }
  }

  useEffect(() => {
    const el = railRef.current
    if (!el) return
    updateEdges()
    equalizeRows()
    el.addEventListener('scroll', updateEdges, { passive: true })

    // A ResizeObserver, not a `resize` listener: this needs to react to the
    // BOX shrinking (e.g. entering split-screen) even though the window
    // itself never fired a resize event.
    //
    // Width-gated on purpose: equalizeRows CHANGES the rail's height, which
    // would re-trigger this observer and could oscillate. Card wrapping only
    // depends on WIDTH, so ignoring pure height changes both fixes that and
    // skips work that couldn't have changed the answer.
    let lastWidth = el.getBoundingClientRect().width
    const ro = new ResizeObserver((entries) => {
      updateEdges()
      const w = entries[0].contentRect.width
      if (Math.abs(w - lastWidth) < 1) return
      lastWidth = w
      equalizeRows()
    })
    ro.observe(el)

    // Web fonts land after first paint and re-wrap the text under us, so the
    // first measurement can be taken against fallback metrics. Re-run once
    // fonts are actually ready.
    document.fonts?.ready.then(equalizeRows).catch(() => {})

    return () => {
      el.removeEventListener('scroll', updateEdges)
      ro.disconnect()
      if (scrollAnimRef.current !== null) cancelAnimationFrame(scrollAnimRef.current)
    }
  }, [])

  const scrollByCard = (dir: 1 | -1) => {
    const el = railRef.current
    if (!el) return
    const card = el.querySelector<HTMLElement>('[data-project-card]')
    // Read the LIVE computed gap rather than a hardcoded constant — the gap
    // is now a responsive clamp() (see .project-rail in index.css), not a
    // fixed Tailwind `gap-5`, so a constant here would drift out of sync with
    // whatever the current viewport actually renders.
    const gap = el ? parseFloat(getComputedStyle(el).columnGap || '0') : 0
    const amount = card ? card.getBoundingClientRect().width + gap : el.clientWidth * 0.8

    // WHY NOT `el.scrollBy({ behavior: 'smooth' })`: Lenis (our smooth-scroll
    // library) is active on the page, and it swallows native smooth scrolls —
    // a `behavior: 'smooth'` call resolves to ZERO movement here, which is why
    // the arrows silently did nothing. `behavior: 'instant'` works, but a hard
    // jump is off-brand. So we animate scrollLeft ourselves with rAF, which
    // Lenis does not touch (it only manages the root scroller, not this inner
    // element). Reduced motion gets the instant jump.
    const maxLeft = el.scrollWidth - el.clientWidth
    const target = Math.max(0, Math.min(maxLeft, el.scrollLeft + dir * amount))

    if (scrollAnimRef.current !== null) cancelAnimationFrame(scrollAnimRef.current)

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.scrollLeft = target
      return
    }

    const start = el.scrollLeft
    const startTime = performance.now()
    const duration = 500
    // easeOutCubic — fast out, gentle settle, in the spirit of the site's
    // ease-out-expo without pulling in a dependency.
    const ease = (t: number) => 1 - Math.pow(1 - t, 3)
    const step = (now: number) => {
      const p = Math.min(1, (now - startTime) / duration)
      el.scrollLeft = start + (target - start) * ease(p)
      if (p < 1) scrollAnimRef.current = requestAnimationFrame(step)
      else scrollAnimRef.current = null
    }
    scrollAnimRef.current = requestAnimationFrame(step)
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      scrollByCard(1)
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      scrollByCard(-1)
    }
  }

  return (
    // NOT `relative`. The arrows below are positioned against the nearest
    // positioned ancestor. Measured 2026-11-28: that is the `.frame-item`
    // wrapper round this rail (its translateY makes it one), not the glass box,
    // so they centre on the rail. Under reduced motion `.frame-item` has no
    // transform and they fall back to the box round the content.
    <div className="mt-8">
      {/* Both arrows are ALWAYS rendered so the carousel affordance is visible
          from the start (Melvin, 2026-08-12: "I dont see the left and right
          arrows... it simply does not exist"). They were previously mounted only
          when scrollable, so on wide screens where the cards fit they never
          appeared at all. Now they dim + disable at each end instead of
          vanishing. The cards are sized to overflow (see .project-rail in
          index.css) so there is always something to scroll to. */}
      <button
        ref={slime.arrow}
        data-slime
        data-line
        type="button"
        onClick={() => scrollByCard(-1)}
        disabled={!canLeft}
        aria-label="Scroll to the previous project"
        className="project-rail-arrow project-rail-arrow-left"
      >
        <span aria-hidden>‹</span>
      </button>
      <button
        ref={slime.arrow}
        data-slime
        data-line
        type="button"
        onClick={() => scrollByCard(1)}
        disabled={!canRight}
        aria-label="Scroll to the next project"
        className="project-rail-arrow project-rail-arrow-right"
      >
        <span aria-hidden>›</span>
      </button>

      <div
        ref={railRef}
        role="group"
        aria-label="Projects — use the left and right arrow keys to scroll"
        tabIndex={0}
        onKeyDown={onKeyDown}
        className="project-rail"
      >
        {PROJECTS.map((p) => (
          /* No card chrome: a translucent bordered box INSIDE a translucent
             bordered panel reads as muddy nesting, and is the "cards on cards"
             look that makes a page feel templated. Only the preview well
             carries a surface. */
          <article key={p.name} data-project-card data-line className="flex flex-col text-left">
            {/* Picture + name are the "open this project" action. A card shows a
                picture only when a real one exists (2026-11-26): the lettered
                "Preview" boxes read as unfinished. */}
            <ProjectLinkWrap href={p.href} name={p.name}>
              {p.image ? (
                <img
                  src={p.image}
                  alt=""
                  loading="lazy"
                  className="mb-4 aspect-[16/7] w-full rounded-lg bg-white/[0.045] object-cover sm:aspect-[16/10]"
                />
              ) : (
                // Holding cover until the real picture arrives, so all eight
                // cards share one shape (2026-11-28).
                <div aria-hidden className="card-cover mb-4 flex aspect-[16/7] w-full items-center justify-center rounded-lg sm:aspect-[16/10]">
                  <span>{p.coverNote ?? p.name}</span>
                </div>
              )}
              <h3 className="card-name font-display group-hover/card:text-accent text-xl text-white transition-colors duration-300">
                {p.name} <span aria-hidden className="text-accent text-sm">↗</span>
              </h3>
            </ProjectLinkWrap>

            {/* NOT `flex-1` anymore — see .card-blurb in index.css for why:
                a flex-grow blurb only pins the BOTTOM of the tags to a common
                line, not the TOP, so cards whose tags wrap to a different
                number of lines still started their tag row at different
                heights (Melvin, 2026-08-11, via the hero layout editor: "the
                starting point of all bullet points needs to be the same in
                terms of the co-ordinates"). A fixed min-height on the blurb
                itself is what actually guarantees that. */}
            <p className="card-blurb mt-2 text-[12.5px] leading-relaxed text-white/80">{p.blurb}</p>

            <TagThread items={p.stack} compact />
          </article>
        ))}
      </div>
    </div>
  )
}

/** A card's link: pages on this site stay in the tab, everything else opens a new one. */
function ProjectLinkWrap({ href, name, children }: { href: string; name: string; children: React.ReactNode }) {
  const cls = 'group/card ease-out-expo -m-1 block rounded-lg p-1 transition-opacity duration-300 hover:opacity-90'
  return href.startsWith('/') ? (
    <Link to={href} aria-label={`Explore ${name}`} className={cls}>
      {children}
    </Link>
  ) : (
    <a href={href} target="_blank" rel="noopener noreferrer" aria-label={`Explore ${name}`} className={cls}>
      {children}
    </a>
  )
}

/* ---------------------------------------------------------------------------
 * Frame 2 — The Present. Featured project cards inside the glass box.
 * ------------------------------------------------------------------------ */
function ProjectsBody() {
  return (
    <>
      <h2
        data-line
        className="frame-title frame-item font-display text-[2.2rem] tracking-[-0.015em] leading-[0.95] sm:text-[clamp(2.6rem,7vw,5.2rem)]"
        style={FI(0)}
      >
        Projects
      </h2>
      {/* Full glass-box width, NOT max-w-xl (Melvin, 2026-08-11: "make it
          cover the entire tab... it needs to uniformly cover the entire
          glass box. That way we'll have more space to push the project
          cards up"). The narrow measure was costing a wrapped line or two
          of pure height in a frame that has none to spare — widening it is
          the cheapest vertical space on this slide. */}
      <p
        data-line
        className="ph-prose frame-item mt-4 text-[12px] leading-[1.6] text-white/85 sm:text-[13px] sm:leading-relaxed"
        style={FI(0.12)}
      >
        A quick look at what I’m building right now. Everything I’ve made, from hackathons to
        research, is on the{' '}
        <Link to="/work" className="beyond-link">
          Work page
        </Link>
        .
      </p>

      {/* Never `transform: none` on this wrapper: it is what the rail arrows
          are positioned against (see ProjectRail). */}
      <div className="frame-item" style={FI(0.24)}>
        <ProjectRail />
      </div>
    </>
  )
}

function PresentFrame({ index }: { index: number }) {
  // `relative` is for reduced motion, where `.frame-item` drops its transform
  // and the rail arrows fall back to this box (see ProjectRail).
  return (
      <div data-quiet data-pan={index} className={`${GLASS_BOX} relative w-[min(94vw,1060px)]`} style={WAITING(index)}>
        <ProjectsBody />
      </div>
  )
}

/* ---------------------------------------------------------------------------
 * Frame 3 — The Future. Ambition + the areas he's exploring.
 * ------------------------------------------------------------------------ */
function VisionBody() {
  return (
    <>
      <h2
        data-line
        className="frame-title frame-item font-display text-[2.2rem] tracking-[-0.015em] leading-[0.95] sm:text-[clamp(2.6rem,7vw,5.2rem)]"
        style={FI(0)}
      >
        Vision
      </h2>
      <div className={`${PROSE_STACK} frame-item`} style={FI(0.12)}>
        <p data-line>
          I want to build intelligent systems that move past the screen, systems that can perceive
          the world, reason about it, and act within it.
        </p>
        <p data-line>
          I'm especially drawn to computer vision, applied machine learning, robotics, world
          models, and systems that connect vision, language, and action. Longer term I want to
          bring AI into fields like robotics, neurotechnology, aerospace, and scientific discovery.
        </p>
        <p data-line>
          The goal is to turn new research into things that are genuinely useful and reliable, and
          eventually to build systems that make hard technology feel more capable, more open, and
          more human.
        </p>
      </div>

      {/* Not bordered pills — see TagThread.tsx for why (chips make ten
          equal-weight nouns look like filter controls you can click, the
          most templated element on any portfolio). Same accent-thread
          treatment as the Present cards' stack, so both slides carry ONE
          considered version of "a short word list", not two designs. */}
      <div data-line className="frame-item" style={FI(0.24)}>
        <p className="label mt-7">Areas I'm exploring</p>
        <TagThread items={AREAS} />
      </div>
      <Link data-line to="/vision" className="arrow-link frame-item mt-6 inline-block text-[13px] tracking-wide" style={FI(0.3)}>
        Explore the vision{' '}
        <span className="arrow" aria-hidden>
          →
        </span>
      </Link>
    </>
  )
}

function FutureFrame({ index }: { index: number }) {
  return (
      <div data-quiet data-pan={index} className={`${GLASS_BOX} w-[min(90vw,680px)]`} style={WAITING(index)}>
        <VisionBody />
      </div>
  )
}

/** Phones: room kept clear above a text frame (the logo and the CM menu button) and below it (the page dots), in px. */
const FIT_TOP = 66
const FIT_BOTTOM = 52
/** The same, on a phone lying on its side, where height is scarce. */
const SIDE_TOP = 58
const SIDE_BOTTOM = 34
/** The smallest a frame is ever scaled to. 0.72 until 2026-12-02: a tall frame
 *  (Vision) was shrunk to 72 to 80% on every short screen, a real iPhone with
 *  its browser bars up included, so its 14 to 16px text read as 10 to 12px and
 *  any larger text size only got shrunk again. Now a frame gives up at most 6%;
 *  one that is still taller than the band SLIDES THROUGH it while it is held
 *  (see runPan). */
const FIT_FLOOR = 0.94
/** How far in from the band's edge a sliding frame's text fades out, px. */
const SLIDE_FADE = 28

/* THE PAN (phones, and ?pane=old). Each frame's own root ([data-pan]) is
 * translated to `index × step − pan × step`, so frame k is dead-centre when the
 * pan reaches k and the frames march past one viewport apart.
 *
 * Why per-element and not one strip: it began as a CSS-glass rule (a
 * transformed ancestor flattened the panel's backdrop-filter). The glass is
 * WebGL now and does not care, but each frame still moves on its own, and the
 * preview box styles that do use a backdrop-filter still need it.
 *
 * `step` is the container's own width, not 100vw: 100vw includes the
 * scrollbar, which would drift the frames a few px off-centre per step.
 * Returns its cleanup. */
function runPan(root: HTMLElement): () => void {
  const panes = Array.from(root.querySelectorAll<HTMLElement>('[data-pan]'))
  const LAST = BEAT_COUNT - 1
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let raf = 0
  const tick = () => {
    const step = root.clientWidth || window.innerWidth
    // Phones hold each frame centred and slide only in the gap between (heroScroll.ts).
    const linear = heroScroll.progress * LAST
    const phoneNow = isPhoneWidth()
    const centre = framePan(linear)
    const x = centre * step
    // PHONES: FIT EVERY TEXT FRAME TO THE SCREEN (2026-11-24). The frames are
    // pinned with overflow hidden, so a frame taller than the screen was cut off
    // at the top and ran under the menu, with no way to scroll to the rest. A
    // real iPhone shows about 660px of height with its browser bars up, far less
    // than the 844 a simulator assumes. So on phones each text frame is centred
    // in the band between the logo and the page dots and, only if it is still
    // taller than that band, scaled down to fit (never below FIT_FLOOR).
    const fit = phoneNow && root.clientHeight > 0
    const side = root.clientWidth >= 480 && root.clientHeight < 500
    const fitTop = side ? SIDE_TOP : FIT_TOP
    const fitBottom = side ? SIDE_BOTTOM : FIT_BOTTOM
    const band = root.clientHeight - fitTop - fitBottom
    for (const el of panes) {
      const k = Number(el.dataset.pan)
      if (fit && k > 0) {
        const h0 = Math.max(1, el.offsetHeight)
        const s = Math.max(FIT_FLOOR, Math.min(1, band / h0))
        // Still taller than the band: slide through it. A frame is held centred
        // while the scroll is within PHONE_HOLD either side of it (heroScroll.ts);
        // over that stretch it travels from its top edge on the band's top to its
        // bottom edge on the band's bottom. The last frame is only held on the way
        // in (the exit to Contact follows it), so it uses that half alone.
        const over = Math.max(0, h0 * s - band)
        let y = (fitTop - fitBottom) / 2
        if (over > 1) {
          const from = k - PHONE_HOLD
          const span = k === LAST ? PHONE_HOLD : 2 * PHONE_HOLD
          const hp = Math.min(1, Math.max(0, (linear - from) / span))
          const e = reduced ? 0 : hp * hp * (3 - 2 * hp)
          y += over / 2 - over * e
          // What has left the band fades out, so text never runs under the menu
          // button or the page dots. Lengths are in the frame's own (unscaled) px.
          const cutT = (over * e) / s
          const cutB = (over * (1 - e)) / s
          el.style.setProperty('--cut-t', `${cutT.toFixed(1)}px`)
          el.style.setProperty('--cut-b', `${cutB.toFixed(1)}px`)
          el.style.setProperty('--fade-t', `${Math.min(SLIDE_FADE, cutT).toFixed(1)}px`)
          el.style.setProperty('--fade-b', `${Math.min(SLIDE_FADE, cutB).toFixed(1)}px`)
          if (el.dataset.tall === undefined) el.dataset.tall = ''
        } else if (el.dataset.tall !== undefined) {
          delete el.dataset.tall
        }
        el.style.transform = `translate3d(${k * step - x}px,${y.toFixed(1)}px,0) scale(${s.toFixed(3)})`
      } else {
        el.style.transform = `translate3d(${k * step - x}px,0,0)`
      }
      // `--fin`: 1 when this frame is centred, 0 once it is ~60% of a frame
      // away. The `.frame-item` children fade and lift off it (index.css),
      // so a frame's content arrives as it slides in and leaves as it
      // slides out, scrubbed by scroll rather than timed. Reduced motion
      // keeps everything at full opacity; the pan itself still runs.
      const d = Math.abs(k - centre)
      el.style.setProperty('--fin', reduced ? '1' : Math.max(0, 1 - d * 1.65).toFixed(3))
    }
    raf = requestAnimationFrame(tick)
  }
  raf = requestAnimationFrame(tick)
  return () => cancelAnimationFrame(raf)
}

/** Preview links only: `?pane=old` shows the sliding frames on a wide screen
 *  too, for a same-build before and after. The public domain never sees it. */
const PANE_OLD = isPreview && typeof location !== 'undefined' && new URLSearchParams(location.search).get('pane') === 'old'

/** The desktop pane's three contents, in reading (and dot) order. Each keeps
 *  the width and padding its own sliding pane had. */
const LAYERS = [
  // Projects leaves a mask's width free at each side on laptop screens (Melvin,
  // 2026-11-29: the masks were hidden behind it at 1036 px). A mask is about
  // 18% of the screen height wide, so 21vh a side; never under 60vw.
  { k: 1, width: 'w-[min(94vw,1060px)] md:w-[min(94vw,1060px,max(60vw,calc(100vw_-_42vh)))]', Body: ProjectsBody },
  { k: 2, width: 'w-[min(90vw,680px)]', Body: VisionBody },
  { k: 3, width: 'w-[min(88vw,600px)]', Body: StoryBody },
]

export function HeroBeats() {
  const frame = useHeroFrame()
  const rootRef = useRef<HTMLDivElement>(null)
  // Phones keep the sliding frames (the phone gets its own round later).
  const old = useIsPhone() || PANE_OLD

  // One loop positions everything; crossing 768px swaps it with the tree, so no
  // element is ever left that nobody positions.
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    return old ? runPan(root) : runPaneStage(root)
  }, [old])

  return (
    <>
      <HeroClockRail />

      {/* Stacked full-bleed cells. NOTHING here may get transform / filter /
          opacity / will-change (see the file header). `overflow-clip` on wide
          screens: a clip box can never be scrolled sideways by focus. */}
      <div ref={rootRef} className={`absolute inset-0 z-10 ${old ? 'overflow-hidden' : 'overflow-clip'}`}>
        {/* First child, same key in both trees: the liquid name never remounts. */}
        <div
          key="identity"
          aria-hidden={frame !== 0}
          inert={!old && frame !== 0}
          className={`absolute inset-0 flex items-center justify-center px-6 ${frame === 0 ? '' : 'pointer-events-none'}`}
        >
          <IdentityFrame index={0} />
        </div>
        {old ? (
          FRAMES.slice(1).map((f, j) => {
            const i = j + 1
            return (
              <div
                key={f.id}
                aria-hidden={i !== frame}
                className={`absolute inset-0 flex items-center justify-center px-6 ${
                  i === frame ? '' : 'pointer-events-none'
                }`}
              >
                {i === 1 ? <PresentFrame index={i} /> : i === 2 ? <FutureFrame index={i} /> : <PastFrame index={i} />}
              </div>
            )
          })
        ) : (
          <div key="pane" className="pointer-events-none absolute inset-0 flex items-center justify-center px-6">
            {/* The one glass hook and the one snake wipe. The contents never
                carry text-box, data-quiet or data-pan. Hidden contents are
                inert and aria-hidden, so focus and screen readers only ever
                reach the stop on screen. */}
            <div data-hero-pane data-quiet className="slide-glass text-box hero-pane pointer-events-auto">
              {LAYERS.map(({ k, width, Body }) => (
                <div
                  key={k}
                  data-layer={k}
                  aria-hidden={frame !== k}
                  inert={frame !== k}
                  className={`pane-layer ${PANE_PAD} ${width}`}
                >
                  <Body />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <FrameDots active={frame} />
    </>
  )
}
