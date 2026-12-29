import * as THREE from 'three'
import { simplex2D } from './windPhysics'

// ============================================================================
// PROCEDURAL GEOMETRY, EROSION NOISE, PBR TEXTURES & RAIN PARTICLES
// Zero external URLs & zero canvas getImageData readbacks (pure DataTexture)
// ============================================================================

/**
 * Hydraulic & ridged multifractal erosion heightfield with terrace stratification.
 */
export function ridgedErosionHeight(x, z, scale = 0.085, terraceSteps = 5) {
  const n1 = 1.0 - Math.abs(simplex2D(x * scale, z * scale))
  const n2 = 1.0 - Math.abs(simplex2D(x * scale * 2.15 + 11.4, z * scale * 2.15 - 7.2))
  const n3 = simplex2D(x * scale * 4.6 - 5.1, z * scale * 4.6 + 9.3) * 0.5 + 0.5

  // Hydraulic gully sharpening (valleys carve deeper as ridges sharpen)
  const ridge = Math.pow(Math.max(0, n1), 1.65) * 0.65 + Math.pow(Math.max(0, n2), 1.8) * 0.28 + n3 * 0.12
  // Subtle sedimentary terrace stepping
  const terraced = Math.floor(ridge * terraceSteps) / terraceSteps + (ridge * terraceSteps - Math.floor(ridge * terraceSteps)) * 0.55 / terraceSteps
  return ridge * 0.72 + terraced * 0.28
}

/**
 * Builds a pure Uint8Array procedural tangent-space normal map (zero getImageData).
 */
export function createProceduralNormalTexture(size = 128) {
  const data = new Uint8Array(size * size * 4)
  const eps = 1.0
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const hL = ridgedErosionHeight(x - eps, y, 0.12, 4)
      const hR = ridgedErosionHeight(x + eps, y, 0.12, 4)
      const hD = ridgedErosionHeight(x, y - eps, 0.12, 4)
      const hU = ridgedErosionHeight(x, y + eps, 0.12, 4)

      const dx = (hL - hR) * 2.2
      const dy = (hD - hU) * 2.2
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
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.needsUpdate = true
  return tex
}

/**
 * Creates eroded procedural mountain ridge / coastal sea-stack geometry
 * with stratified vertex coloring ready for PBR MeshStandardMaterial.
 */
export function createErodedRidgeGeometry({
  width = 64,
  depth = 20,
  segW = 72,
  segD = 24,
  amplitude = 6.2,
  seedOffset = 0,
  palette = 'golden',
}) {
  const geo = new THREE.PlaneGeometry(width, depth, segW, segD)
  geo.rotateX(-Math.PI / 2)

  const pos = geo.attributes.position
  const colors = new Float32Array(pos.count * 3)
  const lowCol = new THREE.Color(palette === 'nocturne' ? '#09141C' : '#1E2D1E')
  const midCol = new THREE.Color(palette === 'nocturne' ? '#163038' : '#4C5E3B')
  const highCol = new THREE.Color(palette === 'nocturne' ? '#36585C' : '#B9985A')
  const tmpCol = new THREE.Color()

  for (let i = 0; i < pos.count; i += 1) {
    const px = pos.getX(i)
    const pz = pos.getZ(i)
    // Taper down cleanly at front/back edges so ridges blend naturally into ground/water
    const envZ = Math.cos((pz / (depth * 0.5)) * Math.PI * 0.48)
    const envX = 0.7 + 0.3 * Math.sin(px * 0.09 + seedOffset)
    const hNorm = ridgedErosionHeight(px + seedOffset * 17, pz + seedOffset * 9, 0.095, 5)
    const py = Math.max(0, hNorm * envZ * envX) * amplitude - 0.85
    pos.setY(i, py)

    const alt = Math.max(0, Math.min(1, (py + 0.8) / amplitude))
    if (alt < 0.45) {
      tmpCol.copy(lowCol).lerp(midCol, alt / 0.45)
    } else {
      tmpCol.copy(midCol).lerp(highCol, (alt - 0.45) / 0.55)
    }
    colors[i * 3] = tmpCol.r
    colors[i * 3 + 1] = tmpCol.g
    colors[i * 3 + 2] = tmpCol.b
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  return geo
}

/**
 * Generates displaced rock / boulder geometry using erosion noise.
 */
function createErodedBoulderGeometry(radius = 0.9, detail = 2, seed = 1) {
  const geo = new THREE.IcosahedronGeometry(radius, detail)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const z = pos.getZ(i)
    const n = ridgedErosionHeight(x * 1.8 + seed * 5, z * 1.8 + y * 1.2, 0.85, 3)
    const scale = 0.72 + n * 0.55
    pos.setXYZ(i, x * scale, y * scale * 0.72, z * scale)
  }
  geo.computeVertexNormals()
  return geo
}

/**
 * Populates a true 3D PBR forest & coastal cliff world:
 * - Far eroded golden-hour / nocturne ridge silhouettes
 * - Flank volcanic sea-stacks (Biome 3)
 * - Sculpted PBR 3D trees & moss-worn boulders lining the Biome 2 spline
 */
export function createProcedural3DWorld(scene, normalMap, disposables) {
  // 1. Far Sunlit / Nocturne Eroded Mountain Ridge
  const farRidgeGeo = createErodedRidgeGeometry({
    width: 78,
    depth: 18,
    segW: 84,
    segD: 24,
    amplitude: 5.8,
    seedOffset: 4.2,
    palette: 'golden',
  })
  const ridgeMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    normalMap,
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughness: 0.88,
    metalness: 0.04,
    transparent: true,
    opacity: 0.92,
  })
  const farRidgeMesh = new THREE.Mesh(farRidgeGeo, ridgeMat)
  farRidgeMesh.position.set(0, -0.4, -25)
  scene.add(farRidgeMesh)
  disposables.push(farRidgeGeo, ridgeMat)

  // 2. Biome 3 Flanking Nocturne Gouache Basalt Sea Cliffs
  const cliffGeo = createErodedRidgeGeometry({
    width: 24,
    depth: 22,
    segW: 36,
    segD: 28,
    amplitude: 6.8,
    seedOffset: 19.7,
    palette: 'nocturne',
  })
  const cliffMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.74,
    metalness: 0.14,
    transparent: true,
    opacity: 0.0,
  })
  const leftCliff = new THREE.Mesh(cliffGeo, cliffMat)
  leftCliff.position.set(-16.5, -1.6, -12.5)
  leftCliff.rotation.y = 0.28
  const rightCliff = new THREE.Mesh(cliffGeo, cliffMat)
  rightCliff.position.set(17.5, -1.5, -14.5)
  rightCliff.rotation.y = -0.35
  scene.add(leftCliff, rightCliff)
  disposables.push(cliffGeo, cliffMat)

  // 3. Biome 2 Sculpted 3D PBR Trees + Eroded Mossy Boulders along Flight Spline
  const trunkGeo = new THREE.CylinderGeometry(0.14, 0.34, 4.6, 10, 4)
  trunkGeo.translate(0, 2.3, 0)
  const canopyGeo = createErodedBoulderGeometry(1.55, 2, 7.1)
  const boulderGeo = createErodedBoulderGeometry(0.85, 2, 13.4)

  const barkMat = new THREE.MeshStandardMaterial({
    color: '#2B1F17',
    normalMap,
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughness: 0.92,
    metalness: 0.02,
    transparent: true,
    opacity: 0.0,
  })
  const foliageMat = new THREE.MeshStandardMaterial({
    color: '#1F4428',
    emissive: '#0B1E14',
    emissiveIntensity: 0.35,
    normalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.82,
    metalness: 0.04,
    transparent: true,
    opacity: 0.0,
  })
  const stoneMat = new THREE.MeshStandardMaterial({
    color: '#2E3B36',
    normalMap,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughness: 0.78,
    metalness: 0.1,
    transparent: true,
    opacity: 0.0,
  })

  const forestGroup = new THREE.Group()
  const treeAnchors = [
    [-5.2, -1.0, 2.4, 1.05],
    [4.9, -1.0, 1.6, 1.12],
    [-4.1, -0.9, -2.8, 1.18],
    [4.3, -0.9, -4.1, 0.96],
    [-5.6, -0.8, -7.8, 1.24],
    [5.4, -0.8, -8.5, 1.16],
    [-3.4, -0.9, -11.5, 1.02],
    [3.8, -0.9, -12.4, 1.08],
  ]

  const trees3d = []
  treeAnchors.forEach(([tx, ty, tz, sc], idx) => {
    const tGroup = new THREE.Group()
    tGroup.position.set(tx, ty, tz)
    tGroup.scale.setScalar(sc)

    const trunk = new THREE.Mesh(trunkGeo, barkMat)
    trunk.rotation.z = (idx % 2 === 0 ? 1 : -1) * 0.06
    tGroup.add(trunk)

    // Multi-lobe asymmetric procedural 3D foliage clusters
    const lobes = [
      [0, 4.7, 0, 1.15],
      [-0.75, 4.1, 0.35, 0.85],
      [0.82, 4.25, -0.25, 0.9],
      [0.15, 5.4, 0.2, 0.76],
    ]
    lobes.forEach(([lx, ly, lz, lsc]) => {
      const crown = new THREE.Mesh(canopyGeo, foliageMat)
      crown.position.set(lx, ly, lz)
      crown.scale.set(lsc * 1.15, lsc * 0.78, lsc)
      tGroup.add(crown)
    })

    forestGroup.add(tGroup)
    trees3d.push(tGroup)

    // Paired mossy boulder beside alternating trees
    if (idx % 2 === 0) {
      const boulder = new THREE.Mesh(boulderGeo, stoneMat)
      boulder.position.set(tx + (tx < 0 ? 1.35 : -1.35), ty + 0.25, tz + 0.6)
      boulder.scale.set(1.1 * sc, 0.75 * sc, 0.9 * sc)
      boulder.rotation.set(0.2 * idx, 0.7 * idx, 0.1)
      forestGroup.add(boulder)
    }
  })

  scene.add(forestGroup)
  disposables.push(trunkGeo, canopyGeo, boulderGeo, barkMat, foliageMat, stoneMat)

  return {
    farRidgeMesh,
    ridgeMat,
    leftCliff,
    rightCliff,
    cliffMat,
    forestGroup,
    barkMat,
    foliageMat,
    stoneMat,
    trees3d,
  }
}

// ============================================================================
// 3D WIND-SLANTED RAIN PARTICLES SHADER (GLSL + BufferGeometry)
// ============================================================================
export const RAIN_VERT = `
  attribute float aPhase;
  attribute float aSpeed;
  attribute float aEndpoint;
  uniform float u_time;
  uniform float u_wind;
  uniform float u_velocity;

  varying float vEndpoint;
  varying float vAlpha;

  void main() {
    vEndpoint = aEndpoint;

    // Continuous vertical fall modulo 18 units + subtle natural wind-driven rain angle
    float fall = mod(u_time * (9.5 + aSpeed * 4.5) + aPhase * 18.0, 18.0);
    float slantX = (u_wind * 0.26 + abs(u_velocity) * 0.34) * aEndpoint;
    float driftX = mod(position.x + u_time * (1.2 * u_wind) + 18.0, 36.0) - 18.0;

    vec3 p = vec3(
      driftX + slantX,
      10.5 - fall - aEndpoint * (0.24 + aSpeed * 0.14),
      position.z
    );

    vAlpha = smoothstep(10.5, 7.5, p.y) * smoothstep(-3.0, 0.0, p.y);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`

export const RAIN_FRAG = `
  uniform float u_opacity;
  uniform vec3 u_color;
  varying float vEndpoint;
  varying float vAlpha;

  void main() {
    if (u_opacity <= 0.01) discard;
    float streak = mix(0.12, 0.65, vEndpoint);
    gl_FragColor = vec4(u_color, u_opacity * vAlpha * streak * 0.42);
  }
`

export function createRainParticleSystem(scene, maxDrops, disposables) {
  const count = maxDrops
  const positions = new Float32Array(count * 2 * 3)
  const phases = new Float32Array(count * 2)
  const speeds = new Float32Array(count * 2)
  const endpoints = new Float32Array(count * 2)

  for (let i = 0; i < count; i += 1) {
    const x = (Math.random() - 0.5) * 36
    const z = -14 + Math.random() * 22
    const phase = Math.random()
    const speed = 0.6 + Math.random() * 0.9

    for (let k = 0; k < 2; k += 1) {
      const idx = i * 2 + k
      positions[idx * 3] = x
      positions[idx * 3 + 1] = 0
      positions[idx * 3 + 2] = z
      phases[idx] = phase
      speeds[idx] = speed
      endpoints[idx] = k // 0 = tail, 1 = leading tip
    }
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1))
  geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1))
  geo.setAttribute('aEndpoint', new THREE.BufferAttribute(endpoints, 1))

  const uniforms = {
    u_time: { value: 0 },
    u_wind: { value: 0.6 },
    u_velocity: { value: 0 },
    u_opacity: { value: 0 },
    u_color: { value: new THREE.Color('#BFE6E2') },
  }

  const mat = new THREE.ShaderMaterial({
    vertexShader: RAIN_VERT,
    fragmentShader: RAIN_FRAG,
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
  })

  const lines = new THREE.LineSegments(geo, mat)
  lines.frustumCulled = false
  scene.add(lines)
  disposables.push(geo, mat)

  return { lines, geo, mat, uniforms }
}
