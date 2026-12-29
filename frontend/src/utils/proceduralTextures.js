import * as THREE from 'three'
import { simplex2D } from './windPhysics'

// ============================================================================
// PROCEDURAL CANVAS & DATA TEXTURES (Albedo, Bump, Roughness, Normals, Leaf Alpha)
// Mipmapped + Anisotropic filtered, zero external URLs & zero getImageData calls
// ============================================================================

function configureTexture(tex, anisotropy = 4, repeatX = 1, repeatY = 1, isColor = true) {
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(repeatX, repeatY)
  tex.generateMipmaps = true
  tex.minFilter = THREE.LinearMipmapLinearFilter
  tex.magFilter = THREE.LinearFilter
  tex.anisotropy = anisotropy
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace
  tex.needsUpdate = true
  return tex
}

/**
 * Generates fissured oak/cedar bark Albedo, Bump, and Roughness textures.
 */
export function createBarkTextures(anisotropy = 4) {
  const w = 256
  const h = 256

  const albCanvas = document.createElement('canvas')
  albCanvas.width = w
  albCanvas.height = h
  const aCtx = albCanvas.getContext('2d')

  const bumpCanvas = document.createElement('canvas')
  bumpCanvas.width = w
  bumpCanvas.height = h
  const bCtx = bumpCanvas.getContext('2d')

  const roughCanvas = document.createElement('canvas')
  roughCanvas.width = w
  roughCanvas.height = h
  const rCtx = roughCanvas.getContext('2d')

  aCtx.fillStyle = '#2B1F17'
  aCtx.fillRect(0, 0, w, h)
  bCtx.fillStyle = '#686868'
  bCtx.fillRect(0, 0, w, h)
  rCtx.fillStyle = '#D8D8D8'
  rCtx.fillRect(0, 0, w, h)

  for (let x = 0; x < w; x += 2) {
    for (let y = 0; y < h; y += 4) {
      const f1 = simplex2D(x * 0.085, y * 0.022)
      const f2 = simplex2D(x * 0.22 + 9, y * 0.06 - 4)
      const ridge = f1 * 0.72 + f2 * 0.28

      if (ridge > 0.14) {
        const bright = ridge > 0.45
        aCtx.fillStyle = bright ? '#564334' : '#3E2F23'
        aCtx.fillRect(x, y, 2, 5)
        bCtx.fillStyle = bright ? '#D0D0D0' : '#A2A2A2'
        bCtx.fillRect(x, y, 2, 5)
        rCtx.fillStyle = '#B8B8B8'
        rCtx.fillRect(x, y, 2, 5)
      } else if (ridge < -0.22) {
        aCtx.fillStyle = '#140E0A'
        aCtx.fillRect(x, y, 2, 6)
        bCtx.fillStyle = '#262626'
        bCtx.fillRect(x, y, 2, 6)
        rCtx.fillStyle = '#F2F2F2'
        rCtx.fillRect(x, y, 2, 6)
      }

      const moss = simplex2D(x * 0.045 + 31, y * 0.045 - 12)
      if (moss > 0.56) {
        aCtx.fillStyle = 'rgba(72, 102, 54, 0.45)'
        aCtx.fillRect(x, y, 3, 4)
      }
    }
  }

  return {
    map: configureTexture(new THREE.CanvasTexture(albCanvas), anisotropy, 2, 4, true),
    bumpMap: configureTexture(new THREE.CanvasTexture(bumpCanvas), anisotropy, 2, 4, false),
    roughnessMap: configureTexture(new THREE.CanvasTexture(roughCanvas), anisotropy, 2, 4, false),
  }
}

/**
 * Generates stratified mossy stone / cliff Albedo, Bump, and Roughness textures.
 */
export function createRockSoilTextures(anisotropy = 4) {
  const size = 256
  const albCanvas = document.createElement('canvas')
  albCanvas.width = size
  albCanvas.height = size
  const aCtx = albCanvas.getContext('2d')

  const bumpCanvas = document.createElement('canvas')
  bumpCanvas.width = size
  bumpCanvas.height = size
  const bCtx = bumpCanvas.getContext('2d')

  const roughCanvas = document.createElement('canvas')
  roughCanvas.width = size
  roughCanvas.height = size
  const rCtx = roughCanvas.getContext('2d')

  aCtx.fillStyle = '#3B423D'
  aCtx.fillRect(0, 0, size, size)
  bCtx.fillStyle = '#808080'
  bCtx.fillRect(0, 0, size, size)
  rCtx.fillStyle = '#D4D4D4'
  rCtx.fillRect(0, 0, size, size)

  for (let y = 0; y < size; y += 3) {
    for (let x = 0; x < size; x += 3) {
      const n1 = simplex2D(x * 0.032, y * 0.058)
      const n2 = simplex2D(x * 0.11 - 7, y * 0.11 + 14)
      const v = n1 * 0.65 + n2 * 0.35

      if (v > 0.22) {
        aCtx.fillStyle = v > 0.48 ? '#697268' : '#4E5750'
        bCtx.fillStyle = '#C8C8C8'
        rCtx.fillStyle = '#B4B4B4'
      } else if (v < -0.20) {
        aCtx.fillStyle = '#202624'
        bCtx.fillStyle = '#353535'
        rCtx.fillStyle = '#EBEBEB'
      } else {
        aCtx.fillStyle = '#3B423D'
        bCtx.fillStyle = '#828282'
        rCtx.fillStyle = '#D2D2D2'
      }
      aCtx.fillRect(x, y, 3, 3)
      bCtx.fillRect(x, y, 3, 3)
      rCtx.fillRect(x, y, 3, 3)

      const moss = simplex2D(x * 0.045 + 17, y * 0.045 + 9)
      if (moss > 0.46) {
        aCtx.fillStyle = 'rgba(72, 108, 49, 0.52)'
        aCtx.fillRect(x, y, 3, 3)
      }
    }
  }

  return {
    map: configureTexture(new THREE.CanvasTexture(albCanvas), anisotropy, 4, 4, true),
    bumpMap: configureTexture(new THREE.CanvasTexture(bumpCanvas), anisotropy, 4, 4, false),
    roughnessMap: configureTexture(new THREE.CanvasTexture(roughCanvas), anisotropy, 4, 4, false),
  }
}

/**
 * Generates organic meadow turf & dark loam soil texture for terrain triplanar blending.
 */
export function createMeadowSoilTexture(anisotropy = 4) {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')

  ctx.fillStyle = '#223B1B'
  ctx.fillRect(0, 0, size, size)

  for (let y = 0; y < size; y += 3) {
    for (let x = 0; x < size; x += 3) {
      const n = simplex2D(x * 0.05, y * 0.05) * 0.65 + simplex2D(x * 0.16, y * 0.16) * 0.35
      if (n > 0.25) {
        ctx.fillStyle = n > 0.5 ? '#486C2B' : '#315422'
      } else if (n < -0.25) {
        ctx.fillStyle = '#182615'
      } else {
        ctx.fillStyle = '#26421E'
      }
      ctx.fillRect(x, y, 3, 3)
    }
  }

  return configureTexture(new THREE.CanvasTexture(canvas), anisotropy, 1, 1, true)
}

/**
 * Draws a crisp transparent botanical leaf-spray branch texture used on angled
 * alpha-cutout planes (`alphaTest: 0.45`, `THREE.DoubleSide`) — ZERO spheres or cones.
 */
export function createAlphaLeafClusterTexture(anisotropy = 4) {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')

  ctx.clearRect(0, 0, size, size)

  let seed = 9187
  const rnd = () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }

  // Central woody twig spine
  ctx.strokeStyle = '#3C2B1E'
  ctx.lineWidth = 4
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(size * 0.5, size * 0.94)
  ctx.quadraticCurveTo(size * 0.48, size * 0.52, size * 0.52, size * 0.14)
  ctx.stroke()

  // 42 sharp opaque serrated botanical leaves with crisp transparent cutouts between them
  for (let i = 0; i < 42; i += 1) {
    const t = i / 41
    const baseY = size * (0.86 - t * 0.70)
    const side = i % 2 === 0 ? 1 : -1
    const spread = (1 - Math.abs(t - 0.45) * 0.95) * (size * 0.34)
    const lx = size * 0.5 + side * (8 + rnd() * spread)
    const ly = baseY + (rnd() - 0.5) * 26
    const len = 22 + rnd() * 20
    const wid = 8 + rnd() * 6
    const ang = side * (0.45 + rnd() * 0.75) - t * side * 0.25

    // Secondary thin stem to twig
    ctx.strokeStyle = '#4A3A24'
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.moveTo(size * 0.5, baseY + 6)
    ctx.lineTo(lx, ly)
    ctx.stroke()

    ctx.save()
    ctx.translate(lx, ly)
    ctx.rotate(ang)

    // Solid opaque leaf blade (>0.95 alpha so alphaTest: 0.45 cuts razor-sharp)
    const shade = rnd()
    ctx.fillStyle = shade > 0.68 ? '#658F36' : shade > 0.32 ? '#3F692A' : '#274A1E'
    ctx.beginPath()
    ctx.moveTo(0, -len)
    ctx.bezierCurveTo(wid, -len * 0.28, wid * 0.95, len * 0.42, 0, len * 0.62)
    ctx.bezierCurveTo(-wid * 0.95, len * 0.42, -wid, -len * 0.28, 0, -len)
    ctx.fill()

    // Crisp sun midrib vein
    ctx.strokeStyle = '#9BB85A'
    ctx.lineWidth = 1.1
    ctx.beginPath()
    ctx.moveTo(0, -len * 0.85)
    ctx.lineTo(0, len * 0.52)
    ctx.stroke()
    ctx.restore()
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.ClampToEdgeWrapping
  tex.wrapT = THREE.ClampToEdgeWrapping
  tex.generateMipmaps = true
  tex.minFilter = THREE.LinearMipmapLinearFilter
  tex.magFilter = THREE.LinearFilter
  tex.anisotropy = anisotropy
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

/**
 * Generates seamless tileable periodic FBM ocean normal map (zero directional sine grids).
 */
export function createWaterNormalDataTexture(size = 128, freqScale = 1, phaseOffset = 0, anisotropy = 8) {
  const data = new Uint8Array(size * size * 4)

  const periodicNoise = (gx, gy, period, seed) => {
    const x0 = Math.floor(gx)
    const y0 = Math.floor(gy)
    const fx = gx - x0
    const fy = gy - y0
    const ux = fx * fx * (3 - 2 * fx)
    const uy = fy * fy * (3 - 2 * fy)
    const mod = (n) => ((n % period) + period) % period
    const h = (ix, iy) => {
      const n = Math.sin(mod(ix) * 127.1 + mod(iy) * 311.7 + seed * 74.7) * 43758.5453123
      return n - Math.floor(n)
    }
    const a = h(x0, y0)
    const b = h(x0 + 1, y0)
    const c = h(x0, y0 + 1)
    const d = h(x0 + 1, y0 + 1)
    return (a + (b - a) * ux) * (1 - uy) + (c + (d - c) * ux) * uy
  }

  const hAt = (u, v) => {
    // Rotate domain per octave using periodic torus sampling so zero grid/axis stripes occur
    const p1 = 6 * freqScale
    const p2 = 11 * freqScale
    const p3 = 19 * freqScale
    const p4 = 31 * freqScale
    const r1x = (u * 0.8 + v * 0.6) * p1
    const r1y = (-u * 0.6 + v * 0.8) * p1
    const r2x = (u * 0.6 - v * 0.8) * p2
    const r2y = (u * 0.8 + v * 0.6) * p2
    return (
      (periodicNoise(u * p1, v * p1, p1, 1.3 + phaseOffset) - 0.5) * 0.42 +
      (periodicNoise(r1x, r1y, p1, 5.7 + phaseOffset) - 0.5) * 0.28 +
      (periodicNoise(r2x, r2y, p2, 11.4 + phaseOffset) - 0.5) * 0.18 +
      (periodicNoise(u * p3, v * p3, p3, 21.1 + phaseOffset) - 0.5) * 0.08 +
      (periodicNoise(u * p4, v * p4, p4, 33.9 + phaseOffset) - 0.5) * 0.04
    )
  }

  const eps = 1 / size
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const u = x / size
      const v = y / size
      const dx = (hAt(u - eps, v) - hAt(u + eps, v)) * 2.1
      const dy = (hAt(u, v - eps) - hAt(u, v + eps)) * 2.1
      const dz = 1.0
      const len = Math.hypot(dx, dy, dz) || 1
      const idx = (y * size + x) * 4
      data[idx] = Math.round(((dx / len) * 0.5 + 0.5) * 255)
      data[idx + 1] = Math.round(((dy / len) * 0.5 + 0.5) * 255)
      data[idx + 2] = Math.round(((dz / len) * 0.5 + 0.5) * 255)
      data[idx + 3] = 255
    }
  }

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat)
  return configureTexture(tex, anisotropy, 1, 1, false)
}
