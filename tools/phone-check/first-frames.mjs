// Is anything on Home ever painted before it is put in its place? Watches every frame of the load.
// usage: node first-frames.mjs <baseUrl> [outDir] [case,case,...] [cpu]
// Cases: first (opening plays), reload (opening already seen), reduced (less motion asked for), reduced-reload, middle (reload half way down), back
// (Work, then Home by the menu's own route change), side (phone sideways), laptop, laptop-middle.
// A frame is BAD when two or more of Home's stops are on screen at once while the page stands still.
// With an outDir it also saves the pictures Chrome drew. Exits 1 if any frame was bad.
import { phone, sleep } from './lib.mjs'
import fs from 'node:fs'
import path from 'node:path'

const [base, outDir, casesArg, cpuArg] = process.argv.slice(2)
const CASES = (casesArg || 'reload,reduced,reduced-reload,middle,back,side,laptop,laptop-middle,first').split(',')
const cpu = Number(cpuArg || 4)
const out = path.resolve(outDir || path.join(process.env.TEMP || '/tmp', 'first-frames'))

// Runs in the page before its own code. A ResizeObserver callback comes after every animation frame
// callback and after layout, right before the paint, so it sees exactly what is about to be drawn.
const WATCH = `(() => {
  const log = (window.__frames = [])
  const start = () => {
    const probe = document.createElement('div')
    probe.style.cssText = 'position:fixed;left:-9px;top:0;width:1px;height:1px;visibility:hidden'
    document.documentElement.append(probe)
    let n = 0
    const flip = () => { probe.style.height = 1 + (++n % 2) + 'px'; requestAnimationFrame(flip) }
    requestAnimationFrame(flip)
    // The page's own fade-in does not count as hidden: Chrome runs that fade by itself, so a frame drawn at 0 still
    // comes up to full while the page is busy starting (that is how this bug showed, 2026-12-24).
    const seen = (e) => { let o = 1; for (let p = e; p && !p.matches('.page-in'); p = p.parentElement) { const c = getComputedStyle(p); if (c.visibility === 'hidden') return 0; o *= parseFloat(c.opacity) } return o }
    new ResizeObserver(() => {
      if (!document.getElementById('hero-track')) return
      const cover = document.querySelector('.fixed.inset-0.bg-black')
      const covered = cover ? parseFloat(getComputedStyle(cover).opacity) : 0
      const on = []
      for (const e of document.querySelectorAll('[data-pan], [data-layer]')) {
        const b = e.getBoundingClientRect()
        if (b.right <= 1 || b.left >= innerWidth - 1 || b.bottom <= 1 || b.top >= innerHeight - 1) continue
        const o = seen(e.querySelector('.frame-item') || e) * (1 - covered)
        if (o > 0.03) on.push((e.dataset.pan ?? 'layer ' + e.dataset.layer) + ':' + o.toFixed(2))
      }
      log.push({ t: Math.round(performance.now()), y: Math.round(scrollY), on })
    }).observe(probe)
  }
  if (document.documentElement) start(); else new MutationObserver((_, m) => { if (document.documentElement) { m.disconnect(); start() } }).observe(document, { childList: true })
})()`

let failed = 0
async function run(name, port) {
  const laptop = name.startsWith('laptop')
  const [W, H] = laptop ? [1440, 900] : name === 'side' ? [844, 390] : [390, 664]
  const p = await phone({ out: path.join(out, name), cpu, W, H, DPR: laptop ? 1 : 2, port, onFrame: outDir ? save : null })
  let shots = 0
  let t0 = 0
  function save(data, meta) { t0 ||= meta.timestamp; fs.writeFileSync(path.join(out, name, String(++shots).padStart(3, '0') + '-' + Math.round((meta.timestamp - t0) * 1000) + 'ms.jpg'), Buffer.from(data, 'base64')) }
  if (laptop) {
    await p.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false })
    await p.send('Emulation.setTouchEmulationEnabled', { enabled: false })
  }
  if (name.startsWith('reduced')) await p.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
  if (name !== 'first' && name !== 'reduced') await p.send('Page.addScriptToEvaluateOnNewDocument', { source: `try { sessionStorage.setItem('melvin:seen-intro', '1') } catch {}` })
  await p.send('Page.addScriptToEvaluateOnNewDocument', { source: WATCH })
  // a mid-range phone connection
  await p.send('Network.enable')
  await p.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 })
  const until = async (js, tries = 120) => { for (let i = 0; i < tries; i++) { if ((await p.ev(js)) === true) return; await sleep(250) } throw new Error(name + ': never ready') }
  const placed = `!!document.querySelector('[data-pan="1"], [data-hero-pane]') && (window.__frames || []).length > 5`
  const film = () => outDir ? p.send('Page.startScreencast', { format: 'jpeg', quality: 50, maxWidth: 420, maxHeight: 420 }) : null
  if (name.endsWith('middle')) {
    await p.go(base + '/', 500); await until(placed); await sleep(2500)
    await p.ev(`window.scrollTo(0, innerHeight * 2)`); await sleep(2000)
    await film(); await p.send('Page.reload'); await sleep(1500)
  } else if (name === 'back') {
    await p.go(base + '/work', 500); await until(`!!document.querySelector('a[href="/"]')`); await sleep(2500)
    await film(); await p.ev(`document.querySelector('a[href="/"]').click()`)
  } else { await film(); await p.go(base + '/', 300) }
  await until(placed); await sleep(name === 'first' ? 9000 : 3500)
  const log = await p.ev('window.__frames')
  await p.close()
  let bad = 0, ms = 0, first = null, still = 0
  log.forEach((f, i) => {
    still = i && log[i - 1].y === f.y ? still + 1 : 0
    // a glide between two stops shows both on purpose; that needs the page to be moving
    if (f.on.length < 2 || (i && !still)) return
    bad++; first ??= f; ms += log[i + 1] ? log[i + 1].t - f.t : 0
  })
  if (bad) failed++
  const opening = log.filter((f) => f.on.length).slice(0, 4).map((f) => f.t + 'ms y' + f.y + ' [' + f.on.join(' ') + ']').join(' -> ')
  console.log(`${bad ? 'BAD ' : 'ok  '} ${name.padEnd(14)} ${bad ? `${bad} frame(s), ${ms} ms, stops ${first.on.join(' ')} | ` : ''}first drawn: ${opening} | ends at y${log.at(-1)?.y} [${log.at(-1)?.on.join(' ')}]`)
}

let port = 9620
for (const c of CASES) { try { await run(c, port++) } catch (e) { failed++; console.log('FAILED', c, e.message) } }
process.exit(failed ? 1 : 0)
