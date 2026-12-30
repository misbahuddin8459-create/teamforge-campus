import * as THREE from 'three'
import { meadowGroundHeight } from './threeBiomes'
import { createMarine3DEcosystem } from './marine3DBuilder'

// ============================================================================
// HIGH-DEFINITION ANIMATED WILDLIFE SYSTEM (LAND + OCEAN MARINE ECOSYSTEM)
// Species-authentic biomechanical locomotion (bounding rabbit hops, darting
// squirrel bursts, prowling-and-pouncing red fox, measured stag gait + grazing,
// pronking fawn, bamboo-munching panda) paired with enlarged, high-clarity
// ocean marine life (leaping dolphin pod with splash foam rings, burst-and-glide
// dorado fish schools, and flipper-stroking sea turtle).
// ============================================================================

const WILDLIFE_URLS = {
  deer: '/assets/wildlife/deer.png',
  fawn: '/assets/wildlife/fawn.png',
  rabbit: '/assets/wildlife/rabbit.png',
  squirrel: '/assets/wildlife/squirrel.png',
  panda: '/assets/wildlife/panda.png',
  fox: '/assets/wildlife/fox.png',
  dolphin: '/assets/wildlife/dolphin.png',
  fish: '/assets/wildlife/fish.png',
  fishGold: '/assets/wildlife/fish_gold.png',
  turtle: '/assets/wildlife/turtle.png',
}

// Exact cropped aspect ratios (width / height) of every bundled sprite
const ASPECT_RATIOS = {
  deer: 661 / 768,
  fawn: 686 / 728,
  rabbit: 768 / 723,
  squirrel: 620 / 768,
  panda: 618 / 768,
  fox: 768 / 393,
  dolphin: 820 / 467,
  fish: 768 / 328,
  fishGold: 768 / 328,
  turtle: 768 / 450,
}

// Native horizontal head direction in each source PNG:
// +1 = snout faces RIGHT in PNG; -1 = snout faces LEFT in PNG.
const HEAD_SIDE = {
  deer: 1,
  fawn: 1,
  squirrel: 1,
  rabbit: -1,
  fox: -1,
  panda: -1,
  dolphin: -1,
  fish: -1,
  fishGold: -1,
  turtle: -1,
}

function orientScale(speciesKey, travelDir) {
  return (HEAD_SIDE[speciesKey] || 1) * travelDir
}

const WILDLIFE_VERT = `
  uniform float u_time;
  uniform float u_phase;
  uniform float u_headSide;
  uniform float u_swayScale;
  uniform float u_breatheAmp;
  uniform float u_tailSide;
  uniform float u_walkCycle;
  uniform float u_walkAmp;
  uniform float u_headDip;
  uniform float u_bodySquash;
  uniform float u_earTwitch;
  uniform float u_tailWhip;
  uniform float u_swimAmp;
  uniform float u_swimFreq;

  varying vec2 vUv;
  varying float vFogDepth;

  void main() {
    vUv = uv;
    vec3 pos = position;

    float heightMask = smoothstep(0.06, 0.94, uv.y);
    float chestBand = smoothstep(0.18, 0.58, uv.y) * smoothstep(0.92, 0.58, uv.y);
    float headBand = smoothstep(0.56, 0.98, uv.y);
    float earBand = smoothstep(0.76, 0.99, uv.y);
    float headHoriz = u_headSide > 0.0
      ? smoothstep(0.28, 0.86, uv.x)
      : smoothstep(0.72, 0.14, uv.x);

    // 1. Ribcage breathing expansion + species-specific squash & stretch (anchored at feet y=0)
    float breathe = sin(u_time * 2.4 + u_phase) * u_breatheAmp * chestBand;
    pos.x *= 1.0 + breathe + u_bodySquash * 0.13 * chestBand;
    pos.y *= 1.0 - u_bodySquash * 0.24 * heightMask;
    pos.y += breathe * 0.16 * heightMask + abs(sin(u_walkCycle)) * 0.045 * u_walkAmp * heightMask;

    // 2. Dynamic alternating leg stride gait (front vs rear legs swing in opposite phase)
    if (u_walkAmp > 0.005) {
      float legBand = smoothstep(0.46, 0.02, uv.y);
      float frontVsRear = (uv.x - 0.48) * 2.0;
      float stride = sin(u_walkCycle + frontVsRear * 2.15) * u_walkAmp * legBand;
      pos.x += stride * 0.25;
      pos.y += max(0.0, cos(u_walkCycle + frontVsRear * 2.15)) * u_walkAmp * legBand * 0.095;
    }

    // 3. Head dip to graze / forage / chew + high-frequency ear twitch on alert poses
    if (u_headDip > 0.005) {
      pos.y -= u_headDip * 0.36 * headBand * headHoriz;
      pos.x += u_headDip * 0.14 * u_headSide * headBand * headHoriz;
    }
    if (u_earTwitch > 0.005) {
      float flick = pow(max(0.0, sin(u_time * 16.0 + u_phase)), 3.0) * u_earTwitch;
      pos.x += flick * 0.045 * u_headSide * earBand * headHoriz;
      pos.y += flick * 0.032 * earBand * headHoriz;
    }
    pos.x += sin(u_time * 1.65 + u_phase * 1.7) * 0.026 * u_swayScale * headBand;
    pos.y += cos(u_time * 2.1 + u_phase) * 0.015 * u_swayScale * headBand;

    // 4. Tail breeze + sharp impulsive curl/whip (squirrel & fox)
    if (abs(u_tailSide) > 0.1) {
      float tailZone = u_tailSide > 0.0
        ? smoothstep(0.54, 0.98, uv.x)
        : smoothstep(0.46, 0.02, uv.x);
      pos.y += sin(u_time * 5.2 + u_phase + uv.x * 4.5) * (0.036 + u_tailWhip * 0.085) * tailZone * heightMask;
      pos.x += cos(u_time * 4.4 + u_phase) * (0.018 + u_tailWhip * 0.045) * tailZone * heightMask;
    }

    // 5. Marine S-curve swimming body propulsion anchored from nose (0) to tail fluke (1)
    if (u_swimAmp > 0.002) {
      float tailProgress = u_headSide > 0.0 ? (1.0 - uv.x) : uv.x;
      float bodyFlex = 0.14 + 0.86 * smoothstep(0.15, 1.0, tailProgress);
      float swimWave = sin(u_time * u_swimFreq - tailProgress * 5.4 + u_phase) * u_swimAmp * bodyFlex;
      pos.z += swimWave * 0.36;
      pos.y += swimWave * 0.16;
    }

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    vFogDepth = -mvPosition.z;
    gl_Position = projectionMatrix * mvPosition;
  }
`

const WILDLIFE_FRAG = `
  uniform sampler2D u_map;
  uniform float u_opacity;
  uniform vec3 u_tint;
  uniform vec3 u_rimTint;
  uniform float u_rimStrength;
  uniform vec3 u_fogColor;
  uniform float u_fogDensity;

  varying vec2 vUv;
  varying float vFogDepth;

  void main() {
    if (u_opacity <= 0.015) discard;
    vec4 tex = texture2D(u_map, vUv);
    if (tex.a <= 0.06) discard;

    vec3 col = pow(max(tex.rgb, vec3(0.001)), vec3(1.10)) * u_tint;
    float edgeHighlight = smoothstep(0.25, 0.95, vUv.y) * smoothstep(0.96, 0.45, tex.a);
    col += u_rimTint * edgeHighlight * u_rimStrength;

    float effectiveFog = u_fogDensity * 0.28;
    float fogFactor = 1.0 - exp(-effectiveFog * effectiveFog * vFogDepth * vFogDepth);
    col = mix(col, u_fogColor, clamp(fogFactor, 0.0, 0.52));

    gl_FragColor = vec4(col, tex.a * u_opacity);
  }
`

function loadWildlifeTexture(loader, url, maxAniso, disposables) {
  const tex = loader.load(url, (loaded) => {
    loaded.needsUpdate = true
  })
  tex.colorSpace = THREE.SRGBColorSpace
  tex.generateMipmaps = true
  tex.minFilter = THREE.LinearMipmapLinearFilter
  tex.magFilter = THREE.LinearFilter
  tex.anisotropy = maxAniso
  disposables.push(tex)
  return tex
}

function createAnimalCard(
  tex,
  speciesKey,
  {
    height = 1.6,
    facing = 1,
    phase = 0,
    swayScale = 1.0,
    breatheAmp = 0.016,
    tailSide = 0,
    swimAmp = 0,
    swimFreq = 6.8,
    centerY = false,
    renderOrder = 12,
  } = {},
  disposables
) {
  const aspect = ASPECT_RATIOS[speciesKey] || 1.0
  const width = height * aspect
  const geo = new THREE.PlaneGeometry(width, height, 10, 10)
  if (!centerY) {
    geo.translate(0, height * 0.5 - 0.02, 0)
  }

  const headSide = HEAD_SIDE[speciesKey] || 1
  const resolvedTailSide = tailSide !== 0 ? tailSide : -headSide

  const mat = new THREE.ShaderMaterial({
    vertexShader: WILDLIFE_VERT,
    fragmentShader: WILDLIFE_FRAG,
    uniforms: {
      u_map: { value: tex },
      u_opacity: { value: 1.0 },
      u_tint: { value: new THREE.Color('#F2E9D8') },
      u_rimTint: { value: new THREE.Color('#FFE094') },
      u_rimStrength: { value: 0.14 },
      u_fogColor: { value: new THREE.Color('#B4A476') },
      u_fogDensity: { value: 0.0085 },
      u_time: { value: 0 },
      u_phase: { value: phase },
      u_headSide: { value: headSide },
      u_swayScale: { value: swayScale },
      u_breatheAmp: { value: breatheAmp },
      u_tailSide: { value: resolvedTailSide },
      u_walkCycle: { value: 0 },
      u_walkAmp: { value: 0 },
      u_headDip: { value: 0 },
      u_bodySquash: { value: 0 },
      u_earTwitch: { value: 0 },
      u_tailWhip: { value: 0 },
      u_swimAmp: { value: swimAmp },
      u_swimFreq: { value: swimFreq },
    },
    transparent: true,
    depthTest: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  })

  const mesh = new THREE.Mesh(geo, mat)
  mesh.scale.x = headSide
  mesh.renderOrder = renderOrder
  mesh.frustumCulled = false
  disposables.push(geo, mat)

  const root = new THREE.Group()
  root.add(mesh)
  const initYaw = facing < 0 ? Math.PI - 0.14 : 0.14
  root.rotation.y = initYaw
  return { root, mesh, mat, speciesKey, baseWidth: width, baseHeight: height, yaw: initYaw }
}

function updateCardHeading(card, dir, alertGlance, dt) {
  const baseYaw = dir >= 0 ? 0.16 : Math.PI - 0.16
  const targetYaw = baseYaw + (dir >= 0 ? alertGlance : -alertGlance)
  const step = Math.min(1.0, Math.max(0.05, dt * 7.5))
  card.yaw += (targetYaw - card.yaw) * step
  card.root.rotation.y = card.yaw
}

// ============================================================================
// SPECIES-AUTHENTIC BIOMECHANICAL LOCOMOTION CONTROLLERS
// ============================================================================

// 1. Stag: Measured majestic stride + alert antler pause + deep meadow grazing
function evalDeerRegal(t, minX, maxX, cycleSec = 26.0, phaseOffset = 0) {
  const cyc = ((t + phaseOffset) / cycleSec) % 1.0
  let normX = 0
  let dir = 1
  let isWalking = 0
  let grazeMix = 0
  let earTwitch = 0

  if (cyc < 0.36) {
    const p = cyc / 0.36
    normX = p * p * (3 - 2 * p)
    dir = 1
    isWalking = 1
  } else if (cyc < 0.41) {
    normX = 1.0
    dir = 1
    earTwitch = 0.85
  } else if (cyc < 0.52) {
    normX = 1.0
    dir = 1
    grazeMix = Math.sin(((cyc - 0.41) / 0.11) * Math.PI) * 0.92
  } else if (cyc < 0.88) {
    const p = (cyc - 0.52) / 0.36
    normX = 1.0 - p * p * (3 - 2 * p)
    dir = -1
    isWalking = 1
  } else if (cyc < 0.92) {
    normX = 0.0
    dir = -1
    earTwitch = 0.85
  } else {
    normX = 0.0
    dir = -1
    grazeMix = Math.sin(((cyc - 0.92) / 0.08) * Math.PI) * 0.85
  }

  return { x: minX + (maxX - minX) * normX, dir, isWalking, grazeMix, earTwitch }
}

// 2. Fawn: Nimble trot punctuated by joyful 4-leg pronk spring arcs & ear flicks
function evalFawnSkip(t, minX, maxX, cycleSec = 21.0, phaseOffset = 0) {
  const base = evalDeerRegal(t, minX, maxX, cycleSec, phaseOffset)
  const cyc = ((t + phaseOffset) / cycleSec) % 1.0
  let pronkLift = 0
  let pronkPitch = 0
  if (base.isWalking > 0.5) {
    const legA = Math.abs(cyc - 0.18)
    const legB = Math.abs(cyc - 0.70)
    if (legA < 0.045) {
      const p = (cyc - (0.18 - 0.045)) / 0.09
      pronkLift = Math.sin(p * Math.PI) * 0.30
      pronkPitch = Math.cos(p * Math.PI) * 0.14
    } else if (legB < 0.045) {
      const p = (cyc - (0.70 - 0.045)) / 0.09
      pronkLift = Math.sin(p * Math.PI) * 0.28
      pronkPitch = Math.cos(p * Math.PI) * 0.14
    }
  }
  return { ...base, pronkLift, pronkPitch }
}

// 3. Rabbit: True discrete hops — coil crouch -> ballistic airborne bound -> land squash -> alert freeze + ear twitch!
function evalRabbitHop(t, minX, maxX, cycleSec = 14.0, phaseOffset = 0) {
  const cyc = ((t + phaseOffset) / cycleSec) % 1.0
  const numHops = 3

  const stepBounceRun = (localU, forward) => {
    const seg = localU * numHops
    const idx = Math.min(numHops - 1, Math.floor(seg))
    const u = seg - idx
    let segFrac = 0
    let liftY = 0
    let squash = 0
    let pitch = 0

    if (u < 0.18) {
      // Coil haunches down before launch
      const c = u / 0.18
      squash = Math.sin(c * Math.PI * 0.5) * 0.78
      segFrac = 0
      pitch = -0.10
    } else if (u < 0.78) {
      // High ballistic bound!
      const h = (u - 0.18) / 0.60
      segFrac = h * h * (3 - 2 * h)
      liftY = Math.sin(h * Math.PI) * 0.44
      squash = -Math.sin(h * Math.PI) * 0.36
      pitch = Math.cos(h * Math.PI) * 0.24
    } else {
      // Cushion compression upon touchdown
      const l = (u - 0.78) / 0.22
      segFrac = 1.0
      squash = Math.sin(l * Math.PI) * 0.58
      pitch = -Math.sin(l * Math.PI) * 0.08
    }

    const totalFrac = (idx + segFrac) / numHops
    return {
      normX: forward ? totalFrac : 1.0 - totalFrac,
      liftY,
      squash,
      pitch,
    }
  }

  let normX = 0
  let dir = 1
  let liftY = 0
  let squash = 0
  let pitch = 0
  let earTwitch = 0
  let noseNibble = 0

  if (cyc < 0.38) {
    const res = stepBounceRun(cyc / 0.38, true)
    normX = res.normX
    liftY = res.liftY
    squash = res.squash
    pitch = res.pitch
    dir = 1
  } else if (cyc < 0.50) {
    // Upright sentinel alert freeze: nose twitches & tall ears flick!
    normX = 1.0
    dir = 1
    earTwitch = 1.0
    noseNibble = (0.5 + 0.5 * Math.sin(t * 11.0)) * 0.22
  } else if (cyc < 0.88) {
    const res = stepBounceRun((cyc - 0.50) / 0.38, false)
    normX = res.normX
    liftY = res.liftY
    squash = res.squash
    pitch = res.pitch
    dir = -1
  } else {
    normX = 0.0
    dir = -1
    earTwitch = 0.7
    noseNibble = (0.5 + 0.5 * Math.sin(t * 9.5)) * 0.32
  }

  return {
    x: minX + (maxX - minX) * normX,
    dir,
    liftY,
    squash,
    pitch,
    earTwitch,
    noseNibble,
  }
}

// 4. Squirrel: Staccato burst darts + upright acorn nibble + sharp tail whip flicks!
function evalSquirrelDart(t, minX, maxX, cycleSec = 11.5, phaseOffset = 0) {
  const cyc = ((t + phaseOffset) / cycleSec) % 1.0
  // Waypoints: forward dart stops, pause to nibble, zip back in fast micro-bursts
  let normX = 0
  let dir = 1
  let dartHop = 0
  let nibble = 0
  let tailWhip = 0
  let squash = 0

  if (cyc < 0.14) {
    const p = cyc / 0.14
    normX = p * p * (3 - 2 * p) * 0.52
    dartHop = Math.sin(p * Math.PI * 2) * 0.13
    dir = 1
    tailWhip = 0.8
  } else if (cyc < 0.28) {
    normX = 0.52
    dir = 1
    nibble = (0.5 + 0.5 * Math.sin(t * 15.0)) * 0.38
    tailWhip = Math.pow(Math.max(0, Math.sin(t * 8.5)), 2) * 1.1
  } else if (cyc < 0.40) {
    const p = (cyc - 0.28) / 0.12
    normX = 0.52 + p * p * (3 - 2 * p) * 0.48
    dartHop = Math.sin(p * Math.PI * 2) * 0.14
    dir = 1
    squash = -Math.sin(p * Math.PI) * 0.18
  } else if (cyc < 0.56) {
    normX = 1.0
    dir = 1
    nibble = (0.5 + 0.5 * Math.sin(t * 16.5)) * 0.42
    tailWhip = Math.pow(Math.max(0, Math.cos(t * 9.0)), 2) * 1.25
  } else if (cyc < 0.72) {
    const p = (cyc - 0.56) / 0.16
    normX = 1.0 - p * p * (3 - 2 * p) * 0.58
    dartHop = Math.sin(p * Math.PI * 3) * 0.12
    dir = -1
    tailWhip = 0.7
  } else if (cyc < 0.84) {
    normX = 0.42
    dir = -1
    nibble = (0.5 + 0.5 * Math.sin(t * 14.0)) * 0.34
    tailWhip = 0.95
  } else {
    const p = (cyc - 0.84) / 0.16
    normX = 0.42 * (1.0 - p * p * (3 - 2 * p))
    dartHop = Math.sin(p * Math.PI * 2) * 0.11
    dir = -1
  }

  return {
    x: minX + (maxX - minX) * normX,
    dir,
    dartHop: Math.abs(dartHop),
    nibble,
    tailWhip,
    squash,
  }
}

// 5. Red Fox: Sleek trotting prowl -> stealth stalk crouch -> high spring pounce!
function evalFoxProwlPounce(t, minX, maxX, cycleSec = 17.5, phaseOffset = 0) {
  const cyc = ((t + phaseOffset) / cycleSec) % 1.0
  let normX = 0
  let dir = 1
  let walkAmp = 0
  let squash = 0
  let liftY = 0
  let pitch = 0
  let headDip = 0
  let tailWhip = 0

  if (cyc < 0.28) {
    const p = cyc / 0.28
    normX = p * p * (3 - 2 * p) * 0.65
    dir = 1
    walkAmp = 0.95
  } else if (cyc < 0.38) {
    // Low stealth crouch before pounce
    const c = (cyc - 0.28) / 0.10
    normX = 0.65 + c * 0.05
    dir = 1
    squash = 0.58 * Math.sin(c * Math.PI * 0.5)
    headDip = 0.32
    tailWhip = 0.45
  } else if (cyc < 0.47) {
    // Spring pounce arc into meadow grass!
    const p = (cyc - 0.38) / 0.09
    normX = 0.70 + p * 0.30
    dir = 1
    liftY = Math.sin(p * Math.PI) * 0.56
    squash = -Math.sin(p * Math.PI) * 0.32
    pitch = Math.cos(p * Math.PI) * 0.26
    walkAmp = 0.45
  } else if (cyc < 0.56) {
    normX = 1.0
    dir = 1
    squash = 0.25 * Math.max(0, 1 - (cyc - 0.47) / 0.04)
    headDip = Math.sin(((cyc - 0.47) / 0.09) * Math.PI) * 0.55
  } else if (cyc < 0.90) {
    const p = (cyc - 0.56) / 0.34
    normX = 1.0 - p * p * (3 - 2 * p)
    dir = -1
    walkAmp = 0.98
  } else {
    normX = 0.0
    dir = -1
    tailWhip = 0.85
  }

  return {
    x: minX + (maxX - minX) * normX,
    dir,
    walkAmp,
    squash,
    liftY,
    pitch,
    headDip,
    tailWhip,
  }
}

// 6. Living 3D Flapping Butterflies for Meadow & Forest Ecosystems
function createLivingButterflies(scene, isHigh, disposables) {
  const count = isHigh ? 22 : 12
  const wingShape = new THREE.Shape()
  wingShape.moveTo(0, 0)
  wingShape.quadraticCurveTo(0.085, 0.09, 0.11, 0.03)
  wingShape.quadraticCurveTo(0.095, -0.02, 0.055, -0.045)
  wingShape.quadraticCurveTo(0.08, -0.09, 0.03, -0.105)
  wingShape.lineTo(0, -0.02)
  wingShape.closePath()

  const wingGeo = new THREE.ShapeGeometry(wingShape, 6)
  disposables.push(wingGeo)

  const palettes = ['#F2A23C', '#56C4F0', '#F2DF68', '#E56E42']
  const mats = palettes.map((hex) => {
    const m = new THREE.MeshBasicMaterial({
      color: new THREE.Color(hex),
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
    disposables.push(m)
    return m
  })

  const butterflies = []
  for (let i = 0; i < count; i += 1) {
    const group = new THREE.Group()
    const mat = mats[i % mats.length]
    const leftWing = new THREE.Mesh(wingGeo, mat)
    leftWing.scale.x = -1
    const rightWing = new THREE.Mesh(wingGeo, mat)
    group.add(leftWing, rightWing)
    group.scale.setScalar(0.55 + (i % 4) * 0.14)
    group.renderOrder = 24
    group.visible = false
    scene.add(group)

    butterflies.push({
      group,
      leftWing,
      rightWing,
      mat,
      baseX: -4.8 + ((i * 1.73) % 9.6),
      baseZ: i % 2 === 0 ? 1.0 + (i % 5) * 0.58 : -8.5 + (i % 4) * 0.85,
      inForest: i % 2 !== 0,
      phase: i * 1.9,
      flapSpeed: 18.0 + (i % 5) * 2.4,
      wanderSpeed: 0.52 + (i % 4) * 0.14,
    })
  }

  const update = (t, meadowVis, forestVis, mouseX = 0.5) => {
    const mWorldX = (mouseX - 0.5) * 8.0
    butterflies.forEach((b) => {
      const vis = b.inForest ? forestVis : meadowVis
      b.group.visible = vis > 0.05
      if (vis <= 0.05) return

      const u = t * b.wanderSpeed + b.phase
      const x = b.baseX + Math.sin(u * 1.3) * 1.45 + Math.cos(u * 0.7) * 0.65 + (mWorldX - b.baseX) * 0.06
      const z = b.baseZ + Math.cos(u * 1.1) * 0.95
      const groundY = meadowGroundHeight(x, z - 4)
      const flutterY = groundY + 0.55 + Math.sin(u * 2.2) * 0.34 + Math.cos(t * 4.5 + b.phase) * 0.09

      const dx = Math.cos(u * 1.3) * 1.3 * 1.45
      const dz = -Math.sin(u * 1.1) * 1.1 * 0.95
      b.group.position.set(x, flutterY, z)
      b.group.rotation.y = Math.atan2(dx, dz)
      b.group.rotation.x = 0.48 + Math.sin(t * 3.0 + b.phase) * 0.18

      const flap = Math.sin(t * b.flapSpeed + b.phase) * 1.12
      b.leftWing.rotation.y = -flap
      b.rightWing.rotation.y = flap
      b.mat.opacity = Math.min(0.92, vis * 0.95)
    })
  }

  return { update }
}

// ============================================================================
// HIGH-DEFINITION BIRD PAINTER (Sky Overlay)
// ============================================================================
export function drawDetailedBird(ctx, b, t, isDaylight, alpha) {
  if (alpha <= 0.02) return
  const flap = Math.sin(t * b.flapFreq + b.phase)
  const wingLift = flap * (b.span * 0.82)
  const bodyTilt = Math.atan2(b.vy, Math.max(0.4, b.vx)) * 0.45

  ctx.save()
  ctx.translate(b.x, b.y)
  ctx.rotate(bodyTilt)
  ctx.globalAlpha = alpha

  const s = b.span
  const dorsal = isDaylight ? '#1D2922' : '#D5E4DC'
  const belly = isDaylight ? '#5C4631' : '#8BA49A'
  const wingTip = isDaylight ? '#0F1612' : '#F4EFE6'

  ctx.fillStyle = dorsal
  ctx.beginPath()
  ctx.moveTo(-s * 0.35, 0)
  ctx.lineTo(-s * 0.92, -s * 0.22)
  ctx.lineTo(-s * 0.82, s * 0.16)
  ctx.closePath()
  ctx.fill()

  ctx.fillStyle = wingTip
  ctx.beginPath()
  ctx.moveTo(-s * 0.15, -s * 0.05)
  ctx.quadraticCurveTo(s * 0.1, -wingLift * 0.85 - s * 0.22, -s * 0.35, -wingLift * 1.05)
  ctx.quadraticCurveTo(-s * 0.2, -wingLift * 0.45, -s * 0.32, 0)
  ctx.closePath()
  ctx.fill()

  const bg = ctx.createLinearGradient(0, -s * 0.22, 0, s * 0.22)
  bg.addColorStop(0, dorsal)
  bg.addColorStop(1, belly)
  ctx.fillStyle = bg
  ctx.beginPath()
  ctx.ellipse(0, 0, s * 0.45, s * 0.16, 0, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = '#E5A93C'
  ctx.beginPath()
  ctx.moveTo(s * 0.42, -s * 0.05)
  ctx.lineTo(s * 0.62, 0)
  ctx.lineTo(s * 0.42, s * 0.06)
  ctx.closePath()
  ctx.fill()

  ctx.fillStyle = dorsal
  ctx.beginPath()
  ctx.moveTo(s * 0.12, s * 0.02)
  ctx.quadraticCurveTo(s * 0.04, wingLift * 0.92 - s * 0.18, -s * 0.42, wingLift * 1.15)
  ctx.quadraticCurveTo(-s * 0.22, wingLift * 0.5, -s * 0.24, s * 0.04)
  ctx.closePath()
  ctx.fill()

  ctx.restore()
}

// ============================================================================
// FULL WORLD WILDLIFE PLACEMENT (SPECIES-SPECIFIC MOTION + ENLARGED MARINE LIFE)
// ============================================================================
export function createBiomeWildlife(scene, renderer, disposables, isHigh = true) {
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 4)
  const loader = new THREE.TextureLoader()

  const textures = {
    deer: loadWildlifeTexture(loader, WILDLIFE_URLS.deer, maxAniso, disposables),
    fawn: loadWildlifeTexture(loader, WILDLIFE_URLS.fawn, maxAniso, disposables),
    rabbit: loadWildlifeTexture(loader, WILDLIFE_URLS.rabbit, maxAniso, disposables),
    squirrel: loadWildlifeTexture(loader, WILDLIFE_URLS.squirrel, maxAniso, disposables),
    panda: loadWildlifeTexture(loader, WILDLIFE_URLS.panda, maxAniso, disposables),
    fox: loadWildlifeTexture(loader, WILDLIFE_URLS.fox, maxAniso, disposables),
  }

  // Soft Ground AO Shadow Disc
  const aoC = document.createElement('canvas')
  aoC.width = 64
  aoC.height = 64
  const aoCtx = aoC.getContext('2d')
  const aoGrad = aoCtx.createRadialGradient(32, 32, 2, 32, 32, 30)
  aoGrad.addColorStop(0, 'rgba(5, 11, 7, 0.72)')
  aoGrad.addColorStop(0.6, 'rgba(5, 11, 7, 0.28)')
  aoGrad.addColorStop(1, 'rgba(5, 11, 7, 0)')
  aoCtx.fillStyle = aoGrad
  aoCtx.fillRect(0, 0, 64, 64)
  const aoTex = new THREE.CanvasTexture(aoC)
  const aoGeo = new THREE.PlaneGeometry(1.4, 0.6)
  aoGeo.rotateX(-Math.PI / 2)
  disposables.push(aoTex, aoGeo)

  const attachGroundShadow = (card, sx = 1.0, sz = 1.0, yOffset = 0.03) => {
    const m = new THREE.MeshBasicMaterial({
      map: aoTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    })
    const shadow = new THREE.Mesh(aoGeo, m)
    shadow.position.set(0, yOffset, 0)
    shadow.scale.set(sx, 1, sz)
    shadow.renderOrder = 3
    card.root.add(shadow)
    card.shadowMat = m
    disposables.push(m)
  }

  // --- BIOME 1: MOVING MEADOW WILDLIFE ---
  const meadowStag = createAnimalCard(
    textures.deer,
    'deer',
    { height: 2.38, facing: -1, phase: 0.2, swayScale: 1.15, breatheAmp: 0.016, renderOrder: 11 },
    disposables
  )
  attachGroundShadow(meadowStag, 1.35, 1.0)
  scene.add(meadowStag.root)

  const meadowFawn = createAnimalCard(
    textures.fawn,
    'fawn',
    { height: 1.56, facing: -1, phase: 1.4, swayScale: 1.2, breatheAmp: 0.018, renderOrder: 12 },
    disposables
  )
  attachGroundShadow(meadowFawn, 0.9, 0.8)
  scene.add(meadowFawn.root)

  const meadowRabbit = createAnimalCard(
    textures.rabbit,
    'rabbit',
    { height: 1.04, facing: -1, phase: 0.8, swayScale: 1.0, breatheAmp: 0.025, renderOrder: 20 },
    disposables
  )
  attachGroundShadow(meadowRabbit, 0.65, 0.6, 0.02)
  scene.add(meadowRabbit.root)

  const meadowSquirrel = createAnimalCard(
    textures.squirrel,
    'squirrel',
    { height: 1.16, facing: 1, phase: 2.1, swayScale: 1.35, breatheAmp: 0.022, tailSide: -1, renderOrder: 22 },
    disposables
  )
  attachGroundShadow(meadowSquirrel, 0.72, 0.55, -0.05)
  scene.add(meadowSquirrel.root)

  const meadowFox = createAnimalCard(
    textures.fox,
    'fox',
    { height: 1.18, facing: 1, phase: 3.1, swayScale: 1.0, breatheAmp: 0.018, tailSide: 1, renderOrder: 19 },
    disposables
  )
  attachGroundShadow(meadowFox, 1.1, 0.65)
  scene.add(meadowFox.root)

  // --- BIOME 2: MOVING MISTY FOREST WILDLIFE ---
  const forestPanda = createAnimalCard(
    textures.panda,
    'panda',
    { height: 2.12, facing: 1, phase: 0.5, swayScale: 1.35, breatheAmp: 0.026, renderOrder: 14 },
    disposables
  )
  forestPanda.root.position.set(-3.65, meadowGroundHeight(-3.65, -9.95 - 4) + 0.06, -9.95)
  attachGroundShadow(forestPanda, 1.28, 1.05)
  scene.add(forestPanda.root)

  const forestStag = createAnimalCard(
    textures.deer,
    'deer',
    { height: 2.48, facing: -1, phase: 1.1, swayScale: 1.15, breatheAmp: 0.016, renderOrder: 11 },
    disposables
  )
  attachGroundShadow(forestStag, 1.38, 1.0)
  scene.add(forestStag.root)

  const forestFawn = createAnimalCard(
    textures.fawn,
    'fawn',
    { height: 1.58, facing: -1, phase: 2.4, swayScale: 1.25, breatheAmp: 0.018, renderOrder: 13 },
    disposables
  )
  attachGroundShadow(forestFawn, 0.92, 0.8)
  scene.add(forestFawn.root)

  const forestFox = createAnimalCard(
    textures.fox,
    'fox',
    { height: 1.12, facing: -1, phase: 0.9, swayScale: 1.0, breatheAmp: 0.018, tailSide: 1, renderOrder: 19 },
    disposables
  )
  attachGroundShadow(forestFox, 1.08, 0.62)
  scene.add(forestFox.root)

  const forestRabbit = createAnimalCard(
    textures.rabbit,
    'rabbit',
    { height: 0.96, facing: -1, phase: 1.8, swayScale: 1.0, breatheAmp: 0.024, renderOrder: 20 },
    disposables
  )
  attachGroundShadow(forestRabbit, 0.64, 0.58, 0.02)
  scene.add(forestRabbit.root)

  const forestSquirrel = createAnimalCard(
    textures.squirrel,
    'squirrel',
    { height: 1.12, facing: -1, phase: 2.9, swayScale: 1.35, breatheAmp: 0.022, tailSide: -1, renderOrder: 22 },
    disposables
  )
  attachGroundShadow(forestSquirrel, 0.70, 0.54, -0.05)
  scene.add(forestSquirrel.root)

  // --- BIOME 3: REAL 3D ANIMATED MARINE ECOSYSTEM (Boids Fish, Sea Turtle & Dolphins) ---
  const marine3D = createMarine3DEcosystem(scene, isHigh, disposables)
  const butterflies = createLivingButterflies(scene, isHigh, disposables)
  const fallbackCamPos = new THREE.Vector3(0.15, 4.0, 11.0)

  const meadowCards = [meadowStag, meadowFawn, meadowRabbit, meadowSquirrel, meadowFox]
  const forestCards = [forestPanda, forestStag, forestFawn, forestFox, forestRabbit, forestSquirrel]

  const tintMeadow = new THREE.Color('#EFE5D2')
  const rimMeadow = new THREE.Color('#E5B85A')
  const tintForest = new THREE.Color('#A8CBB8')
  const rimForest = new THREE.Color('#42A880')

  const update = (t, weights, fogExp, cameraPos = fallbackCamPos, dtRaw = 0.016, interaction = {}) => {
    const dt = Math.min(0.05, Math.max(0.005, dtRaw))
    const mouseWorldX = ((interaction.mouseX ?? 0.5) - 0.5) * 9.0
    const mVis = Math.min(1, weights.meadow * 1.18)
    const fVis = Math.min(1, weights.forest * 1.2)
    const oVis = Math.min(1, weights.ocean * 1.2)
    const fogCol = fogExp?.color
    const fogDen = fogExp?.density ?? 0.012

    // ------------------------------------------------------------------------
    // BIOME 1: REACTIVE SPECIES-SPECIFIC MEADOW LOCOMOTION + SMOOTH 3D YAW TURNS
    // ------------------------------------------------------------------------
    if (mVis > 0.015) {
      // Stag: stately stride, alert head-up scan toward camera, deep meadow grazing
      const stagP = evalDeerRegal(t, -0.5, 4.8, 26.0, 2.0)
      meadowStag.root.position.set(stagP.x, meadowGroundHeight(stagP.x, 0.75 - 4) + 0.03, 0.75)
      updateCardHeading(meadowStag, stagP.dir, stagP.earTwitch * 0.25, dt)
      meadowStag.mat.uniforms.u_walkCycle.value = t * 6.0
      meadowStag.mat.uniforms.u_walkAmp.value = stagP.isWalking * 0.88
      meadowStag.mat.uniforms.u_headDip.value = stagP.grazeMix
      meadowStag.mat.uniforms.u_earTwitch.value = stagP.earTwitch

      // Fawn: brisk step + joyful 4-leg pronk spring hops
      const fawnP = evalFawnSkip(t, -1.6, 3.2, 21.0, 6.5)
      meadowFawn.root.position.set(fawnP.x, meadowGroundHeight(fawnP.x, 0.35 - 4) + 0.04 + fawnP.pronkLift, 0.35)
      updateCardHeading(meadowFawn, fawnP.dir, fawnP.earTwitch * 0.28, dt)
      meadowFawn.mesh.rotation.z = fawnP.pronkPitch
      meadowFawn.mat.uniforms.u_walkCycle.value = t * 7.2
      meadowFawn.mat.uniforms.u_walkAmp.value = fawnP.isWalking * 0.94
      meadowFawn.mat.uniforms.u_headDip.value = fawnP.grazeMix * 0.82
      meadowFawn.mat.uniforms.u_earTwitch.value = fawnP.earTwitch

      // Rabbit: cursor-alert ears & discrete coil-bound-squash hops
      const rabCurX = meadowRabbit.root.position.x || -1.2
      const rabSpook = Math.abs(mouseWorldX - rabCurX) < 1.65
      const rabP = evalRabbitHop(t * (rabSpook ? 1.28 : 1.0), -3.3, 1.8, 14.0, 1.2)
      const rabZ = 3.75
      meadowRabbit.root.position.set(rabP.x, meadowGroundHeight(rabP.x, rabZ - 4) + 0.09 + rabP.liftY, rabZ)
      updateCardHeading(meadowRabbit, rabP.dir, (rabP.earTwitch > 0.4 || rabSpook) ? 0.32 : 0.04, dt)
      meadowRabbit.mesh.rotation.z = rabP.pitch
      meadowRabbit.mat.uniforms.u_bodySquash.value = rabP.squash
      meadowRabbit.mat.uniforms.u_earTwitch.value = Math.max(rabP.earTwitch, rabSpook ? 1.2 : 0.0)
      meadowRabbit.mat.uniforms.u_headDip.value = rabP.noseNibble
      if (meadowRabbit.shadowMat) {
        meadowRabbit.shadowMat.opacity = 0.65 * Math.max(0.28, 1 - rabP.liftY * 1.4) * mVis
      }

      // Squirrel: fast staccato darts + cursor-reactive tail whip & 15 Hz acorn nibbles
      const sqCurX = meadowSquirrel.root.position.x || -4.0
      const sqSpook = Math.abs(mouseWorldX - sqCurX) < 1.75
      const sqP = evalSquirrelDart(t * (sqSpook ? 1.22 : 1.0), -5.2, -2.8, 11.5, 4.0)
      meadowSquirrel.root.position.set(sqP.x, meadowGroundHeight(sqP.x, 2.45 - 4) + 0.15 + sqP.dartHop, 2.45)
      updateCardHeading(meadowSquirrel, sqP.dir, sqP.nibble > 0.1 ? 0.25 : 0.0, dt)
      meadowSquirrel.mat.uniforms.u_headDip.value = sqP.nibble
      meadowSquirrel.mat.uniforms.u_tailWhip.value = Math.max(sqP.tailWhip, sqSpook ? 1.35 : 0.0)
      meadowSquirrel.mat.uniforms.u_bodySquash.value = sqP.squash

      // Red Fox: fluid trotting prowl -> stealth stalk crouch -> high spring pounce arc
      const foxP = evalFoxProwlPounce(t, -1.8, 4.6, 17.5, 9.0)
      const foxZ = 2.45
      meadowFox.root.position.set(foxP.x, meadowGroundHeight(foxP.x, foxZ - 4) + 0.07 + foxP.liftY, foxZ)
      updateCardHeading(meadowFox, foxP.dir, foxP.tailWhip * 0.20, dt)
      meadowFox.mesh.rotation.z = foxP.pitch
      meadowFox.mat.uniforms.u_walkCycle.value = t * 8.2
      meadowFox.mat.uniforms.u_walkAmp.value = foxP.walkAmp
      meadowFox.mat.uniforms.u_bodySquash.value = foxP.squash
      meadowFox.mat.uniforms.u_headDip.value = foxP.headDip
      meadowFox.mat.uniforms.u_tailWhip.value = foxP.tailWhip
    }

    meadowCards.forEach((card) => {
      card.root.visible = mVis > 0.015
      card.mat.uniforms.u_opacity.value = mVis
      card.mat.uniforms.u_time.value = t
      card.mat.uniforms.u_tint.value.copy(tintMeadow)
      card.mat.uniforms.u_rimTint.value.copy(rimMeadow)
      card.mat.uniforms.u_rimStrength.value = 0.14
      if (fogCol) card.mat.uniforms.u_fogColor.value.copy(fogCol)
      card.mat.uniforms.u_fogDensity.value = fogDen
      if (card.shadowMat && card !== meadowRabbit) card.shadowMat.opacity = 0.65 * mVis
    })

    // ------------------------------------------------------------------------
    // BIOME 2: MOVING PANDA + MISTY FOREST WILDLIFE + FLUTTERING BUTTERFLIES
    // ------------------------------------------------------------------------
    if (fVis > 0.015) {
      // Giant Panda: strolls gently between bamboo clumps, sits down to pull & chomp, looks toward viewer
      const pCyc = ((t * 0.055) % 1.0)
      const pWalk = pCyc < 0.35 || (pCyc > 0.55 && pCyc < 0.90)
      const pDir = pCyc < 0.5 ? 1 : -1
      const px = pCyc < 0.35
        ? -4.1 + (pCyc / 0.35) * 1.45
        : pCyc < 0.55
          ? -2.65
          : pCyc < 0.90
            ? -2.65 - ((pCyc - 0.55) / 0.35) * 1.45
            : -4.1
      forestPanda.root.position.set(px, meadowGroundHeight(px, -9.95 - 4) + 0.06, -9.95)
      updateCardHeading(forestPanda, pDir, pWalk ? 0.10 : 0.45 * Math.sin(t * 0.9), dt)
      forestPanda.root.rotation.z = pWalk ? Math.sin(t * 3.8) * 0.05 : Math.sin(t * 1.5) * 0.04
      forestPanda.mat.uniforms.u_walkCycle.value = t * 4.2
      forestPanda.mat.uniforms.u_walkAmp.value = pWalk ? 0.62 : 0.0
      forestPanda.mat.uniforms.u_bodySquash.value = pWalk ? 0.0 : 0.24
      forestPanda.mat.uniforms.u_headDip.value = pWalk ? 0.05 : (0.5 + 0.5 * Math.sin(t * 4.2)) * 0.28
      forestPanda.mat.uniforms.u_earTwitch.value = Math.max(0, Math.sin(t * 1.3)) * 0.75

      const fStagP = evalDeerRegal(t, 1.2, 4.5, 24.0, 3.0)
      forestStag.root.position.set(fStagP.x, meadowGroundHeight(fStagP.x, -10.4 - 4) + 0.06, -10.4)
      updateCardHeading(forestStag, fStagP.dir, fStagP.earTwitch * 0.24, dt)
      forestStag.mat.uniforms.u_walkCycle.value = t * 5.8
      forestStag.mat.uniforms.u_walkAmp.value = fStagP.isWalking * 0.85
      forestStag.mat.uniforms.u_headDip.value = fStagP.grazeMix
      forestStag.mat.uniforms.u_earTwitch.value = fStagP.earTwitch

      const fFawnP = evalFawnSkip(t, 0.4, 3.2, 20.0, 11.0)
      forestFawn.root.position.set(fFawnP.x, meadowGroundHeight(fFawnP.x, -9.15 - 4) + 0.06 + fFawnP.pronkLift, -9.15)
      updateCardHeading(forestFawn, fFawnP.dir, fFawnP.earTwitch * 0.25, dt)
      forestFawn.mesh.rotation.z = fFawnP.pronkPitch
      forestFawn.mat.uniforms.u_walkCycle.value = t * 6.8
      forestFawn.mat.uniforms.u_walkAmp.value = fFawnP.isWalking * 0.9
      forestFawn.mat.uniforms.u_headDip.value = fFawnP.grazeMix * 0.75

      const fFoxP = evalFoxProwlPounce(t, -3.4, 0.4, 17.0, 5.2)
      const ffZ = -7.35
      forestFox.root.position.set(fFoxP.x, meadowGroundHeight(fFoxP.x, ffZ - 4) + 0.05 + fFoxP.liftY, ffZ)
      updateCardHeading(forestFox, fFoxP.dir, fFoxP.tailWhip * 0.18, dt)
      forestFox.mesh.rotation.z = fFoxP.pitch
      forestFox.mat.uniforms.u_walkCycle.value = t * 7.8
      forestFox.mat.uniforms.u_walkAmp.value = fFoxP.walkAmp
      forestFox.mat.uniforms.u_bodySquash.value = fFoxP.squash
      forestFox.mat.uniforms.u_tailWhip.value = fFoxP.tailWhip

      const fRabP = evalRabbitHop(t, -2.2, 1.3, 13.5, 8.0)
      const frZ = -8.65
      forestRabbit.root.position.set(fRabP.x, meadowGroundHeight(fRabP.x, frZ - 4) + 0.06 + fRabP.liftY, frZ)
      updateCardHeading(forestRabbit, fRabP.dir, fRabP.earTwitch * 0.28, dt)
      forestRabbit.mesh.rotation.z = fRabP.pitch
      forestRabbit.mat.uniforms.u_bodySquash.value = fRabP.squash
      forestRabbit.mat.uniforms.u_earTwitch.value = fRabP.earTwitch
      forestRabbit.mat.uniforms.u_headDip.value = fRabP.noseNibble

      const fSqP = evalSquirrelDart(t, 1.6, 3.6, 12.0, 1.5)
      forestSquirrel.root.position.set(fSqP.x, meadowGroundHeight(fSqP.x, -7.85 - 4) + 0.14 + fSqP.dartHop, -7.85)
      updateCardHeading(forestSquirrel, fSqP.dir, fSqP.nibble > 0.1 ? 0.24 : 0.0, dt)
      forestSquirrel.mat.uniforms.u_headDip.value = fSqP.nibble
      forestSquirrel.mat.uniforms.u_tailWhip.value = fSqP.tailWhip
    }

    forestCards.forEach((card) => {
      card.root.visible = fVis > 0.015
      card.mat.uniforms.u_opacity.value = fVis
      card.mat.uniforms.u_time.value = t
      card.mat.uniforms.u_tint.value.copy(tintForest)
      card.mat.uniforms.u_rimTint.value.copy(rimForest)
      card.mat.uniforms.u_rimStrength.value = 0.16
      if (fogCol) card.mat.uniforms.u_fogColor.value.copy(fogCol)
      card.mat.uniforms.u_fogDensity.value = fogDen
      if (card.shadowMat) card.shadowMat.opacity = 0.68 * fVis
    })

    butterflies.update(t, mVis, fVis, interaction.mouseX ?? 0.5)

    // ------------------------------------------------------------------------
    // BIOME 3: REAL 3D BOIDS SHOAL, SUN SHAFTS, TURTLE BREATHS & DOLPHINS
    // ------------------------------------------------------------------------
    marine3D.update(t, oVis, cameraPos, fogExp, dt, interaction)
  }

  return { update }
}

// ============================================================================
// CANVAS 2D FALLBACK WILDLIFE PAINTER (Species Motion + Enlarged Marine Life)
// ============================================================================
let cached2DImages = null
function ensure2DImages() {
  if (cached2DImages) return cached2DImages
  cached2DImages = {}
  Object.entries(WILDLIFE_URLS).forEach(([key, url]) => {
    const img = new Image()
    img.src = url
    cached2DImages[key] = img
  })
  return cached2DImages
}

export function drawCanvas2DWildlife(ctx, w, h, t, meadowWeight, forestWeight, oceanWeight = 0) {
  const landVis = Math.max(meadowWeight, forestWeight)
  const imgs = ensure2DImages()
  const groundY = h * 0.87

  const drawItem = (img, cx, baseY, heightPx, scaleXSign, alpha, rot = 0, squash = 0, shadow = true) => {
    if (!img || !img.complete || img.naturalWidth === 0 || alpha <= 0.02) return
    const widthPx = heightPx * (img.naturalWidth / img.naturalHeight)
    const sx = scaleXSign * (1 + squash * 0.14)
    const sy = 1 - squash * 0.22
    ctx.save()
    ctx.globalAlpha = alpha
    if (shadow) {
      ctx.fillStyle = `rgba(5, 11, 7, ${0.42 * alpha})`
      ctx.beginPath()
      ctx.ellipse(cx, baseY + 2, widthPx * 0.34, 8, 0, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.translate(cx, baseY)
    ctx.rotate(rot)
    ctx.scale(sx, sy)
    ctx.drawImage(img, -widthPx * 0.5, -heightPx + 4, widthPx, heightPx)
    ctx.restore()
  }

  if (landVis > 0.02) {
    if (forestWeight > 0.02) {
      drawItem(imgs.panda, w * 0.16, groundY, 180, 1, landVis * forestWeight, Math.sin(t * 1.45) * 0.05)
    }
    const sqP = evalSquirrelDart(t, w * 0.06, w * 0.17, 11.5, 4.0)
    drawItem(imgs.squirrel, sqP.x, groundY - 4 - sqP.dartHop * 65, 98, orientScale('squirrel', sqP.dir), landVis, 0, sqP.squash)

    const rabP = evalRabbitHop(t, w * 0.24, w * 0.48, 14.0, 1.2)
    drawItem(imgs.rabbit, rabP.x, groundY - rabP.liftY * 90, 90, orientScale('rabbit', rabP.dir), landVis, -rabP.pitch * rabP.dir, rabP.squash)

    const stagP = evalDeerRegal(t, w * 0.60, w * 0.86, 26.0, 2.0)
    drawItem(imgs.deer, stagP.x, groundY, 215, orientScale('deer', stagP.dir), landVis)

    const fawnP = evalFawnSkip(t, w * 0.54, w * 0.78, 21.0, 6.5)
    drawItem(imgs.fawn, fawnP.x, groundY - fawnP.pronkLift * 65, 145, orientScale('fawn', fawnP.dir), landVis, -fawnP.pronkPitch * fawnP.dir)

    const foxP = evalFoxProwlPounce(t, w * 0.66, w * 0.94, 17.5, 9.0)
    drawItem(imgs.fox, foxP.x, groundY + 4 - foxP.liftY * 75, 108, orientScale('fox', foxP.dir), landVis * 0.94, -foxP.pitch, foxP.squash)
  }

  if (oceanWeight > 0.02) {
    const du = ((t + 0.4) % 4.6) / 4.6
    if (du < 0.64) {
      const dp = du / 0.64
      const dx = w * (0.20 + dp * 0.46)
      const dy = h * 0.80 - Math.sin(dp * Math.PI) * (h * 0.24)
      const pitch = -Math.cos(dp * Math.PI) * 0.46
      drawItem(imgs.dolphin, dx, dy, 185, orientScale('dolphin', 1), oceanWeight, pitch, 0, false)
    }
    const tCyc = (t * 0.065) % 1.0
    const tDir = tCyc < 0.5 ? 1 : -1
    const tHalf = tCyc < 0.5 ? tCyc * 2 : (tCyc - 0.5) * 2
    const tx = tDir > 0 ? w * (0.08 + tHalf * 0.84) : w * (0.92 - tHalf * 0.84)
    drawItem(imgs.turtle, tx, h * 0.80 + Math.sin(t * 2.1) * 10, 118, orientScale('turtle', tDir), oceanWeight, -Math.cos(t * 2.1) * 0.08 * tDir, 0, false)
    for (let i = 0; i < 6; i += 1) {
      const dir = i % 2 === 0 ? 1 : -1
      const fu = (t * (0.095 + i * 0.014) + i * 0.23) % 1.0
      const fx = dir > 0 ? w * fu : w * (1 - fu)
      const hop = i % 3 === 0 && fu > 0.35 && fu < 0.62 ? Math.sin(((fu - 0.35) / 0.27) * Math.PI) * 44 : 0
      const fy = h * (0.72 + (i % 3) * 0.05) + Math.sin(t * 2.5 + i) * 8 - hop
      const fishKey = i % 2 === 0 ? 'fish' : 'fishGold'
      drawItem(imgs[fishKey], fx, fy, 64 + (i % 3) * 8, orientScale(fishKey, dir), oceanWeight * 0.94, 0, 0, false)
    }
  }
}
