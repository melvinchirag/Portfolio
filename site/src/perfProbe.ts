/* ============================================================================
 * perfProbe.ts: a frame-rate and freeze readout, PREVIEW LINKS ONLY (?perf)
 * ----------------------------------------------------------------------------
 * 2026-11-30, Melvin: "everytime I load the site the first 15 secs is always
 * lagging". Open a preview link with `?perf` and a small box in the top right
 * shows, live: frames per second, the slowest frame of the last second, and
 * how long the page has frozen in total (main-thread tasks over 50 ms). It also
 * times the WebGL calls that are known to stall (shader compile and link,
 * texture uploads) so `window.__perf` says what each freeze was.
 *
 * Never on melvinchirag.com, and without `?perf` it does nothing at all.
 * Imported first in main.tsx so it is in place before any canvas exists.
 * ========================================================================= */

import { isPreview } from './boxStyle'

type Stall = { t: number; ms: number; call: string }

const on = isPreview && typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('perf')

if (on) {
  const t0 = performance.now()
  const perf = {
    /** frames drawn in each second since load */
    fps: [] as number[],
    /** slowest frame in each second, ms */
    worst: [] as number[],
    /** main-thread freezes over 50 ms: [start s, ms] */
    long: [] as [number, number][],
    /** total ms spent inside each timed WebGL call, and how many calls */
    gl: {} as Record<string, { ms: number; n: number }>,
    /** single WebGL calls over 15 ms */
    stalls: [] as Stall[],
  }
  ;(window as unknown as { __perf: typeof perf }).__perf = perf

  const TIMED = ['compileShader', 'linkProgram', 'getProgramParameter', 'getShaderParameter', 'texImage2D', 'texSubImage2D', 'bufferData', 'readPixels']
  for (const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) {
    if (!C) continue
    const proto = C.prototype as unknown as Record<string, (...a: unknown[]) => unknown>
    for (const name of TIMED) {
      const orig = proto[name]
      if (typeof orig !== 'function') continue
      proto[name] = function (this: unknown, ...args: unknown[]) {
        const a = performance.now()
        const r = orig.apply(this, args)
        const ms = performance.now() - a
        const g = (perf.gl[name] ||= { ms: 0, n: 0 })
        g.ms += ms
        g.n++
        if (ms > 15 && perf.stalls.length < 200) perf.stalls.push({ t: +((a - t0) / 1000).toFixed(2), ms: Math.round(ms), call: name })
        return r
      }
    }
  }

  try {
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) perf.long.push([+((e.startTime - t0) / 1000).toFixed(2), Math.round(e.duration)])
    }).observe({ type: 'longtask', buffered: true })
  } catch {
    /* no long-task timing in this browser */
  }

  const box = document.createElement('div')
  box.style.cssText =
    'position:fixed;top:8px;right:8px;z-index:99999;padding:6px 9px;border-radius:8px;background:rgba(0,0,0,.78);color:#f3dfb4;font:600 11px/1.45 ui-monospace,monospace;pointer-events:none;white-space:pre'
  const mount = () => document.body && !box.isConnected && document.body.appendChild(box)

  let sec = 0
  let frames = 0
  let worst = 0
  let last = performance.now()
  const tick = (now: number) => {
    requestAnimationFrame(tick)
    const dt = now - last
    last = now
    frames++
    worst = Math.max(worst, dt)
    const s = Math.floor((now - t0) / 1000)
    if (s !== sec) {
      perf.fps[sec] = frames
      perf.worst[sec] = Math.round(worst)
      frames = 0
      worst = 0
      sec = s
      const frozen = perf.long.reduce((a, l) => a + l[1], 0)
      mount()
      box.textContent = `fps ${perf.fps[perf.fps.length - 1] ?? 0}  slowest ${perf.worst[perf.worst.length - 1] ?? 0} ms\nfrozen ${(frozen / 1000).toFixed(1)} s in ${perf.long.length}  t ${s}s`
    }
  }
  requestAnimationFrame(tick)
}

export {}
