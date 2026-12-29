// ============================================================================
// UNIFIED WIND & PHYSICS ENGINE (Shared by Canvas 2D + Three.js Grass/Trees)
// ============================================================================

// Permutation table for fast deterministic 2D Simplex Noise
const PERM = new Uint8Array(512)
const GRAD3 = [
  [1, 1], [-1, 1], [1, -1], [-1, -1],
  [1, 0], [-1, 0], [0, 1], [0, -1],
]
;(function initPerm() {
  const p = new Uint8Array(256)
  for (let i = 0; i < 256; i += 1) p[i] = i
  let seed = 1337
  for (let i = 255; i > 0; i -= 1) {
    seed = (seed * 16807) % 2147483647
    const j = seed % (i + 1)
    const tmp = p[i]
    p[i] = p[j]
    p[j] = tmp
  }
  for (let i = 0; i < 512; i += 1) PERM[i] = p[i & 255]
})()

const F2 = 0.5 * (Math.sqrt(3) - 1)
const G2 = (3 - Math.sqrt(3)) / 6

/**
 * Deterministic 2D Simplex Noise in [-1, 1].
 */
export function simplex2D(xin, yin) {
  let n0 = 0
  let n1 = 0
  let n2 = 0

  const s = (xin + yin) * F2
  const i = Math.floor(xin + s)
  const j = Math.floor(yin + s)
  const t = (i + j) * G2
  const X0 = i - t
  const Y0 = j - t
  const x0 = xin - X0
  const y0 = yin - Y0

  let i1 = 0
  let j1 = 0
  if (x0 > y0) {
    i1 = 1
    j1 = 0
  } else {
    i1 = 0
    j1 = 1
  }

  const x1 = x0 - i1 + G2
  const y1 = y0 - j1 + G2
  const x2 = x0 - 1 + 2 * G2
  const y2 = y0 - 1 + 2 * G2

  const ii = i & 255
  const jj = j & 255
  const gi0 = PERM[ii + PERM[jj]] & 7
  const gi1 = PERM[ii + i1 + PERM[jj + j1]] & 7
  const gi2 = PERM[ii + 1 + PERM[jj + 1]] & 7

  let t0 = 0.5 - x0 * x0 - y0 * y0
  if (t0 >= 0) {
    t0 *= t0
    n0 = t0 * t0 * (GRAD3[gi0][0] * x0 + GRAD3[gi0][1] * y0)
  }

  let t1 = 0.5 - x1 * x1 - y1 * y1
  if (t1 >= 0) {
    t1 *= t1
    n1 = t1 * t1 * (GRAD3[gi1][0] * x1 + GRAD3[gi1][1] * y1)
  }

  let t2 = 0.5 - x2 * x2 - y2 * y2
  if (t2 >= 0) {
    t2 *= t2
    n2 = t2 * t2 * (GRAD3[gi2][0] * x2 + GRAD3[gi2][1] * y2)
  }

  return 70 * (n0 + n1 + n2)
}

/**
 * Shared wave constants mirrored verbatim inside the GLSL Grass Vertex Shader
 * so grass waves, tree branches, wind ribbons, and leaves respond to one wind field.
 */
export const WIND_CONFIG = {
  steadyBase: 0.36,
  waveFreq1: 0.19,   // world-space spatial frequency (grass & scene)
  waveSpeed1: 1.24,  // left -> right gust travel speed
  waveFreq2: 0.085,
  waveSpeed2: 0.58,
  pxToWorld: 0.018,  // maps 2D screen px coordinate into the same world gust phase
}

/**
 * Sample the shared unified wind field at normalized/screen horizontal coordinate `x` (px)
 * and elapsed `time` (seconds).
 *
 * Returns:
 * - `strength`: total wind push [~0.2, 1.45]
 * - `gustFactor`: smooth 0..1 crest envelope when a major left-to-right gust passes `x`
 * - `velocityX`: continuous horizontal wind velocity for leaves, dandelion seeds & ribbons
 * - `liftY`: upward aerodynamic lift during gust crests
 * - `turbulence`: fine high-frequency flutter
 */
export function getWindGust(x, time) {
  const wx = (Number.isFinite(x) ? x : 0) * WIND_CONFIG.pxToWorld

  // Traveling left-to-right gusts (identical phase velocity to GLSL Grass Shader)
  const wave1 = Math.sin(wx * WIND_CONFIG.waveFreq1 - time * WIND_CONFIG.waveSpeed1)
  const wave2 = Math.sin(wx * WIND_CONFIG.waveFreq2 - time * WIND_CONFIG.waveSpeed2 + 1.15)
  const macroNoise = simplex2D(wx * 0.11 - time * 0.32, time * 0.14)
  const microNoise = simplex2D(wx * 0.45 - time * 0.95, time * 0.42 + 7.3)

  // Periodic stronger gust pulse sweeping across the scene
  const rawEnvelope = Math.max(0, wave1 * 0.62 + wave2 * 0.38 + macroNoise * 0.25)
  const gustFactor = Math.min(1, Math.pow(rawEnvelope, 1.35))

  const strength = WIND_CONFIG.steadyBase + gustFactor * 0.88 + microNoise * 0.14
  const velocityX = 1.05 + gustFactor * 2.55 + macroNoise * 0.28
  const liftY = -0.18 * gustFactor + microNoise * 0.12

  return {
    strength,
    gustFactor,
    velocityX,
    liftY,
    turbulence: microNoise,
  }
}
