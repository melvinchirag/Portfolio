/* ============================================================================
 * renderQuality.ts: how hard the big WebGL layers may push THIS machine
 * ----------------------------------------------------------------------------
 * 2026-11-30, Melvin: "everytime I load the site the first 15 secs is always
 * lagging ... and then the hero page is lagged too." Measured on his laptop
 * (AMD Radeon integrated graphics, 1.25x screen): about 30 frames a second in
 * the hero, because every full-screen layer drew at full screen resolution, the
 * main scene with 8x multisampling on top, on a chip built into the processor.
 * The old quality guess (hooks/useQualityTier.ts) went by CPU cores, so a
 * 12-core laptop counted as "high", and the main scene never used it anyway.
 *
 * Two parts:
 *  1. THE CHIP. Read once at start from WebGL's renderer string. A separate
 *     graphics card (NVIDIA, Radeon RX, Arc) or an Apple chip is 'high'; a chip
 *     built into the processor (Intel UHD/Iris, AMD "Radeon(TM) Graphics") is
 *     'mid'; a software renderer is 'low'. Unknown counts as 'high': the guard
 *     below catches it if that was wrong.
 *  2. THE GUARD (QualityGuard in GlobalScene.tsx) watches the real frame rate
 *     once the opening is over and moves `renderQuality.scale` down a step when
 *     the hero runs slow, and back up when there is room. Every big layer reads
 *     `layerDpr()`, so they all follow.
 *
 * Small canvases (the liquid name, the menu beads) keep full sharpness: they
 * cost little and they are text.
 * ========================================================================= */

export type GpuTier = 'high' | 'mid' | 'low'

const GPU_KEY = 'melvin:gpu'

function detect(): { renderer: string; tier: GpuTier } {
  let renderer = ''
  // Remembered from the first visit: making a WebGL context just to read its
  // name cost ~0.3 s at the very start of the page.
  try {
    renderer = localStorage.getItem(GPU_KEY) || ''
  } catch {
    /* storage blocked: read it below */
  }
  if (!renderer) try {
    const c = document.createElement('canvas')
    const gl = c.getContext('webgl')
    if (gl) {
      const ext = gl.getExtension('WEBGL_debug_renderer_info')
      renderer = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '')
      gl.getExtension('WEBGL_lose_context')?.loseContext()
      if (renderer) localStorage.setItem(GPU_KEY, renderer)
    }
  } catch {
    /* no WebGL at all: the layers handle that themselves */
  }
  const r = renderer.toLowerCase()
  let tier: GpuTier = 'high'
  if (/swiftshader|llvmpipe|software|basic render/.test(r)) tier = 'low'
  else if (/nvidia|geforce|rtx|gtx|quadro|radeon rx|radeon pro|arc\(tm\) a|arc a\d|apple/.test(r)) tier = 'high'
  else if (/intel|radeon\(tm\) graphics|radeon graphics|vega \d|mali|adreno|powervr/.test(r)) tier = 'mid'
  return { renderer, tier }
}

export const gpu = typeof window === 'undefined' ? { renderer: '', tier: 'high' as GpuTier } : detect()

/** Highest pixel ratio a full-screen layer may use on each kind of chip. */
const CAP: Record<GpuTier, number> = { high: 2, mid: 1, low: 0.75 }

/** The guard's steps, as a share of the cap. */
export const SCALE_STEPS = [1, 0.85, 0.72, 0.62]

export const renderQuality = {
  /** Current step of SCALE_STEPS (0 = full). Moved by the guard only. */
  step: 0,
}

/** Pixel ratio for a large, full-screen WebGL layer on this machine, right now. */
export function layerDpr(): number {
  const d = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1)
  const v = Math.min(d, CAP[gpu.tier]) * SCALE_STEPS[renderQuality.step]
  return Math.round(Math.max(0.55, v) * 100) / 100
}
