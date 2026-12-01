/* ============================================================================
 * glProgram.ts: build a WebGL program without freezing the page
 * ----------------------------------------------------------------------------
 * 2026-11-30 (Melvin: "the first 15 secs is always lagging"). Measured on his
 * laptop: asking "did that shader compile?" straight after compiling makes the
 * page wait for Windows to finish building it, up to half a second a program,
 * and our hand-written layers did that for every program while the opening
 * played. Browsers build shaders in the background (KHR_parallel_shader_compile)
 * and answer "is it done yet?" without waiting. So: start the build now, and
 * only ask for the result (status, uniform locations) once it says it's done.
 * The layer simply draws nothing for those first few frames.
 * ========================================================================= */

type GL = WebGLRenderingContext | WebGL2RenderingContext

export type PendingProgram = {
  prog: WebGLProgram
  /** True once built and linked; false while building or if it failed (logged). */
  ready: () => boolean
  /** True once building is over, whether it worked or not. */
  settled: () => boolean
  free: () => void
}

export function startProgram(gl: GL, vsSrc: string, fsSrc: string, label: string, attribs: string[] = []): PendingProgram | null {
  const ext = gl.getExtension('KHR_parallel_shader_compile') as { COMPLETION_STATUS_KHR: number } | null
  const vs = gl.createShader(gl.VERTEX_SHADER)
  const fs = gl.createShader(gl.FRAGMENT_SHADER)
  const prog = gl.createProgram()
  if (!vs || !fs || !prog) return null
  gl.shaderSource(vs, vsSrc)
  gl.shaderSource(fs, fsSrc)
  gl.compileShader(vs)
  gl.compileShader(fs)
  gl.attachShader(prog, vs)
  gl.attachShader(prog, fs)
  attribs.forEach((a, i) => gl.bindAttribLocation(prog, i, a))
  gl.linkProgram(prog)

  let done = false
  let ok = false
  const check = () => {
    if (done) return
    if (ext && !gl.getProgramParameter(prog, ext.COMPLETION_STATUS_KHR)) return
    done = true
    ok = !!gl.getProgramParameter(prog, gl.LINK_STATUS)
    if (!ok) console.error(label, gl.getProgramInfoLog(prog) || '', gl.getShaderInfoLog(vs) || '', gl.getShaderInfoLog(fs) || '')
  }
  return {
    prog,
    ready() {
      check()
      return ok
    },
    settled() {
      check()
      return done
    },
    free() {
      gl.deleteProgram(prog)
      gl.deleteShader(vs)
      gl.deleteShader(fs)
    },
  }
}
