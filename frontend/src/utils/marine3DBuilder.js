import * as THREE from 'three'

// ============================================================================
// REAL-TIME LIVING 3D MARINE ECOSYSTEM
// - 3D Boids shoaling simulation (cohesion, alignment, separation + sudden
//   predator C-start escape scatters when breaching dolphins plunge nearby)
// - Iridescent metallic fish-scale flash shader + dynamic roll banking
// - Volumetric underwater sun shafts + rising 3D micro-bubbles
// - Parabolic 3D water spray droplets + breathing sea turtle surface peeks
// ============================================================================

function createProceduralFishSkin(variant = 'dorado', disposables) {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 256
  const ctx = c.getContext('2d')

  const g = ctx.createLinearGradient(0, 0, 0, 256)
  if (variant === 'dorado') {
    g.addColorStop(0.0, '#094352')
    g.addColorStop(0.24, '#13827C')
    g.addColorStop(0.46, '#E2B334')
    g.addColorStop(0.72, '#F7D772')
    g.addColorStop(1.0, '#E4EDE4')
  } else if (variant === 'tuna') {
    g.addColorStop(0.0, '#07223B')
    g.addColorStop(0.25, '#195E7C')
    g.addColorStop(0.48, '#A9D0E2')
    g.addColorStop(0.74, '#E8F2F7')
    g.addColorStop(1.0, '#D4E1E8')
  } else {
    g.addColorStop(0.0, '#842822')
    g.addColorStop(0.28, '#D4683A')
    g.addColorStop(0.50, '#EEA770')
    g.addColorStop(0.78, '#F6DEC2')
    g.addColorStop(1.0, '#E6E6E2')
  }
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 512, 256)

  // Iridescent diamond fish-scale lattice
  ctx.save()
  ctx.strokeStyle = variant === 'tuna' ? 'rgba(255,255,255,0.28)' : 'rgba(255,246,196,0.24)'
  ctx.lineWidth = 1
  for (let x = 76; x < 424; x += 8) {
    for (let y = 18; y < 238; y += 8) {
      const offset = ((x / 8) % 2) * 4
      ctx.beginPath()
      ctx.arc(x, y + offset, 4, -Math.PI * 0.45, Math.PI * 0.45)
      ctx.stroke()
    }
  }
  ctx.restore()

  if (variant === 'dorado') {
    for (let i = 0; i < 65; i += 1) {
      const sx = 86 + ((i * 53) % 300)
      const sy = 36 + ((i * 37) % 120)
      ctx.fillStyle = i % 3 === 0 ? 'rgba(18, 92, 134, 0.58)' : 'rgba(12, 54, 68, 0.48)'
      ctx.beginPath()
      ctx.arc(sx, sy, 2 + (i % 3), 0, Math.PI * 2)
      ctx.fill()
    }
  } else if (variant === 'tuna') {
    ctx.strokeStyle = 'rgba(10, 38, 62, 0.48)'
    ctx.lineWidth = 3
    for (let x = 110; x < 390; x += 15) {
      ctx.beginPath()
      ctx.moveTo(x, 12)
      ctx.quadraticCurveTo(x + 12, 46, x - 4, 88)
      ctx.stroke()
    }
  }

  // Gill operculum crease
  ctx.strokeStyle = 'rgba(8, 20, 26, 0.58)'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(105, 132, 34, -Math.PI * 0.42, Math.PI * 0.42)
  ctx.stroke()

  // Iridescent lateral mirror stripe
  const latGrad = ctx.createLinearGradient(80, 118, 420, 128)
  latGrad.addColorStop(0, 'rgba(255,255,255,0)')
  latGrad.addColorStop(0.5, variant === 'dorado' ? 'rgba(160, 255, 224, 0.48)' : 'rgba(240, 252, 255, 0.58)')
  latGrad.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.strokeStyle = latGrad
  ctx.lineWidth = 6
  ctx.beginPath()
  ctx.moveTo(96, 120)
  ctx.quadraticCurveTo(250, 112, 420, 128)
  ctx.stroke()

  // Tail fin rays
  ctx.strokeStyle = variant === 'dorado' ? 'rgba(255, 214, 96, 0.38)' : 'rgba(218, 238, 250, 0.38)'
  ctx.lineWidth = 1.5
  for (let y = 16; y < 240; y += 7) {
    ctx.beginPath()
    ctx.moveTo(400, 128)
    ctx.lineTo(510, y)
    ctx.stroke()
  }

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  disposables.push(tex)
  return tex
}

function createDolphinSkinTexture(disposables) {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 256
  const ctx = c.getContext('2d')

  const g = ctx.createLinearGradient(0, 0, 0, 256)
  g.addColorStop(0.0, '#273A4A')
  g.addColorStop(0.32, '#4A677C')
  g.addColorStop(0.56, '#7E99AC')
  g.addColorStop(0.76, '#BFD0DB')
  g.addColorStop(1.0, '#E3ECF2')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 512, 256)

  ctx.fillStyle = 'rgba(224, 238, 246, 0.30)'
  ctx.beginPath()
  ctx.ellipse(240, 175, 175, 42, -0.05, 0, Math.PI * 2)
  ctx.fill()

  ctx.strokeStyle = 'rgba(240, 250, 255, 0.22)'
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

  const centers = []
  for (let row = 0; row < 5; row += 1) {
    for (let col = 0; col < 5; col += 1) {
      centers.push([52 + col * 102 + (row % 2) * 51, 52 + row * 102])
    }
  }
  centers.forEach(([cx, cy], idx) => {
    const rg = ctx.createRadialGradient(cx, cy, 4, cx, cy, 58)
    rg.addColorStop(0.0, idx % 2 === 0 ? '#E2AC4F' : '#C48A36')
    rg.addColorStop(0.45, '#78692F')
    rg.addColorStop(0.82, '#343E20')
    rg.addColorStop(1.0, '#1B2212')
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
    ctx.strokeStyle = 'rgba(20, 26, 14, 0.90)'
    ctx.lineWidth = 4
    ctx.stroke()
  })

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  disposables.push(tex)
  return tex
}

function appendQuadStripFin(buf, spineProfilePoints, finTypeId, isDoubleSided = true) {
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

function buildSculptedFishGeometry() {
  const buf = { pos: [], uv: [], idx: [], finType: [] }
  const slices = 38
  const radial = 26

  for (let i = 0; i <= slices; i += 1) {
    const s = i / slices
    const z = 0.52 - s * 1.12

    let w = 0
    let h = 0
    let yOff = 0

    if (s < 0.78) {
      const b = s / 0.78
      w = Math.sin(Math.pow(b, 0.58) * Math.PI) * 0.105 + (b < 0.25 ? 0.014 : 0)
      h = Math.sin(Math.pow(b, 0.52) * Math.PI) * 0.202
      w = Math.max(0.012, w)
      h = Math.max(0.030, h)
      yOff = Math.sin(b * Math.PI) * 0.012
    } else {
      const tf = (s - 0.78) / 0.22
      w = 0.012 * (1 - tf * 0.75)
      h = 0.036 + tf * 0.238
    }

    for (let j = 0; j <= radial; j += 1) {
      const v = j / radial
      const theta = v * Math.PI * 2
      const px = Math.sin(theta) * w
      const py = Math.cos(theta) * h + yOff

      if (s > 0.80) {
        const tf = (s - 0.80) / 0.20
        const forkNotch = Math.abs(Math.cos(theta))
        const zNotch = Math.pow(1 - forkNotch, 1.45) * tf * 0.15
        buf.pos.push(px, py, z + zNotch)
      } else {
        buf.pos.push(px, py, z)
      }

      const skinV = s < 0.78
        ? Math.max(0.24, Math.min(0.75, 0.49 + (py / 0.42) * 0.50))
        : Math.max(0.12, Math.min(0.86, 0.47 + (py / 0.56) * 0.72))
      buf.uv.push(s, skinV)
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

  // Swept Pelagic Dorsal Fin Crest mapped to NatGeo turquoise dorsal rays
  appendQuadStripFin(buf, [
    { base: [0, 0.165, 0.26], top: [0, 0.215, 0.19], vBase: 0.72, vTop: 0.94 },
    { base: [0, 0.185, 0.14], top: [0, 0.270, 0.04], vBase: 0.72, vTop: 0.96 },
    { base: [0, 0.175, 0.01], top: [0, 0.240, -0.07], vBase: 0.70, vTop: 0.88 },
    { base: [0, 0.140, -0.11], top: [0, 0.185, -0.18], vBase: 0.68, vTop: 0.82 },
    { base: [0, 0.085, -0.23], top: [0, 0.110, -0.28], vBase: 0.66, vTop: 0.76 },
  ], 3.0)

  // Ventral Anal Fin mapped to NatGeo lower fin rays
  appendQuadStripFin(buf, [
    { base: [0, -0.12, -0.04], top: [0, -0.21, -0.12], vBase: 0.26, vTop: 0.14 },
    { base: [0, -0.09, -0.16], top: [0, -0.15, -0.24], vBase: 0.28, vTop: 0.16 },
    { base: [0, -0.06, -0.27], top: [0, -0.08, -0.32], vBase: 0.30, vTop: 0.20 },
  ], 3.0)

  // Swept Pectoral Fins mapped to NatGeo pectoral rays
  const leftPec = [
    { base: [-0.082, -0.02, 0.26], top: [-0.15, -0.04, 0.19], vBase: 0.44, vTop: 0.48 },
    { base: [-0.092, -0.04, 0.21], top: [-0.26, -0.09, 0.05], vBase: 0.42, vTop: 0.46 },
    { base: [-0.084, -0.06, 0.16], top: [-0.17, -0.11, 0.01], vBase: 0.40, vTop: 0.44 },
  ]
  const rightPec = leftPec.map((p) => ({
    base: [-p.base[0], p.base[1], p.base[2]],
    top: [-p.top[0], p.top[1], p.top[2]],
    vBase: p.vBase,
    vTop: p.vTop,
  }))
  appendQuadStripFin(buf, leftPec, 1.0)
  appendQuadStripFin(buf, rightPec, 2.0)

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

function buildSculptedDolphinGeometry() {
  const buf = { pos: [], uv: [], idx: [], finType: [] }
  const slices = 42
  const radial = 28

  for (let i = 0; i <= slices; i += 1) {
    const s = i / slices
    const z = 1.0 - s * 2.05

    let w = 0
    let h = 0
    let yOff = 0

    if (s < 0.14) {
      const r = s / 0.14
      w = 0.02 + Math.pow(r, 0.8) * 0.095
      h = 0.018 + Math.pow(r, 0.85) * 0.068
      yOff = -0.04 + r * 0.01
    } else if (s < 0.82) {
      const b = (s - 0.14) / 0.68
      w = 0.115 + Math.sin(Math.pow(b, 0.55) * Math.PI) * 0.145
      h = 0.088 + Math.sin(Math.pow(b, 0.48) * Math.PI) * 0.185
      if (b < 0.16) h += Math.sin((b / 0.16) * Math.PI) * 0.048
      w = Math.max(0.032, w * (1 - Math.pow(b, 2.2) * 0.72))
      h = Math.max(0.045, h * (1 - Math.pow(b, 2.2) * 0.65))
      yOff = Math.sin(b * Math.PI) * 0.035
    } else {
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
      const vSpineCenter = 0.88 - 0.16 * s - 0.58 * s * s
      const skinV = Math.max(0.06, Math.min(0.95, vSpineCenter + Math.cos(theta) * 0.085))
      buf.uv.push(Math.min(0.97, s * 0.94 + 0.03), skinV)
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

  appendQuadStripFin(buf, [
    { base: [0, 0.24, 0.22], top: [0, 0.32, 0.08], vBase: 0.68, vTop: 0.78 },
    { base: [0, 0.25, 0.06], top: [0, 0.51, -0.14], vBase: 0.66, vTop: 0.82 },
    { base: [0, 0.22, -0.08], top: [0, 0.34, -0.22], vBase: 0.62, vTop: 0.76 },
    { base: [0, 0.17, -0.22], top: [0, 0.19, -0.28], vBase: 0.58, vTop: 0.68 },
  ], 3.0)

  const leftFlip = [
    { base: [-0.21, -0.08, 0.44], top: [-0.30, -0.14, 0.30], vBase: 0.66, vTop: 0.58 },
    { base: [-0.23, -0.11, 0.32], top: [-0.46, -0.22, 0.08], vBase: 0.64, vTop: 0.54 },
    { base: [-0.20, -0.13, 0.18], top: [-0.32, -0.20, 0.02], vBase: 0.62, vTop: 0.56 },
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
// SHADERS (Carangiform Swimming + Iridescent Scale Glint + God-Ray Shafts)
// ============================================================================
const FISH_3D_VERT = `
  attribute float a_finType;
  uniform float u_swimPhase;
  uniform float u_pectPhase;
  uniform float u_tailAmp;

  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;
  varying float vFinType;

  void main() {
    vUv = uv;
    vFinType = a_finType;
    vec3 pos = position;

    float spine = clamp((0.52 - pos.z) / 1.12, 0.0, 1.0);
    float wave = sin(u_swimPhase - spine * 6.2);
    float env = (0.015 + 0.26 * pow(spine, 1.65)) * u_tailAmp;
    pos.x += wave * env;

    if (a_finType > 0.5 && a_finType < 2.5) {
      float side = a_finType < 1.5 ? -1.0 : 1.0;
      float row = sin(u_pectPhase);
      float rowCos = cos(u_pectPhase);
      pos.y += row * 0.062 * smoothstep(0.08, 0.26, abs(pos.x));
      pos.z += rowCos * 0.036 * smoothstep(0.08, 0.26, abs(pos.x));
      pos.x += side * row * 0.016;
    } else if (a_finType > 2.5 && a_finType < 3.5) {
      pos.x += sin(u_swimPhase - spine * 7.4 - 0.6) * 0.034 * abs(pos.y);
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

    float spine = clamp((1.0 - pos.z) / 2.05, 0.0, 1.0);
    float flukeBeat = sin(u_time * u_swimFreq - spine * 4.5 + u_phase) * 0.22 * pow(spine, 1.75);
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
    return pow(clamp(1.0 - abs(a + b) * 0.45, 0.0, 1.0), 3.6);
  }

  void main() {
    if (u_opacity <= 0.015) discard;

    vec3 N = normalize(vNormalWorld);
    vec3 V = normalize(u_cameraPos - vWorldPos);
    vec3 L = normalize(vec3(0.42, 0.36, -0.83));
    vec3 H = normalize(L + V);

    vec3 baseCol = texture2D(u_map, vUv).rgb;
    if (vFinType > 3.5) {
      baseCol = vec3(0.02, 0.04, 0.06);
    }

    float NdotL = max(dot(N, L), 0.0);
    float skyFill = clamp(N.y * 0.5 + 0.5, 0.0, 1.0);
    vec3 ambient = mix(vec3(0.05, 0.16, 0.20), vec3(0.32, 0.50, 0.52), skyFill);

    // Metallic iridescent flank scale flash (pelagic fish flash silver-gold when banking!)
    float NdotH = max(dot(N, H), 0.0);
    float spec = pow(NdotH, vFinType > 3.5 ? 72.0 : u_specPower) * u_specIntensity;
    float mirrorFlash = pow(max(0.0, abs(dot(N, H))), 10.0) * (1.0 - vUv.y * 0.3) * 0.35;
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.8);

    vec3 lit = baseCol * (ambient + vec3(1.18, 0.90, 0.58) * NdotL * 0.95);
    lit += vec3(1.0, 0.88, 0.62) * (spec + mirrorFlash);
    lit += vec3(0.48, 0.88, 0.90) * fresnel * 0.38;

    float depthBelow = clamp((-1.40 - vWorldPos.y) * 1.35, 0.0, 1.0) * u_isWaterTint;
    float cShimmer = causticVal(vWorldPos.xz * 1.3, u_time) * max(0.25, N.y + 0.45);
    lit += vec3(0.32, 0.78, 0.68) * cShimmer * depthBelow * 0.64;
    lit = mix(lit, vec3(0.03, 0.26, 0.28), depthBelow * 0.22);

    float dist = length(u_cameraPos - vWorldPos);
    float fogFactor = 1.0 - exp(-(u_fogDensity * 0.24) * (u_fogDensity * 0.24) * dist * dist);
    lit = mix(lit, u_fogColor, clamp(fogFactor, 0.0, 0.46));

    gl_FragColor = vec4(lit, u_opacity);
  }
`

const SUN_SHAFT_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const SUN_SHAFT_FRAG = `
  uniform float u_opacity;
  uniform float u_time;
  uniform float u_seed;
  varying vec2 vUv;

  void main() {
    if (u_opacity <= 0.015) discard;
    float edgeFade = sin(vUv.x * 3.14159265);
    float depthFade = smoothstep(0.0, 0.88, vUv.y) * smoothstep(1.0, 0.65, vUv.y);
    float shimmer = 0.55 + 0.45 * sin(u_time * 1.6 + u_seed + vUv.x * 6.0);
    float a = pow(edgeFade, 2.0) * depthFade * shimmer * 0.14 * u_opacity;
    vec3 col = mix(vec3(0.18, 0.62, 0.66), vec3(0.95, 0.82, 0.48), vUv.y * 0.55);
    gl_FragColor = vec4(col, a);
  }
`

export function createMarine3DEcosystem(scene, isHigh, disposables) {
  const fishGeo = buildSculptedFishGeometry()
  const dolphinGeo = buildSculptedDolphinGeometry()
  disposables.push(fishGeo, dolphinGeo)

  const texLoader = new THREE.TextureLoader()
  const loadNatGeoUV = (url) => {
    const tex = texLoader.load(url, (loaded) => {
      loaded.needsUpdate = true
    })
    tex.colorSpace = THREE.SRGBColorSpace
    tex.wrapS = THREE.ClampToEdgeWrapping
    tex.wrapT = THREE.ClampToEdgeWrapping
    disposables.push(tex)
    return tex
  }

  const fishSkins = {
    dorado: loadNatGeoUV('/assets/wildlife/fish_uv.png'),
    snapper: loadNatGeoUV('/assets/wildlife/fish_gold_uv.png'),
    tuna: createProceduralFishSkin('tuna', disposables),
  }
  const dolphinSkin = loadNatGeoUV('/assets/wildlife/dolphin_uv.png')
  const turtleShellTex = loadNatGeoUV('/assets/wildlife/turtle_shell_uv.png')
  const turtleFlipperTex = loadNatGeoUV('/assets/wildlife/turtle_flipper_uv.png')

  const createFishShaderMat = (skinTex, specPower = 36.0, specIntensity = 0.96) => {
    const mat = new THREE.ShaderMaterial({
      vertexShader: FISH_3D_VERT,
      fragmentShader: MARINE_3D_FRAG,
      uniforms: {
        u_map: { value: skinTex },
        u_opacity: { value: 0 },
        u_time: { value: 0 },
        u_swimPhase: { value: 0 },
        u_pectPhase: { value: 0 },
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
  // 1. REAL 3D BOIDS FISH SHOAL (Spontaneous Flocking + Predator Escapes)
  // --------------------------------------------------------------------------
  const totalFish = isHigh ? 20 : 12
  const variants = ['dorado', 'tuna', 'dorado', 'snapper', 'tuna']
  const boids = []

  for (let i = 0; i < totalFish; i += 1) {
    const variant = variants[i % variants.length]
    const mat = createFishShaderMat(fishSkins[variant], variant === 'tuna' ? 52.0 : 34.0, variant === 'tuna' ? 1.25 : 0.95)
    const mesh = new THREE.Mesh(fishGeo, mat)
    const sc = 0.58 + ((i * 29) % 10) * 0.044
    mesh.scale.set(sc, sc * 1.05, sc * 1.15)
    mesh.renderOrder = 4
    mesh.visible = false
    scene.add(mesh)

    const angle = (i / totalFish) * Math.PI * 2
    boids.push({
      mesh,
      mat,
      pos: new THREE.Vector3(-0.8 + Math.cos(angle) * 2.4, -1.78 - (i % 3) * 0.09, 0.7 + Math.sin(angle) * 1.3),
      vel: new THREE.Vector3(-Math.sin(angle) * 1.35, 0, Math.cos(angle) * 0.9),
      lookDir: new THREE.Vector3(-Math.sin(angle), 0, Math.cos(angle)).normalize(),
      swimPhase: i * 1.5,
      pectPhase: i * 0.9,
      phase: i * 1.37,
      baseSpeed: 1.15 + (i % 4) * 0.16,
      scatterTimer: 0,
      curiousBias: i % 2 === 0 ? 1 : -1,
      leapTimer: 0,
      nextLeapCooldown: 4.0 + (i % 5) * 2.1,
    })
  }

  // --------------------------------------------------------------------------
  // 2. DOLPHIN POD + FOAM RINGS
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
        u_swimFreq: { value: 6.4 },
        u_archBend: { value: 0.0 },
        u_cameraPos: { value: new THREE.Vector3() },
        u_specPower: { value: 56.0 },
        u_specIntensity: { value: 1.05 },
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

  const spC = document.createElement('canvas')
  spC.width = 128
  spC.height = 128
  const spCtx = spC.getContext('2d')
  const spGrad = spCtx.createRadialGradient(64, 64, 18, 64, 64, 62)
  spGrad.addColorStop(0.0, 'rgba(235, 250, 252, 0.0)')
  spGrad.addColorStop(0.55, 'rgba(225, 248, 248, 0.35)')
  spGrad.addColorStop(0.76, 'rgba(255, 255, 255, 0.90)')
  spGrad.addColorStop(1.0, 'rgba(235, 250, 248, 0.0)')
  spCtx.fillStyle = spGrad
  spCtx.fillRect(0, 0, 128, 128)
  const splashTex = new THREE.CanvasTexture(spC)
  const splashGeo = new THREE.PlaneGeometry(2.1, 1.8)
  splashGeo.rotateX(-Math.PI / 2)
  disposables.push(splashTex, splashGeo)

  const dolphins = [
    { scale: 1.38, dir: 1, z: -1.85, minX: -4.2, maxX: 2.2, period: 5.4, phase: 0.5, peak: 2.48, pos: new THREE.Vector3(), wasAbove: false },
    { scale: 1.12, dir: -1, z: -3.25, minX: -2.8, maxX: 3.8, period: 6.2, phase: 2.8, peak: 2.18, pos: new THREE.Vector3(), wasAbove: false },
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
  // 3. SEA TURTLE (With Natural Surface-Breath Peeks & Wing Flaps)
  // --------------------------------------------------------------------------
  const turtleRoot = new THREE.Group()
  turtleRoot.renderOrder = 4
  turtleRoot.visible = false

  const createTurtleShaderMat = (tex, specPower = 28.0) => {
    const mat = new THREE.ShaderMaterial({
      vertexShader: TURTLE_3D_VERT,
      fragmentShader: MARINE_3D_FRAG,
      uniforms: {
        u_map: { value: tex },
        u_opacity: { value: 0 },
        u_time: { value: 0 },
        u_cameraPos: { value: new THREE.Vector3() },
        u_specPower: { value: specPower },
        u_specIntensity: { value: 0.78 },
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

  const shellGeo = new THREE.SphereGeometry(0.42, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.56)
  shellGeo.scale(0.86, 0.44, 1.18)
  const shellMesh = new THREE.Mesh(shellGeo, shellMat)
  shellMesh.renderOrder = 4
  turtleRoot.add(shellMesh)

  const plastronGeo = new THREE.CylinderGeometry(0.32, 0.28, 0.06, 18)
  plastronGeo.scale(0.82, 1.0, 1.12)
  const plastronMesh = new THREE.Mesh(plastronGeo, flipperMat)
  plastronMesh.position.y = -0.02
  plastronMesh.renderOrder = 4
  turtleRoot.add(plastronMesh)

  const headPivot = new THREE.Group()
  headPivot.position.set(0, 0.02, 0.46)
  const headGeo = new THREE.SphereGeometry(0.11, 14, 12)
  headGeo.scale(0.82, 0.72, 1.28)
  const headMesh = new THREE.Mesh(headGeo, flipperMat)
  headMesh.position.set(0, 0.01, 0.11)
  headMesh.renderOrder = 4
  headPivot.add(headMesh)
  turtleRoot.add(headPivot)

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

  turtleRoot.scale.setScalar(1.38)
  scene.add(turtleRoot)
  disposables.push(shellGeo, plastronGeo, headGeo, foreFlipGeo, hindFlipGeo)

  // --------------------------------------------------------------------------
  // 4. VOLUMETRIC UNDERWATER SUN SHAFTS + SPRAY DROPLETS + RISING BUBBLES
  // --------------------------------------------------------------------------
  const shaftGeo = new THREE.PlaneGeometry(1.8, 2.8)
  const sunShafts = [-2.6, -1.2, 0.15, 1.45, 2.65].map((sx, idx) => {
    const sm = new THREE.ShaderMaterial({
      vertexShader: SUN_SHAFT_VERT,
      fragmentShader: SUN_SHAFT_FRAG,
      uniforms: {
        u_opacity: { value: 0 },
        u_time: { value: 0 },
        u_seed: { value: idx * 1.9 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    })
    const m = new THREE.Mesh(shaftGeo, sm)
    m.position.set(sx, -2.75, 0.4 - idx * 0.45)
    m.rotation.z = -0.32
    m.rotation.y = 0.12
    m.renderOrder = 5
    m.visible = false
    scene.add(m)
    disposables.push(sm)
    return { mesh: m, mat: sm }
  })
  disposables.push(shaftGeo)

  // Particle Texture (Crisp Specular Sphere for Splash Droplets & Pearl Bubbles)
  const dotC = document.createElement('canvas')
  dotC.width = 32
  dotC.height = 32
  const dCtx = dotC.getContext('2d')
  const dg = dCtx.createRadialGradient(12, 12, 2, 16, 16, 15)
  dg.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)')
  dg.addColorStop(0.45, 'rgba(215, 248, 252, 0.78)')
  dg.addColorStop(1.0, 'rgba(215, 248, 252, 0.0)')
  dCtx.fillStyle = dg
  dCtx.fillRect(0, 0, 32, 32)
  const dotTex = new THREE.CanvasTexture(dotC)
  disposables.push(dotTex)

  // Airborne Spray Droplets (gravity fountain when dolphins breach/plunge!)
  const SPRAY_COUNT = 72
  const sprayPos = new Float32Array(SPRAY_COUNT * 3)
  const sprayVel = []
  const sprayLife = new Float32Array(SPRAY_COUNT)
  for (let i = 0; i < SPRAY_COUNT; i += 1) {
    sprayPos[i * 3 + 1] = -99
    sprayVel.push(new THREE.Vector3())
    sprayLife[i] = 0
  }
  const sprayGeo = new THREE.BufferGeometry()
  sprayGeo.setAttribute('position', new THREE.BufferAttribute(sprayPos, 3))
  const sprayMat = new THREE.PointsMaterial({
    map: dotTex,
    size: 0.14,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    color: new THREE.Color('#E8FBFF'),
  })
  const sprayPoints = new THREE.Points(sprayGeo, sprayMat)
  sprayPoints.renderOrder = 10
  sprayPoints.frustumCulled = false
  sprayPoints.visible = false
  scene.add(sprayPoints)
  disposables.push(sprayGeo, sprayMat)

  let sprayCursor = 0
  const emitSplashBurst = (cx, cz, strength = 1.0) => {
    for (let k = 0; k < 20; k += 1) {
      const idx = sprayCursor % SPRAY_COUNT
      sprayCursor += 1
      const ang = (k / 20) * Math.PI * 2 + Math.random() * 0.4
      const spd = (0.8 + Math.random() * 1.4) * strength
      sprayPos[idx * 3] = cx + Math.cos(ang) * 0.18
      sprayPos[idx * 3 + 1] = -1.50
      sprayPos[idx * 3 + 2] = cz + Math.sin(ang) * 0.18
      sprayVel[idx].set(Math.cos(ang) * spd, (2.2 + Math.random() * 1.9) * strength, Math.sin(ang) * spd)
      sprayLife[idx] = 0.85 + Math.random() * 0.35
    }
  }

  // Rising Underwater Micro-Bubbles
  const BUBBLE_COUNT = 54
  const bubPos = new Float32Array(BUBBLE_COUNT * 3)
  const bubLife = new Float32Array(BUBBLE_COUNT)
  for (let i = 0; i < BUBBLE_COUNT; i += 1) {
    bubPos[i * 3] = -3.8 + Math.random() * 6.5
    bubPos[i * 3 + 1] = -1.95 + Math.random() * 0.4
    bubPos[i * 3 + 2] = -2.2 + Math.random() * 4.0
    bubLife[i] = Math.random()
  }
  const bubGeo = new THREE.BufferGeometry()
  bubGeo.setAttribute('position', new THREE.BufferAttribute(bubPos, 3))
  const bubMat = new THREE.PointsMaterial({
    map: dotTex,
    size: 0.085,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
    color: new THREE.Color('#BCEEF5'),
  })
  const bubPoints = new THREE.Points(bubGeo, bubMat)
  bubPoints.renderOrder = 5
  bubPoints.frustumCulled = false
  bubPoints.visible = false
  scene.add(bubPoints)
  disposables.push(bubGeo, bubMat)

  let bubbleCursor = 0
  const emitBubble = (x, y, z) => {
    const idx = bubbleCursor % BUBBLE_COUNT
    bubbleCursor += 1
    bubPos[idx * 3] = x + (Math.random() - 0.5) * 0.22
    bubPos[idx * 3 + 1] = y
    bubPos[idx * 3 + 2] = z + (Math.random() - 0.5) * 0.22
    bubLife[idx] = 1.0
  }

  // Scratch vectors (zero per-frame allocations)
  const curPos = new THREE.Vector3()
  const nextPos = new THREE.Vector3()
  const sepForce = new THREE.Vector3()
  const aliForce = new THREE.Vector3()
  const cohForce = new THREE.Vector3()
  const steer = new THREE.Vector3()
  const diff = new THREE.Vector3()
  const wanderTarget = new THREE.Vector3()
  const desired = new THREE.Vector3()
  const targetDir = new THREE.Vector3()

  const update = (t, oceanVis, cameraPos, fogExp, dtRaw = 0.016, interaction = {}) => {
    const show = oceanVis > 0.015
    const dt = Math.min(0.045, Math.max(0.005, dtRaw))
    const fogCol = fogExp?.color
    const fogDen = fogExp?.density ?? 0.01

    // 1. Volumetric Underwater Sun Shafts
    sunShafts.forEach((s) => {
      s.mesh.visible = show
      if (show) {
        s.mat.uniforms.u_opacity.value = oceanVis
        s.mat.uniforms.u_time.value = t
      }
    })

    // 2. Dolphins Update First (so Fish Boids sense their plunges and scatter!)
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
        const p = u / 0.72
        const nx = startX + (endX - startX) * p
        const ny = -2.25 + Math.sin(p * Math.PI) * d.peak
        const nz = d.z + Math.sin(p * Math.PI) * 0.45 * d.dir

        const p2 = Math.min(1.0, p + 0.025)
        const tx = startX + (endX - startX) * p2
        const ty = -2.25 + Math.sin(p2 * Math.PI) * d.peak
        const tz = d.z + Math.sin(p2 * Math.PI) * 0.45 * d.dir

        curPos.set(nx, ny, nz)
        d.pos.copy(curPos)
        nextPos.set(tx, ty, tz)
        d.mesh.position.copy(curPos)
        d.mesh.lookAt(nextPos)
        d.mesh.rotateZ(d.dir * 0.08)
        d.mat.uniforms.u_archBend.value = Math.sin(p * Math.PI) * 0.55

        const isAbove = ny > -1.52
        if (isAbove !== d.wasAbove && p > 0.08 && p < 0.94) {
          emitSplashBurst(nx, nz, d.scale > 1.2 ? 1.15 : 0.88)
        }
        d.wasAbove = isAbove

        const exitWin = p > 0.14 && p < 0.36 ? (p - 0.14) / 0.22 : -1
        const entryWin = p > 0.64 && p < 0.88 ? (p - 0.64) / 0.24 : -1
        const splashLife = exitWin >= 0 ? exitWin : entryWin
        d.splash.visible = splashLife >= 0
        if (splashLife >= 0) {
          d.splash.position.set(nx, -1.51, nz)
          const rScale = 0.55 + splashLife * 1.45
          d.splash.scale.set(rScale, rScale, 1)
          d.spMat.opacity = Math.sin(splashLife * Math.PI) * 0.88 * oceanVis
        }
      } else {
        const sw = (u - 0.72) / 0.28
        const nx = endX + (startX - endX) * sw
        const nz = d.z - 0.65
        const ny = -1.86 + Math.sin(t * 2.2 + d.phase) * 0.07
        curPos.set(nx, ny, nz)
        d.pos.copy(curPos)
        nextPos.set(nx + (startX - endX) * 0.05, ny, nz)
        d.mesh.position.copy(curPos)
        d.mesh.lookAt(nextPos)
        d.mat.uniforms.u_archBend.value = 0.0
        d.splash.visible = false
        d.wasAbove = false
        if (Math.random() < 0.35) emitBubble(nx, ny + 0.08, nz)
      }

      d.mat.uniforms.u_opacity.value = oceanVis
      d.mat.uniforms.u_time.value = t
      d.mat.uniforms.u_cameraPos.value.copy(cameraPos)
      if (fogCol) d.mat.uniforms.u_fogColor.value.copy(fogCol)
      d.mat.uniforms.u_fogDensity.value = fogDen * 0.6
    })

    // 3. Boids Shoaling Fish Simulation (True Cohesive Flocking + Dolphin Scatter!)
    const mouseWorldX = ((interaction.mouseX ?? 0.5) - 0.5) * 7.0
    const mouseWorldZ = ((interaction.mouseY ?? 0.5) - 0.5) * 3.5 + 0.6
    wanderTarget.set(
      -0.95 + Math.sin(t * 0.26) * 2.3 + Math.sin(t * 0.13) * 0.75,
      -1.80 + Math.sin(t * 0.35) * 0.08,
      0.75 + Math.cos(t * 0.31) * 1.15
    )

    for (let i = 0; i < boids.length; i += 1) {
      const f = boids[i]
      f.mesh.visible = show
      if (!show) continue

      sepForce.set(0, 0, 0)
      aliForce.set(0, 0, 0)
      cohForce.set(0, 0, 0)
      let neighbors = 0

      for (let j = 0; j < boids.length; j += 1) {
        if (i === j) continue
        const other = boids[j]
        diff.subVectors(f.pos, other.pos)
        const dSq = diff.lengthSq()
        if (dSq > 0.0001 && dSq < 3.6) {
          if (dSq < 0.52) {
            sepForce.addScaledVector(diff, 1.0 / (dSq + 0.05))
          }
          aliForce.add(other.vel)
          cohForce.add(other.pos)
          neighbors += 1
        }
      }

      steer.set(0, 0, 0)
      if (neighbors > 0) {
        aliForce.divideScalar(neighbors).normalize().multiplyScalar(f.baseSpeed).sub(f.vel)
        cohForce.divideScalar(neighbors).sub(f.pos).multiplyScalar(0.55)
        steer.addScaledVector(sepForce, 1.75)
        steer.addScaledVector(aliForce, 0.95)
        steer.addScaledVector(cohForce, 0.85)
      }

      // Soft attraction toward shifting coastal reef current wander target
      desired.subVectors(wanderTarget, f.pos)
      desired.x += f.curiousBias * 0.65 * Math.sin(t * 0.4 + f.phase)
      steer.addScaledVector(desired, 0.62)

      // Predator scatter reaction when a Dolphin swoops close!
      for (let di = 0; di < dolphins.length; di += 1) {
        diff.subVectors(f.pos, dolphins[di].pos)
        const dist = diff.length()
        if (dist < 2.25 && dist > 0.01) {
          steer.addScaledVector(diff.normalize(), (2.25 - dist) * 5.8)
          f.scatterTimer = Math.max(f.scatterTimer, 0.85)
          if (Math.random() < 0.35) emitBubble(f.pos.x, f.pos.y, f.pos.z)
        }
      }

      // Subtle cursor ripple avoidance if cursor sweeps right over foreground fish
      const mdx = f.pos.x - mouseWorldX
      const mdz = f.pos.z - mouseWorldZ
      const mDistSq = mdx * mdx + mdz * mdz
      if (mDistSq < 1.15 && mDistSq > 0.005) {
        steer.x += (mdx / Math.sqrt(mDistSq)) * 2.2
        steer.z += (mdz / Math.sqrt(mDistSq)) * 2.2
        f.scatterTimer = Math.max(f.scatterTimer, 0.35)
      }

      // Soft water depth & channel boundaries (keep cleanly inside crisp emerald zone)
      if (f.pos.x < -4.7) steer.x += (-4.7 - f.pos.x) * 3.8
      if (f.pos.x > 1.75) steer.x += (1.75 - f.pos.x) * 3.8
      if (f.pos.z < -0.9) steer.z += (-0.9 - f.pos.z) * 3.8
      if (f.pos.z > 2.65) steer.z += (2.65 - f.pos.z) * 3.8

      // Periodic spontaneous wave-skip leap!
      f.nextLeapCooldown -= dt
      if (f.nextLeapCooldown <= 0 && f.pos.x > -3.5 && f.pos.x < 1.2) {
        f.leapTimer = 0.65
        f.nextLeapCooldown = 6.5 + Math.random() * 8.0
      }

      if (f.leapTimer > 0) {
        f.leapTimer -= dt
        const lp = 1.0 - f.leapTimer / 0.65
        f.pos.y = -1.72 + Math.sin(lp * Math.PI) * 0.68
        if (lp > 0.15 && lp < 0.25) emitBubble(f.pos.x, -1.55, f.pos.z)
      } else {
        const targetY = -1.70 - (i % 3) * 0.11 + Math.sin(t * 1.4 + f.phase) * 0.04
        steer.y += (targetY - f.pos.y) * 4.5
      }

      f.scatterTimer = Math.max(0, f.scatterTimer - dt)
      // Burst-and-glide speed profile + predator startle boost
      const glideSurge = 0.85 + 0.35 * Math.max(0, Math.sin(t * 1.8 + f.phase))
      const desiredSpeed = f.baseSpeed * glideSurge * (f.scatterTimer > 0 ? 2.15 : 1.0)

      f.vel.addScaledVector(steer, dt)
      const spd = f.vel.length() || 0.01
      const nextSpd = THREE.MathUtils.lerp(spd, desiredSpeed, Math.min(1, dt * 4.5))
      f.vel.multiplyScalar(nextSpd / spd)

      f.pos.addScaledVector(f.vel, dt)
      if (f.leapTimer <= 0) {
        f.pos.y = THREE.MathUtils.clamp(f.pos.y, -2.18, -1.62)
      }

      // Smooth forward look direction + natural body roll/bank into turns
      targetDir.copy(f.vel).normalize()
      const turnRate = targetDir.x * f.lookDir.z - targetDir.z * f.lookDir.x
      f.lookDir.lerp(targetDir, Math.min(1, dt * 9.0)).normalize()

      f.mesh.position.copy(f.pos)
      nextPos.copy(f.pos).add(f.lookDir)
      f.mesh.lookAt(nextPos)
      const bank = THREE.MathUtils.clamp(turnRate * 2.2, -0.42, 0.42)
      f.mesh.rotateZ(bank)

      // Tail-beat phase integrates smoothly with real forward swimming speed!
      const tailRate = 6.2 + nextSpd * 3.8
      f.swimPhase += dt * tailRate
      f.pectPhase += dt * (4.5 + nextSpd * 2.8)

      f.mat.uniforms.u_opacity.value = oceanVis
      f.mat.uniforms.u_time.value = t
      f.mat.uniforms.u_swimPhase.value = f.swimPhase
      f.mat.uniforms.u_pectPhase.value = f.pectPhase
      f.mat.uniforms.u_tailAmp.value = THREE.MathUtils.clamp(0.72 + nextSpd * 0.28, 0.75, 1.55)
      f.mat.uniforms.u_cameraPos.value.copy(cameraPos)
      if (fogCol) f.mat.uniforms.u_fogColor.value.copy(fogCol)
      f.mat.uniforms.u_fogDensity.value = fogDen * 0.6
    }

    // 4. Sea Turtle with Natural Surface-Breath Peeks & Graceful Flippers
    turtleRoot.visible = show
    if (show) {
      const tu = t * 0.13
      const tx = -0.85 + Math.sin(tu) * 2.05
      const tz = 0.75 + Math.cos(tu * 2.0) * 0.72
      // Periodic 12s breath rise to water surface [-1.70 -> -1.44 -> -1.70]
      const breathCyc = (t % 12.0) / 12.0
      const breathRise = breathCyc > 0.72 ? Math.sin(((breathCyc - 0.72) / 0.28) * Math.PI) * 0.28 : 0
      const ty = -1.66 + Math.sin(t * 1.9) * 0.05 + breathRise

      const txNext = -0.85 + Math.sin(tu + 0.06) * 2.05
      const tzNext = 0.75 + Math.cos((tu + 0.06) * 2.0) * 0.72
      curPos.set(tx, ty, tz)
      nextPos.set(txNext, ty + (breathRise > 0.12 ? 0.08 : 0), tzNext)
      turtleRoot.position.copy(curPos)
      turtleRoot.lookAt(nextPos)

      const stroke = Math.sin(t * 2.35)
      const feather = Math.cos(t * 2.35)
      leftForePivot.rotation.set(feather * 0.28, -0.35 + feather * 0.36, stroke * 0.62)
      rightForePivot.rotation.set(feather * 0.28, 0.35 - feather * 0.36, -stroke * 0.62)
      leftHindPivot.rotation.z = stroke * 0.20
      rightHindPivot.rotation.z = -stroke * 0.20
      headPivot.rotation.y = Math.sin(t * 1.2) * 0.26
      headPivot.rotation.x = breathRise > 0.12 ? -0.32 : Math.cos(t * 1.4) * 0.10

      if (Math.random() < 0.18) emitBubble(tx, ty + 0.08, tz)

      ;[shellMat, flipperMat].forEach((tm) => {
        tm.uniforms.u_opacity.value = oceanVis
        tm.uniforms.u_time.value = t
        tm.uniforms.u_cameraPos.value.copy(cameraPos)
        if (fogCol) tm.uniforms.u_fogColor.value.copy(fogCol)
        tm.uniforms.u_fogDensity.value = fogDen * 0.6
      })
    }

    // 5. Update Airborne Water Spray Droplets & Rising Underwater Bubbles
    sprayPoints.visible = show
    bubPoints.visible = show
    if (show) {
      for (let i = 0; i < SPRAY_COUNT; i += 1) {
        if (sprayLife[i] > 0) {
          sprayLife[i] -= dt
          sprayVel[i].y -= 9.2 * dt
          sprayPos[i * 3] += sprayVel[i].x * dt
          sprayPos[i * 3 + 1] += sprayVel[i].y * dt
          sprayPos[i * 3 + 2] += sprayVel[i].z * dt
          if (sprayPos[i * 3 + 1] < -1.56) {
            sprayLife[i] = 0
            sprayPos[i * 3 + 1] = -99
          }
        }
      }
      sprayGeo.attributes.position.needsUpdate = true
      sprayMat.opacity = 0.88 * oceanVis

      for (let i = 0; i < BUBBLE_COUNT; i += 1) {
        bubLife[i] -= dt * 0.45
        bubPos[i * 3] += Math.sin(t * 3.5 + i) * 0.18 * dt
        bubPos[i * 3 + 1] += (0.42 + (i % 3) * 0.12) * dt
        if (bubLife[i] <= 0 || bubPos[i * 3 + 1] > -1.48) {
          bubPos[i * 3] = -3.8 + Math.random() * 6.0
          bubPos[i * 3 + 1] = -2.05 - Math.random() * 0.25
          bubPos[i * 3 + 2] = -2.0 + Math.random() * 3.8
          bubLife[i] = 0.6 + Math.random() * 0.6
        }
      }
      bubGeo.attributes.position.needsUpdate = true
      bubMat.opacity = 0.62 * oceanVis
    }
  }

  return { update }
}
