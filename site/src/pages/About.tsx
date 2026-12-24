import { useEffect } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Reveal } from '../components/Reveal'
import { usePageMeta } from '../hooks/usePageMeta'

gsap.registerPlugin(ScrollTrigger)

// ─── Data ────────────────────────────────────────────────────────────────────

const MILESTONES = [
  {
    year: '2002 — 2020',
    title: 'Kuwait',
    description:
      'Born and raised in the Gulf. The first chapter, the only home I knew for eighteen years.',
  },
  {
    year: '2020 — 2022',
    title: 'India',
    description:
      'Junior and senior years of high school. Relocated for the final stretch of early education before making the jump overseas.',
  },
  {
    year: 'Fall 2022 — Summer 2025',
    title: 'Henry Ford College',
    description:
      'Landed in Michigan. Started the CS degree, found the craft, and built the foundation that made the transfer possible.',
  },
  {
    year: 'Fall 2025 — Present',
    title: 'Eastern Michigan University',
    description:
      'Transferred in as a junior, concentrating in AI/ML. Vice president of GDG on Campus, vice president and finance lead of Hack The Nest (EMU’s first hackathon), and founder of SPARC, a student society for building and research.',
  },
]

// The snake path connects L1->R1, R1->R2, R2->L2, L2->L3, L3->R3
// We order the array so that the visual zig-zag traces the logical reading order.
const THREADS = [
  {
    year: 'Language',
    title: 'Telugu, Hindi & English',
    description: 'Three countries, three ways of seeing things. Telugu and Hindi at home, English everywhere else.',
  }, // L1 (0)
  {
    year: 'Craft',
    title: 'Storytelling & Film',
    description: 'A long-standing pull toward filmmaking and structure. Why this site is built the way it is.',
  }, // R1 (1)
  {
    year: 'Practice',
    title: 'Shipping & building',
    description: 'Hackathons, side projects, leadership — the habit of finishing is the practice I keep coming back to.',
  }, // L2 (2) - Read fourth
  {
    year: 'Curiosity',
    title: 'The wide edges',
    description: `Astrophysics, neuro-tech, aerospace — fields I read and study, even if not yet building in them.`,
  }, // R2 (3) - Read third
  {
    year: 'People',
    title: 'Rooms full of builders',
    description: 'GDG, the AI Club, the hackathon crew — the best part of the work is always the people around it.',
  }, // L3 (4)
  {
    year: 'Now',
    title: 'Momentum & depth',
    description: 'A challenging first semester at EMU turned into momentum. Fewer things, done better.',
  }, // R3 (5)
]

// ─── Sub-components ───────────────────────────────────────────────────────────

function Card({
  year,
  title,
  description,
  className = '',
}: {
  year: string
  title: string
  description: string
  className?: string
}) {
  return (
    <div className={`sync-glass-rect flex flex-col ph-card gap-2 rounded-2xl border border-white/10 p-6 ${className}`}>
      <span className="font-display text-2xl text-sand/60 md:text-3xl">{year}</span>
      <h3 className="text-base font-medium tracking-wide text-white">{title}</h3>
      <p className="ph-prose mt-1 text-[13px] leading-relaxed text-white/85">{description}</p>
    </div>
  )
}



// ─── Abstract Threads Layout ─────────────────────────────────────────────

function AbstractThreads({ items }: { items: typeof THREADS }) {
  return (
    <div className="relative z-10 flex w-full flex-col gap-12 py-8 md:gap-16">
      {items.map((item, i) => {
        // i % 2 === 0 -> Left aligned
        // i % 2 === 1 -> Center aligned; on phones, against the right margin. The fixed
        // indent pushed these cards past the edge of any phone under 368px (2026-12-24),
        // which widened the page and slid the CM menu half off the screen.
        const alignClass = i % 2 === 0 ? 'self-start' : 'self-start ml-16 phone:ml-0 phone:self-end md:ml-[320px]'
        return (
          <Reveal key={item.title} delay={(i % 2) * 90} className={`w-full max-w-[280px] phone:w-[calc(100%-1.75rem)] phone:max-w-[340px] md:max-w-[320px] ${alignClass}`}>
            <Card {...item} />
          </Reveal>
        )
      })}
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export function About() {
  usePageMeta(
    'About',
    '/about',
    'Who Melvin Chirag Karupati is: born in Hyderabad, raised in Kuwait, now studying computer science at Eastern Michigan University and helping run Hack The Nest as its vice president.',
  )
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  return (
    <div className="ph-page relative z-10 w-full px-6 pt-32 pb-40 md:px-10">
      {/* Calms the video so the words win (2026-11-26). Behind the text, above the canvas. */}
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 bg-[#060102]/70" />
      {/* ── SECTION 1: "Get to know me !" — header left, milestone cards right ── */}
      <div className="grid grid-cols-1 gap-0 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="max-w-2xl flex flex-col items-center justify-center">
          <Reveal as="header" className="text-box ph-card p-6">
            <h1 className="ph-page-title display-wide font-display text-5xl leading-[0.95] font-bold tracking-tight text-white md:text-7xl">
              Get to know me
            </h1>
            <p className="ph-prose mt-6 max-w-sm text-sm leading-relaxed text-white/80">
              Three countries, two colleges, one habit: building things until they work.
            </p>
          </Reveal>
          {/* The square "Coming soon" box that sat here (a photo slot) was
              removed 2026-10-29: no placeholders on the live site. Put a real
              photo back here when Melvin supplies one. */}
        </div>

        {/* Right column — milestone cards */}
        <div className="w-full mt-16 md:mt-0 md:pl-8">
          <div className="relative z-10 flex w-full flex-col gap-12 md:gap-16">
            {MILESTONES.map((m, i) => {
              const alignClass = i % 2 === 0 ? 'self-start' : 'self-end'
              return (
                <Reveal key={m.title} delay={(i % 2) * 90} className={`w-full max-w-[280px] phone:w-[calc(100%-1.75rem)] phone:max-w-[340px] md:max-w-[320px] ${alignClass}`}>
                  <Card {...m} />
                </Reveal>
              )
            })}
          </div>
        </div>
      </div>

      {/* ── SECTION 2: "Get to know me even more" — left-dominant threads ── */}
      <div className="mt-32 grid grid-cols-1 gap-0 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        {/* Left column — threads content */}
        <div className="max-w-2xl">
          <Reveal className="text-box ph-card mb-16 p-6">
            <p className="label">The threads</p>
            <h2 className="display-wide mt-4 flex flex-wrap items-center font-display text-4xl leading-[1.05] font-bold text-white md:text-5xl">
              Get to know me even more
            </h2>
            <p className="ph-prose mt-4 max-w-sm text-sm leading-relaxed text-white/80">
              The through-lines that do not fit into a single year &mdash; the interests, disciplines,
              and practices that shape the direction of the journey.
            </p>
          </Reveal>

          {/* Act II — the abstract non-linear threads */}
          <AbstractThreads items={THREADS} />

          {/* Closing */}
          <Reveal className="text-box ph-card mt-40 p-6">
            <p className="font-display text-3xl text-white/60 md:text-4xl">The work continues.</p>
            <p className="ph-prose mt-3 text-sm text-white/65">Building the next chapter.</p>
          </Reveal>
        </div>
        {/* The second "Coming soon" square (right column) was removed
            2026-10-29. The grid keeps two columns so the threads stay in the
            left half, against the video, as designed. */}
      </div>
    </div>
  )
}
