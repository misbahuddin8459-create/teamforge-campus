import { useEffect, useRef, useState } from 'react'

// Build-time discovery of optional pre-rendered sequence frames in /public/frames/**.
// When empty ({}), zero network requests are fired (no HTTP 404 console noise).
const DISCOVERED_FRAMES = import.meta.glob('/public/frames/**/*.{webp,png,jpg,jpeg}', {
  eager: false,
  query: '?url',
  import: 'default',
})

/**
 * Reusable wheel/scroll-scrubbed <canvas> sequence player.
 * If frames exist under `frameDir`, preloads and scrubs them smoothly via `scrollProgressRef`.
 * Otherwise stays transparent/dormant so the procedural WebGL/Canvas2D Nature World renders cleanly.
 */
export function ScrollSequenceCanvas({
  frameDir = '/frames/meadow',
  scrollProgressRef,
  startProgress = 0,
  endProgress = 0.35,
  className = '',
}) {
  const canvasRef = useRef(null)
  const [hasFrames, setHasFrames] = useState(false)

  useEffect(() => {
    const matchingKeys = Object.keys(DISCOVERED_FRAMES)
      .filter((k) => k.replace('/public', '').startsWith(frameDir))
      .sort()

    if (matchingKeys.length === 0) {
      setHasFrames(false)
      return undefined
    }

    let cancelled = false
    let rafId = 0
    const loadedImages = new Array(matchingKeys.length)
    let readyCount = 0

    Promise.all(
      matchingKeys.map(async (key, idx) => {
        const loader = DISCOVERED_FRAMES[key]
        const url = typeof loader === 'function' ? await loader() : null
        if (!url || cancelled) return
        const img = new Image()
        img.decoding = 'async'
        img.onload = () => {
          readyCount += 1
          loadedImages[idx] = img
        }
        img.src = url
      })
    ).then(() => {
      if (!cancelled) setHasFrames(true)
    })

    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return undefined

    let lastDrawn = -1
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.max(1, Math.floor(window.innerWidth * dpr))
      canvas.height = Math.max(1, Math.floor(window.innerHeight * dpr))
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      lastDrawn = -1
    }
    resize()
    window.addEventListener('resize', resize, { passive: true })

    const drawTick = () => {
      if (!cancelled && readyCount > 0) {
        const raw = scrollProgressRef?.current ?? 0
        const span = Math.max(0.001, endProgress - startProgress)
        const local = Math.max(0, Math.min(1, (raw - startProgress) / span))
        const frameIdx = Math.min(
          loadedImages.length - 1,
          Math.floor(local * (loadedImages.length - 1))
        )
        const frameImg = loadedImages[frameIdx]
        if (frameImg && frameIdx !== lastDrawn) {
          lastDrawn = frameIdx
          const vw = window.innerWidth
          const vh = window.innerHeight
          const scale = Math.max(vw / frameImg.width, vh / frameImg.height)
          const dw = frameImg.width * scale
          const dh = frameImg.height * scale
          ctx.clearRect(0, 0, vw, vh)
          ctx.drawImage(frameImg, (vw - dw) * 0.5, (vh - dh) * 0.5, dw, dh)
        }
      }
      rafId = requestAnimationFrame(drawTick)
    }
    rafId = requestAnimationFrame(drawTick)

    return () => {
      cancelled = true
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
    }
  }, [endProgress, frameDir, scrollProgressRef, startProgress])

  if (!hasFrames) return null

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-[1] ${className}`}
    />
  )
}
