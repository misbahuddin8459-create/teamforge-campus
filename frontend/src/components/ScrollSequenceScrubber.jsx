import { useEffect, useMemo, useRef } from 'react'

// Build-time discovery of pre-rendered sequence frames under /public/frames/**.
// When empty ({}), zero 404 network fetches are fired and the app HUD displays a clean setup notice.
const DISCOVERED_FRAMES = import.meta.glob('/public/frames/**/*.{webp,png,jpg,jpeg}', {
  eager: false,
  query: '?url',
  import: 'default',
})

export const SEQUENCE_CONFIG = {
  prefix: 'f_',
  ext: 'webp',
  maxFramesPerBiome: 96,
  overlapBand: 0.1, // 10% crossfade + vertical blinds transition band
  batchSize: 8,
  mobileMaxWidth: 768,
  maxDpr: 1.75,
  blindColumns: 6,
  biomes: [
    { id: 'meadow', dir: '/frames/meadow', start: 0.0, end: 0.35, label: 'Meadow' },
    { id: 'forest', dir: '/frames/forest', start: 0.25, end: 0.75, label: 'Forest' },
    { id: 'ocean', dir: '/frames/ocean', start: 0.65, end: 1.0, label: 'Ocean' },
  ],
}

const clamp01 = (v) => Math.max(0, Math.min(1, v))
const smoothstep = (e0, e1, x) => {
  const k = clamp01((x - e0) / Math.max(0.0001, e1 - e0))
  return k * k * (3 - 2 * k)
}

function getBiomeKeys(dir, isMobile) {
  const mobileDir = `${dir}/mobile/`
  const desktopPrefix = `${dir}/${SEQUENCE_CONFIG.prefix}`
  const allKeys = Object.keys(DISCOVERED_FRAMES).sort()

  const mobileKeys = allKeys.filter((k) => k.replace('/public', '').startsWith(mobileDir))
  if (isMobile && mobileKeys.length > 0) {
    return mobileKeys.slice(0, SEQUENCE_CONFIG.maxFramesPerBiome)
  }

  const desktopKeys = allKeys
    .filter((k) => {
      const clean = k.replace('/public', '')
      return clean.startsWith(desktopPrefix) || (clean.startsWith(`${dir}/`) && !clean.includes('/mobile/'))
    })
    .slice(0, SEQUENCE_CONFIG.maxFramesPerBiome)

  if (isMobile && desktopKeys.length > 2) {
    // Lightweight mobile budget: keep first hero frame + every 2nd frame
    return desktopKeys.filter((_, idx) => idx === 0 || idx % 2 === 0)
  }
  return desktopKeys
}

function drawCoverFrame(ctx, bitmap, vw, vh, zoomScale = 1.0, alpha = 1.0) {
  if (!bitmap || !bitmap.width || !bitmap.height) return
  const baseScale = Math.max(vw / bitmap.width, vh / bitmap.height) * zoomScale
  const dw = bitmap.width * baseScale
  const dh = bitmap.height * baseScale
  const dx = (vw - dw) * 0.5
  const dy = (vh - dh) * 0.5

  ctx.save()
  ctx.globalAlpha = alpha
  ctx.drawImage(bitmap, dx, dy, dw, dh)
  ctx.restore()
}

function drawBlindsCrossfadeFrame(ctx, bitmap, vw, vh, zoomScale, mix, blindColumns = 6) {
  if (!bitmap || !bitmap.width || !bitmap.height || mix <= 0.005) return
  const colW = vw / blindColumns

  ctx.save()
  ctx.beginPath()
  for (let c = 0; c < blindColumns; c += 1) {
    // Stagger each column slightly for an editorial shutter sweep
    const colReveal = clamp01((mix - c * 0.035) / Math.max(0.15, 1 - blindColumns * 0.035))
    if (colReveal <= 0.005) continue
    const x = c * colW
    ctx.rect(x, 0, colW * colReveal + 0.75, vh)
  }
  ctx.clip()
  drawCoverFrame(ctx, bitmap, vw, vh, zoomScale, Math.min(1, mix * 1.15))
  ctx.restore()
}

function nearestDecodedBitmap(bitmaps, targetIdx) {
  if (!bitmaps || bitmaps.length === 0) return null
  if (bitmaps[targetIdx]) return bitmaps[targetIdx]
  for (let d = 1; d < bitmaps.length; d += 1) {
    if (targetIdx - d >= 0 && bitmaps[targetIdx - d]) return bitmaps[targetIdx - d]
    if (targetIdx + d < bitmaps.length && bitmaps[targetIdx + d]) return bitmaps[targetIdx + d]
  }
  return null
}

/**
 * Cinema-grade Apple-style <ScrollSequenceScrubber /> driven by Lenis + GSAP ScrollTrigger.
 * Loads f_0001.webp eagerly per biome and streams remaining frames via fetch() + createImageBitmap().
 * When /public/frames/ contains no extracted WebP sequences yet, fires zero 404 requests and
 * reports setup instructions cleanly via `onStatusMeta`.
 */
export function ScrollSequenceScrubber({
  scrollProgressRef,
  scrollVelocityRef,
  motionMode = 'full',
  onStatusMeta,
  className = '',
}) {
  const canvasRef = useRef(null)
  const motionModeRef = useRef(motionMode)

  const availableBiomes = useMemo(() => {
    const isMobile =
      typeof window !== 'undefined' && window.innerWidth <= SEQUENCE_CONFIG.mobileMaxWidth
    return SEQUENCE_CONFIG.biomes
      .map((b) => ({
        ...b,
        keys: getBiomeKeys(b.dir, isMobile),
      }))
      .filter((b) => b.keys.length > 0)
  }, [])

  const hasAnyFrames = availableBiomes.length > 0

  useEffect(() => {
    motionModeRef.current = motionMode
  }, [motionMode])

  useEffect(() => {
    if (availableBiomes.length === 0) {
      onStatusMeta?.({
        active: false,
        loadedFrames: 0,
        totalFrames: 0,
        setupHint:
          'Frames missing (/public/frames/{meadow,forest,ocean}) — Live WebGL2 active',
      })
      return undefined
    }

    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d', { alpha: false })
    if (!canvas || !ctx) return undefined

    const abortController = new AbortController()
    const { signal } = abortController
    let disposed = false
    let rafId = 0

    const totalFrames = availableBiomes.reduce((acc, b) => acc + b.keys.length, 0)
    let loadedFrames = 0
    const biomeBitmaps = new Map(
      availableBiomes.map((b) => [b.id, new Array(b.keys.length).fill(null)])
    )

    const reportProgress = () => {
      if (disposed) return
      onStatusMeta?.({
        active: true,
        loadedFrames,
        totalFrames,
        setupHint: `WebP Scrubber Active (${loadedFrames}/${totalFrames} frames decoded)`,
      })
    }
    reportProgress()

    let dirty = true
    const decodeFrameKey = async (biomeId, key, idx) => {
      if (disposed || signal.aborted) return
      try {
        const loader = DISCOVERED_FRAMES[key]
        const url = typeof loader === 'function' ? await loader() : null
        if (!url || disposed || signal.aborted) return
        const res = await fetch(url, { signal })
        if (!res.ok || disposed || signal.aborted) return
        const blob = await res.blob()
        const bitmap = await createImageBitmap(blob)
        if (disposed || signal.aborted) {
          bitmap.close?.()
          return
        }
        const arr = biomeBitmaps.get(biomeId)
        if (arr) {
          arr[idx] = bitmap
          loadedFrames += 1
          dirty = true
          if (idx === 0 || loadedFrames % 8 === 0 || loadedFrames === totalFrames) {
            reportProgress()
          }
        } else {
          bitmap.close?.()
        }
      } catch (err) {
        if (err?.name !== 'AbortError') {
          console.warn(`[ScrollSequenceScrubber] Frame decode skipped (${biomeId}[${idx}]):`, err)
        }
      }
    }

    // 1. Eagerly load hero frame 0001 of each biome immediately for zero blank flash
    Promise.all(
      availableBiomes.map((b) => decodeFrameKey(b.id, b.keys[0], 0))
    ).then(async () => {
      if (disposed || signal.aborted) return
      // 2. Progressively stream remaining frames in batches
      const queue = []
      availableBiomes.forEach((b) => {
        for (let i = 1; i < b.keys.length; i += 1) {
          queue.push({ biomeId: b.id, key: b.keys[i], idx: i })
        }
      })
      for (let i = 0; i < queue.length; i += SEQUENCE_CONFIG.batchSize) {
        if (disposed || signal.aborted) break
        const batch = queue.slice(i, i + SEQUENCE_CONFIG.batchSize)
        await Promise.all(batch.map((item) => decodeFrameKey(item.biomeId, item.key, item.idx)))
      }
    })

    let viewW = window.innerWidth
    let viewH = window.innerHeight
    const syncSize = () => {
      viewW = window.innerWidth
      viewH = window.innerHeight
      const dpr = Math.min(window.devicePixelRatio || 1, SEQUENCE_CONFIG.maxDpr)
      canvas.width = Math.max(1, Math.floor(viewW * dpr))
      canvas.height = Math.max(1, Math.floor(viewH * dpr))
      canvas.style.width = `${viewW}px`
      canvas.style.height = `${viewH}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      dirty = true
    }
    syncSize()
    window.addEventListener('resize', syncSize, { passive: true })

    let lastRenderKey = ''
    let smoothVelScale = 1.0

    const getBiomeSlice = (biomeId) => availableBiomes.find((b) => b.id === biomeId) || availableBiomes[0]

    const renderTick = () => {
      if (disposed) return

      const p = clamp01(scrollProgressRef?.current ?? 0)
      const isCalm = motionModeRef.current === 'calm'
      const rawVel = isCalm ? 0 : Math.min(1, Math.abs(scrollVelocityRef?.current ?? 0))
      const targetScale = 1.0 + rawVel * 0.03
      smoothVelScale += (targetScale - smoothVelScale) * 0.22
      const quantizedScale = Number(smoothVelScale.toFixed(3))

      // Determine active biome(s) across the 10% crossfade overlap bands [0.25..0.35] & [0.65..0.75]
      const meadow = getBiomeSlice('meadow')
      const forest = getBiomeSlice('forest')
      const ocean = getBiomeSlice('ocean')

      let baseBiome = meadow
      let nextBiome = null
      let crossfadeMix = 0

      if (p < 0.25) {
        baseBiome = meadow
      } else if (p <= 0.35 && forest && forest.id !== meadow.id) {
        baseBiome = meadow
        nextBiome = forest
        crossfadeMix = smoothstep(0.25, 0.35, p)
      } else if (p < 0.65 && forest) {
        baseBiome = forest
      } else if (p <= 0.75 && forest && ocean && ocean.id !== forest.id) {
        baseBiome = forest
        nextBiome = ocean
        crossfadeMix = smoothstep(0.65, 0.75, p)
      } else if (ocean) {
        baseBiome = ocean
      }

      const calcFrameIdx = (biome) => {
        const count = biome.keys.length
        if (isCalm || count <= 1) return 0
        const span = Math.max(0.001, biome.end - biome.start)
        const local = clamp01((p - biome.start) / span)
        return Math.round(local * (count - 1))
      }

      const baseIdx = calcFrameIdx(baseBiome)
      const nextIdx = nextBiome ? calcFrameIdx(nextBiome) : -1
      const qMix = nextBiome ? Number(crossfadeMix.toFixed(2)) : 0
      const nextRenderKey = `${baseBiome.id}:${baseIdx}|${nextBiome?.id || ''}:${nextIdx}|${qMix}|${quantizedScale}|${viewW}x${viewH}`

      if (dirty || nextRenderKey !== lastRenderKey) {
        const baseBmp = nearestDecodedBitmap(biomeBitmaps.get(baseBiome.id), baseIdx)
        const nextBmp = nextBiome ? nearestDecodedBitmap(biomeBitmaps.get(nextBiome.id), nextIdx) : null

        if (baseBmp || nextBmp) {
          ctx.fillStyle = '#0B1410'
          ctx.fillRect(0, 0, viewW, viewH)
          if (baseBmp) {
            drawCoverFrame(ctx, baseBmp, viewW, viewH, quantizedScale, 1.0)
          }
          if (nextBmp && qMix > 0.005) {
            drawBlindsCrossfadeFrame(
              ctx,
              nextBmp,
              viewW,
              viewH,
              quantizedScale,
              qMix,
              SEQUENCE_CONFIG.blindColumns
            )
          }
          lastRenderKey = nextRenderKey
          dirty = false
        }
      }

      rafId = requestAnimationFrame(renderTick)
    }

    rafId = requestAnimationFrame(renderTick)

    return () => {
      disposed = true
      cancelAnimationFrame(rafId)
      abortController.abort()
      window.removeEventListener('resize', syncSize)
      biomeBitmaps.forEach((arr) => {
        arr.forEach((bmp) => bmp?.close?.())
      })
      biomeBitmaps.clear()
    }
  }, [availableBiomes, onStatusMeta, scrollProgressRef, scrollVelocityRef])

  if (!hasAnyFrames) return null

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-0 overflow-hidden ${className}`}
    >
      <canvas ref={canvasRef} className="absolute inset-0 block w-full h-full" />

      {/* Ambient SVG wind-streak highlights & floating pollen so scene breathes when paused */}
      {motionMode !== 'calm' && (
        <svg
          className="absolute inset-0 w-full h-full opacity-55 mix-blend-screen"
          viewBox="0 0 1600 900"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="tf-wind-streak" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FFF5CC" stopOpacity="0" />
              <stop offset="50%" stopColor="#FFF5CC" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#FFF5CC" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M -220 210 C 260 150, 740 270, 1280 185"
            fill="none"
            stroke="url(#tf-wind-streak)"
            strokeWidth="2"
            strokeLinecap="round"
            className="animate-[pulse_6s_ease-in-out_infinite]"
          />
          <path
            d="M 120 490 C 560 440, 1020 550, 1740 460"
            fill="none"
            stroke="url(#tf-wind-streak)"
            strokeWidth="1.6"
            strokeLinecap="round"
            className="animate-[pulse_8s_ease-in-out_infinite]"
          />
          {[
            [240, 260, 2.2],
            [520, 180, 1.8],
            [860, 340, 2.6],
            [1180, 220, 2.0],
            [1390, 410, 2.4],
            [390, 620, 1.9],
          ].map(([cx, cy, r], i) => (
            <circle
              key={i}
              cx={cx}
              cy={cy}
              r={r}
              fill="#FFE79A"
              opacity="0.55"
              className="animate-pulse"
            />
          ))}
        </svg>
      )}
    </div>
  )
}
