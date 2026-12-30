import * as THREE from 'three'
import { Tree } from '@dgreenheck/ez-tree'
import { simplex2D } from './windPhysics'

// ============================================================================
// 0. CSM + CUSTOM SHADER COMPOSER HELPER (Preserves EZ-Tree Wind & Triplanar Hooks)
// ============================================================================
export function applyCSMToMaterial(csm, material, cacheTag = 'custom') {
  if (!csm || !material) return
  const prevCompile = material.onBeforeCompile
  const prevKey = material.customProgramCacheKey?.bind(material)

  csm.setupMaterial(material)
  const csmCompile = material.onBeforeCompile

  material.onBeforeCompile = function onBeforeCompileChained(shader, renderer) {
    if (csmCompile) csmCompile.call(this, shader, renderer)
    if (prevCompile) prevCompile.call(this, shader, renderer)
  }
  material.customProgramCacheKey = () =>
    `${prevKey ? prevKey() : 'base'}-csm${csm.cascades}-${cacheTag}`
  material.needsUpdate = true
}

// ============================================================================
// 1. EROSION & MEADOW HEIGHTFIELD + CURL NOISE + BOIDS FLOCKING
// ============================================================================
export function ridgedErosionHeight(x, z, scale = 0.085, terraces = 5) {
  const n1 = 1.0 - Math.abs(simplex2D(x * scale, z * scale))
  const n2 = 1.0 - Math.abs(simplex2D(x * scale * 2.18 + 11.4, z * scale * 2.18 - 7.2))
  const n3 = simplex2D(x * scale * 4.5 - 5.1, z * scale * 4.5 + 9.3) * 0.5 + 0.5
  const ridge =
    Math.pow(Math.max(0, n1), 1.65) * 0.65 +
    Math.pow(Math.max(0, n2), 1.8) * 0.28 +
    n3 * 0.12
  const terraced =
    Math.floor(ridge * terraces) / terraces +
    ((ridge * terraces - Math.floor(ridge * terraces)) * 0.52) / terraces
  return ridge * 0.72 + terraced * 0.28
}

export function meadowGroundHeight(x, z) {
  const macro = Math.sin(x * 0.11) * 0.42 + Math.cos(z * 0.14) * 0.28
  const micro =
    simplex2D(x * 0.14 + 3.2, z * 0.14 - 1.9) * 0.36 +
    simplex2D(x * 0.42, z * 0.42) * 0.11
  const horizonSlope = Math.max(0, -z - 7) * 0.055
  return -0.92 + macro + micro + horizonSlope
}

export function curlNoise2D(x, y, t) {
  const eps = 0.02
  const s = 0.0028
  const px = x * s - t * 0.18
  const py = y * s + t * 0.09
  const nY1 = simplex2D(px, py + eps)
  const nY0 = simplex2D(px, py - eps)
  const nX1 = simplex2D(px + eps, py)
  const nX0 = simplex2D(px - eps, py)
  return {
    vx: (nY1 - nY0) / (2 * eps),
    vy: -(nX1 - nX0) / (2 * eps),
  }
}

export function createBoidsFlock(count = 16) {
  return Array.from({ length: count }, (_, i) => ({
    x: -80 - (i % 6) * 55 + Math.random() * 40,
    y: 120 + (i % 4) * 38 + Math.random() * 35,
    vx: 1.55 + Math.random() * 0.45,
    vy: (Math.random() - 0.5) * 0.35,
    span: 8.5 + (i % 4) * 2.2,
    flapFreq: 6.2 + (i % 4) * 0.85,
    phase: i * 0.72,
  }))
}

export function stepBoidsFlock(boids, t, viewW, viewH, windBoost = 0) {
  const neighborR = 95
  const sepR = 32
  for (let i = 0; i < boids.length; i += 1) {
    const b = boids[i]
    let cohX = 0
    let cohY = 0
    let aliX = 0
    let aliY = 0
    let sepX = 0
    let sepY = 0
    let count = 0

    for (let j = 0; j < boids.length; j += 1) {
      if (i === j) continue
      const o = boids[j]
      const dx = o.x - b.x
      const dy = o.y - b.y
      const dist = Math.hypot(dx, dy)
      if (dist > 0.1 && dist < neighborR) {
        cohX += o.x
        cohY += o.y
        aliX += o.vx
        aliY += o.vy
        count += 1
        if (dist < sepR) {
          sepX -= dx / dist
          sepY -= dy / dist
        }
      }
    }

    if (count > 0) {
      b.vx += (cohX / count - b.x) * 0.0005 + (aliX / count - b.vx) * 0.015 + sepX * 0.035
      b.vy += (cohY / count - b.y) * 0.0005 + (aliY / count - b.vy) * 0.015 + sepY * 0.035
    }

    const targetY = viewH * 0.22 + Math.sin(t * 0.45 + b.x * 0.004) * 28
    b.vx += (1.75 + windBoost * 0.6 - b.vx) * 0.02
    b.vy += (targetY - b.y) * 0.0006
    const speed = Math.hypot(b.vx, b.vy) || 1
    const maxS = 2.6 + windBoost
    if (speed > maxS) {
      b.vx = (b.vx / speed) * maxS
      b.vy = (b.vy / speed) * maxS
    }

    b.x += b.vx
    b.y += b.vy
    if (b.x > viewW + 90) {
      b.x = -75 - (i % 5) * 22
      b.y = viewH * (0.14 + (i % 5) * 0.04)
    }
    if (b.y < 36) b.vy += 0.08
    if (b.y > viewH * 0.48) b.vy -= 0.08
  }
}

// ============================================================================
// 2. RAYLEIGH / MIE SKY + 3D FBM VOLUMETRIC CLOUDS (BLUE-NOISE) + OCCLUDED GOD RAYS
// ============================================================================
const SKY_DOME_VERT_GLSL3 = `
  varying vec3 vWorldDir;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(wp.xyz);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`

const SKY_DOME_FRAG_GLSL3 = `
  precision highp float;
  precision highp sampler3D;

  uniform float u_time;
  uniform float u_scroll;
  uniform vec2 u_mouse;
  uniform float u_high;
  uniform sampler3D u_cloud3D;
  uniform sampler2D u_blueNoise;
  uniform vec2 u_resolution;

  in vec3 vWorldDir;
  out vec4 fragColor;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  float sampleVolumetricCloud(vec3 p, float t) {
    vec3 uvw = vec3(p.x * 0.045 - t * 0.025, clamp(p.y, 0.0, 1.0), p.z * 0.045 + t * 0.008);
    return texture(u_cloud3D, uvw).r;
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    float elev = clamp(dir.y, -0.2, 1.0);
    float t = u_time * 0.14;

    float b1 = 1.0 - smoothstep(0.24, 0.39, u_scroll);
    float b2 = smoothstep(0.23, 0.38, u_scroll) * (1.0 - smoothstep(0.62, 0.76, u_scroll));
    float b3 = smoothstep(0.62, 0.78, u_scroll);

    // Physical Rayleigh + Mie golden-hour atmosphere (true linear-space color calibration)
    vec3 rayleighZenith = vec3(0.032, 0.145, 0.385);
    vec3 rayleighHorizon = vec3(0.72, 0.55, 0.30);
    vec3 sky1 = mix(rayleighHorizon, rayleighZenith, pow(max(0.0, elev), 0.56));

    vec3 sunDir = normalize(vec3(0.56 + (u_mouse.x - 0.5) * 0.06, 0.38 + (u_mouse.y - 0.5) * 0.04, -0.73));
    float mu = max(dot(dir, sunDir), 0.0);
    float mieHalo = pow(mu, 6.0) * 0.36 + pow(mu, 56.0) * 1.05;
    sky1 += vec3(0.95, 0.72, 0.38) * mieHalo;

    // 3D FBM Volumetric Clouds raymarched with Blue-Noise Jittering (4 steps High / 3 Lite)
    if (elev > 0.02 && b1 > 0.01) {
      float bn = texture(u_blueNoise, gl_FragCoord.xy / 64.0).r;
      int steps = u_high > 0.5 ? 4 : 3;
      float transmittance = 1.0;
      vec3 cloudAccum = vec3(0.0);

      for (int i = 0; i < 4; i++) {
        if (i >= steps) break;
        float fi = (float(i) + bn) / float(steps);
        float slabH = mix(3.2, 7.6, fi);
        float dist = slabH / max(elev, 0.08);
        vec3 p = vec3(dir.x * dist, fi, dir.z * dist);
        float dens = sampleVolumetricCloud(p, t);

        if (dens > 0.05) {
          float sunSample = sampleVolumetricCloud(p + vec3(sunDir.x * 1.4, 0.14, sunDir.z * 1.4), t);
          float lit = exp(-sunSample * 1.9) * 0.72 + 0.28 + pow(mu, 3.0) * 0.32;
          vec3 cCol = mix(vec3(0.22, 0.28, 0.38), vec3(0.88, 0.76, 0.55), clamp(lit, 0.0, 1.0));
          float alpha = dens * 0.28 * (1.0 / float(steps)) * 4.2;
          cloudAccum += transmittance * cCol * alpha;
          transmittance *= (1.0 - alpha);
          if (transmittance < 0.08) break;
        }
      }

      float horizonMask = smoothstep(0.02, 0.19, elev) * smoothstep(0.96, 0.52, elev);
      float cov = (1.0 - transmittance) * horizonMask;
      sky1 = mix(sky1, cloudAccum / max(0.001, 1.0 - transmittance), cov * 0.86);
    }

    // Biome 2: Deep Nocturne Gouache Misty Forest Canopy Sky (true linear space)
    vec3 sky2 = mix(vec3(0.008, 0.032, 0.026), vec3(0.003, 0.012, 0.020), smoothstep(0.0, 0.7, max(0.0, elev)));
    float mist2 = noise2(vec2(dir.x * 4.2 - t * 0.3, dir.y * 5.2));
    sky2 += vec3(0.016, 0.058, 0.048) * mist2 * 0.42;

    // Biome 3: Dramatic Coastal Dusk Horizon Sky (rich deep twilight + fiery amber sunset)
    vec3 sky3 = mix(vec3(0.016, 0.052, 0.076), vec3(0.003, 0.011, 0.028), smoothstep(0.0, 0.62, max(0.0, elev)));
    vec3 oceanSun = normalize(vec3(0.46, 0.17, -0.87));
    float oMu = max(dot(dir, oceanSun), 0.0);
    sky3 += vec3(0.95, 0.48, 0.14) * (pow(oMu, 10.0) * 0.32 + pow(oMu, 120.0) * 1.15);
    sky3 += vec3(0.032, 0.155, 0.145) * exp(-abs(elev) * 10.0) * 0.32;

    vec3 col = sky1 * b1 + sky2 * b2 + sky3 * b3;
    float dither = (hash(gl_FragCoord.xy + fract(u_time)) - 0.5) / 180.0;
    fragColor = vec4(max(col + dither, 0.0), 1.0);
  }
`

// Depth-tested & Cloud-occluded Crepuscular God Ray Beams positioned behind Hero EZ-Trees
const GODRAY_VERT = `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`

const GODRAY_FRAG_GLSL3 = `
  precision highp float;
  precision highp sampler3D;
  uniform float u_time;
  uniform float u_opacity;
  uniform sampler3D u_cloud3D;
  uniform sampler2D u_blueNoise;
  in vec2 vUv;
  in vec3 vWorldPos;
  out vec4 fragColor;

  void main() {
    if (u_opacity <= 0.01) discard;
    float edgeFade = sin(vUv.x * 3.14159265);
    float vertFade = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.22, vUv.y);
    float bn = texture(u_blueNoise, gl_FragCoord.xy / 64.0).r;

    // Cloud-density occlusion breaks rays organically into shafts
    vec3 raySample = vec3(vWorldPos.x * 0.06 - u_time * 0.018, 0.48 + bn * 0.08, vWorldPos.z * 0.05);
    float cloudOcc = 1.0 - smoothstep(0.25, 0.72, texture(u_cloud3D, raySample).r);
    float fineShaft = 0.55 + 0.45 * sin(vUv.x * 26.0 - u_time * 0.45 + vWorldPos.z * 0.3);

    float alpha = edgeFade * vertFade * cloudOcc * fineShaft * u_opacity * 0.16;
    fragColor = vec4(vec3(1.0, 0.88, 0.62) * 1.18, alpha);
  }
`

export function createSkyAndVolumetricAtmosphere(renderer, scene, assets, disposables) {
  const skyUniforms = {
    u_time: { value: 0 },
    u_scroll: { value: 0 },
    u_mouse: { value: new THREE.Vector2(0.5, 0.5) },
    u_high: { value: 1.0 },
    u_cloud3D: { value: assets.cloud3D },
    u_blueNoise: { value: assets.blueNoise },
    u_resolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
  }
  const skyGeo = new THREE.SphereGeometry(92, 48, 28)
  const skyMat = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: SKY_DOME_VERT_GLSL3,
    fragmentShader: SKY_DOME_FRAG_GLSL3,
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
  })
  const skyMesh = new THREE.Mesh(skyGeo, skyMat)
  skyMesh.frustumCulled = false
  scene.add(skyMesh)
  disposables.push(skyGeo, skyMat)

  // Bind initial meadow PMREM IBL environment
  if (assets.envMaps.meadow) {
    scene.environment = assets.envMaps.meadow
    scene.environmentIntensity = 0.72
  }

  // Occluded Volumetric God Rays placed behind hero trees (depthTest: true!)
  const rayMat = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: GODRAY_VERT,
    fragmentShader: GODRAY_FRAG_GLSL3,
    uniforms: {
      u_time: { value: 0 },
      u_opacity: { value: 1.0 },
      u_cloud3D: { value: assets.cloud3D },
      u_blueNoise: { value: assets.blueNoise },
    },
    transparent: true,
    depthWrite: false,
    depthTest: true,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  })
  const rayGeo = new THREE.PlaneGeometry(14, 18)
  disposables.push(rayGeo, rayMat)

  const rayConfigs = [
    { pos: [6.8, 4.6, -12.8], rotZ: 0.42 },
    { pos: [0.6, 5.2, -14.8], rotZ: 0.48 },
    { pos: [-5.8, 4.8, -16.5], rotZ: 0.52 },
  ]
  const godRays = rayConfigs.map((rc) => {
    const mesh = new THREE.Mesh(rayGeo, rayMat)
    mesh.position.set(rc.pos[0], rc.pos[1], rc.pos[2])
    mesh.rotation.z = rc.rotZ
    mesh.renderOrder = 1
    scene.add(mesh)
    return mesh
  })

  return { skyMesh, skyUniforms, godRays, rayMat }
}

// ============================================================================
// 3. DISPLACED TERRAIN + TRIPLANAR MAPPING + VERTEX COLOR BLENDING
// ============================================================================
function attachTriplanarShader(material, soilMap, rockMap, triScale = 0.14) {
  const prevCompile = material.onBeforeCompile
  material.onBeforeCompile = (shader, renderer) => {
    if (prevCompile) prevCompile.call(material, shader, renderer)
    shader.uniforms.u_soilMap = { value: soilMap }
    shader.uniforms.u_rockMap = { value: rockMap }
    shader.uniforms.u_triScale = { value: triScale }

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vTriWorldPos;
        varying vec3 vTriWorldNormal;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vTriWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vTriWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`
      )

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform sampler2D u_soilMap;
        uniform sampler2D u_rockMap;
        uniform float u_triScale;
        varying vec3 vTriWorldPos;
        varying vec3 vTriWorldNormal;

        vec3 sampleTriplanar(sampler2D tex, vec3 p, vec3 n) {
          vec3 blend = pow(abs(n), vec3(4.0));
          blend /= max(blend.x + blend.y + blend.z, 0.0001);
          vec3 cx = texture2D(tex, p.zy * u_triScale).rgb;
          vec3 cy = texture2D(tex, p.xz * u_triScale).rgb;
          vec3 cz = texture2D(tex, p.xy * u_triScale).rgb;
          return cx * blend.x + cy * blend.y + cz * blend.z;
        }`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float slopeSteep = clamp(1.0 - abs(vTriWorldNormal.y), 0.0, 1.0);
        vec3 soilTex = sampleTriplanar(u_soilMap, vTriWorldPos, vTriWorldNormal);
        vec3 rockTex = sampleTriplanar(u_rockMap, vTriWorldPos * 1.15, vTriWorldNormal);
        vec3 blendedTri = mix(soilTex, rockTex, smoothstep(0.22, 0.62, slopeSteep));
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * blendedTri * 1.65, 0.78);`
      )
  }
}

export function createDisplacedTerrainAndCliffs(scene, assets, csm, disposables) {
  const meadowGeo = new THREE.PlaneGeometry(58, 34, 84, 52)
  meadowGeo.rotateX(-Math.PI / 2)
  const mPos = meadowGeo.attributes.position
  const mCol = new Float32Array(mPos.count * 3)
  const soilC = new THREE.Color('#2E3E24')
  const turfC = new THREE.Color('#476A30')
  const goldC = new THREE.Color('#7C8D40')
  const tmpC = new THREE.Color()

  for (let i = 0; i < mPos.count; i += 1) {
    const px = mPos.getX(i)
    const pz = mPos.getZ(i)
    const py = meadowGroundHeight(px, pz)
    mPos.setY(i, py)

    const patch = simplex2D(px * 0.12 + 4.1, pz * 0.12 - 2.3) * 0.5 + 0.5
    tmpC.copy(soilC).lerp(turfC, 0.4 + patch * 0.55)
    if (py > -0.35) tmpC.lerp(goldC, Math.min(1, (py + 0.35) * 0.65))
    mCol[i * 3] = tmpC.r
    mCol[i * 3 + 1] = tmpC.g
    mCol[i * 3 + 2] = tmpC.b
  }
  meadowGeo.setAttribute('color', new THREE.BufferAttribute(mCol, 3))
  meadowGeo.computeVertexNormals()

  const meadowMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    normalMap: assets.ground.normalMap || undefined,
    bumpMap: assets.ground.bumpMap || undefined,
    bumpScale: 0.08,
    roughnessMap: assets.ground.roughnessMap,
    aoMap: assets.ground.aoMap || undefined,
    roughness: 0.92,
    metalness: 0.03,
    transparent: true,
    opacity: 1.0,
  })
  attachTriplanarShader(meadowMat, assets.meadowSoil, assets.ground.map, 0.18)
  applyCSMToMaterial(csm, meadowMat, 'meadow-ground')
  const meadowMesh = new THREE.Mesh(meadowGeo, meadowMat)
  meadowMesh.position.set(0, 0, -4)
  meadowMesh.receiveShadow = true
  scene.add(meadowMesh)
  disposables.push(meadowGeo, meadowMat)

  const buildRidgeGeo = (width, depth, segW, segD, amp, seedOffset, nocturne, noiseScale = 0.092) => {
    const geo = new THREE.PlaneGeometry(width, depth, segW, segD)
    geo.rotateX(-Math.PI / 2)
    const pos = geo.attributes.position
    const cols = new Float32Array(pos.count * 3)
    const cLow = new THREE.Color(nocturne ? '#080E12' : '#18281A')
    const cMid = new THREE.Color(nocturne ? '#1A2B30' : '#354A2C')
    const cHigh = new THREE.Color(nocturne ? '#2B4229' : '#7D7448')

    for (let i = 0; i < pos.count; i += 1) {
      const px = pos.getX(i)
      const pz = pos.getZ(i)
      const envZ = Math.cos((pz / (depth * 0.5)) * Math.PI * 0.48)
      const envX = 0.72 + 0.28 * Math.sin(px * 0.09 + seedOffset)
      const hVal = ridgedErosionHeight(px + seedOffset * 17, pz + seedOffset * 9, noiseScale, 6)
      const crag = nocturne ? Math.abs(simplex2D(px * 0.28 + seedOffset, pz * 0.28)) * 0.09 : 0
      const taper = Math.pow(Math.max(0, envZ * envX), nocturne ? 1.35 : 1.0)
      const py = Math.max(0, (hVal + crag) * taper) * amp - 1.05
      pos.setY(i, py)

      const alt = Math.max(0, Math.min(1, (py + 0.9) / amp))
      tmpC.copy(cLow).lerp(cMid, Math.min(1, alt * 1.9)).lerp(cHigh, Math.max(0, (alt - 0.58) * 2.2))
      cols[i * 3] = tmpC.r
      cols[i * 3 + 1] = tmpC.g
      cols[i * 3 + 2] = tmpC.b
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3))
    geo.computeVertexNormals()
    return geo
  }

  const ridgeGeo = buildRidgeGeo(82, 20, 92, 28, 6.4, 4.2, false)
  const ridgeMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    normalMap: assets.ground.normalMap || undefined,
    bumpMap: assets.ground.bumpMap || undefined,
    bumpScale: 0.28,
    roughness: 0.88,
    metalness: 0.05,
    transparent: true,
    opacity: 0.96,
  })
  attachTriplanarShader(ridgeMat, assets.meadowSoil, assets.ground.map, 0.14)
  applyCSMToMaterial(csm, ridgeMat, 'far-ridge')
  const farRidgeMesh = new THREE.Mesh(ridgeGeo, ridgeMat)
  farRidgeMesh.position.set(0, -0.35, -26)
  farRidgeMesh.receiveShadow = true
  scene.add(farRidgeMesh)
  disposables.push(ridgeGeo, ridgeMat)

  const cliffGeo = buildRidgeGeo(24, 26, 52, 42, 5.2, 19.7, true, 0.068)
  const cliffMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    normalMap: assets.ground.normalMap || undefined,
    bumpMap: assets.ground.bumpMap || undefined,
    bumpScale: 0.42,
    roughness: 0.78,
    metalness: 0.12,
    transparent: true,
    opacity: 0.0,
  })
  attachTriplanarShader(cliffMat, assets.meadowSoil, assets.ground.map, 0.24)
  applyCSMToMaterial(csm, cliffMat, 'sea-cliff')

  const leftCliff = new THREE.Mesh(cliffGeo, cliffMat)
  leftCliff.position.set(-20.5, -1.75, -15.5)
  leftCliff.rotation.y = 0.34
  leftCliff.castShadow = false
  leftCliff.receiveShadow = true

  const rightCliff = new THREE.Mesh(cliffGeo, cliffMat)
  rightCliff.position.set(21.5, -1.65, -17.0)
  rightCliff.rotation.y = -0.38
  rightCliff.castShadow = false
  rightCliff.receiveShadow = true

  scene.add(leftCliff, rightCliff)
  disposables.push(cliffGeo, cliffMat)

  return {
    meadowMesh,
    meadowMat,
    farRidgeMesh,
    ridgeMat,
    leftCliff,
    rightCliff,
    cliffMat,
  }
}

// ============================================================================
// 4. ASSET-BACKED HERO TREES + LOD CORRIDOR FOREST (@dgreenheck/ez-tree + CSM)
// ============================================================================
function upgradeEZTreeMaterials(tree, assets, csm, sunDirUniform, tag) {
  const bMatOld = tree.branchesMesh.material
  const usesScannedBark = assets.assetSources.bark !== 'procedural-pbr'
  const branchMat = new THREE.MeshStandardMaterial({
    name: `ez-branches-${tag}`,
    color: bMatOld.color ? bMatOld.color.clone() : new THREE.Color('#8c7965'),
    map: usesScannedBark ? assets.bark.map : bMatOld.map || assets.bark.map,
    normalMap: usesScannedBark ? assets.bark.normalMap || null : bMatOld.normalMap || null,
    bumpMap: !usesScannedBark && bMatOld.normalMap ? undefined : assets.bark.bumpMap,
    bumpScale: 0.14,
    roughnessMap: usesScannedBark ? assets.bark.roughnessMap : bMatOld.roughnessMap || assets.bark.roughnessMap,
    aoMap: usesScannedBark ? assets.bark.aoMap || null : bMatOld.aoMap || null,
    roughness: 0.9,
    metalness: 0.03,
  })
  applyCSMToMaterial(csm, branchMat, `ez-bark-${tag}`)
  bMatOld.dispose()
  tree.branchesMesh.material = branchMat
  tree.branchesMesh.castShadow = true
  tree.branchesMesh.receiveShadow = true

  const leafMat = tree.leavesMesh.material
  leafMat.alphaTest = 0.45
  leafMat.side = THREE.DoubleSide
  // Chain backlit Subsurface Scattering onto EZ-Tree's native leaf shader before CSM wrapping
  const ezLeafCompile = leafMat.onBeforeCompile
  leafMat.onBeforeCompile = (shader, renderer) => {
    if (ezLeafCompile) ezLeafCompile.call(leafMat, shader, renderer)
    shader.uniforms.u_sunDir = sunDirUniform
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vEzLeafWorldPos;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vEzLeafWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
      )
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 u_sunDir;
        varying vec3 vEzLeafWorldPos;`
      )
      .replace(
        '#include <dithering_fragment>',
        `vec3 lView = normalize(cameraPosition - vEzLeafWorldPos);
        float sssGlow = pow(clamp(dot(lView, -normalize(u_sunDir)), 0.0, 1.0), 3.0);
        gl_FragColor.rgb += vec3(0.42, 0.56, 0.14) * sssGlow * 0.55;
        #include <dithering_fragment>`
      )
  }
  applyCSMToMaterial(csm, leafMat, `ez-leaf-${tag}`)
  tree.leavesMesh.castShadow = true
  tree.leavesMesh.receiveShadow = true
}

function createEZTreeInstance(presetName, overrides, assets, csm, sunDirUniform, isHigh, tag) {
  const tree = new Tree()
  tree.loadPreset(presetName)
  if (overrides.seed !== undefined) tree.options.seed = overrides.seed
  if (overrides.leafTint !== undefined) tree.options.leaves.tint = overrides.leafTint
  if (overrides.barkTint !== undefined) tree.options.bark.tint = overrides.barkTint
  if (!isHigh) {
    tree.options.leaves.count = Math.max(4, Math.floor(tree.options.leaves.count * 0.55))
    tree.options.branch.sections[0] = Math.max(5, Math.floor(tree.options.branch.sections[0] * 0.75))
  }
  tree.generate()
  upgradeEZTreeMaterials(tree, assets, csm, sunDirUniform, tag)
  return tree
}

export function buildEZNatureForest(scene, assets, csm, sunDirUniform, isHigh, disposables) {
  // Ground contact AO disc shared underneath hero & corridor trunks
  const aoCanvas = document.createElement('canvas')
  aoCanvas.width = 64
  aoCanvas.height = 64
  const aoCtx = aoCanvas.getContext('2d')
  const aoGrad = aoCtx.createRadialGradient(32, 32, 4, 32, 32, 31)
  aoGrad.addColorStop(0, 'rgba(5, 12, 7, 0.84)')
  aoGrad.addColorStop(0.55, 'rgba(5, 12, 7, 0.38)')
  aoGrad.addColorStop(1, 'rgba(5, 12, 7, 0)')
  aoCtx.fillStyle = aoGrad
  aoCtx.fillRect(0, 0, 64, 64)
  const aoTex = new THREE.CanvasTexture(aoCanvas)
  const aoMat = new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false, opacity: 0.82 })
  const aoPlaneGeo = new THREE.PlaneGeometry(4.2, 4.2)
  aoPlaneGeo.rotateX(-Math.PI / 2)
  disposables.push(aoTex, aoMat, aoPlaneGeo)

  // 4 Hero EZ-Tree Specimens (Oak / Ash / Aspen) framing left and right flanks of the meadow
  const heroSpecs = [
    { preset: 'Oak Large', x: -10.6, z: 0.6, scale: 0.165, rotY: 0.45, seed: 35729, leafTint: 0x45742c, tag: 'hero-oak-l' },
    { preset: 'Ash Medium', x: -14.8, z: -6.4, scale: 0.155, rotY: 1.85, seed: 41811, leafTint: 0x5c8432, tag: 'hero-ash-l' },
    { preset: 'Aspen Medium', x: 10.8, z: 0.2, scale: 0.168, rotY: -0.65, seed: 52917, leafTint: 0x628c30, tag: 'hero-aspen-r' },
    { preset: 'Oak Medium', x: 14.9, z: -6.8, scale: 0.160, rotY: 2.35, seed: 64103, leafTint: 0x3b6826, tag: 'hero-oak-r' },
  ]

  const heroTrees = heroSpecs.map((spec) => {
    const tree = createEZTreeInstance(
      spec.preset,
      { seed: spec.seed, leafTint: spec.leafTint },
      assets,
      csm,
      sunDirUniform,
      isHigh,
      spec.tag
    )
    const gy = meadowGroundHeight(spec.x, spec.z - 4) - 0.14
    tree.position.set(spec.x, gy, spec.z)
    tree.scale.setScalar(spec.scale)
    tree.rotation.y = spec.rotY

    const aoDisc = new THREE.Mesh(aoPlaneGeo, aoMat)
    aoDisc.position.set(spec.x, gy + 0.16, spec.z)
    aoDisc.scale.setScalar(1.0)
    scene.add(aoDisc, tree)

    disposables.push(
      tree.branchesMesh.geometry,
      tree.branchesMesh.material,
      tree.leavesMesh.geometry,
      tree.leavesMesh.material
    )
    return tree
  })

  // Foreground EZ-Tree Bushes along meadow margins
  const bushes = [
    { preset: 'Bush 1', x: -7.4, z: 4.5, scale: 0.115, seed: 701, tag: 'bush-l' },
    { preset: 'Bush 2', x: 7.7, z: 4.3, scale: 0.118, seed: 809, tag: 'bush-r' },
  ].map((bSpec) => {
    const bush = createEZTreeInstance(
      bSpec.preset,
      { seed: bSpec.seed, leafTint: 0x679438 },
      assets,
      csm,
      sunDirUniform,
      isHigh,
      bSpec.tag
    )
    const gy = meadowGroundHeight(bSpec.x, bSpec.z - 4) - 0.08
    bush.position.set(bSpec.x, gy, bSpec.z)
    bush.scale.setScalar(bSpec.scale)
    scene.add(bush)
    disposables.push(
      bush.branchesMesh.geometry,
      bush.branchesMesh.material,
      bush.leavesMesh.geometry,
      bush.leavesMesh.material
    )
    return bush
  })

  // Biome 2 LOD Corridor Trees: Build 2 archetype EZ-Trees ('Pine Medium' + 'Oak Small')
  // and reuse their shared geometries/materials across 14 corridor placements!
  const corridorArchetypes = [
    createEZTreeInstance('Pine Medium', { seed: 13977, leafTint: 0x2a5738 }, assets, csm, sunDirUniform, false, 'corr-pine'),
    createEZTreeInstance('Oak Small', { seed: 22419, leafTint: 0x35643a }, assets, csm, sunDirUniform, false, 'corr-oak'),
  ]
  corridorArchetypes.forEach((arch) => {
    disposables.push(
      arch.branchesMesh.geometry,
      arch.branchesMesh.material,
      arch.leavesMesh.geometry,
      arch.leavesMesh.material
    )
  })

  const corridorPlacements = [
    [-5.8, -5.2, 0.145, 0], [5.9, -6.0, 0.15, 1],
    [-6.6, -10.4, 0.16, 1], [6.4, -11.2, 0.165, 0],
    [-4.8, -14.8, 0.15, 0], [5.2, -15.6, 0.155, 1],
    [-7.8, -19.2, 0.175, 1], [7.6, -20.0, 0.17, 0],
    [-11.2, -12.6, 0.18, 0], [11.5, -13.2, 0.18, 1],
    [-9.8, -23.0, 0.19, 1], [9.6, -23.8, 0.185, 0],
  ]
  const activeCorridorCount = isHigh ? 6 : 4
  const corridorTrees = corridorPlacements.slice(0, activeCorridorCount).map(([cx, cz, cs, archIdx], idx) => {
    const arch = corridorArchetypes[archIdx]
    const group = new THREE.Group()
    const bMesh = new THREE.Mesh(arch.branchesMesh.geometry, arch.branchesMesh.material)
    const lMesh = new THREE.Mesh(arch.leavesMesh.geometry, arch.leavesMesh.material)
    bMesh.castShadow = true
    bMesh.receiveShadow = true
    // Skip shadow casting on corridor leaves to keep CSM shadow passes fast (hero trees still cast foliage shadows)
    lMesh.castShadow = false
    lMesh.receiveShadow = true
    group.add(bMesh, lMesh)

    const gy = meadowGroundHeight(cx, cz - 4) - 0.18
    group.position.set(cx, gy, cz)
    group.scale.setScalar(cs)
    group.rotation.y = idx * 1.15
    scene.add(group)
    return { group, arch }
  })

  // Grounded high-res sculpted mossy boulders in Biome 2 corridor (zero low-poly facets)
  const boulderGeo = new THREE.IcosahedronGeometry(0.95, 3)
  const bPos = boulderGeo.attributes.position
  const bCol = new Float32Array(bPos.count * 3)
  const rockDark = new THREE.Color('#252B28')
  const rockMoss = new THREE.Color('#284D24')
  const rockTmp = new THREE.Color()
  for (let i = 0; i < bPos.count; i += 1) {
    const x = bPos.getX(i)
    const y = bPos.getY(i)
    const z = bPos.getZ(i)
    const n1 = ridgedErosionHeight(x * 1.4, z * 1.4 + y * 0.9, 0.85, 4)
    const n2 = simplex2D(x * 3.1 + y, z * 3.1) * 0.14
    const disp = 0.72 + n1 * 0.48 + n2
    bPos.setXYZ(i, x * disp, y * 0.66 * (0.85 + n1 * 0.28), z * disp)

    const mossMask = Math.max(0, Math.min(1, y * 1.4 + 0.15))
    rockTmp.copy(rockDark).lerp(rockMoss, mossMask * 0.75)
    bCol[i * 3] = rockTmp.r
    bCol[i * 3 + 1] = rockTmp.g
    bCol[i * 3 + 2] = rockTmp.b
  }
  boulderGeo.setAttribute('color', new THREE.BufferAttribute(bCol, 3))
  boulderGeo.computeVertexNormals()
  const boulderMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: assets.ground.map,
    normalMap: assets.ground.normalMap || undefined,
    bumpMap: assets.ground.bumpMap || undefined,
    bumpScale: 0.34,
    roughnessMap: assets.ground.roughnessMap,
    roughness: 0.88,
    metalness: 0.04,
  })
  attachTriplanarShader(boulderMat, assets.meadowSoil, assets.ground.map, 0.35)
  applyCSMToMaterial(csm, boulderMat, 'boulder')
  disposables.push(boulderGeo, boulderMat)

  const boulders = [
    [-4.6, -3.5, 1.1],
    [4.8, -4.8, 1.05],
    [-5.5, -10.8, 1.15],
    [5.4, -11.4, 1.15],
  ].map(([rx, rz, rs], idx) => {
    const rock = new THREE.Mesh(boulderGeo, boulderMat)
    rock.position.set(rx, meadowGroundHeight(rx, rz - 4) + 0.15, rz)
    rock.scale.setScalar(rs)
    rock.rotation.set(0.15 * idx, 0.8 * idx, 0.1)
    rock.castShadow = false
    rock.receiveShadow = true
    scene.add(rock)
    return rock
  })

  return {
    heroTrees,
    bushes,
    corridorArchetypes,
    corridorTrees,
    boulders,
    updateWind: (elapsedTime) => {
      heroTrees.forEach((t) => t.update(elapsedTime))
      bushes.forEach((b) => b.update(elapsedTime))
      corridorArchetypes.forEach((a) => a.update(elapsedTime))
    },
  }
}

// ============================================================================
// 5. CHUNKED LOD INSTANCED GRASS (28,800 HIGH / 8,400 LITE) + 2-OCTAVE WIND + SSS
// ============================================================================
const GRASS_VERT = `
  attribute vec3 aOffset;
  attribute vec2 aScale;
  attribute float aPhase;
  attribute float aTint;
  attribute float aIsFlower;

  uniform float u_time;
  uniform vec2 u_mouse;
  uniform float u_scroll;
  uniform float u_velocity;

  varying vec2 vUv;
  varying float vGust;
  varying float vTint;
  varying float vIsFlower;
  varying vec3 vWorldPos;

  void main() {
    vUv = uv;
    vTint = aTint;
    vIsFlower = aIsFlower;

    // Two-octave coherent world-space wind: broad swelling front + faster directional ripple
    float wBroad = sin(aOffset.x * 0.095 - u_time * 0.62 + aOffset.z * 0.045 + 0.8);
    float wGust  = sin(aOffset.x * 0.22 - u_time * 1.38 + aOffset.z * 0.085);
    float gust = pow(max(0.0, wBroad * 0.45 + wGust * 0.55), 1.35);
    vGust = gust;

    float steady = 0.34;
    float velBoost = min(0.95, abs(u_velocity) * 0.72);
    float flutter = sin(u_time * 4.6 + aPhase + aOffset.x * 0.58) * (0.09 + gust * 0.16 + velBoost * 0.13);
    float windBend = steady + gust * 0.98 + flutter + velBoost;

    float mouseWorldX = (u_mouse.x - 0.5) * 20.0;
    float mouseProx = exp(-abs(aOffset.x - mouseWorldX) * 0.35);

    float c = cos(aPhase);
    float s = sin(aPhase);
    vec3 localPos = position;
    localPos.x *= aScale.x;
    localPos.y *= aScale.y;

    float rx = localPos.x * c - localPos.z * s;
    float rz = localPos.x * s + localPos.z * c;

    float bendFactor = uv.y * uv.y;
    float swayX = bendFactor * windBend * (0.85 + aScale.y * 0.25) + bendFactor * mouseProx * 0.34;
    float swayZ = bendFactor * (0.14 * sin(u_time * 1.9 + aPhase) + gust * 0.18);
    float dipY = -bendFactor * min(0.28, windBend * 0.18);

    vec3 worldPos = aOffset + vec3(rx + swayX, localPos.y + dipY, rz + swayZ);
    float sink = smoothstep(0.28, 0.44, u_scroll) * 2.2;
    worldPos.y -= sink;

    vWorldPos = worldPos;
    gl_Position = projectionMatrix * viewMatrix * vec4(worldPos, 1.0);
  }
`

const GRASS_FRAG = `
  uniform float u_time;
  uniform float u_opacity;
  uniform vec3 u_sunDir;
  varying vec2 vUv;
  varying float vGust;
  varying float vTint;
  varying float vIsFlower;
  varying vec3 vWorldPos;

  void main() {
    if (u_opacity <= 0.01) discard;

    // Linear-space lush emerald & olive-gold grass shading + traveling cloud shadows
    float rootAO = smoothstep(0.0, 0.45, vUv.y);
    vec3 rootCol = vec3(0.008, 0.030, 0.009);
    vec3 midCol  = mix(vec3(0.026, 0.105, 0.020), vec3(0.052, 0.138, 0.024), vTint);
    vec3 tipCol  = mix(vec3(0.115, 0.220, 0.035), vec3(0.280, 0.250, 0.052), vTint);
    vec3 gustSun = vec3(0.560, 0.430, 0.095);

    vec3 col = mix(rootCol, midCol, rootAO);
    col = mix(col, tipCol, smoothstep(0.45, 1.0, vUv.y));
    col = mix(col, gustSun, vGust * smoothstep(0.35, 1.0, vUv.y) * 0.56);

    if (vIsFlower > 0.5 && vUv.y > 0.72) {
      vec3 flowerHue = mix(vec3(0.92, 0.78, 0.42), vec3(0.95, 0.58, 0.14), vTint);
      col = mix(col, flowerHue, smoothstep(0.72, 0.96, vUv.y));
    }

    // Dappled traveling cloud-shadow waves across the sunlit meadow
    float cloudWave = sin(vWorldPos.x * 0.14 - u_time * 0.16 + vWorldPos.z * 0.09);
    float cloudShadow = 0.64 + 0.36 * smoothstep(-0.6, 0.7, cloudWave);
    col *= cloudShadow;

    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float sss = pow(clamp(dot(viewDir, -normalize(u_sunDir)), 0.0, 1.0), 3.0);
    col += vec3(0.18, 0.28, 0.04) * sss * smoothstep(0.2, 1.0, vUv.y) * cloudShadow * 0.72;

    float depthFade = smoothstep(-28.0, -9.0, vWorldPos.z);
    col = mix(vec3(0.36, 0.34, 0.18), col, 0.42 + 0.58 * depthFade);

    gl_FragColor = vec4(col, u_opacity);
  }
`

function buildBladeGeo(segments, baseWidth, height) {
  const pos = []
  const uvs = []
  const idx = []
  for (let i = 0; i <= segments; i += 1) {
    const v = i / segments
    const hw = baseWidth * 0.5 * (1 - Math.pow(v, 1.25))
    pos.push(-hw, v * height, -Math.pow(v, 2) * 0.11)
    pos.push(hw, v * height, -Math.pow(v, 2) * 0.11)
    uvs.push(0, v, 1, v)
    if (i < segments) {
      const r = i * 2
      idx.push(r, r + 1, r + 2, r + 1, r + 3, r + 2)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

export function createLODInstancedMeadow(scene, sunDirUniform, windUniforms, disposables) {
  const grassUniforms = {
    u_time: windUniforms.u_time,
    u_velocity: windUniforms.u_velocity,
    u_scroll: { value: 0 },
    u_mouse: { value: new THREE.Vector2(0.5, 0.5) },
    u_opacity: { value: 1.0 },
    u_sunDir: sunDirUniform,
  }

  const grassMat = new THREE.ShaderMaterial({
    vertexShader: GRASS_VERT,
    fragmentShader: GRASS_FRAG,
    uniforms: grassUniforms,
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: true,
  })
  disposables.push(grassMat)

  const tiles = []
  // 4 near slender LOD tiles (3,100 each = 12,400) + 4 far LOD tiles (1,400 each = 5,600) => 18,000 slender blades High / 6,400 Lite
  const tileConfigs = [
    { x0: -22, x1: -11, z0: -4, z1: 8, maxCount: 3100, liteCount: 1000, segments: 4 },
    { x0: -11, x1: 0, z0: -4, z1: 8, maxCount: 3100, liteCount: 1000, segments: 4 },
    { x0: 0, x1: 11, z0: -4, z1: 8, maxCount: 3100, liteCount: 1000, segments: 4 },
    { x0: 11, x1: 22, z0: -4, z1: 8, maxCount: 3100, liteCount: 1000, segments: 4 },
    { x0: -24, x1: -12, z0: -20, z1: -4, maxCount: 1400, liteCount: 600, segments: 2 },
    { x0: -12, x1: 0, z0: -20, z1: -4, maxCount: 1400, liteCount: 600, segments: 2 },
    { x0: 0, x1: 12, z0: -20, z1: -4, maxCount: 1400, liteCount: 600, segments: 2 },
    { x0: 12, x1: 24, z0: -20, z1: -4, maxCount: 1400, liteCount: 600, segments: 2 },
  ]

  const nearBase = buildBladeGeo(4, 0.058, 0.96)
  const farBase = buildBladeGeo(2, 0.072, 1.0)
  disposables.push(nearBase, farBase)
  const identity = new THREE.Matrix4()

  tileConfigs.forEach((tc) => {
    const geo = (tc.segments === 4 ? nearBase : farBase).clone()
    const n = tc.maxCount
    const offsets = new Float32Array(n * 3)
    const scales = new Float32Array(n * 2)
    const phases = new Float32Array(n)
    const tints = new Float32Array(n)
    const flowers = new Float32Array(n)

    for (let i = 0; i < n; i += 1) {
      const gx = tc.x0 + Math.random() * (tc.x1 - tc.x0)
      const gz = tc.z0 + Math.random() * (tc.z1 - tc.z0)
      const worldZ = gz - 4
      const gy = meadowGroundHeight(gx, worldZ) - 0.05

      offsets[i * 3] = gx
      offsets[i * 3 + 1] = gy
      offsets[i * 3 + 2] = worldZ
      const isFlw = i % 30 === 0 ? 1.0 : 0.0
      flowers[i] = isFlw
      scales[i * 2] = isFlw > 0.5 ? 1.32 : 0.72 + Math.random() * 0.75
      scales[i * 2 + 1] = isFlw > 0.5 ? 1.05 + Math.random() * 0.35 : 0.65 + Math.random() * 0.95
      phases[i] = Math.random() * Math.PI * 2
      tints[i] = Math.random()
    }

    geo.setAttribute('aOffset', new THREE.InstancedBufferAttribute(offsets, 3))
    geo.setAttribute('aScale', new THREE.InstancedBufferAttribute(scales, 2))
    geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phases, 1))
    geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(tints, 1))
    geo.setAttribute('aIsFlower', new THREE.InstancedBufferAttribute(flowers, 1))
    geo.boundingSphere = new THREE.Sphere(
      new THREE.Vector3((tc.x0 + tc.x1) * 0.5, 0, (tc.z0 + tc.z1) * 0.5 - 4),
      15
    )

    const mesh = new THREE.InstancedMesh(geo, grassMat, n)
    mesh.frustumCulled = true
    mesh.receiveShadow = true
    for (let i = 0; i < n; i += 1) mesh.setMatrixAt(i, identity)
    scene.add(mesh)
    disposables.push(geo)
    tiles.push({ mesh, maxCount: tc.maxCount, liteCount: tc.liteCount })
  })

  return { tiles, grassUniforms }
}

// ============================================================================
// 6. BIOME 3: RADIAL OCEAN GRID + GERSTNER + GGX GLITTER + JERLOV + DOWNWIND FOAM
// ============================================================================
const RADIAL_WATER_VERT = `
  uniform float u_time;
  uniform float u_wind;
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying float vCrest;
  varying float vFold;
  varying float vRadialDist;

  vec3 gerstnerWave(vec4 wave, vec3 p, inout vec3 tangent, inout vec3 binormal, inout float jacAccum) {
    float steepness = wave.z;
    float wavelength = wave.w;
    float k = 6.2831853 / wavelength;
    float c = sqrt(9.8 / k) * (0.85 + 0.35 * u_wind);
    vec2 d = normalize(wave.xy);
    float f = k * (dot(d, p.xz) - c * u_time);
    float a = steepness / k;

    tangent += vec3(-d.x * d.x * (steepness * sin(f)), d.x * (steepness * cos(f)), -d.x * d.y * (steepness * sin(f)));
    binormal += vec3(-d.x * d.y * (steepness * sin(f)), d.y * (steepness * cos(f)), -d.y * d.y * (steepness * sin(f)));
    jacAccum += steepness * sin(f);
    return vec3(d.x * (a * cos(f)), a * sin(f), d.y * (a * cos(f)));
  }

  void main() {
    vec3 gridPos = position;
    vec3 tangent = vec3(1.0, 0.0, 0.0);
    vec3 binormal = vec3(0.0, 0.0, 1.0);
    vec3 offset = vec3(0.0);
    float jacAccum = 0.0;

    float distAtten = smoothstep(76.0, 18.0, length(gridPos.xz));
    offset += gerstnerWave(vec4(1.0, 0.32, 0.24 * distAtten, 6.8), gridPos, tangent, binormal, jacAccum);
    offset += gerstnerWave(vec4(0.68, -0.58, 0.17 * distAtten, 4.1), gridPos, tangent, binormal, jacAccum);
    offset += gerstnerWave(vec4(-0.42, 0.88, 0.14 * distAtten, 2.4), gridPos, tangent, binormal, jacAccum);
    offset += gerstnerWave(vec4(0.88, 0.82, 0.10 * distAtten, 1.45), gridPos, tangent, binormal, jacAccum);
    offset += gerstnerWave(vec4(-0.75, -0.45, 0.07 * distAtten, 0.85), gridPos, tangent, binormal, jacAccum);

    vec3 displaced = gridPos + offset;
    vNormal = normalize(cross(binormal, tangent));
    vCrest = clamp((displaced.y + 0.45) * 0.92, 0.0, 1.0);
    vFold = clamp(jacAccum * 0.85, 0.0, 1.0);

    vec4 wp = modelMatrix * vec4(displaced, 1.0);
    vWorldPos = wp.xyz;
    vRadialDist = length(wp.xz - vec2(0.0, 8.0));
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`

const RADIAL_WATER_FRAG = `
  uniform float u_opacity;
  uniform float u_time;
  uniform vec3 u_cameraPos;
  uniform sampler2D u_normalA;
  uniform sampler2D u_normalB;

  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying float vCrest;
  varying float vFold;
  varying float vRadialDist;

  float foamHash(vec2 p) {
    return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453);
  }

  float foamNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(foamHash(i), foamHash(i + vec2(1.0, 0.0)), f.x),
      mix(foamHash(i + vec2(0.0, 1.0)), foamHash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  float ggxNormalDist(float NdotH, float alpha) {
    float a2 = alpha * alpha;
    float d = NdotH * NdotH * (a2 - 1.0) + 1.0;
    return a2 / max(0.0001, 3.14159265 * d * d);
  }

  float smithG(float NdotV, float NdotL, float alpha) {
    float k = (alpha + 1.0) * (alpha + 1.0) / 8.0;
    float gV = NdotV / (NdotV * (1.0 - k) + k);
    float gL = NdotL / (NdotL * (1.0 - k) + k);
    return gV * gL;
  }

  vec3 sampleCoastalSky(vec3 dir) {
    float elev = clamp(dir.y, 0.0, 1.0);
    vec3 sky = mix(vec3(0.018, 0.056, 0.080), vec3(0.004, 0.013, 0.030), smoothstep(0.0, 0.65, elev));
    vec3 sun = normalize(vec3(0.42, 0.22, -0.88));
    float mu = max(dot(dir, sun), 0.0);
    sky += vec3(0.95, 0.48, 0.14) * (pow(mu, 7.0) * 0.42 + pow(mu, 64.0) * 1.15);
    sky += vec3(0.035, 0.175, 0.165) * exp(-abs(elev) * 8.0) * 0.28;
    return sky;
  }

  void main() {
    if (u_opacity <= 0.01) discard;

    // Distance-attenuated rotated multi-octave FBM normal maps (zero grid periodicity)
    float mipBlend = smoothstep(55.0, 8.0, vRadialDist);
    vec2 pA = mat2(0.87, -0.49, 0.49, 0.87) * vWorldPos.xz;
    vec2 pB = mat2(0.62, 0.78, -0.78, 0.62) * vWorldPos.xz;
    vec2 uvA = pA * 0.11 + vec2(u_time * 0.036, -u_time * 0.022);
    vec2 uvB = pB * 0.19 + vec2(-u_time * 0.028, u_time * 0.041);
    vec3 nA = texture2D(u_normalA, uvA).xyz * 2.0 - 1.0;
    vec3 nB = texture2D(u_normalB, uvB).xyz * 2.0 - 1.0;
    vec3 N = normalize(vNormal + vec3((nA.x + nB.x) * 0.28 * mipBlend, 0.0, (nA.y + nB.y) * 0.28 * mipBlend));

    vec3 V = normalize(u_cameraPos - vWorldPos);
    vec3 L = normalize(vec3(0.42, 0.24, -0.88));
    vec3 H = normalize(L + V);
    vec3 R = reflect(-V, N);

    float NdotV = max(dot(N, V), 0.001);
    float NdotL = max(dot(N, L), 0.0);
    float NdotH = max(dot(N, H), 0.0);

    // Schlick Fresnel (F0 = 0.02 for seawater) + deep jewel coastal sky reflection
    float F0 = 0.02;
    float fresnel = F0 + (1.0 - F0) * pow(1.0 - NdotV, 4.6);
    vec3 skyReflect = sampleCoastalSky(R);

    // Cook-Torrance GGX Sun Glitter BRDF (rich shimmer on swells without foreground blowout)
    float roughness = mix(0.085, 0.24, vFold * 0.65);
    float D = ggxNormalDist(NdotH, roughness);
    float G = smithG(NdotV, NdotL, roughness);
    float nearGlareSoft = smoothstep(5.5, 18.5, vRadialDist);
    vec3 glitter = min(
      vec3(0.72, 0.45, 0.16),
      vec3(0.98, 0.65, 0.24) * ((D * G * fresnel) / max(0.04, 4.0 * NdotV * NdotL)) * (0.55 + 0.72 * nearGlareSoft)
    );

    // Deep linear-space Jerlov coastal optical water (rich abyss indigo -> translucent emerald swells)
    float opticalDepth = clamp(vRadialDist * 0.055 + (1.0 - vCrest) * 0.76, 0.0, 2.5);
    vec3 absorption = exp(-vec3(1.28, 0.48, 0.38) * opticalDepth);
    vec3 shallowJade = vec3(0.005, 0.044, 0.048);
    vec3 abyssSlate  = vec3(0.001, 0.006, 0.014);
    vec3 waterBody = mix(abyssSlate, shallowJade, clamp(absorption.g * 0.70 + vCrest * 0.38, 0.0, 1.0));
    waterBody += vec3(0.010, 0.095, 0.078) * pow(vCrest, 2.2) * max(0.0, dot(V, -L) + 0.35) * 0.72;

    vec3 col = mix(waterBody, skyReflect, clamp(fresnel * 0.80, 0.0, 0.84)) + glitter;

    // Crisp lacy crest whitecaps + rhythmic sea-foam surf along cliff bases
    vec2 downwindUv = vec2(vWorldPos.x * 2.1 - u_time * 0.62, vWorldPos.z * 3.1);
    float streakNoise = foamNoise(downwindUv);
    float crestFoam = smoothstep(0.56, 0.90, vFold * 0.75 + vCrest * 0.34) * smoothstep(0.36, 0.78, streakNoise);

    float cliffDist = min(abs(vWorldPos.x + 20.5), abs(vWorldPos.x - 21.5));
    float shoreZone = max(smoothstep(7.4, 2.8, cliffDist) * smoothstep(2.0, -10.0, vWorldPos.z), smoothstep(6.0, 10.2, vWorldPos.z));
    float shoreFoam = shoreZone * (0.42 + 0.58 * sin(u_time * 2.2 - cliffDist * 1.4)) * smoothstep(0.38, 0.78, streakNoise);

    float totalFoam = clamp(crestFoam * 0.85 + shoreFoam * 0.78, 0.0, 0.88) * smoothstep(68.0, 18.0, vRadialDist);
    col = mix(col, vec3(0.72, 0.84, 0.82), totalFoam);

    // Horizon aerial perspective haze
    float horizonHaze = smoothstep(28.0, 76.0, vRadialDist);
    col = mix(col, vec3(0.014, 0.042, 0.058), horizonHaze * 0.72);

    // Physically grounded foreground optical clarity: looking downward near the boat/shore reveals
    // submerged 3D schooling fish & sea turtle through shimmering emerald Fresnel waves & foam
    float nearClarity = smoothstep(23.0, 6.5, vRadialDist) * smoothstep(0.18, 0.62, NdotV);
    float nearSurfaceAlpha = clamp(fresnel * 1.08 + 0.22 + totalFoam * 0.85 + length(glitter) * 0.22, 0.24, 0.90);
    float surfAlpha = mix(1.0, nearSurfaceAlpha, nearClarity) * u_opacity;

    gl_FragColor = vec4(col, surfAlpha);
  }
`

const ABYSS_SEABED_VERT = `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`

const ABYSS_SEABED_FRAG = `
  uniform float u_opacity;
  uniform float u_time;
  varying vec3 vWorldPos;

  float causticPattern(vec2 p, float t) {
    float c1 = sin(p.x * 1.35 + t * 1.4 + sin(p.y * 1.1 - t * 0.9));
    float c2 = sin(p.y * 1.55 - t * 1.1 + cos(p.x * 1.25 + t * 1.2));
    float net = abs(c1 + c2);
    return pow(clamp(1.0 - net * 0.48, 0.0, 1.0), 3.6);
  }

  void main() {
    if (u_opacity <= 0.01) discard;
    float dist = length(vWorldPos.xz - vec2(0.0, 2.0));
    vec3 shallowFloor = vec3(0.012, 0.088, 0.095);
    vec3 deepAbyss = vec3(0.002, 0.012, 0.024);
    float depthMix = smoothstep(3.0, 22.0, dist);
    vec3 col = mix(shallowFloor, deepAbyss, depthMix);

    float cA = causticPattern(vWorldPos.xz * 0.85, u_time);
    float cB = causticPattern(vWorldPos.xz * 1.45 + vec2(3.7, -2.1), u_time * 1.25);
    float caustics = (cA * 0.65 + cB * 0.45) * smoothstep(20.0, 3.0, dist);
    col += vec3(0.14, 0.36, 0.30) * caustics * 0.42;

    gl_FragColor = vec4(col, u_opacity);
  }
`

function buildRadialOceanGeometry(rings, segments, maxRadius = 76) {
  const positions = []
  const uvs = []
  const indices = []

  for (let r = 0; r <= rings; r += 1) {
    const u = r / rings
    // Quadratic/power distribution gives dense vertex mesh near camera, sparse toward horizon
    const rad = 0.6 + maxRadius * Math.pow(u, 2.1)
    for (let s = 0; s <= segments; s += 1) {
      const v = s / segments
      // Fan forward arc (-165 deg to -15 deg in XZ, plus wrap behind camera shore)
      const angle = (v - 0.5) * Math.PI * 1.45 - Math.PI * 0.5
      const x = Math.cos(angle) * rad
      const z = Math.sin(angle) * rad + 9.5
      positions.push(x, 0, z)
      uvs.push(v, u)
    }
  }

  const stride = segments + 1
  for (let r = 0; r < rings; r += 1) {
    for (let s = 0; s < segments; s += 1) {
      const a = r * stride + s
      const b = a + 1
      const c = (r + 1) * stride + s
      const d = c + 1
      // Counter-clockwise +Y upward-facing winding in right-handed XZ space
      indices.push(a, b, c, b, d, c)
    }
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

export function createCoastalRadialOcean(scene, assets, isHigh, disposables) {
  const oceanGeo = buildRadialOceanGeometry(isHigh ? 58 : 42, isHigh ? 82 : 56, 76)
  const oceanUniforms = {
    u_time: { value: 0 },
    u_wind: { value: 0.7 },
    u_opacity: { value: 0.0 },
    u_cameraPos: { value: new THREE.Vector3(0, 3.3, 10.6) },
    u_normalA: { value: assets.waterNormalA },
    u_normalB: { value: assets.waterNormalB },
  }
  const oceanMat = new THREE.ShaderMaterial({
    vertexShader: RADIAL_WATER_VERT,
    fragmentShader: RADIAL_WATER_FRAG,
    uniforms: oceanUniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  })
  const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat)
  oceanMesh.position.set(0, -1.55, 0)
  oceanMesh.renderOrder = 8
  oceanMesh.visible = false

  // Deep coastal optical seabed with animated underwater sun caustics below swimming 3D fish
  const abyssGeo = new THREE.PlaneGeometry(90, 90, 1, 1)
  abyssGeo.rotateX(-Math.PI / 2)
  const abyssMat = new THREE.ShaderMaterial({
    vertexShader: ABYSS_SEABED_VERT,
    fragmentShader: ABYSS_SEABED_FRAG,
    uniforms: {
      u_opacity: oceanUniforms.u_opacity,
      u_time: oceanUniforms.u_time,
    },
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
  })
  const abyssMesh = new THREE.Mesh(abyssGeo, abyssMat)
  abyssMesh.position.set(0, -2.55, -14)
  abyssMesh.renderOrder = 1
  oceanMesh.add(abyssMesh)

  scene.add(oceanMesh)
  disposables.push(oceanGeo, oceanMat, abyssGeo, abyssMat)

  return { oceanMesh, oceanUniforms }
}
