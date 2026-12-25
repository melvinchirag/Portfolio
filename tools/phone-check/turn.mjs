// Turning the phone while reading, and reduced motion.
// usage: node turn.mjs <baseUrl> <outDir>
// 1. On every Home stop: turn the phone sideways and back. Same stop, nothing wider than the screen?
// 2. With "reduce motion" on: is all text on every page visible, with no errors?
import { phone, sleep } from './lib.mjs'
import path from 'node:path'
const base = process.argv[2].replace(/\/$/, ''), out = path.resolve(process.argv[3])
let fails = 0
const check = (n, ok, d = '') => { if (!ok) fails++; console.log((ok ? 'ok   ' : 'FAIL ') + n + '  ' + d) }
const seen = { source: `try { sessionStorage.setItem('melvin:seen-intro', '1') } catch {}` }
const errors = (p) => [...new Set(p.problems)].filter((s) => !/_vercel|GPU stall|THREE\.Clock|404 \(Not Found\)/.test(s))

async function turning() {
  const p = await phone({ out: path.join(out, 'turn'), cpu: 1, W: 390, H: 844, DPR: 2, port: 9581 })
  await p.send('Page.addScriptToEvaluateOnNewDocument', seen)
  await p.go(base + '/', 9000)
  const size = async (w, h) => { await p.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true, screenOrientation: { type: w > h ? 'landscapePrimary' : 'portraitPrimary', angle: w > h ? 90 : 0 } }); await sleep(2200) }
  const where = () => p.ev(`[...document.querySelectorAll('.frame-dot')].findIndex((d) => d.getAttribute('aria-current') === 'true') + '/' + (document.documentElement.scrollWidth - innerWidth) + '/' + !!document.querySelector('.cm-button')`)
  for (let k = 0; k < 4; k++) {
    await p.ev(`window.scrollTo(0, ${k * 844})`); await sleep(1500)
    await size(844, 390); const side = await where()
    await size(390, 844); const back = await where()
    check('stop ' + (k + 1) + ' stays through a turn', side === `${k}/0/true` && back === `${k}/0/true`, `stop/overflow/phone menu: sideways ${side}, back ${back}`)
  }
  check('no errors while turning', !errors(p).length, errors(p).join(' | '))
  await p.close()
}
async function still() {
  const p = await phone({ out: path.join(out, 'still'), cpu: 1, W: 375, H: 667, DPR: 2, port: 9582 })
  await p.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
  await p.send('Page.addScriptToEvaluateOnNewDocument', seen)
  for (const pg of ['', 'work', 'vision', 'about', 'contact']) {
    await p.go(base + '/' + pg, pg ? 2500 : 6000)
    const hidden = await p.ev(`[...document.querySelectorAll('main p, main h1, main h2, main label')].filter((e) => { let o = 1; for (let n = e; n && n !== document.body; n = n.parentElement) { const c = getComputedStyle(n); if (n.getAttribute('aria-hidden') === 'true') return false; o *= parseFloat(c.opacity) } return o < 0.5 }).map((e) => e.textContent.trim().slice(0, 24)).slice(0, 5).join(' | ')`)
    await p.shot('still-' + (pg || 'home'))
    check('reduce motion, /' + pg, hidden === '', hidden)
  }
  check('no errors with reduce motion', !errors(p).length, errors(p).join(' | '))
  await p.close()
}
await Promise.all([turning(), still()])
console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0)
