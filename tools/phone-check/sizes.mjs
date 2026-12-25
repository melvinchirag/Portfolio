// Every page at every screen size: pictures plus a measured fault list.
// usage: node sizes.mjs <baseUrl> <outDir> [size,size,...] [page,page,...]
//   size: 390x844 = a phone held upright, 844x390 = the same phone sideways, 1440x900d = a computer.
// Writes <outDir>/<size>/<page>-<n>.jpg and <outDir>/<size>.json. Three sizes run at a time.
// Faults: sideways overflow, text past the screen edge, text under 11px, tap targets under 44px,
// text contrast under 4.5 to 1 (against the site's ground colour), console errors.
import { phone, sleep } from './lib.mjs'
import fs from 'node:fs'
import path from 'node:path'

const [base, outDir, sizesArg, pagesArg] = process.argv.slice(2)
const SIZES = (sizesArg || '320x568,375x667,390x844,430x932,568x320,667x375,844x390,932x430,1440x900d').split(',')
const PAGES = (pagesArg || 'home,work,work-open,vision,about,contact,kind-words,404').split(',')
const out = path.resolve(outDir)
fs.mkdirSync(out, { recursive: true })

// Runs in the page. Looks at everything laid out, on screen or below it.
const AUDIT = (W) => `(() => {
  const r = { docW: document.documentElement.scrollWidth, W: ${W}, edge: [], tiny: [], tap: [], contrast: [], cut: [] }
  const seen = new Set(), add = (k, e, t) => { const s = t + ' "' + (e.getAttribute('aria-label') || e.textContent || e.placeholder || '').trim().replace(/\\s+/g, ' ').slice(0, 34) + '"'; if (!seen.has(k + s)) { seen.add(k + s); r[k].push(s) } }
  const ground = [18, 5, 10]
  const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }
  const lum = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2])
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true })
  const rgba = (s) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = s; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255] }
  const shown = (e) => { for (let n = e; n && n !== document.body; n = n.parentElement) { const c = getComputedStyle(n); if (c.visibility === 'hidden' || c.display === 'none' || n.inert || n.getAttribute('aria-hidden') === 'true' || (n.tagName === 'HEADER' && c.opacity === '0')) return false } return true }
  const inRail = (e) => !!e.closest('.project-rail')
  // collapsed disclosures clip their contents: skip what is folded away
  const folded = (e) => { for (let n = e; n && n !== document.body; n = n.parentElement) if (n.clientHeight === 0 && getComputedStyle(n).overflow === 'hidden') return true; return false }
  for (const e of document.querySelectorAll('main *, header *, nav *')) {
    const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())
    const target = e.matches('a[href], button, input:not([type=hidden]):not(.hidden), select, textarea')
    if (!own && !target) continue
    const b = e.getBoundingClientRect()
    if (b.width < 2 || b.height < 2 || !shown(e) || folded(e)) continue
    const cs = getComputedStyle(e)
    if (own) {
      if (!inRail(e) && (b.right > ${W} + 1 || b.left < -1)) add('edge', e, Math.round(b.left) + '..' + Math.round(b.right))
      if (parseFloat(cs.fontSize) < 10.95) add('tiny', e, parseFloat(cs.fontSize) + 'px')
      if (cs.overflow === 'hidden' && e.scrollWidth > e.clientWidth + 1) add('cut', e, e.scrollWidth + '>' + e.clientWidth)
      if (!e.closest('.name-gold, .glass-cta, .cm-button, .cm-list')) {
        const c = rgba(cs.color); let op = c[3]
        for (let n = e; n && n !== document.body; n = n.parentElement) if (!n.matches('.reveal, .frame-item')) op *= parseFloat(getComputedStyle(n).opacity)
        const mix = [0, 1, 2].map((i) => c[i] * op + ground[i] * (1 - op))
        const cr = (lum(mix) + 0.05) / (lum(ground) + 0.05)
        if (cr < 4.5) add('contrast', e, cr.toFixed(1))
      }
    }
    if (target) {
      // What a thumb can really hit: the box, plus any ::after that widens it.
      let h = b.height, w = b.width
      const af = getComputedStyle(e, '::after')
      if (af.content !== 'none' && af.position === 'absolute' && parseFloat(af.height) > h) { h = parseFloat(af.height); w = Math.max(w, parseFloat(af.width)) }
      if (cs.display === 'inline' && e.closest('p')) continue // a link inside a sentence
      if (h < 42.9) add('tap', e, Math.round(w) + 'x' + Math.round(h))
    }
  }
  return JSON.stringify(r)
})()`

async function run(size, port) {
  const laptop = size.endsWith('d')
  const [W, H] = size.replace('d', '').split('x').map(Number)
  const dir = path.join(out, size)
  fs.rmSync(dir, { recursive: true, force: true })
  const p = await phone({ out: dir, cpu: 1, W, H, DPR: laptop ? 1 : 2, port })
  if (laptop) {
    await p.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false })
    await p.send('Emulation.setTouchEmulationEnabled', { enabled: false })
    await p.send('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36' })
  }
  // the opening plays once per visit; these pictures are of the pages behind it
  await p.send('Page.addScriptToEvaluateOnNewDocument', { source: `try { sessionStorage.setItem('melvin:seen-intro', '1') } catch {} document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '.box-switch{display:none!important}'; document.head.append(s) }) // the preview-only buttons are not on the public site` })
  const report = {}
  const shot = async (name) => {
    const r = await p.send('Page.captureScreenshot', { format: 'jpeg', quality: 68 })
    if (r.data) fs.writeFileSync(path.join(dir, name + '.jpg'), Buffer.from(r.data, 'base64'))
  }
  const audit = async (name) => { const s = await p.ev(AUDIT(W)); try { report[name] = JSON.parse(s) } catch { report[name] = { error: String(s) } } }
  for (const pg of PAGES) {
    const n0 = p.problems.length
    if (pg === 'home') {
      await p.go(base + '/', 1500)
      // a busy laptop can take many seconds: wait until the frames are placed, then for the name to form
      let ready = false
      for (let i = 0; i < 60 && !ready; i++) { ready = await p.ev(`document.readyState === 'complete' && document.fonts.status === 'loaded' && !!document.querySelector('[data-pan="1"], [data-hero-pane]')?.style.transform`) === true; if (!ready) await sleep(500) }
      if (!ready) throw new Error('home never finished loading')
      await sleep(7000)
      const track = Number(await p.ev(`(() => { const t = document.getElementById('hero-track'); return t.offsetHeight - innerHeight })()`))
      const screens = track / H
      await shot('home-1'); await audit('home-1')
      for (let k = 1; k < 4; k++) {
        // the start, the middle and the end of each card's rest, so a sliding card shows all of itself
        for (const [j, off] of (laptop ? [['', 0]] : [['a', -0.27], ['b', 0], ['c', k === 3 ? 0 : 0.27]])) {
          if (j === 'c' && k === 3) continue
          await p.ev(`window.scrollTo(0, ${Math.round((k + off) * H)})`); await sleep(j === 'b' ? 900 : 1500)
          await shot(`home-${k + 1}${j}`)
          if (j !== 'c') await audit(`home-${k + 1}${j}`)
        }
      }
      const top = Number(await p.ev(`Math.round(document.getElementById('contact').getBoundingClientRect().top + scrollY)`))
      await p.ev(`window.scrollTo(0, ${laptop ? Math.round(screens * H) : top})`); await sleep(2500)
      const max = Number(await p.ev('document.documentElement.scrollHeight - innerHeight'))
      for (let i = 0, y = laptop ? track : top; i < 8; i++, y += H * 0.85) {
        await p.ev(`window.scrollTo(0, ${Math.min(max, Math.round(y))})`); await sleep(900); await shot('home-contact-' + (i + 1))
        if (y >= max) break
      }
      await audit('home-contact')
    } else {
      const route = { 'work-open': 'work', 'kind-words': 'contact', 404: 'nothing-here' }[pg] || pg
      await p.go(base + '/' + route, 2500)
      if (pg === 'work-open') { // every section open, two write-ups open
        await p.ev(`document.querySelectorAll('section h2 button[aria-expanded=false]').forEach((b) => b.click())`); await sleep(300)
        await p.ev(`[...document.querySelectorAll('section h3 button[aria-expanded=false]')].slice(0, 2).forEach((b) => b.click())`); await sleep(900)
      }
      if (pg === 'kind-words') { await p.ev(`document.getElementById('tab-testimonials').click()`); await sleep(1200) }
      const max = Number(await p.ev('document.documentElement.scrollHeight - innerHeight'))
      for (let i = 0; i < 14; i++) {
        const y = Math.min(max, Math.round(i * H * 0.85))
        await p.ev(`window.scrollTo(0, ${y})`); await sleep(i ? 750 : 300); await shot(pg + '-' + (i + 1))
        if (y >= max) break
      }
      await audit(pg)
    }
    const errs = [...new Set(p.problems.slice(n0))].filter((s) => !/_vercel|GPU stall|THREE\.Clock|404 \(Not Found\)/.test(s))
    report[pg === 'home' ? 'home-1' : pg].console = errs
  }
  fs.writeFileSync(path.join(out, size + '.json'), JSON.stringify(report, null, 1))
  await p.close()
  const lines = Object.entries(report).flatMap(([pg, r]) => {
    const f = []
    if (r.error) f.push('audit failed ' + r.error)
    if (r.docW > r.W) f.push(`page ${r.docW - r.W}px too wide`)
    for (const k of ['edge', 'cut', 'tiny', 'tap', 'contrast', 'console']) if (r[k]?.length) f.push(`${k} ${r[k].length}: ${r[k].slice(0, 7).join(' | ')}`)
    return f.length ? [`  ${pg}: ${f.join('\n      ')}`] : []
  })
  console.log(size + (lines.length ? '\n' + lines.join('\n') : ' clean'))
}

// no pictures of an error page: wait for the site to answer first
let up = false
for (let i = 0; i < 60 && !up; i++) { try { up = (await fetch(base + '/')).ok } catch { await sleep(500) } }
if (!up) { console.log('no answer from', base); process.exit(1) }
// a port per size: a Chrome that is still closing must not be mistaken for the new one
const queue = SIZES.map((s, i) => [s, 9510 + i])
await Promise.all([0, 1, 2].map(async () => { while (queue.length) { const [s, port] = queue.shift(); try { await run(s, port) } catch (e) { console.log(s, 'FAILED', e.message) } } }))
process.exit(0)
