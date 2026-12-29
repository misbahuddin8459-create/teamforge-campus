// ============================================================================
// SINGLE-SOURCE-OF-TRUTH BIOME & SCROLL CHOREOGRAPHY CONFIG
// Scale viewport bands smoothly by changing BAND_MULTIPLIER (1.0 = judge-friendly default,
// 2.2 = extended 1000vh / 300vh cinematic exhibition pacing).
// ============================================================================

export const BAND_MULTIPLIER = 1.0

export const BIOME_RANGES = {
  meadow: {
    id: 'meadow',
    label: 'Sunlit Canopy & Rolling Lawn',
    start: 0.0,
    end: 0.28,
    entryBufferVh: Math.round(100 * BAND_MULTIPLIER),
    bandVh: Math.round(380 * BAND_MULTIPLIER),
    exitBufferVh: Math.round(120 * BAND_MULTIPLIER),
  },
  forest: {
    id: 'forest',
    label: 'Misty Living Forest & Wildlife',
    start: 0.28,
    end: 0.69,
    entryBufferVh: Math.round(120 * BAND_MULTIPLIER),
    bandVh: Math.round(460 * BAND_MULTIPLIER),
    exitBufferVh: Math.round(120 * BAND_MULTIPLIER),
  },
  ocean: {
    id: 'ocean',
    label: 'Coastal Ocean & Rolling Waves',
    start: 0.69,
    end: 1.0,
    entryBufferVh: Math.round(120 * BAND_MULTIPLIER),
    bandVh: Math.round(420 * BAND_MULTIPLIER),
    exitBufferVh: Math.round(100 * BAND_MULTIPLIER),
  },
}

const clamp01 = (v) => Math.max(0, Math.min(1, v))
const smoothstep = (e0, e1, x) => {
  const k = clamp01((x - e0) / Math.max(0.0001, e1 - e0))
  return k * k * (3 - 2 * k)
}

/**
 * Returns active biome id ('meadow' | 'forest' | 'ocean') at normalized scroll progress [0..1].
 */
export function getActiveBiome(progress) {
  if (progress < BIOME_RANGES.meadow.end - 0.01) return 'meadow'
  if (progress < BIOME_RANGES.ocean.start) return 'forest'
  return 'ocean'
}

/**
 * Maps normalized 0..1 scroll progress into blended biome weights [0..1].
 */
export function getNormalizedBiomeWeights(progress) {
  const s = clamp01(progress)
  const meadow = 1 - smoothstep(0.24, 0.39, s)
  const forest = smoothstep(0.23, 0.38, s) * (1 - smoothstep(0.62, 0.76, s))
  const ocean = smoothstep(0.62, 0.78, s)
  return { meadow, forest, ocean }
}
