import { getWindGust, simplex2D } from './windPhysics'

// ============================================================================
// HYPER-REALISTIC BOTANICAL, TEXTURE & ATMOSPHERIC CANVAS HELPERS
// Zero geometric cones/triangles/flat circles — layered botanical & terrain craft
// ============================================================================

/**
 * Generates fissured, moss-flecked offscreen oak bark texture tiles.
 */
export function createBarkPattern(ctx) {
  const tile = document.createElement('canvas')
  tile.width = 96
  tile.height = 160
  const tctx = tile.getContext('2d')
  if (!tctx) return '#221711'

  tctx.fillStyle = '#231812'
  tctx.fillRect(0, 0, tile.width, tile.height)

  // Layered bark ridges driven by Simplex noise
  for (let x = 0; x < tile.width; x += 3) {
    for (let y = 0; y < tile.height; y += 6) {
      const ridge = simplex2D(x * 0.14, y * 0.045)
      if (ridge > 0.18) {
        tctx.fillStyle = ridge > 0.52 ? 'rgba(84, 64, 48, 0.42)' : 'rgba(56, 41, 31, 0.48)'
        tctx.fillRect(x, y, 2, 7)
      } else if (ridge < -0.25) {
        tctx.fillStyle = 'rgba(14, 9, 7, 0.55)'
        tctx.fillRect(x, y, 2, 8)
      }
      // Subtle moss / lichen patina on bark
      const moss = simplex2D(x * 0.08 + 20, y * 0.08 + 40)
      if (moss > 0.58) {
        tctx.fillStyle = 'rgba(66, 94, 52, 0.24)'
        tctx.fillRect(x, y, 3, 4)
      }
    }
  }

  return ctx.createPattern(tile, 'repeat') || '#231812'
}

/**
 * Builds 5 high-detail botanical leaf-spray cluster stamps (200x200) using
 * 72 multi-scale serrated/pointed leaves per spray with interior AO shadows,
 * olive midtones, and translucent subsurface sunlit rims.
 */
export function createRealisticCanopyStamps() {
  const palettes = [
    { deep: '#09160E', mid: '#122918', rim: '#1D4123' }, // Deep shadow interior
    { deep: '#102416', mid: '#1D3E21', rim: '#2E582B' }, // Ambient shaded canopy
    { deep: '#19361D', mid: '#2B5326', rim: '#487633' }, // Natural mid foliage
    { deep: '#244621', mid: '#446D2B', rim: '#7DA240' }, // Sunlit olive spray
    { deep: '#355A24', mid: '#6B9134', rim: '#BDC45C' }, // Backlit subsurface golden fringe
  ]

  let seed = 8842
  const rnd = () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }

  return palettes.map((pal) => {
    const size = 200
    const off = document.createElement('canvas')
    off.width = size
    off.height = size
    const octx = off.getContext('2d')
    if (!octx) return off

    const cx = size * 0.5
    const cy = size * 0.5

    // Pass 1: Soft dark interior core occlusion
    const coreGrad = octx.createRadialGradient(cx, cy + 8, 6, cx, cy, 56)
    coreGrad.addColorStop(0, pal.deep)
    coreGrad.addColorStop(0.65, pal.mid)
    coreGrad.addColorStop(1, 'rgba(0,0,0,0)')
    octx.globalAlpha = 0.52
    octx.fillStyle = coreGrad
    octx.beginPath()
    octx.arc(cx, cy, 58, 0, Math.PI * 2)
    octx.fill()

    // Pass 2: 72 individual botanical leaf silhouettes arranged in organic clusters
    for (let i = 0; i < 72; i += 1) {
      const ang = rnd() * Math.PI * 2
      const r = Math.pow(rnd(), 0.68) * 64
      const lx = cx + Math.cos(ang) * r
      const ly = cy + Math.sin(ang) * r * 0.84
      const len = 8 + rnd() * 13
      const wid = 3.2 + rnd() * 4.4
      const rot = ang + (rnd() - 0.5) * 1.35

      // Sun bias toward top-right (+X, -Y)
      const sunBias = (lx - cx) * 0.6 - (ly - cy) * 0.8
      octx.save()
      octx.translate(lx, ly)
      octx.rotate(rot)
      octx.globalAlpha = 0.55 + rnd() * 0.40
      octx.fillStyle = sunBias > 18 && i > 28 ? pal.rim : i < 20 ? pal.deep : pal.mid

      // Asymmetric pointed botanical leaf blade
      octx.beginPath()
      octx.moveTo(0, -len)
      octx.bezierCurveTo(wid * 0.9, -len * 0.3, wid, len * 0.45, 0, len * 0.72)
      octx.bezierCurveTo(-wid, len * 0.45, -wid * 0.9, -len * 0.3, 0, -len)
      octx.fill()

      // Fine central sun rib on top backlit leaves
      if (sunBias > 22 && i > 42) {
        octx.strokeStyle = 'rgba(240, 232, 165, 0.28)'
        octx.lineWidth = 0.7
        octx.beginPath()
        octx.moveTo(0, -len * 0.8)
        octx.lineTo(0, len * 0.55)
        octx.stroke()
      }
      octx.restore()
    }

    // Feathered organic edge mask (never a hard stencil circle)
    octx.save()
    octx.globalCompositeOperation = 'destination-in'
    const mask = octx.createRadialGradient(cx, cy, size * 0.14, cx, cy, size * 0.48)
    mask.addColorStop(0, 'rgba(0,0,0,1)')
    mask.addColorStop(0.68, 'rgba(0,0,0,0.92)')
    mask.addColorStop(1, 'rgba(0,0,0,0)')
    octx.fillStyle = mask
    octx.fillRect(0, 0, size, size)
    octx.restore()

    return off
  })
}

export function createHeroTrees() {
  const specs = [
    // Horizon-ridge distant framing oaks
    { normX: 0.135, baseYFrac: 0.65, lean: 0.08, heightFrac: 0.38, trunkW: 11, depthFade: 0.84, seed: 202 },
    { normX: 0.865, baseYFrac: 0.64, lean: -0.09, heightFrac: 0.40, trunkW: 12, depthFade: 0.84, seed: 303 },
    // Outer foreground framing oaks (trunk flare, bark texture, rich natural canopy)
    { normX: 0.02, baseYFrac: 1.02, lean: 0.15, heightFrac: 0.83, trunkW: 34, depthFade: 1.0, seed: 101 },
    { normX: 0.98, baseYFrac: 1.02, lean: -0.15, heightFrac: 0.85, trunkW: 36, depthFade: 1.0, seed: 404 },
  ]

  return specs.map((sp) => {
    let s = sp.seed
    const rnd = () => {
      s = (s * 16807) % 2147483647
      return (s - 1) / 2147483646
    }

    const branches = []
    const clusters = []
    const branchCount = 6

    for (let b = 0; b < branchCount; b += 1) {
      const side = b % 2 === 0 ? 1 : -1
      const tStart = 0.40 + (b / branchCount) * 0.44
      const angleOffset = side * (0.42 + rnd() * 0.46) + sp.lean * 0.6
      const lenFrac = 0.24 + rnd() * 0.12

      const subBranches = [
        {
          u: 0.56 + rnd() * 0.18,
          angle: angleOffset + side * (0.28 + rnd() * 0.22),
          lenRatio: 0.48 + rnd() * 0.16,
        },
        {
          u: 0.70 + rnd() * 0.16,
          angle: angleOffset - side * (0.24 + rnd() * 0.2),
          lenRatio: 0.42 + rnd() * 0.14,
        },
      ]

      const clusterCount = 4 + (b % 2)
      for (let c = 0; c < clusterCount; c += 1) {
        const along = 0.45 + (c / clusterCount) * 0.58
        const jitterA = (rnd() - 0.5) * 0.5
        const jitterR = 14 + rnd() * 36
        const layerTone = c === 0 ? 0 : c === 1 ? 1 : c === 2 ? 2 : sp.normX > 0.5 ? 4 : 3
        clusters.push({
          branchIdx: b,
          along,
          jitterX: Math.cos(jitterA) * jitterR,
          jitterY: Math.sin(jitterA) * jitterR * 0.65 - (c >= 3 ? 10 : 0),
          scale: 0.74 + rnd() * 0.52,
          stampIdx: layerTone,
          phase: rnd() * Math.PI * 2,
          depthOrder: c,
        })
      }

      branches.push({
        tStart,
        angleOffset,
        lenFrac,
        thickFrac: 0.34 - (b / branchCount) * 0.12,
        subBranches,
        phase: rnd() * Math.PI * 2,
      })
    }

    for (let k = 0; k < 5; k += 1) {
      clusters.push({
        branchIdx: -1,
        along: 0.94 + k * 0.015,
        jitterX: (k - 2) * 30 + (rnd() - 0.5) * 16,
        jitterY: -18 - rnd() * 24,
        scale: 0.80 + rnd() * 0.36,
        stampIdx: k >= 3 ? 4 : 2,
        phase: rnd() * Math.PI * 2,
        depthOrder: k + 1,
      })
    }

    return {
      ...sp,
      branches,
      clusters: clusters.sort((a, b) => a.depthOrder - b.depthOrder),
      phase: rnd() * Math.PI * 2,
    }
  })
}

export function drawRealisticHeroTree(ctx, tree, stamps, barkFill, w, h, t, alpha, partingShift) {
  if (alpha <= 0.01) return

  const sideSign = tree.normX < 0.5 ? -1 : 1
  const baseX = tree.normX * w + sideSign * partingShift
  const baseY = h * (tree.baseYFrac ?? 0.98)
  const treeH = h * tree.heightFrac

  const trunkWind = getWindGust(baseX, t)
  const trunkSway = trunkWind.strength * (tree.depthFade < 1 ? 11 : 18) + Math.sin(t * 0.85 + tree.phase) * 4.5
  const topX = baseX + tree.lean * treeH + trunkSway
  const topY = baseY - treeH * 0.78
  const midX = baseX + (topX - baseX) * 0.44 + trunkSway * 0.25 + sideSign * -6
  const midY = baseY - treeH * 0.42

  ctx.save()
  ctx.globalAlpha = alpha * (tree.depthFade ?? 1)

  const tw = tree.trunkW
  ctx.fillStyle = barkFill
  ctx.beginPath()
  ctx.moveTo(baseX - tw * 1.15, baseY)
  ctx.quadraticCurveTo(baseX - tw * 0.55, baseY - treeH * 0.16, midX - tw * 0.38, midY)
  ctx.quadraticCurveTo(midX - tw * 0.22, midY - treeH * 0.18, topX - tw * 0.13, topY)
  ctx.lineTo(topX + tw * 0.13, topY)
  ctx.quadraticCurveTo(midX + tw * 0.22, midY - treeH * 0.18, midX + tw * 0.38, midY)
  ctx.quadraticCurveTo(baseX + tw * 0.55, baseY - treeH * 0.16, baseX + tw * 1.15, baseY)
  ctx.closePath()
  ctx.fill()

  // Soft natural bark sunlight highlight (dappled gradient rather than a hard yellow line)
  const barkSunGrad = ctx.createLinearGradient(baseX - tw, baseY, baseX + tw, topY)
  barkSunGrad.addColorStop(0, 'rgba(182, 146, 98, 0.22)')
  barkSunGrad.addColorStop(0.6, 'rgba(218, 178, 114, 0.28)')
  barkSunGrad.addColorStop(1, 'rgba(235, 200, 130, 0.12)')
  ctx.strokeStyle = barkSunGrad
  ctx.lineWidth = Math.max(1.8, tw * 0.12)
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(baseX + tw * 0.45, baseY - 12)
  ctx.quadraticCurveTo(midX + tw * 0.24, midY, topX + tw * 0.08, topY + 10)
  ctx.stroke()

  // Level 2: Delayed curved primary + forked secondary branches
  const branchCoords = tree.branches.map((br) => {
    const u = br.tStart
    const omt = 1 - u
    const sx = omt * omt * baseX + 2 * omt * u * midX + u * u * topX
    const sy = omt * omt * baseY + 2 * omt * u * midY + u * u * topY

    const branchWind = getWindGust(sx, t - 0.16)
    const branchSway = branchWind.strength * 24 + Math.sin(t * 1.4 + br.phase) * 7
    const bLen = treeH * br.lenFrac
    const ex = sx + Math.sin(br.angleOffset) * bLen + branchSway
    const ey = sy - Math.cos(br.angleOffset) * bLen * 0.85
    const cx = (sx + ex) * 0.5 + branchSway * 0.35
    const cy = (sy + ey) * 0.5 - bLen * 0.16

    const btw = tw * br.thickFrac
    ctx.fillStyle = barkFill
    ctx.beginPath()
    ctx.moveTo(sx - btw * 0.44, sy)
    ctx.quadraticCurveTo(cx - btw * 0.2, cy, ex, ey)
    ctx.quadraticCurveTo(cx + btw * 0.2, cy + 2, sx + btw * 0.44, sy)
    ctx.closePath()
    ctx.fill()

    // Forked secondary twigs
    br.subBranches.forEach((sb) => {
      const su = sb.u
      const som = 1 - su
      const bx = som * som * sx + 2 * som * su * cx + su * su * ex
      const by = som * som * sy + 2 * som * su * cy + su * su * ey
      const sLen = bLen * sb.lenRatio
      const sex = bx + Math.sin(sb.angle) * sLen + branchSway * 0.35
      const sey = by - Math.cos(sb.angle) * sLen * 0.84
      ctx.strokeStyle = '#231812'
      ctx.lineWidth = Math.max(1.5, btw * 0.36)
      ctx.beginPath()
      ctx.moveTo(bx, by)
      ctx.quadraticCurveTo((bx + sex) * 0.5, (by + sey) * 0.5 - 6, sex, sey)
      ctx.stroke()
    })

    return { sx, sy, cx, cy, ex, ey }
  })

  // Level 3: Hierarchical botanical canopy sprays with atmospheric outer rustle
  for (let i = 0; i < tree.clusters.length; i += 1) {
    const cl = tree.clusters[i]
    let px = topX
    let py = topY
    if (cl.branchIdx >= 0) {
      const bc = branchCoords[cl.branchIdx]
      const u = Math.min(1.06, cl.along)
      const omt = 1 - u
      px = omt * omt * bc.sx + 2 * omt * u * bc.cx + u * u * bc.ex
      py = omt * omt * bc.sy + 2 * omt * u * bc.cy + u * u * bc.ey
    }

    const fx = px + cl.jitterX * (w / 1440)
    const fy = py + cl.jitterY * (h / 900)
    const leafWind = getWindGust(fx, t - 0.26)
    const flutterX = leafWind.gustFactor * 14 + Math.sin(t * 2.8 + cl.phase) * (3.5 + leafWind.strength * 3.5)
    const flutterY = Math.cos(t * 2.2 + cl.phase) * 2.2

    const stamp = stamps[cl.stampIdx % stamps.length]
    const depthScale = tree.depthFade < 1 ? 0.66 : 1.0
    const drawSize = 188 * cl.scale * depthScale * Math.min(1.18, w / 1280)

    ctx.save()
    ctx.translate(fx + flutterX, fy + flutterY)
    ctx.rotate(leafWind.strength * 0.08 + Math.sin(t * 2.1 + cl.phase) * 0.05)
    ctx.drawImage(stamp, -drawSize * 0.5, -drawSize * 0.5, drawSize, drawSize)
    ctx.restore()
  }

  ctx.restore()
}

/**
 * Generates natural misty grove trees (organic branching + foliage crowns,
 * replacing straight vertical sticks) for Biome 2.
 */
export function createMistyForestTrees(count = 20) {
  const arr = []
  for (let i = 0; i < count; i += 1) {
    const layer = i % 3
    let s = (i + 1) * 7919
    const rnd = () => {
      s = (s * 16807) % 2147483647
      return (s - 1) / 2147483646
    }

    const boughs = Array.from({ length: 4 }, (_, bi) => ({
      dir: bi % 2 === 0 ? 1 : -1,
      heightRatio: 0.42 + bi * 0.14 + rnd() * 0.06,
      reach: 34 + rnd() * 44,
      lift: 18 + rnd() * 24,
      curve: (rnd() - 0.5) * 18,
    }))

    arr.push({
      normX: (i + 0.35 + rnd() * 0.35) / count,
      layer,
      heightFactor: layer === 0 ? 0.44 : layer === 1 ? 0.60 : 0.78,
      trunkW: layer === 0 ? 5.5 : layer === 1 ? 11 : 19,
      lean: (rnd() - 0.5) * 0.12,
      phase: rnd() * Math.PI * 2,
      side: i / count < 0.5 ? -1 : 1,
      boughs,
    })
  }
  return arr.sort((a, b) => a.layer - b.layer)
}

export function drawMistyForestTree(ctx, tr, stamps, w, h, t, alpha, zoom) {
  if (alpha <= 0.01) return
  const baseY = h * (tr.layer === 0 ? 0.85 : tr.layer === 1 ? 0.94 : 1.03)
  const scale = 1 + zoom * (tr.layer === 0 ? 0.08 : tr.layer === 1 ? 0.18 : 0.28)
  const spread = tr.side * zoom * (tr.layer === 2 ? 125 : tr.layer === 1 ? 70 : 28)
  const baseX = tr.normX * w + spread
  const treeH = h * tr.heightFactor * scale
  const wind = getWindGust(baseX, t)
  const sway = (wind.strength * 13 + Math.sin(t * 1.15 + tr.phase) * 6) * (tr.layer === 0 ? 0.45 : 1.0)
  const tw = tr.trunkW * scale
  const topX = baseX + tr.lean * treeH + sway
  const topY = baseY - treeH
  const midX = baseX + (topX - baseX) * 0.45 + sway * 0.2

  ctx.save()
  ctx.globalAlpha = alpha * (tr.layer === 0 ? 0.32 : tr.layer === 1 ? 0.56 : 0.82)
  ctx.fillStyle = tr.layer === 0 ? '#112E22' : tr.layer === 1 ? '#0A2017' : '#05120C'

  ctx.beginPath()
  ctx.moveTo(baseX - tw * 0.72, baseY)
  ctx.quadraticCurveTo(midX - tw * 0.32, baseY - treeH * 0.5, topX - tw * 0.11, topY)
  ctx.lineTo(topX + tw * 0.11, topY)
  ctx.quadraticCurveTo(midX + tw * 0.32, baseY - treeH * 0.5, baseX + tw * 0.72, baseY)
  ctx.closePath()
  ctx.fill()

  tr.boughs.forEach((bg, idx) => {
    const sy = baseY - treeH * bg.heightRatio
    const frac = bg.heightRatio
    const sx = baseX + (topX - baseX) * frac
    const ex = sx + bg.dir * bg.reach * scale + sway * 0.28
    const ey = sy - bg.lift * scale
    const cx = (sx + ex) * 0.5
    const cy = (sy + ey) * 0.5 + bg.curve * scale

    ctx.strokeStyle = ctx.fillStyle
    ctx.lineWidth = Math.max(1.8, tw * (0.38 - idx * 0.06))
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(sx, sy)
    ctx.quadraticCurveTo(cx, cy, ex, ey)
    ctx.stroke()

    if (tr.layer >= 1 && stamps[0]) {
      const sz = (tr.layer === 1 ? 84 : 112) * scale
      ctx.save()
      ctx.globalAlpha *= 0.68
      ctx.drawImage(stamps[tr.layer === 1 ? 0 : 1], ex - sz * 0.5, ey - sz * 0.5, sz, sz)
      ctx.restore()
    }
  })
  ctx.restore()
}

/**
 * Generates pre-computed grass blade specs for the rich Canvas 2D fallback renderer (Biome 1).
 */
export function createCanvasGrassField(count = 680) {
  const blades = []
  let s = 31415
  const rnd = () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
  for (let i = 0; i < count; i += 1) {
    const depth = Math.pow(rnd(), 0.75) // 0 = far hill, 1 = close foreground
    blades.push({
      normX: rnd(),
      depth,
      height: 18 + depth * 48 + rnd() * 14,
      width: 1.3 + depth * 2.1,
      lean: (rnd() - 0.35) * 0.35,
      phase: rnd() * Math.PI * 2,
      hueShift: rnd(),
    })
  }
  return blades.sort((a, b) => a.depth - b.depth)
}

/**
 * Hyper-realistic multi-biome Canvas 2D fallback backdrop rendered seamlessly when WebGL is unavailable.
 */
export function drawCanvas2DBackdrop({
  ctx,
  w,
  h,
  t,
  scroll,
  weights,
  grassField,
  mouse,
  fxHigh,
}) {
  const { meadow, forest, ocean } = weights

  // 1. Atmospheric Sky Crossfade
  const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.62)
  if (meadow >= 0.45) {
    // Realistic Rayleigh golden-hour sky
    skyGrad.addColorStop(0, '#366CA0')
    skyGrad.addColorStop(0.54, '#88B4D4')
    skyGrad.addColorStop(0.84, '#E8DDB7')
    skyGrad.addColorStop(1, '#F6DFAB')
  } else if (forest >= ocean) {
    skyGrad.addColorStop(0, '#07140E')
    skyGrad.addColorStop(0.55, '#112E22')
    skyGrad.addColorStop(1, '#1A4030')
  } else {
    skyGrad.addColorStop(0, '#07141C')
    skyGrad.addColorStop(0.52, '#102F3B')
    skyGrad.addColorStop(1, '#1A474F')
  }
  ctx.fillStyle = skyGrad
  ctx.fillRect(0, 0, w, h)

  // Biome 1 Atmospheric Clouds, Sun Disc & Diagonal Crepuscular Sunbeams
  if (meadow > 0.02) {
    ctx.save()
    ctx.globalAlpha = meadow

    // Warm sun bloom upper-right
    const sunX = w * (0.84 + (mouse.x - 0.5) * 0.03)
    const sunY = h * (0.14 + (mouse.y - 0.5) * 0.02)
    const sunGlow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, w * 0.36)
    sunGlow.addColorStop(0, 'rgba(255, 250, 224, 0.85)')
    sunGlow.addColorStop(0.28, 'rgba(255, 232, 168, 0.42)')
    sunGlow.addColorStop(1, 'rgba(255, 232, 168, 0)')
    ctx.fillStyle = sunGlow
    ctx.fillRect(0, 0, w, h * 0.72)

    // Slow-drifting layered volumetric clouds
    const cloudSpecs = [
      { bx: 0.18, by: 0.16, rx: 190, ry: 42, speed: 6 },
      { bx: 0.52, by: 0.21, rx: 240, ry: 50, speed: 4.5 },
      { bx: 0.76, by: 0.13, rx: 165, ry: 36, speed: 7 },
    ]
    cloudSpecs.forEach((c) => {
      const cx = ((c.bx * w + t * c.speed) % (w + c.rx * 2)) - c.rx
      const cy = c.by * h
      const cg = ctx.createRadialGradient(cx, cy - c.ry * 0.2, c.ry * 0.2, cx, cy, c.rx)
      cg.addColorStop(0, 'rgba(255, 252, 242, 0.62)')
      cg.addColorStop(0.55, 'rgba(232, 238, 240, 0.34)')
      cg.addColorStop(1, 'rgba(220, 230, 238, 0)')
      ctx.fillStyle = cg
      ctx.beginPath()
      ctx.ellipse(cx, cy, c.rx, c.ry, 0, 0, Math.PI * 2)
      ctx.fill()
    })

    // 5 diagonal additive-style crepuscular sunbeams from top-right
    ctx.globalCompositeOperation = 'screen'
    for (let r = 0; r < 5; r += 1) {
      const angle = 2.02 + r * 0.085 + Math.sin(t * 0.4 + r) * 0.015
      const len = h * 1.15
      const bx = sunX + Math.cos(angle) * len
      const by = sunY + Math.sin(angle) * len
      const beamG = ctx.createLinearGradient(sunX, sunY, bx, by)
      const pulse = 0.08 + 0.05 * Math.sin(t * 0.75 + r * 1.3)
      beamG.addColorStop(0, `rgba(255, 244, 198, ${pulse * 1.4})`)
      beamG.addColorStop(0.6, `rgba(255, 234, 170, ${pulse})`)
      beamG.addColorStop(1, 'rgba(255, 234, 170, 0)')

      ctx.strokeStyle = beamG
      ctx.lineWidth = 42 + r * 14
      ctx.beginPath()
      ctx.moveTo(sunX, sunY)
      ctx.lineTo(bx, by)
      ctx.stroke()
    }
    ctx.restore()

    // 1.4. Far eroded golden-hour mountain silhouette behind horizon hills
    ctx.save()
    ctx.globalAlpha = meadow * 0.65
    const ridgeG = ctx.createLinearGradient(0, h * 0.36, 0, h * 0.56)
    ridgeG.addColorStop(0, '#9DA47A')
    ridgeG.addColorStop(1, '#587148')
    ctx.fillStyle = ridgeG
    ctx.beginPath()
    ctx.moveTo(0, h * 0.58)
    for (let x = 0; x <= w; x += 24) {
      const r1 = 1 - Math.abs(simplex2D(x * 0.0024, 1.8))
      const r2 = 1 - Math.abs(simplex2D(x * 0.0055 + 4.2, 7.1))
      const ry = h * 0.50 - (Math.pow(Math.max(0, r1), 1.5) * 54 + Math.pow(Math.max(0, r2), 1.7) * 24)
      ctx.lineTo(x, ry)
    }
    ctx.lineTo(w, h * 0.58)
    ctx.closePath()
    ctx.fill()
    ctx.restore()

    // Layered rolling meadow hill contours (far olive -> mid emerald -> deep lush foreground turf)
    ctx.save()
    ctx.globalAlpha = meadow
    const hillLayers = [
      { yFrac: 0.50, amp: 24, freq: 0.0022, phase: 0.4, topCol: '#8C9E5E', botCol: '#486C31' },
      { yFrac: 0.56, amp: 28, freq: 0.0028, phase: 2.1, topCol: '#456D2F', botCol: '#244A1E' },
      { yFrac: 0.64, amp: 22, freq: 0.0034, phase: 4.3, topCol: '#2C5423', botCol: '#132C14' },
    ]
    hillLayers.forEach((hl) => {
      const hg = ctx.createLinearGradient(0, h * hl.yFrac - 30, 0, h)
      hg.addColorStop(0, hl.topCol)
      hg.addColorStop(1, hl.botCol)
      ctx.fillStyle = hg
      ctx.beginPath()
      ctx.moveTo(0, h)
      for (let x = 0; x <= w; x += 28) {
        const y = h * hl.yFrac + Math.sin(x * hl.freq + hl.phase) * hl.amp + Math.cos(x * 0.0011) * 12
        ctx.lineTo(x, y)
      }
      ctx.lineTo(w, h)
      ctx.closePath()
      ctx.fill()
    })

    // 680 layered individual grass blades undulating across rolling turf with unified wind gusts
    const activeGrass = fxHigh ? grassField.length : Math.floor(grassField.length * 0.45)
    for (let i = 0; i < activeGrass; i += 1) {
      const gb = grassField[i]
      const gx = gb.normX * w
      const horizonY = h * 0.52 + Math.sin(gx * 0.0028 + 2.1) * 20
      const gy = horizonY + gb.depth * (h - horizonY + 18)

      const wind = getWindGust(gx, t)
      const bendX = (wind.strength * 22 + Math.sin(t * 2.6 + gb.phase) * 4) * (0.45 + gb.depth * 0.75) + gb.lean * 14
      const tipX = gx + bendX
      const tipY = gy - gb.height + Math.min(10, wind.gustFactor * 8)
      const ctrlX = gx + bendX * 0.34
      const ctrlY = gy - gb.height * 0.56

      const greenTone = gb.hueShift > 0.65 ? '#598233' : gb.hueShift > 0.3 ? '#325E26' : '#1E431C'
      const tipGold = wind.gustFactor > 0.42 ? '#D0C66B' : '#80A244'
      const bladeGrad = ctx.createLinearGradient(gx, gy, tipX, tipY)
      bladeGrad.addColorStop(0, '#0E2411')
      bladeGrad.addColorStop(0.55, greenTone)
      bladeGrad.addColorStop(1, tipGold)

      ctx.strokeStyle = bladeGrad
      ctx.lineWidth = gb.width
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(gx, gy)
      ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY)
      ctx.stroke()
    }
    ctx.restore()
  }

  // Biome 2 Nocturne Gouache Forest Ground & Volumetric Fog Bands
  if (forest > 0.02) {
    ctx.save()
    ctx.globalAlpha = forest
    const mistGrad = ctx.createLinearGradient(0, h * 0.52, 0, h)
    mistGrad.addColorStop(0, 'rgba(13, 38, 44, 0.35)')
    mistGrad.addColorStop(0.55, 'rgba(9, 26, 26, 0.84)')
    mistGrad.addColorStop(1, '#050F12')
    ctx.fillStyle = mistGrad
    ctx.fillRect(0, h * 0.50, w, h * 0.50)

    for (let m = 0; m < 4; m += 1) {
      const mx = ((t * (14 + m * 6) + m * 380) % (w + 540)) - 270
      const my = h * (0.60 + m * 0.095)
      const fg = ctx.createRadialGradient(mx, my, 20, mx, my, 360)
      fg.addColorStop(0, m % 2 === 0 ? 'rgba(96, 162, 152, 0.20)' : 'rgba(56, 108, 134, 0.16)')
      fg.addColorStop(1, 'rgba(96, 162, 152, 0)')
      ctx.fillStyle = fg
      ctx.beginPath()
      ctx.ellipse(mx, my, 370, 58, 0, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }

  // Biome 3 Nocturne Gouache Coastal Ocean Fallback + Eroded Cliffs + Fresnel Sun Glint
  if (ocean > 0.02) {
    ctx.save()
    ctx.globalAlpha = ocean

    const horizonY = h * 0.47
    const sunX = w * 0.68

    // Coastal golden-ochre & Prussian blue nocturne glow
    const hGlow = ctx.createRadialGradient(sunX, horizonY, 8, sunX, horizonY, w * 0.36)
    hGlow.addColorStop(0, 'rgba(236, 186, 108, 0.64)')
    hGlow.addColorStop(0.45, 'rgba(42, 132, 144, 0.26)')
    hGlow.addColorStop(1, 'rgba(8, 22, 30, 0)')
    ctx.fillStyle = hGlow
    ctx.fillRect(0, 0, w, horizonY + 80)

    // Eroded coastal basalt headland silhouettes flanking horizon
    ctx.fillStyle = '#0A1A22'
    ctx.beginPath()
    ctx.moveTo(0, horizonY + 6)
    for (let x = 0; x <= w * 0.28; x += 18) {
      const cliffH = (1 - x / (w * 0.28)) * (45 + 32 * Math.abs(simplex2D(x * 0.015, 2.1)))
      ctx.lineTo(x, horizonY + 4 - cliffH)
    }
    ctx.lineTo(w * 0.28, horizonY + 6)
    ctx.closePath()
    ctx.fill()

    ctx.beginPath()
    ctx.moveTo(w, horizonY + 6)
    for (let x = w; x >= w * 0.74; x -= 18) {
      const cliffH = ((x - w * 0.74) / (w * 0.26)) * (48 + 34 * Math.abs(simplex2D(x * 0.015, 9.4)))
      ctx.lineTo(x, horizonY + 4 - cliffH)
    }
    ctx.lineTo(w * 0.74, horizonY + 6)
    ctx.closePath()
    ctx.fill()

    // Base nocturne ocean basin
    const seaBase = ctx.createLinearGradient(0, horizonY, 0, h)
    seaBase.addColorStop(0, '#0B2C38')
    seaBase.addColorStop(0.45, '#071D26')
    seaBase.addColorStop(1, '#040F16')
    ctx.fillStyle = seaBase
    ctx.fillRect(0, horizonY, w, h - horizonY)

    for (let row = 0; row < 9; row += 1) {
      const depth = row / 8
      const baseRowY = horizonY + 12 + Math.pow(depth, 1.35) * (h - horizonY - 24)
      const amp = 4 + depth * 18
      const speed = 1.15 + depth * 1.1
      const freq = 0.0085 - depth * 0.0042

      const waveGrad = ctx.createLinearGradient(0, baseRowY - amp, 0, baseRowY + 46)
      waveGrad.addColorStop(0, depth < 0.35 ? '#19505C' : '#134D4E')
      waveGrad.addColorStop(0.42, '#08232E')
      waveGrad.addColorStop(1, '#041017')

      ctx.fillStyle = waveGrad
      ctx.beginPath()
      ctx.moveTo(0, h)
      const crestPoints = []
      for (let x = 0; x <= w; x += 18) {
        const g1 = Math.sin(x * freq - t * speed + row * 1.3) * amp
        const g2 = Math.cos(x * freq * 1.9 + t * speed * 0.65 - row) * (amp * 0.38)
        const wy = baseRowY + g1 + g2
        ctx.lineTo(x, wy)
        crestPoints.push([x, wy, g1 + g2])
      }
      ctx.lineTo(w, h)
      ctx.closePath()
      ctx.fill()

      for (let p = 1; p < crestPoints.length; p += 1) {
        const [x1, y1, hVal] = crestPoints[p - 1]
        const [x2, y2] = crestPoints[p]
        const distSun = Math.abs(x1 - sunX) / (110 + depth * 220)
        const sunSpecular = Math.exp(-distSun * distSun) * (0.45 + 0.55 * Math.max(0, Math.sin(t * 2.4 + x1 * 0.04 + row)))

        if (sunSpecular > 0.14) {
          ctx.strokeStyle = `rgba(244, 198, 122, ${sunSpecular * 0.72})`
          ctx.lineWidth = 1.4 + depth * 2.2
          ctx.beginPath()
          ctx.moveTo(x1, y1)
          ctx.lineTo(x2, y2)
          ctx.stroke()
        }

        if (hVal < -amp * 0.48 && ((p + row) % 3 === 0)) {
          ctx.strokeStyle = `rgba(218, 238, 240, ${0.22 + depth * 0.25})`
          ctx.lineWidth = 1.1 + depth * 1.2
          ctx.beginPath()
          ctx.moveTo(x1, y1)
          ctx.lineTo(x2, y2)
          ctx.stroke()
        }
      }
    }
    ctx.restore()
  }

  // Subtle gouache paper tint wash
  if (scroll > 0.22 && scroll < 0.76) {
    ctx.fillStyle = 'rgba(8, 20, 22, 0.08)'
    ctx.fillRect(0, 0, w, h)
  }
}

/**
 * Draws Canvas 2D wind-slanted specular rain streaks & ground/water splash rings
 * synced to `getWindGust` and `scrollVelocity`.
 */
export function drawRainOverlay2D(ctx, drops, w, h, t, intensity, velMag, windBiasColor) {
  if (intensity <= 0.02) return
  ctx.save()
  ctx.lineCap = 'round'

  for (let i = 0; i < drops.length; i += 1) {
    const d = drops[i]
    const wind = getWindGust(d.x, t)
    const slant = (wind.velocityX * 4.8 + velMag * 9.0) * d.depth
    d.x += wind.velocityX * (1.2 + d.depth)
    d.y += d.speed * (1 + velMag * 0.35)

    if (d.y > h + 30) {
      d.y = -25
      d.x = Math.random() * w
    }
    if (d.x > w + 40) d.x = -30

    const alpha = intensity * (0.06 + d.depth * 0.13)
    ctx.strokeStyle = `rgba(${windBiasColor}, ${alpha})`
    ctx.lineWidth = 0.55 + d.depth * 0.42
    ctx.beginPath()
    ctx.moveTo(d.x, d.y)
    ctx.lineTo(d.x + slant * 0.68, d.y + d.len * 0.56)
    ctx.stroke()

    // Occasional splash ripple on lower ground/water horizon
    if (d.depth > 0.72 && d.y > h * 0.74 && (i % 7 === 0)) {
      const rippleR = ((t * 14 + d.phase * 10) % 10) + 2
      ctx.strokeStyle = `rgba(${windBiasColor}, ${alpha * 0.45 * (1 - rippleR / 14)})`
      ctx.lineWidth = 0.8
      ctx.beginPath()
      ctx.ellipse(d.x, d.y, rippleR, rippleR * 0.35, 0, 0, Math.PI * 2)
      ctx.stroke()
    }
  }
  ctx.restore()
}
