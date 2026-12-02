/* ============================================================================
 * projects.ts — the three featured projects on the hero's "Present" frame
 * ----------------------------------------------------------------------------
 * Kept as data (not hard-coded JSX) so the card layout stays uniform and the
 * same list can feed the Work page later.
 *
 * BLURB LENGTH IS A HARD RULE (Melvin, 2026-08-11, after seeing the Present
 * frame overflow the viewport on his laptop and clip the tech stack off the
 * bottom): "the project card summary needs to only cover the important parts
 * and just give people the introduction... only in the detailed projects page
 * people can read what actually it was."
 *
 * So a card blurb is roughly 2 short sentences / ~180 characters, which wraps
 * to about 4 lines at the card widths this rail actually uses. It answers
 * "what is it, and why should I care" and stops. Anything longer — the
 * origin story, what it meant, the full stack rationale — belongs on the
 * project's own page, not here. Measured, not guessed: the Present glass box
 * was 774px tall against a 770px viewport before this trim, and the card
 * blurb block was the single biggest line item in it.
 *
 * Card ALIGNMENT (every card's tag row starting at the same Y) is handled at
 * runtime in HeroBeats.tsx's ProjectRail, NOT by a fixed height here — see
 * the comment there for why a hardcoded min-height was the wrong tool.
 *
 * `tentative: true` flags copy/stack that is a placeholder direction, not
 * confirmed. `href: ''` renders the card as non-clickable until a target
 * (repo / live demo) is supplied — see HeroBeats.tsx's ProjectRail.
 * ========================================================================= */

export type Project = {
  name: string
  blurb: string
  stack: string[]
  href: string
  /** A real picture under /public. Absent means the card has no picture box. */
  image?: string
  /** Words for the cover while there is no picture (default: the name). */
  coverNote?: string
  /** True while the copy/stack is a placeholder awaiting real details. */
  tentative?: boolean
}

// All eight (Melvin, 2026-11-28: "it needs to be all my projects, scrollable").
// The first four were his 2026-11-26 picks; real pictures replace the covers later.
export const PROJECTS: Project[] = [
  {
    // CONFIDENTIAL: what it does only, never how it is built or its tools.
    // The chips below are deliberately not a tech stack. See work.ts.
    name: 'Otto',
    blurb:
      'The system I built to run the routine side of my work: email, scheduling, documents, research and outreach. In daily use since July 2026. How it works stays private.',
    stack: ['Personal automation', 'AI', 'In daily use'],
    href: '/work',
    image: '/work/otto.svg',
  },
  {
    name: 'ADE',
    blurb:
      'A team of AI agents that live on your desktop as small 3D animals. You talk to one, it hands out the work, and a warden approves every action. Three prizes at Hack Dearborn 5.',
    stack: ['Electron', 'React', 'TypeScript', 'Three.js'],
    href: 'https://devpost.com/software/agentique-desktop-ecosystem',
    image: '/work/ade.svg',
  },
  {
    name: 'Lingo',
    blurb:
      'An AI layer between two people texting that explains idioms, grammar and cultural references. Won the Roots and Renewal track at SpartaHack 11.',
    stack: ['React', 'FastAPI', 'Gemini', 'OpenRouter'],
    href: 'https://devpost.com/software/culture-bridge',
    image: '/work/lingo.svg',
  },
  {
    name: 'Manas',
    blurb:
      'A desktop console that runs four real space simulations in one window, driven from a terminal. Every visual is computed from physics, not animated.',
    stack: ['TypeScript', 'WebGL2', 'GLSL', 'Tauri 2'],
    href: 'https://github.com/melvinchirag/Manas',
    image: '/work/manas.svg',
  },
  {
    name: 'EventOS',
    blurb:
      'A multi agent platform for running large events. You type one command and specialized AI agents handle sponsors, marketing, timelines and compliance in parallel.',
    stack: ['React', 'FastAPI', 'Gemini', 'MongoDB'],
    href: 'https://devpost.com/software/eventsos',
  },
  {
    name: 'Shadow',
    blurb:
      'Point a webcam at your hands and it speaks the sign. Sign language to a full sentence to speech in one pass, and the seed of Osiris.',
    stack: ['Python', 'OpenCV', 'OpenRouter'],
    href: 'https://devpost.com/software/shadow-rzgiuj',
  },
  {
    name: 'Osiris',
    blurb:
      'My flagship. A computer vision system built on V-JEPA family models and world models, aimed across different domains. Details stay private for now.',
    stack: ['Computer Vision', 'V-JEPA', 'World Models'],
    href: '/work',
    coverNote: 'Confidential',
  },
  {
    name: 'Portfolio',
    blurb:
      'The site you are on. An interactive WebGL experience built by hand, where every major visual is custom, from the shaders to the scroll physics.',
    stack: ['React', 'TypeScript', 'Three.js', 'GLSL'],
    href: 'https://github.com/melvinchirag/Portfolio',
  },
]
