// Did a phone change touch the computer layout? Loads every page of two builds in computer
// windows (a mouse, no touch) and compares the place, size, font and colour of every element.
// usage: node same-on-computer.mjs <oldBaseUrl> <newBaseUrl> [size,size,...]
import { phone, sleep } from './lib.mjs'
import path from 'node:path'
import os from 'node:os'

const [a, b, sizesArg] = process.argv.slice(2)
const SIZES = (sizesArg || '1440x900,1036x766,800x480').split(',')
// moving things (canvases, the clock, the revolving buttons, what scroll writes) are left out
const DUMP = `(() => [...document.querySelectorAll('header *, nav, nav *, main *, .progressive-blur')]
  .filter((e) => !e.closest('.orbit-ring, canvas, svg, [aria-hidden=true]:not(.progressive-blur)') && !/^\\d\\d:/.test(e.textContent))
  .map((e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e), f = (n) => Math.round(n)
    return e.tagName + ' ' + (e.textContent || '').trim().replace(/\\d\\d:\\d\\d:\\d\\d/, '').slice(0, 24) + ' | ' + [f(r.left), f(r.top + scrollY), f(r.width), f(r.height), c.fontSize, c.lineHeight, c.letterSpacing, c.color, c.display, c.padding, c.margin].join(' ') }))()`
let bad = 0
async function one(size, port) {
  const [W, H] = size.split('x').map(Number)
  const p = await phone({ out: path.join(os.tmpdir(), 'same-' + size, 'x'), cpu: 1, W, H, DPR: 1, port })
  await p.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false })
  await p.send('Emulation.setTouchEmulationEnabled', { enabled: false })
  await p.send('Page.addScriptToEvaluateOnNewDocument', { source: `try { sessionStorage.setItem('melvin:seen-intro', '1') } catch {}` })
  for (const pg of ['/', '/work', '/vision', '/about', '/contact', '/nothing-here']) {
    const got = []
    for (const base of [a, b]) {
      await p.go(base + pg, pg === '/' ? 7000 : 2500)
      if (pg === '/work') { await p.ev(`document.querySelectorAll('[aria-expanded=false]').forEach((x) => x.click())`); await sleep(1200) }
      { await p.ev(`document.querySelectorAll('.reveal').forEach((x) => x.classList.add('is-in'))`); await sleep(1500) }
      got.push(await p.ev(DUMP))
    }
    const [x, y] = got
    const diff = Array.isArray(x) && Array.isArray(y) ? x.map((s, i) => [s, y[i]]).filter(([s, t]) => s !== t) : [['no dump', String(y)]]
    if (diff.length || x.length !== y.length || x.length < 20) { bad++; console.log(size, pg, 'DIFFERENT', diff.length, 'of', x.length, '\n  ', diff.slice(0, 4).map((d) => d.join('\n   -> ')).join('\n   ')) }
    else console.log(size, pg, 'same,', x.length, 'elements')
  }
  await p.close()
}
await Promise.all(SIZES.map((s, i) => one(s, 9560 + i)))
console.log(bad ? bad + ' DIFFERENT' : 'computer layout identical')
process.exit(bad ? 1 : 0)
