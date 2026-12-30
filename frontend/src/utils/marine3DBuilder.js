import * as THREE from 'three'

// ============================================================================
// REAL-TIME 3D MARINE ECOSYSTEM BUILDER
// Pure sculpted anatomical 3D fishes, carangiform spine-wave GLSL swimming,
// articulated figure-8 flapping 3D sea turtle, and breaching 3D bottlenose
// dolphin pod with physical wet clearcoat & animated underwater caustics.
// ============================================================================

function createProceduralFishSkin(variant = 'dorado', disposables) {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 256
  const ctx = c.getContext('2d')

  // U = spine coordinate (0.0 nose -> 1.0 tail tip)
  // V = dorsal ridge (0.0 top crest) -> flank (0.5) -> belly (1.0 ventral)
  const g = ctx.createLinearGradient(0, 0, 0, 256)
  if (variant === 'dorado') {
    g.addColorStop(0.0, '#0D4F5C')
    g.addColorStop(0.24, '#137E7A')
    g.addColorStop(0.48, '#D7A833')
    g.addColorStop(0.72, '#F0CE68')
    g.addColorStop(1.0, '#D7E2D8')
  } else if (variant === 'tuna') {
    g.addColorStop(0.0, '#0A2540')
    g.addColorStop(0.26, '#1B5E7A')
    g.addColorStop(0.50, '#9EC5D6')
    g.addColorStop(0.76, '#E1ECF2')
    g.addColorStop(1.0, '#C8D6DF')
  } else {
    g.addColorStop(0.0, '#782924')
    g.addColorStop(0.28, '#C86238')
    g.addColorStop(0.52, '#E69F6B')
    g.addColorStop(0.78, '#F2D6B8')
    g.addColorStop(1.0, '#DFDFDC')
  }
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 512, 256)

  // Iridescent diamond fish-scale lattice across body (u in [0.16..0.82])
  ctx.save()
  ctx.strokeStyle = variant === 'tuna' ? 'rgba(255,255,255,0.22)' : 'rgba(255,244,196,0.20)'
  ctx.lineWidth = 1
  for (let x = 76; x < 424; x += 9) {
    for (let y = 18; y < 238; y += 9) {
      const offset = ((x / 9) % 2) * 4.5
      ctx.beginPath()
      ctx.arc(x, y + offset, 4.5, -Math.PI * 0.45, Math.PI * 0.45)
      ctx.stroke()
    }
  }
  ctx.restore()

  // Species markings: cobalt spots (dorado) or pelagic mackerel chevrons (tuna)
  if (variant === 'dorado') {
    for (let i = 0; i < 65; i += 1) {
      const sx = 86 + ((i * 53) % 300)
      const sy = 36 + ((i * 37) % 120)
      ctx.fillStyle = i % 3 === 0 ? 'rgba(18, 88, 128, 0.55)' : 'rgba(14, 58, 72, 0.45)'
      ctx.beginPath()
      ctx.arc(sx, sy, 2 + (i % 3), 0, Math.PI * 2)
      ctx.fill()
    }
  } else if (variant === 'tuna') {
    ctx.strokeStyle = 'rgba(12, 42, 68, 0.45)'
    ctx.lineWidth = 3
    for (let x = 110; x < 390; x += 16) {
      ctx.beginPath()
      ctx.moveTo(x, 12)
      ctx.quadraticCurveTo(x + 12, 46, x - 4, 88)
      ctx.stroke()
    }
  }

  // Gill operculum crease & pectoral shading at u ~ 0.21
  ctx.strokeStyle = 'rgba(8, 20, 26, 0.52)'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(105, 132, 34, -Math.PI * 0.42, Math.PI * 0.42)
  ctx.stroke()

  // Longitudinal iridescent lateral line sheen
  const latGrad = ctx.createLinearGradient(80, 118, 420, 128)
  latGrad.addColorStop(0, 'rgba(255,255,255,0)')
  latGrad.addColorStop(0.5, variant === 'dorado' ? 'rgba(140, 255, 220, 0.38)' : 'rgba(230, 250, 255, 0.48)')
  latGrad.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.strokeStyle = latGrad
  ctx.lineWidth = 6
  ctx.beginPath()
  ctx.moveTo(96, 120)
  ctx.quadraticCurveTo(250, 112, 420, 128)
  ctx.stroke()

  // Fin ray striping for tail zone (u > 0.78)
  ctx.strokeStyle = variant === 'dorado' ? 'rgba(255, 210, 90, 0.35)' : 'rgba(210, 232, 244, 0.35)'
  ctx.lineWidth = 1.5
  for (let y = 16; y < 240; y += 8) {
    ctx.beginPath()
    ctx.moveTo(400, 128)
    ctx.lineTo(510, y)
    ctx.stroke()
  }

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.ClampToEdgeWrapping
  tex.wrapT = THREE.ClampToEdgeWrapping
  disposables.push(tex)
  return tex
}

function createDolphinSkinTexture(disposables) {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 256
  const ctx = c.getContext('2d')

  const g = ctx.createLinearGradient(0, 0, 0, 256)
  g.addColorStop(0.0, '#2B3E4E')
  g.addColorStop(0.32, '#4E6B80')
  g.addColorStop(0.56, '#7E99AC')
  g.addColorStop(0.76, '#B8CAD6')
  g.addColorStop(1.0, '#DCE6EC')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 512, 256)

  // Soft natural cape countershading curve along flanks
  ctx.fillStyle = 'rgba(215, 230, 238, 0.28)'
  ctx.beginPath()
  ctx.ellipse(240, 175, 175, 42, -0.05, 0, Math.PI * 2)
  ctx.fill()

  // Subtle silvery rake marks & specular wet sheen bands
  ctx.strokeStyle = 'rgba(235, 246, 252, 0.20)'
  ctx.lineWidth = 2
  for (let i = 0; i < 14; i += 1) {
    const x = 140 + i * 19
    const y = 78 + ((i * 23) % 52)
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + 28, y + 10)
    ctx.stroke()
  }

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  disposables.push(tex)
  return tex
}

function createTurtleShellTexture(disposables) {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 512
  const ctx = c.getContext('2d')

  ctx.fillStyle = '#4B5532'
  ctx.fillRect(0, 0, 512, 512)

  // Tortoise-shell hexagonal amber-olive scutes with radiating keratin sunbursts
  const centers = []
  for (let row = 0; row < 5; row += 1) {
    for (let col = 0; col < 5; col += 1) {
      centers.push([
        52 + col * 102 + (row % 2) * 51,
        52 + row * 102,
      ])
    }
  }
  centers.forEach(([cx, cy], idx) => {
    const rg = ctx.createRadialGradient(cx, cy, 4, cx, cy, 58)
    rg.addColorStop(0.0, idx % 2 === 0 ? '#D8A24A' : '#B98234')
    rg.addColorStop(0.45, '#73652E')
    rg.addColorStop(0.82, '#343D21')
    rg.addColorStop(1.0, '#1C2214')
    ctx.fillStyle = rg
    ctx.beginPath()
    for (let a = 0; a < 6; a += 1) {
      const ang = (a / 6) * Math.PI * 2 + 0.25
      const px = cx + Math.cos(ang) * 56
      const py = cy + Math.sin(ang) * 54
      if (a === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = 'rgba(24, 28, 16, 0.85)'
    ctx.lineWidth = 4
    ctx.stroke()
  })

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  disposables.push(tex)
  return tex
}

// Helper to append an anatomical fin/blade mesh into indexed BufferGeometry arrays
function appendQuadStripFin(buf, spineProfilePoints, finTypeId, isDoubleSided = true) {
  // spineProfilePoints: array of { top: [x,y,z], base: [x,y,z], uBase, vTop, vBase }
  const startVert = buf.pos.length / 3
  for (let i = 0; i < spineProfilePoints.length; i += 1) {
    const pt = spineProfilePoints[i]
    const spineP = Math.max(0, Math.min(1, (0.52 - pt.base[2]) / 1.12))
    const spineT = Math.max(0, Math.min(1, (0.52 - pt.top[2]) / 1.12))
    buf.pos.push(...pt.base, ...pt.top)
    buf.uv.push(spineP, pt.vBase ?? 0.35, spineT, pt.vTop ?? 0.05)
    buf.finType.push(finTypeId, finTypeId)
  }
  for (let i = 0; i < spineProfilePoints.length - 1; i += 1) {
    const a = startVert + i * 2
    const b = a + 1
    const c = a + 2
    const d = a + 3
    buf.idx.push(a, c, b, b, c, d)
    if (isDoubleSided) {
      buf.idx.push(a, b, c, b, d, c)
    }
  }
}

function smoothLoftSeamNormals(geo, slices, radial) {
  geo.computeVertexNormals()
  const norm = geo.attributes.normal
  const stride = radial + 1
  for (let i = 0; i <= slices; i += 1) {
    const a = i * stride
    const b = a + radial
    const nx = norm.getX(a) + norm.getX(b)
    const ny = norm.getY(a) + norm.getY(b)
    const nz = norm.getZ(a) + norm.getZ(b)
    const len = Math.hypot(nx, ny, nz) || 1
    norm.setXYZ(a, nx / len, ny / len, nz / len)
    norm.setXYZ(b, nx / len, ny / len, nz / len)
  }
  norm.needsUpdate = true
}

// Parametric sculpted 3D anatomical fish (+Z forward snout, -Z forked tail!)
function buildSculptedFishGeometry() {
  const buf = { pos: [], uv: [], idx: [], finType: [] }
  const slices = 38
  const radial = 26

  // 1. Fusiform body loft + deeply forked lunate crescent tail fin
  for (let i = 0; i <= slices; i += 1) {
    const s = i / slices // 0.0 (snout) -> 1.0 (tail fork tip)
    const z = 0.52 - s * 1.12

    // Width & height anatomical profile (plump shoulder at s=0.28, narrow wrist at s=0.78)
    let w = 0
    let h = 0
    let yOff = 0

    if (s < 0.78) {
      const b = s / 0.78
      // Fast snout flare + streamlined caudal taper
      w = Math.sin(Math.pow(b, 0.58) * Math.PI) * 0.105 + (b < 0.25 ? 0.014 : 0)
      h = Math.sin(Math.pow(b, 0.52) * Math.PI) * 0.205
      if (s < 0.12) {
        w = Math.max(0.014, w)
        h = Math.max(0.022, h)
      }
      w = Math.max(0.012, w)
      h = Math.max(0.032, h)
      yOff = Math.sin(b * Math.PI) * 0.012
    } else {
      // Forked crescent tail fin zone (0.78..1.0): sharp V-notch cutout separates upper & lower lobes!
      const tf = (s - 0.78) / 0.22 // 0 -> 1
      w = 0.012 * (1 - tf * 0.75)
      h = 0.038 + tf * 0.245
      yOff = 0
    }

    for (let j = 0; j <= radial; j += 1) {
      const v = j / radial
      const theta = v * Math.PI * 2 // 0=top dorsal crest, 0.5=bottom belly
      let px = Math.sin(theta) * w
      let py = Math.cos(theta) * h + yOff

      // On the tail fin (s > 0.78), carve the clean inner fork notch so tail looks sculpted, not a paddle!
      if (s > 0.80) {
        const tf = (s - 0.80) / 0.20
        const forkNotch = Math.abs(Math.cos(theta)) // 1 at top/bottom tips, 0 at center seam
        const zNotch = Math.pow(1 - forkNotch, 1.45) * tf * 0.15
        buf.pos.push(px, py, z + zNotch)
      } else {
        buf.pos.push(px, py, z)
      }

      // Map v cleanly so dorsal (0/1) -> V=0, belly (0.5) -> V=1
      const skinV = Math.abs(Math.cos(theta * 0.5))
      buf.uv.push(s, 1.0 - skinV)
      buf.finType.push(0.0)
    }
  }

  const stride = radial + 1
  for (let i = 0; i < slices; i += 1) {
    for (let j = 0; j < radial; j += 1) {
      const a = i * stride + j
      const b = a + 1
      const c = (i + 1) * stride + j
      const d = c + 1
      buf.idx.push(a, c, b, b, c, d)
    }
  }

  // 2. Sleek Swept Pelagic Dorsal Fin Crest (on top spine, finType = 3)
  const dorsalPts = [
    { base: [0, 0.165, 0.26], top: [0, 0.215, 0.19], vBase: 0.06, vTop: 0.02 },
    { base: [0, 0.185, 0.14], top: [0, 0.275, 0.04], vBase: 0.06, vTop: 0.01 },
    { base: [0, 0.175, 0.01], top: [0, 0.245, -0.07], vBase: 0.06, vTop: 0.02 },
    { base: [0, 0.140, -0.11], top: [0, 0.190, -0.18], vBase: 0.06, vTop: 0.02 },
    { base: [0, 0.085, -0.23], top: [0, 0.115, -0.28], vBase: 0.06, vTop: 0.03 },
  ]
  appendQuadStripFin(buf, dorsalPts, 3.0)

  // 3. Ventral / Anal Fin (belly rear, finType = 3)
  const analPts = [
    { base: [0, -0.12, -0.04], top: [0, -0.22, -0.12], vBase: 0.85, vTop: 0.96 },
    { base: [0, -0.09, -0.16], top: [0, -0.16, -0.24], vBase: 0.85, vTop: 0.96 },
    { base: [0, -0.06, -0.27], top: [0, -0.09, -0.32], vBase: 0.85, vTop: 0.96 },
  ]
  appendQuadStripFin(buf, analPts, 3.0)

  // 4. Swept Left & Right Pectoral Fins (finType = 1 left, 2 right)
  const leftPec = [
    { base: [-0.082, -0.02, 0.26], top: [-0.15, -0.04, 0.19], vBase: 0.50, vTop: 0.18 },
    { base: [-0.092, -0.04, 0.21], top: [-0.26, -0.09, 0.05], vBase: 0.52, vTop: 0.15 },
    { base: [-0.084, -0.06, 0.16], top: [-0.17, -0.11, 0.01], vBase: 0.55, vTop: 0.22 },
  ]
  const rightPec = leftPec.map((p) => ({
    base: [-p.base[0], p.base[1], p.base[2]],
    top: [-p.top[0], p.top[1], p.top[2]],
    vBase: p.vBase,
    vTop: p.vTop,
  }))
  appendQuadStripFin(buf, leftPec, 1.0)
  appendQuadStripFin(buf, rightPec, 2.0)

  // 5. Twin Glossy 3D Eyeballs at s ~ 0.09
  const addEye = (signX) => {
    const sph = new THREE.SphereGeometry(0.026, 8, 8)
    sph.translate(signX * 0.055, 0.046, 0.405)
    const baseVert = buf.pos.length / 3
    const spPos = sph.attributes.position
    for (let k = 0; k < spPos.count; k += 1) {
      buf.pos.push(spPos.getX(k), spPos.getY(k), spPos.getZ(k))
      buf.uv.push(0.08, 0.35)
      buf.finType.push(4.0)
    }
    const idxAttr = sph.index
    for (let k = 0; k < idxAttr.count; k += 1) {
      buf.idx.push(baseVert + idxAttr.getX(k))
    }
    sph.dispose()
  }
  addEye(-1)
  addEye(1)

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(buf.pos, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(buf.uv, 2))
  geo.setAttribute('a_finType', new THREE.Float32BufferAttribute(buf.finType, 1))
  geo.setIndex(buf.idx)
  smoothLoftSeamNormals(geo, slices, radial)
  return geo
}

// Sculpted 3D Bottlenose Dolphin (+Z forward rostrum, -Z horizontal tail flukes)
function buildSculptedDolphinGeometry() {
  const buf = { pos: [], uv: [], idx: [], finType: [] }
  const slices = 42
  const radial = 28

  for (let i = 0; i <= slices; i += 1) {
    const s = i / slices // 0.0 (snout tip) -> 1.0 (fluke tip)
    const z = 1.0 - s * 2.05

    let w = 0
    let h = 0
    let yOff = 0

    if (s < 0.14) {
      // Narrow bottlenose beak / rostrum
      const r = s / 0.14
      w = 0.02 + Math.pow(r, 0.8) * 0.095
      h = 0.018 + Math.pow(r, 0.85) * 0.068
      yOff = -0.04 + r * 0.01
    } else if (s < 0.82) {
      // Forehead melon dome -> sleek hydrodynamic torso -> slender tail peduncle
      const b = (s - 0.14) / 0.68
      w = 0.115 + Math.sin(Math.pow(b, 0.55) * Math.PI) * 0.145
      h = 0.088 + Math.sin(Math.pow(b, 0.48) * Math.PI) * 0.185
      if (b < 0.16) h += Math.sin((b / 0.16) * Math.PI) * 0.048 // melon forehead bump
      w = Math.max(0.032, w * (1 - Math.pow(b, 2.2) * 0.72))
      h = Math.max(0.045, h * (1 - Math.pow(b, 2.2) * 0.65))
      yOff = Math.sin(b * Math.PI) * 0.035
    } else {
      // Horizontal flared crescent tail flukes! (wide in X, flat in Y)
      const tf = (s - 0.82) / 0.18
      w = 0.042 + Math.pow(tf, 0.7) * 0.34
      h = 0.042 * (1 - tf * 0.76)
      yOff = -0.015
    }

    for (let j = 0; j <= radial; j += 1) {
      const v = j / radial
      const theta = v * Math.PI * 2
      const px = Math.sin(theta) * w
      const py = Math.cos(theta) * h + yOff

      if (s > 0.85) {
        const tf = (s - 0.85) / 0.15
        const centerNotch = Math.abs(Math.sin(theta))
        const zNotch = Math.pow(1 - centerNotch, 1.4) * tf * 0.16
        buf.pos.push(px, py, z + zNotch)
      } else {
        buf.pos.push(px, py, z)
      }
      const skinV = Math.abs(Math.cos(theta * 0.5))
      buf.uv.push(s, 1.0 - skinV)
      buf.finType.push(0.0)
    }
  }

  const stride = radial + 1
  for (let i = 0; i < slices; i += 1) {
    for (let j = 0; j < radial; j += 1) {
      const a = i * stride + j
      const b = a + 1
      const c = (i + 1) * stride + j
      const d = c + 1
      buf.idx.push(a, c, b, b, c, d)
    }
  }

  // Curved Dorsal Fin
  appendQuadStripFin(buf, [
    { base: [0, 0.24, 0.22], top: [0, 0.32, 0.08], vBase: 0.1, vTop: 0.02 },
    { base: [0, 0.25, 0.06], top: [0, 0.51, -0.14], vBase: 0.1, vTop: 0.02 },
    { base: [0, 0.22, -0.08], top: [0, 0.34, -0.22], vBase: 0.1, vTop: 0.04 },
    { base: [0, 0.17, -0.22], top: [0, 0.19, -0.28], vBase: 0.1, vTop: 0.05 },
  ], 3.0)

  // Swept Pectoral Flippers (left & right)
  const leftFlip = [
    { base: [-0.21, -0.08, 0.44], top: [-0.30, -0.14, 0.30], vBase: 0.45, vTop: 0.2 },
    { base: [-0.23, -0.11, 0.32], top: [-0.46, -0.22, 0.08], vBase: 0.45, vTop: 0.2 },
    { base: [-0.20, -0.13, 0.18], top: [-0.32, -0.20, 0.02], vBase: 0.45, vTop: 0.2 },
  ]
  const rightFlip = leftFlip.map((p) => ({
    base: [-p.base[0], p.base[1], p.base[2]],
    top: [-p.top[0], p.top[1], p.top[2]],
    vBase: p.vBase,
    vTop: p.vTop,
  }))
  appendQuadStripFin(buf, leftFlip, 1.0)
  appendQuadStripFin(buf, rightFlip, 2.0)

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(buf.pos, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(buf.uv, 2))
  geo.setAttribute('a_finType', new THREE.Float32BufferAttribute(buf.finType, 1))
  geo.setIndex(buf.idx)
  smoothLoftSeamNormals(geo, slices, radial)
  return geo
}

// ============================================================================
// REALISTIC 3D MARINE SHADERS (Wet Specular Scales + Caustics + Refraction)
// ============================================================================
const FISH_3D_VERT = `
  attribute float a_finType;
  uniform float u_time;
  uniform float u_phase;
  uniform float u_swimFreq;
  uniform float u_tailAmp;

  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;
  varying float vFinType;

  void main() {
    vUv = uv;
    vFinType = a_finType;
    vec3 pos = position;

    // Spine normalized distance: 0 at snout (+0.52) -> 1 at forked tail tips (-0.60)
    float spine = clamp((0.52 - pos.z) / 1.12, 0.0, 1.0);

    // Authentic carangiform swimming S-wave: minimal nose wobble, accelerating caudal whip!
    float wave = sin(u_time * u_swimFreq - spine * 6.0 + u_phase);
    float env = (0.015 + 0.25 * pow(spine, 1.65)) * u_tailAmp;
    pos.x += wave * env;

    // Articulated pectoral wing-fin rowing (finType 1 = left, 2 = right)
    if (a_finType > 0.5 && a_finType < 2.5) {
      float side = a_finType < 1.5 ? -1.0 : 1.0;
      float row = sin(u_time * (u_swimFreq * 1.15) + u_phase);
      float rowCos = cos(u_time * (u_swimFreq * 1.15) + u_phase);
      pos.y += row * 0.055 * smoothstep(0.08, 0.26, abs(pos.x));
      pos.z += rowCos * 0.032 * smoothstep(0.08, 0.26, abs(pos.x));
      pos.x += side * row * 0.014;
    } else if (a_finType > 2.5 && a_finType < 3.5) {
      // Subtle dorsal & anal fin flutter trailing spine wave
      pos.x += sin(u_time * u_swimFreq - spine * 7.2 + u_phase - 0.6) * 0.032 * abs(pos.y);
    }

    vec4 wp = modelMatrix * vec4(pos, 1.0);
    vWorldPos = wp.xyz;
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`

const DOLPHIN_3D_VERT = `
  attribute float a_finType;
  uniform float u_time;
  uniform float u_phase;
  uniform float u_swimFreq;
  uniform float u_archBend;

  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;
  varying float vFinType;

  void main() {
    vUv = uv;
    vFinType = a_finType;
    vec3 pos = position;

    // Spine: 0 at rostrum (+1.0) -> 1 at flukes (-1.05)
    float spine = clamp((1.0 - pos.z) / 2.05, 0.0, 1.0);

    // Dorso-ventral vertical tail-fluke propulsion + graceful leap arch flexion
    float flukeBeat = sin(u_time * u_swimFreq - spine * 4.5 + u_phase) * 0.21 * pow(spine, 1.75);
    float archOffset = -u_archBend * pow(spine - 0.48, 2.0) * 1.15;
    pos.y += flukeBeat + archOffset;

    vec4 wp = modelMatrix * vec4(pos, 1.0);
    vWorldPos = wp.xyz;
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`

const TURTLE_3D_VERT = `
  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;
  varying float vFinType;

  void main() {
    vUv = uv;
    vFinType = 0.0;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`

const MARINE_3D_FRAG = `
  uniform sampler2D u_map;
  uniform float u_opacity;
  uniform float u_time;
  uniform vec3 u_cameraPos;
  uniform float u_specPower;
  uniform float u_specIntensity;
  uniform float u_isWaterTint;
  uniform vec3 u_fogColor;
  uniform float u_fogDensity;

  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;
  varying float vFinType;

  float causticVal(vec2 p, float t) {
    float a = sin(p.x * 2.6 + t * 2.1 + cos(p.y * 2.1 - t * 1.5));
    float b = sin(p.y * 2.9 - t * 1.7 + sin(p.x * 2.3 + t * 1.8));
    return pow(clamp(1.0 - abs(a + b) * 0.45, 0.0, 1.0), 4.0);
  }

  void main() {
    if (u_opacity <= 0.015) discard;

    vec3 N = normalize(vNormalWorld);
    vec3 V = normalize(u_cameraPos - vWorldPos);
    vec3 L = normalize(vec3(0.42, 0.34, -0.84));
    vec3 H = normalize(L + V);

    vec3 baseCol = texture2D(u_map, vUv).rgb;
    if (vFinType > 3.5) {
      // Glossy 3D dark pupil eye with bright specular glint
      baseCol = vec3(0.03, 0.05, 0.07);
    }

    float NdotL = max(dot(N, L), 0.0);
    float skyFill = clamp(N.y * 0.5 + 0.5, 0.0, 1.0);
    vec3 ambient = mix(vec3(0.04, 0.14, 0.18), vec3(0.28, 0.44, 0.46), skyFill);

    // Wet metallic fish-scale / clearcoat specular reflection + golden sun rim
    float NdotH = max(dot(N, H), 0.0);
    float spec = pow(NdotH, vFinType > 3.5 ? 72.0 : u_specPower) * u_specIntensity;
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);

    vec3 lit = baseCol * (ambient + vec3(1.15, 0.88, 0.58) * NdotL * 0.92);
    lit += vec3(1.0, 0.84, 0.55) * spec;
    lit += vec3(0.42, 0.82, 0.86) * fresnel * 0.34;

    // Animated sunlight underwater caustics + subtle emerald optical scatter beneath y = -1.50
    float depthBelow = clamp((-1.42 - vWorldPos.y) * 1.4, 0.0, 1.0) * u_isWaterTint;
    float cShimmer = causticVal(vWorldPos.xz * 1.25, u_time) * max(0.2, N.y + 0.4);
    lit += vec3(0.28, 0.72, 0.62) * cShimmer * depthBelow * 0.58;
    lit = mix(lit, vec3(0.03, 0.25, 0.27), depthBelow * 0.26);

    float dist = length(u_cameraPos - vWorldPos);
    float fogFactor = 1.0 - exp(-(u_fogDensity * 0.26) * (u_fogDensity * 0.26) * dist * dist);
    lit = mix(lit, u_fogColor, clamp(fogFactor, 0.0, 0.50));

    gl_FragColor = vec4(lit, u_opacity);
  }
`

export function createMarine3DEcosystem(scene, isHigh, disposables) {
  const fishGeo = buildSculptedFishGeometry()
  const dolphinGeo = buildSculptedDolphinGeometry()
  disposables.push(fishGeo, dolphinGeo)

  const fishSkins = {
    dorado: createProceduralFishSkin('dorado', disposables),
    tuna: createProceduralFishSkin('tuna', disposables),
    snapper: createProceduralFishSkin('snapper', disposables),
  }
  const dolphinSkin = createDolphinSkinTexture(disposables)
  const turtleShellTex = createTurtleShellTexture(disposables)

  const createFishShaderMat = (skinTex, specPower = 34.0, specIntensity = 0.88) => {
    const mat = new THREE.ShaderMaterial({
      vertexShader: FISH_3D_VERT,
      fragmentShader: MARINE_3D_FRAG,
      uniforms: {
        u_map: { value: skinTex },
        u_opacity: { value: 0 },
        u_time: { value: 0 },
        u_phase: { value: 0 },
        u_swimFreq: { value: 8.5 },
        u_tailAmp: { value: 1.0 },
        u_cameraPos: { value: new THREE.Vector3() },
        u_specPower: { value: specPower },
        u_specIntensity: { value: specIntensity },
        u_isWaterTint: { value: 1.0 },
        u_fogColor: { value: new THREE.Color('#091E24') },
        u_fogDensity: { value: 0.01 },
      },
      transparent: true,
      depthTest: true,
      depthWrite: true,
      side: THREE.FrontSide,
    })
    disposables.push(mat)
    return mat
  }

  // --------------------------------------------------------------------------
  // 1. REAL ANIMATED 3D SCHOOLING FISHES (14 pelagic/reef fishes curving in 3D)
  // --------------------------------------------------------------------------
  const totalFish = isHigh ? 14 : 9
  const variants = ['dorado', 'tuna', 'dorado', 'snapper']
  const fishes = []

  // Two distinct 3D coastal swimming schools (figure-8 foreground loop + sweeping inner loop)
  for (let i = 0; i < totalFish; i += 1) {
    const variant = variants[i % variants.length]
    const mat = createFishShaderMat(fishSkins[variant], variant === 'tuna' ? 48.0 : 32.0, variant === 'tuna' ? 1.15 : 0.85)
    const mesh = new THREE.Mesh(fishGeo, mat)
    const sc = 0.68 + ((i * 37) % 10) * 0.048 // varied adult/juvenile sizing
    mesh.scale.set(sc, sc * 1.05, sc * 1.15)
    mesh.renderOrder = 4
    mesh.visible = false
    scene.add(mesh)

    fishes.push({
      mesh,
      mat,
      schoolIdx: i % 2,
      memberOffset: (i / totalFish) * Math.PI * 2,
      phase: i * 1.43,
      speed: (i % 2 === 0 ? 0.34 : 0.28) + (i % 3) * 0.02,
      centerX: i % 2 === 0 ? -0.95 : -0.45,
      radiusX: i % 2 === 0 ? 3.55 + (i % 3) * 0.35 : 2.65 + (i % 3) * 0.35,
      radiusZ: i % 2 === 0 ? 1.85 + (i % 2) * 0.35 : 1.35 + (i % 2) * 0.30,
      centerZ: i % 2 === 0 ? 0.95 : -0.35,
      depthY: -1.70 - (i % 3) * 0.11,
      jumper: i === 0 || i === 5,
    })
  }

  // --------------------------------------------------------------------------
  // 2. BREACHING 3D BOTTLENOSE DOLPHIN POD + FOAM SPLASH RINGS
  // --------------------------------------------------------------------------
  const dolphinMats = [0, 1].map((idx) => {
    const mat = new THREE.ShaderMaterial({
      vertexShader: DOLPHIN_3D_VERT,
      fragmentShader: MARINE_3D_FRAG,
      uniforms: {
        u_map: { value: dolphinSkin },
        u_opacity: { value: 0 },
        u_time: { value: 0 },
        u_phase: { value: idx * 2.1 },
        u_swimFreq: { value: 6.2 },
        u_archBend: { value: 0.0 },
        u_cameraPos: { value: new THREE.Vector3() },
        u_specPower: { value: 52.0 },
        u_specIntensity: { value: 0.95 },
        u_isWaterTint: { value: 1.0 },
        u_fogColor: { value: new THREE.Color('#091E24') },
        u_fogDensity: { value: 0.01 },
      },
      transparent: true,
      depthTest: true,
      depthWrite: true,
      side: THREE.FrontSide,
    })
    disposables.push(mat)
    return mat
  })

  // Crisp translucent splash ring texture for dolphin breaches
  const spC = document.createElement('canvas')
  spC.width = 128
  spC.height = 128
  const spCtx = spC.getContext('2d')
  const spGrad = spCtx.createRadialGradient(64, 64, 18, 64, 64, 62)
  spGrad.addColorStop(0.0, 'rgba(235, 250, 252, 0.0)')
  spGrad.addColorStop(0.55, 'rgba(225, 248, 248, 0.35)')
  spGrad.addColorStop(0.76, 'rgba(255, 255, 255, 0.88)')
  spGrad.addColorStop(1.0, 'rgba(235, 250, 248, 0.0)')
  spCtx.fillStyle = spGrad
  spCtx.fillRect(0, 0, 128, 128)
  const splashTex = new THREE.CanvasTexture(spC)
  const splashGeo = new THREE.PlaneGeometry(2.1, 1.8)
  splashGeo.rotateX(-Math.PI / 2)
  disposables.push(splashTex, splashGeo)

  const dolphins = [
    { scale: 1.38, dir: 1, z: -1.95, minX: -4.2, maxX: 2.2, period: 5.4, phase: 0.5, peak: 2.48 },
    { scale: 1.12, dir: -1, z: -3.45, minX: -2.8, maxX: 3.8, period: 6.2, phase: 2.8, peak: 2.18 },
  ].map((cfg, idx) => {
    const mesh = new THREE.Mesh(dolphinGeo, dolphinMats[idx])
    mesh.scale.setScalar(cfg.scale)
    mesh.renderOrder = 4
    mesh.visible = false
    scene.add(mesh)

    const spMat = new THREE.MeshBasicMaterial({ map: splashTex, transparent: true, depthWrite: false, opacity: 0 })
    const splash = new THREE.Mesh(splashGeo, spMat)
    splash.renderOrder = 9
    splash.visible = false
    scene.add(splash)
    disposables.push(spMat)

    return { ...cfg, mesh, mat: dolphinMats[idx], splash, spMat }
  })

  // --------------------------------------------------------------------------
  // 3. ARTICULATED 3D SEA TURTLE (Domed Carapace + Shoulder-Hinged Flippers)
  // --------------------------------------------------------------------------
  const turtleRoot = new THREE.Group()
  turtleRoot.renderOrder = 4
  turtleRoot.visible = false

  const turtleSkinC = document.createElement('canvas')
  turtleSkinC.width = 64
  turtleSkinC.height = 64
  const turtleSkinCtx = turtleSkinC.getContext('2d')
  const tg = turtleSkinCtx.createLinearGradient(0, 0, 0, 64)
  tg.addColorStop(0, '#5F6E39')
  tg.addColorStop(0.5, '#85904F')
  tg.addColorStop(1, '#CBB672')
  turtleSkinCtx.fillStyle = tg
  turtleSkinCtx.fillRect(0, 0, 64, 64)
  turtleSkinCtx.fillStyle = 'rgba(42, 48, 22, 0.45)'
  for (let i = 0; i < 18; i += 1) {
    turtleSkinCtx.beginPath()
    turtleSkinCtx.arc((i * 19) % 58 + 3, (i * 23) % 58 + 3, 2.5, 0, Math.PI * 2)
    turtleSkinCtx.fill()
  }
  const turtleFlipperTex = new THREE.CanvasTexture(turtleSkinC)
  turtleFlipperTex.colorSpace = THREE.SRGBColorSpace
  disposables.push(turtleFlipperTex)

  const createTurtleShaderMat = (tex, specPower = 26.0) => {
    const mat = new THREE.ShaderMaterial({
      vertexShader: TURTLE_3D_VERT,
      fragmentShader: MARINE_3D_FRAG,
      uniforms: {
        u_map: { value: tex },
        u_opacity: { value: 0 },
        u_time: { value: 0 },
        u_cameraPos: { value: new THREE.Vector3() },
        u_specPower: { value: specPower },
        u_specIntensity: { value: 0.72 },
        u_isWaterTint: { value: 1.0 },
        u_fogColor: { value: new THREE.Color('#091E24') },
        u_fogDensity: { value: 0.01 },
      },
      transparent: true,
      depthTest: true,
      depthWrite: true,
      side: THREE.FrontSide,
    })
    disposables.push(mat)
    return mat
  }

  const shellMat = createTurtleShaderMat(turtleShellTex, 32.0)
  const flipperMat = createTurtleShaderMat(turtleFlipperTex, 22.0)

  // Domed Oval Carapace (+Z forward)
  const shellGeo = new THREE.SphereGeometry(0.42, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.56)
  shellGeo.scale(0.86, 0.44, 1.18)
  const shellMesh = new THREE.Mesh(shellGeo, shellMat)
  shellMesh.renderOrder = 4
  turtleRoot.add(shellMesh)

  // Bottom Plastron Plate
  const plastronGeo = new THREE.CylinderGeometry(0.32, 0.28, 0.06, 18)
  plastronGeo.scale(0.82, 1.0, 1.12)
  const plastronMesh = new THREE.Mesh(plastronGeo, flipperMat)
  plastronMesh.position.y = -0.02
  plastronMesh.renderOrder = 4
  turtleRoot.add(plastronMesh)

  // Head & Neck looking slightly forward/sideways
  const headPivot = new THREE.Group()
  headPivot.position.set(0, 0.02, 0.46)
  const headGeo = new THREE.SphereGeometry(0.11, 14, 12)
  headGeo.scale(0.82, 0.72, 1.28)
  const headMesh = new THREE.Mesh(headGeo, flipperMat)
  headMesh.position.set(0, 0.01, 0.11)
  headMesh.renderOrder = 4
  headPivot.add(headMesh)
  turtleRoot.add(headPivot)

  // Swept wing-like Fore-Flippers articulated at left/right shoulders!
  const buildFlipperGeo = (len, width) => {
    const fg = new THREE.SphereGeometry(1, 12, 10)
    fg.scale(len, 0.028, width)
    fg.translate(len * 0.85, 0, -width * 0.25)
    return fg
  }
  const foreFlipGeo = buildFlipperGeo(0.38, 0.13)
  const hindFlipGeo = buildFlipperGeo(0.18, 0.09)

  const leftForePivot = new THREE.Group()
  leftForePivot.position.set(-0.24, 0.0, 0.24)
  const leftForeMesh = new THREE.Mesh(foreFlipGeo, flipperMat)
  leftForeMesh.scale.x = -1
  leftForeMesh.renderOrder = 4
  leftForePivot.add(leftForeMesh)
  turtleRoot.add(leftForePivot)

  const rightForePivot = new THREE.Group()
  rightForePivot.position.set(0.24, 0.0, 0.24)
  const rightForeMesh = new THREE.Mesh(foreFlipGeo, flipperMat)
  rightForeMesh.renderOrder = 4
  rightForePivot.add(rightForeMesh)
  turtleRoot.add(rightForePivot)

  const leftHindPivot = new THREE.Group()
  leftHindPivot.position.set(-0.18, -0.01, -0.34)
  const leftHindMesh = new THREE.Mesh(hindFlipGeo, flipperMat)
  leftHindMesh.scale.x = -1
  leftHindMesh.rotation.y = 0.55
  leftHindMesh.renderOrder = 4
  leftHindPivot.add(leftHindMesh)
  turtleRoot.add(leftHindPivot)

  const rightHindPivot = new THREE.Group()
  rightHindPivot.position.set(0.18, -0.01, -0.34)
  const rightHindMesh = new THREE.Mesh(hindFlipGeo, flipperMat)
  rightHindMesh.rotation.y = -0.55
  rightHindMesh.renderOrder = 4
  rightHindPivot.add(rightHindMesh)
  turtleRoot.add(rightHindPivot)

  turtleRoot.scale.setScalar(1.42)
  scene.add(turtleRoot)
  disposables.push(shellGeo, plastronGeo, headGeo, foreFlipGeo, hindFlipGeo)

  // Temp vectors (zero per-frame GC pressure)
  const curPos = new THREE.Vector3()
  const nextPos = new THREE.Vector3()
  const moveDir = new THREE.Vector3()

  const evalFishSplinePos = (f, timeVal, outVec) => {
    const theta = timeVal * f.speed + f.memberOffset
    // Burst-and-glide speed wobble along path
    const burst = Math.sin(timeVal * 2.2 + f.phase) * 0.08
    const ang = theta + burst
    let x = 0
    let z = 0
    if (f.schoolIdx === 0) {
      // Smooth wide Figure-8 foreground loop cleanly inside emerald left-center channel
      x = f.centerX + Math.sin(ang) * f.radiusX
      z = f.centerZ + Math.sin(ang * 2.0) * f.radiusZ * 0.55
    } else {
      // Graceful counter-rotating coastal oval current
      x = f.centerX - Math.cos(ang) * f.radiusX
      z = f.centerZ + Math.sin(ang) * f.radiusZ
    }
    let y = f.depthY + Math.sin(timeVal * 1.45 + f.phase) * 0.09
    // Lead jumpers breach briefly out above wave surface once per loop!
    if (f.jumper) {
      const lap = ((ang / (Math.PI * 2)) % 1.0 + 1.0) % 1.0
      if (lap > 0.22 && lap < 0.36) {
        const jp = (lap - 0.22) / 0.14
        y += Math.sin(jp * Math.PI) * 0.92
      }
    }
    outVec.set(x, y, z)
  }

  const update = (t, oceanVis, cameraPos, fogExp) => {
    const show = oceanVis > 0.015
    const fogCol = fogExp?.color
    const fogDen = fogExp?.density ?? 0.01

    // 1. Update 3D Schooling Fishes
    fishes.forEach((f) => {
      f.mesh.visible = show
      if (!show) return

      evalFishSplinePos(f, t, curPos)
      evalFishSplinePos(f, t + 0.06, nextPos)
      f.mesh.position.copy(curPos)
      f.mesh.lookAt(nextPos)

      // Subtle natural body banking into curved turns
      moveDir.subVectors(nextPos, curPos)
      const bank = Math.max(-0.32, Math.min(0.32, moveDir.x * 1.8))
      f.mesh.rotateZ(-bank * 0.45)

      const burstFast = Math.sin(t * 2.2 + f.phase) > 0.15
      f.mat.uniforms.u_opacity.value = oceanVis
      f.mat.uniforms.u_time.value = t
      f.mat.uniforms.u_phase.value = f.phase
      f.mat.uniforms.u_swimFreq.value = burstFast ? 12.5 : 7.6
      f.mat.uniforms.u_tailAmp.value = burstFast ? 1.18 : 0.86
      f.mat.uniforms.u_cameraPos.value.copy(cameraPos)
      if (fogCol) f.mat.uniforms.u_fogColor.value.copy(fogCol)
      f.mat.uniforms.u_fogDensity.value = fogDen * 0.6
    })

    // 2. Update Breaching 3D Dolphins
    dolphins.forEach((d) => {
      d.mesh.visible = show
      if (!show) {
        d.splash.visible = false
        return
      }
      const u = ((t + d.phase) % d.period) / d.period
      const startX = d.dir > 0 ? d.minX : d.maxX
      const endX = d.dir > 0 ? d.maxX : d.minX

      if (u < 0.72) {
        // Active submerged-to-airborne-to-submerged parabolic breach!
        const p = u / 0.72
        const nx = startX + (endX - startX) * p
        const ny = -2.25 + Math.sin(p * Math.PI) * d.peak
        const nz = d.z + Math.sin(p * Math.PI) * 0.45 * d.dir

        const p2 = Math.min(1.0, p + 0.025)
        const tx = startX + (endX - startX) * p2
        const ty = -2.25 + Math.sin(p2 * Math.PI) * d.peak
        const tz = d.z + Math.sin(p2 * Math.PI) * 0.45 * d.dir

        curPos.set(nx, ny, nz)
        nextPos.set(tx, ty, tz)
        d.mesh.position.copy(curPos)
        d.mesh.lookAt(nextPos)
        d.mesh.rotateZ(d.dir * 0.08)

        d.mat.uniforms.u_archBend.value = Math.sin(p * Math.PI) * 0.55

        // Splash ring at water exit (p ~ 0.16..0.34) and re-entry (p ~ 0.66..0.88)
        const exitWin = p > 0.14 && p < 0.36 ? (p - 0.14) / 0.22 : -1
        const entryWin = p > 0.64 && p < 0.88 ? (p - 0.64) / 0.24 : -1
        const splashLife = exitWin >= 0 ? exitWin : entryWin
        d.splash.visible = splashLife >= 0
        if (splashLife >= 0) {
          d.splash.position.set(nx, -1.51, nz)
          const rScale = 0.55 + splashLife * 1.45
          d.splash.scale.set(rScale, rScale, 1)
          d.spMat.opacity = Math.sin(splashLife * Math.PI) * 0.85 * oceanVis
        }
      } else {
        // Swimming gracefully underwater along midground channel between leaps (zero fish overlap)
        const sw = (u - 0.72) / 0.28
        const nx = endX + (startX - endX) * sw
        const nz = d.z - 0.65
        const ny = -1.86 + Math.sin(t * 2.2 + d.phase) * 0.07
        curPos.set(nx, ny, nz)
        nextPos.set(nx + (startX - endX) * 0.05, ny, nz)
        d.mesh.position.copy(curPos)
        d.mesh.lookAt(nextPos)
        d.mat.uniforms.u_archBend.value = 0.0
        d.splash.visible = false
      }

      d.mat.uniforms.u_opacity.value = oceanVis
      d.mat.uniforms.u_time.value = t
      d.mat.uniforms.u_cameraPos.value.copy(cameraPos)
      if (fogCol) d.mat.uniforms.u_fogColor.value.copy(fogCol)
      d.mat.uniforms.u_fogDensity.value = fogDen * 0.6
    })

    // 3. Update 3D Articulated Flapping Sea Turtle (centered in clear emerald foreground window)
    turtleRoot.visible = show
    if (show) {
      const tu = t * 0.14
      const tx = -0.65 + Math.sin(tu) * 2.35
      const tz = 0.85 + Math.cos(tu * 2.0) * 0.85
      const ty = -1.66 + Math.sin(t * 2.0) * 0.06

      const txNext = -0.65 + Math.sin(tu + 0.06) * 2.35
      const tzNext = 0.85 + Math.cos((tu + 0.06) * 2.0) * 0.85
      curPos.set(tx, ty, tz)
      nextPos.set(txNext, ty, tzNext)
      turtleRoot.position.copy(curPos)
      turtleRoot.lookAt(nextPos)

      // Authentic figure-8 underwater sea-turtle flipper wing strokes
      const stroke = Math.sin(t * 2.15)
      const feather = Math.cos(t * 2.15)
      leftForePivot.rotation.set(feather * 0.24, -0.35 + feather * 0.34, stroke * 0.56)
      rightForePivot.rotation.set(feather * 0.24, 0.35 - feather * 0.34, -stroke * 0.56)
      leftHindPivot.rotation.z = stroke * 0.18
      rightHindPivot.rotation.z = -stroke * 0.18
      headPivot.rotation.y = Math.sin(t * 1.1) * 0.22
      headPivot.rotation.x = Math.cos(t * 1.4) * 0.10

      ;[shellMat, flipperMat].forEach((tm) => {
        tm.uniforms.u_opacity.value = oceanVis
        tm.uniforms.u_time.value = t
        tm.uniforms.u_cameraPos.value.copy(cameraPos)
        if (fogCol) tm.uniforms.u_fogColor.value.copy(fogCol)
        tm.uniforms.u_fogDensity.value = fogDen * 0.6
      })
    }
  }

  return { update }
}
