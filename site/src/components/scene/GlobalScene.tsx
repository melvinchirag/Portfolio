import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { EffectComposer } from '@react-three/postprocessing'
import { BloomEffect } from 'postprocessing'
import * as THREE from 'three'
import { useLocation } from 'react-router-dom'
import { MaskParticles } from './MaskField'
import { ContactMaskSwarm } from './ContactMaskSwarm'
import { PhoneSwarm } from './PhoneSwarm'
import { LiquidGlassField } from './LiquidGlassField'
import { VideoPlane } from './VideoBackground'
import { useSwarmMounted } from '../../hooks/contactVisibility'
import { useIsPhone } from '../../hooks/useIsPhone'
import { groundHex, velvet } from '../../velvet'
import { RibbonBackdrop } from './RibbonBackdrop'
import { lab } from '../../velvetLab'
import { gpu, layerDpr, renderQuality, SCALE_STEPS } from '../../renderQuality'
import { heroIntro } from '../../hooks/heroIntro'

/**
 * The bloom. Its strength and threshold follow the look lab live.
 *
 * WHY NOT <Bloom ref={...}>: the library's <Bloom> wrapper does JSON.stringify on
 * every prop it is given to decide when to rebuild the effect. In React 19 `ref` is
 * an ordinary prop, so once the ref held the effect (a circular object) the next
 * re-render threw "Converting circular structure to JSON" and took the whole app
 * down. A re-render happens on every route change, so every menu click blanked the
 * site (live from Nov 21 to Nov 22, 2026). The effect is built here once and handed
 * to the composer directly, so there is no ref and nothing to stringify.
 */
function TunedBloom() {
  const effect = useMemo(
    () => new BloomEffect({ intensity: 0.7, luminanceThreshold: 0.15, luminanceSmoothing: 0.4, mipmapBlur: true }),
    [],
  )
  useFrame(() => {
    if (!velvet) return
    effect.intensity = lab.bloom
    effect.luminanceMaterial.threshold = lab.bloom_threshold
  })
  return <primitive object={effect} dispose={null} />
}

/**
 * PHONES: a safety net for slow GPUs (2026-11-24). Nobody has measured this site on
 * a real low-end phone, so the scene watches its own frame rate. After the intro
 * has settled, two slow readings in a row (under 30 frames a second, each over two
 * seconds) lower the canvas resolution one step, down to 1x at the lowest. Fast
 * phones never trip it and keep full sharpness.
 */
function PhoneQualityGuard() {
  const setDpr = useThree((s) => s.setDpr)
  const st = useRef({ warm: 0, t: 0, frames: 0, slow: 0, dpr: Math.min(window.devicePixelRatio || 1, 2) })
  useFrame((_, dt) => {
    const s = st.current
    if (dt > 0.5 || document.hidden) {
      // a paused tab or a long stall is not a frame-rate reading
      s.t = 0
      s.frames = 0
      return
    }
    s.warm += dt
    if (s.warm < 6) return
    s.t += dt
    s.frames++
    if (s.t < 2) return
    const fps = s.frames / s.t
    s.t = 0
    s.frames = 0
    s.slow = fps < 30 ? s.slow + 1 : 0
    if (s.slow >= 2 && s.dpr > 1) {
      s.dpr = Math.max(1, s.dpr - 0.5)
      s.slow = 0
      setDpr(s.dpr)
    }
  })
  return null
}

/**
 * WARM START (2026-11-30, the first 15 seconds lagged). The scene used to draw
 * from its first frame, under the opening, and its first draw made the page
 * wait ~1 s while Windows built every shader. Now the canvas stays paused while
 * three.js builds all of them in the background (compileAsync, which waits
 * without blocking), set up for the off-screen target the scene really draws
 * into, so the real first frame doesn't build them again. It starts drawing
 * once that is done and the opening is nearly over, so the opening has the
 * graphics chip to itself. A safety timer starts it regardless after 9 s.
 */
function WarmStart({ onLive }: { onLive: () => void }) {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  useEffect(() => {
    let alive = true
    let raf = 0
    let n = 0
    let compiled = false
    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType })
    const t0 = performance.now()
    const tick = () => {
      if (!alive) return
      n++
      // two frames in, so every component has put its objects in the scene
      if (n === 2) {
        const prev = gl.getRenderTarget()
        gl.setRenderTarget(rt)
        const p = gl.compileAsync(scene, camera)
        gl.setRenderTarget(prev)
        p.catch(() => undefined).then(() => {
          compiled = true
        })
      }
      const opening = heroIntro.ready || heroIntro.leaving || performance.now() > 3200
      if ((compiled && opening) || performance.now() - t0 > 9000) {
        onLive()
        return
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => {
      alive = false
      cancelAnimationFrame(raf)
      rt.dispose()
    }
  }, [gl, scene, camera, onLive])
  return null
}

/**
 * WIDE SCREENS: the same idea for laptops and desktops (2026-11-30, Melvin: "the
 * hero page is lagged too"; measured at about 30 fps on his integrated AMD chip).
 * Once the opening is over, the scene reads its frame rate every 1.5 s. Two slow
 * readings (under 48 fps) move every big layer one step down in resolution
 * (renderQuality.ts); six fast ones in a row (over 57) move it back up, but never
 * back to a step that already proved too slow on this visit, so it cannot see-saw.
 */
function QualityGuard() {
  const setDpr = useThree((s) => s.setDpr)
  const st = useRef({ settle: 0, t: 0, frames: 0, slow: 0, fast: 0, minStep: 0 })
  useFrame((_, dt) => {
    const s = st.current
    if (dt > 0.5 || document.hidden) {
      s.t = 0
      s.frames = 0
      return
    }
    // the opening and the first draws are not the hero's own pace
    if (!heroIntro.ready) return
    s.settle += dt
    if (s.settle < 2.5) return
    s.t += dt
    s.frames++
    if (s.t < 1.5) return
    const fps = s.frames / s.t
    s.t = 0
    s.frames = 0
    if (fps < 48) {
      s.slow++
      s.fast = 0
    } else if (fps > 57) {
      s.fast++
      s.slow = 0
    } else {
      s.slow = 0
      s.fast = 0
    }
    const step = renderQuality.step
    if (s.slow >= 2 && step < SCALE_STEPS.length - 1) {
      s.minStep = Math.max(s.minStep, step + 1)
      renderQuality.step = step + 1
    } else if (s.fast >= 6 && step > s.minStep) {
      renderQuality.step = step - 1
    } else return
    s.slow = 0
    s.fast = 0
    s.settle = 1
    setDpr(layerDpr())
  })
  return null
}

/**
 * Creates the looping VideoTexture for the About background. Lives OUTSIDE the
 * <Canvas> (a VideoTexture is a plain THREE object, not a hook) so the same
 * texture can be handed to BOTH the background plane and the liquid glass. The
 * per-frame GPU re-upload runs inside the canvas (SceneContents).
 */
function useAboutVideoTexture(active: boolean) {
  const [tex, setTex] = useState<THREE.VideoTexture | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  // Fetched only once About is actually opened (2026-11-30): every page used to
  // download this video in the background from the first second, the home page
  // included, competing with the opening for the network.
  const [wanted, setWanted] = useState(active)
  if (active && !wanted) setWanted(true)

  useEffect(() => {
    if (!wanted) return
    const video = document.createElement('video')
    // preload BEFORE src, then an explicit load(): this element is detached from
    // the DOM and is never play()'d (scroll drives it), and in that state Chrome
    // will happily sit at readyState 0 forever unless something explicitly kicks
    // off the fetch. load() is that kick.
    video.preload = 'auto'
    // Versioned filename: this path has served three different files during
    // development (0-byte, a 209MB 4K cut, now the 720p encode). Bumping the name
    // on re-encode guarantees no browser is serving a stale cached copy.
    video.src = '/about-bg-720.mp4'
    video.muted = true
    video.loop = true
    video.playsInline = true
    video.crossOrigin = 'anonymous'
    video.load()
    videoRef.current = video

    const t = new THREE.VideoTexture(video)
    t.colorSpace = THREE.SRGBColorSpace
    t.minFilter = THREE.LinearFilter
    t.magFilter = THREE.LinearFilter
    setTex(t)

    return () => {
      video.pause()
      video.removeAttribute('src')
      video.load()
      t.dispose()
      videoRef.current = null
    }
  }, [wanted])

  // Scroll-SCRUB the video while About is showing — BIDIRECTIONAL. Scroll down
  // runs it forward, scroll up rewinds it (currentTime tracks scroll position
  // both ways). The tail is trimmed; the head is not (see START_TRIM below).
  // The video is never play()'d — we drive currentTime from scroll. The
  // `!v.seeking` guard is load-bearing: it refuses a new seek until the previous
  // finished, so the decoder never thrashes to black (the original bug).
  //
  // NOTE on lag: seeking a large / sparse-keyframe mp4 is slow, so the video can
  // trail fast scrolls. The biggest lever (short of re-encoding with dense
  // keyframes) is page LENGTH — a taller About page means each scroll tick maps
  // to a smaller video-time jump = smaller, faster seeks. The easing is now heavy
  // (0.06, see below) so discrete scroll-wheel ticks blend into a smooth glide
  // instead of jumping — this trades a little responsiveness for smoothness.
  useEffect(() => {
    const v = videoRef.current
    if (!v || !active) return
    v.pause()
    v.preload = 'auto'

    // Where in the clip the scroll starts and ends.
    // START_TRIM is 0 on purpose: this footage OPENS on its best frame (the wide
    // astronaut-and-Earth shot), so we show it from the very first pixel. The
    // earlier value of 3 was inherited from the previous clip (which had a
    // play-button intro frame to skip) and it happened to land exactly on a dark
    // moment at t≈3.0s, where a foreground asteroid wipes across the lens — that
    // is what made the page open black. Measured, not guessed: frame detail is
    // ~37KB/frame at t=0–2.6 and drops to ~9KB at t=3.0.
    const START_TRIM = 0
    const END_TRIM = 3 // still drop the tail
    let raf = 0
    let smooth = -1 // -1 until first sample
    let primed = false // has a frame been forced to decode at least once?

    const tick = () => {
      const dur = v.duration
      if (dur && !Number.isNaN(dur)) {
        const start = START_TRIM
        const end = Math.max(start + 0.1, dur - END_TRIM)
        const max = document.documentElement.scrollHeight - window.innerHeight
        const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
        if (smooth < 0) smooth = progress
        // Heavy smoothing (0.06) absorbs discrete scroll-wheel ticks, creating a buttery glide.
        smooth += (progress - smooth) * 0.06
        const target = start + smooth * (end - start)
        if (!v.seeking) {
          if (!primed) {
            // Force exactly one seek so a frame is guaranteed to be decoded and
            // uploaded to the texture. Needed because at the top of the page the
            // target is 0 and currentTime is already 0, so the delta check below
            // would never fire and the background would stay black.
            v.currentTime = Math.min(target + 0.001, end)
            primed = true
          } else if (Math.abs(v.currentTime - target) > 0.033) {
            v.currentTime = target
          }
        }
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [active, tex])

  return tex
}

/** Everything that lives inside the shared <Canvas>. */
function SceneContents({
  isHome,
  isAbout,
  isPhone,
  aboutTex,
  showSwarm,
}: {
  isHome: boolean
  isAbout: boolean
  isPhone: boolean
  aboutTex: THREE.VideoTexture | null
  showSwarm: boolean
}) {
  // Force the video texture to re-upload the current frame each render so both
  // the background plane and the glass see live video.
  useFrame(() => {
    if (aboutTex) aboutTex.needsUpdate = true
  })

  return (
    <>
      {isAbout && aboutTex && <VideoPlane texture={aboutTex} />}
      {/* Velvet preview: the light sheet, bright in the hero and quiet on reading pages. */}
      {velvet > 0 && !isAbout && <RibbonBackdrop gain={isHome ? 1 : 0.5} lite={isPhone} scrollDim={isHome && isPhone ? 0.45 : 1} />}
      {isPhone ? <PhoneQualityGuard /> : <QualityGuard />}

      {/* TWO LAYERS ACROSS THE HERO → CONTACT BOUNDARY, both driven off the
          one shared `contactHandoff.t` in contactVisibility.ts so they can't
          disagree (every previous round of this bug was the two layers using
          different, conflicting notions of "am I past the hero yet").

          BIG MASK: never mount-gated — it stays mounted for the whole home
          route and fades ITSELF out on the handoff (see MaskField.tsx). Hard
          mount-toggling it is what used to make it pop in and out.

          SWARM: latched mount (see useSwarmMounted). Flies in only once
          Contact is essentially reached, then stays mounted while you're in
          Future so its already-airborne glyphs keep floating up there, and
          only unmounts once you scroll back to Present or earlier.
          Its faces always anchor to `#contact`'s REAL rect, on-screen or not,
          so while you're in Future they sit at their true position below the
          fold and are simply not visible — no force-relocation into view,
          which is what previously made them collide with the big mask. */}
      {/* PHONES (Melvin, 2026-11-20): no big mask and no Contact swarm. The phone
          swarm replaces both: twelve small faces that dissolve into glyphs on
          scroll, leaving three that circle and dance. See PhoneSwarm.tsx. */}
      {isHome && !isPhone && <MaskParticles />}
      {isHome && !isPhone && showSwarm && <ContactMaskSwarm />}
      {isHome && isPhone && <PhoneSwarm />}

      {/* On About, hand the video texture straight to the glass (it refracts THAT
          rather than capturing the scene — see LiquidGlassField). Elsewhere it
          falls back to scene capture.

          THE HERO NOW USES THIS TOO (2026-08-12). It previously did not: the
          panels were plain CSS blur and this pipeline skipped Home entirely, on
          the reasoning that "over the near-black mask a refraction has nothing
          to blur". That reasoning is why the glass never looked like glass —
          the answer is not to switch the shader off but to give it what real
          glass has over a dark scene: a luminance/saturation lift, a heavy
          frost, and light of its own (see glassLift + the pointer specular in
          LiquidGlassField). `frost` is raised on the hero so text stays
          readable over the particle mask. */}
      <LiquidGlassField frost={0.55} />

      {/* No multisampling on built-in laptop chips: 8x MSAA on a full-screen
          half-float target was a large share of the hero's cost there, and the
          scene is points and soft shapes that it barely changes. */}
      <EffectComposer multisampling={gpu.tier === 'high' ? 8 : 0}>
        <TunedBloom />
      </EffectComposer>
    </>
  )
}

export function GlobalScene() {
  const loc = useLocation()
  const isHome = loc.pathname === '/'
  const isAbout = loc.pathname === '/about'
  const isPhone = useIsPhone()
  const aboutTex = useAboutVideoTexture(isAbout)
  // Latched: flies in on reaching Contact, stays mounted if you scroll back up
  // to Future (so glyphs keep floating there), resets at Present or earlier.
  // See contactVisibility.ts — that hook also publishes the shared
  // `contactHandoff.t` the big mask fades itself out on.
  const showSwarm = useSwarmMounted()
  // paused until its shaders are built (WarmStart)
  const [live, setLive] = useState(false)
  const goLive = useMemo(() => () => setLive(true), [])

  return (
    // Phones: as tall as the screen with the browser bar hidden (100vh), always.
    // `inset-0` alone follows the bar, and every time it slid away the whole scene
    // was rebuilt at a new size and the background jumped (2026-12-24).
    <div className="scene-layer fixed inset-0 z-0 phone:bottom-auto phone:h-screen" style={{ background: groundHex }}>
      <Canvas
        frameloop={live ? 'always' : 'never'}
        camera={{ position: [0, 0, 1.5], fov: 50, near: 0.1, far: 1000 }}
        // Wide screens: resolution from renderQuality.ts (capped on built-in
        // chips, lowered by QualityGuard when slow). Phones keep their own guard.
        dpr={isPhone ? undefined : layerDpr()}
        // Everything is drawn through the composer, so the canvas's own
        // antialiasing was never seen; ask for the stronger GPU on laptops with two.
        gl={{ antialias: false, alpha: false, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping
        }}
      >
        <color attach="background" args={[groundHex]} />
        {!live && <WarmStart onLive={goLive} />}
        <SceneContents isHome={isHome} isAbout={isAbout} isPhone={isPhone} aboutTex={aboutTex} showSwarm={showSwarm} />
      </Canvas>
    </div>
  )
}
