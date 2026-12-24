// A real phone's browser bar comes and goes: the visible height changes while 100vh does not. Chrome's phone mode
// has no bar, so this one fakes it (100vh = 750, bar showing = 664, bar hidden = 750) and asks:
//   1. does each page dot land on its own stop?   2. does the page stay on its stop when the bar hides?
//   3. does the background canvas keep its size (a new size rebuilds every layer of the scene, mid-scroll)?
// A dot at x.74 can also mean a long freeze cut the glide short on a busy laptop: run it once more.
// usage: node browser-bar.mjs <baseUrl>
import { phone, sleep } from './lib.mjs'
import os from 'node:os'
import path from 'node:path'

const W = 390, SMALL = 664, LARGE = 750
const p = await phone({ out: path.join(os.tmpdir(), 'browser-bar'), cpu: 2, W, H: SMALL, DPR: 2, port: 9680 })
const bar = (shown) => p.send('Emulation.setDeviceMetricsOverride', { width: W, height: shown ? SMALL : LARGE, deviceScaleFactor: 2, mobile: true })
await p.send('Page.addScriptToEvaluateOnNewDocument', { source: `try { sessionStorage.setItem('melvin:seen-intro', '1') } catch {}
  document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '#hero-track{height:${4 * LARGE}px!important} #hero-track>.sticky{height:${SMALL}px!important} .scene-layer{height:${LARGE}px!important}'; document.head.append(s) })` })
await p.go(process.argv[2].replace(/\/$/, '') + '/', 9000)
let bad = 0
const say = (ok, text) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + text) }
const stop = () => p.ev(`[...document.querySelectorAll('.frame-dot')].findIndex((b) => b.getAttribute('aria-current') === 'true')`)
// how far through the stops the page is, 0 to 3, from the scroll itself
const place = () => p.ev(`+(scrollY / ${(4 * LARGE - SMALL) / 3}).toFixed(2)`)
for (const i of [1, 2, 3, 0]) {
  await p.ev(`document.querySelectorAll('.frame-dot')[${i}].click()`); await sleep(2600)
  say((await stop()) === i && Math.abs((await place()) - i) < 0.02, `dot ${i + 1} lands on stop ${(await stop()) + 1}, page at ${await place()}`)
}
const canvas = () => p.ev(`(() => { const c = document.querySelector('.fixed canvas'); return c.width + 'x' + c.height })()`)
await p.ev(`document.querySelectorAll('.frame-dot')[3].click()`); await sleep(2600)
const before = [await place(), await canvas()]
await p.ev(`window.__gap = 0; { let l = performance.now(); const f = (t) => { __gap = Math.max(__gap, t - l); l = t; requestAnimationFrame(f) }; requestAnimationFrame(f) }`)
await bar(false); await sleep(1200)
const after = [await place(), await canvas()]
say(before[0] === after[0], `bar hides on the last stop: page at ${before[0]}, then ${after[0]}`)
say(before[1] === after[1], `background canvas ${before[1]}, then ${after[1]}; longest frame ${Math.round(await p.ev('__gap'))} ms`)
await p.close()
process.exit(bad ? 1 : 0)
