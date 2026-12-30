import * as THREE from 'three'
import { meadowGroundHeight } from './threeBiomes'
import { WILDLIFE_RIGS } from './rigManifest'

// ============================================================================
// HYPER-DETAILED NATGEO 2.5D MULTI-PART SKELETAL WILDLIFE SYSTEM
// Preserves 100% of the fine fur, whiskers, eyes, spots & antlers from the
// master wildlife paintings while animating independently rigged anatomical
// limb layers (4 separate swinging legs, tilting head/neck, twitching ears,
// kicking rabbit haunches, curling squirrel tail & bamboo-pulling panda arms).
// ============================================================================

const RIG_PART_VERT = `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying float vFogDepth;

  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vec4 mvPos = viewMatrix * wp;
    vFogDepth = -mvPos.z;
    gl_Position = projectionMatrix * mvPos;
  }
`

const RIG_PART_FRAG = `
  uniform sampler2D u_map;
  uniform float u_opacity;
  uniform float u_dark;
  uniform vec3 u_tint;
  uniform vec3 u_rimTint;
  uniform float u_rimStrength;
  uniform vec3 u_fogColor;
  uniform float u_fogDensity;

  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying float vFogDepth;

  void main() {
    if (u_opacity <= 0.015) discard;
    vec4 tex = texture2D(u_map, vUv);
    if (tex.a <= 0.03) discard;

    vec3 col = pow(max(tex.rgb, vec3(0.001)), vec3(1.10)) * u_tint * u_dark;
    float edgeRim = smoothstep(0.95, 0.35, tex.a) * u_rimStrength;
    col += u_rimTint * edgeRim * 0.45;

    float effectiveFog = u_fogDensity * 0.25;
    float fogFactor = 1.0 - exp(-effectiveFog * effectiveFog * vFogDepth * vFogDepth);
    col = mix(col, u_fogColor, clamp(fogFactor, 0.0, 0.48));

    gl_FragColor = vec4(col, tex.a * u_opacity);
  }
`

function loadRigAtlasTexture(loader, url, maxAniso, disposables) {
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

function buildRigActor(speciesKey, tex, height, baseRenderOrder, biomeUniforms, disposables) {
  const spec = WILDLIFE_RIGS[speciesKey]
  const root = new THREE.Group()
  const rigFlip = new THREE.Group()
  rigFlip.scale.x = spec.facing
  root.add(rigFlip)

  const bodyRig = new THREE.Group()
  rigFlip.add(bodyRig)

  const layerOrderMap = {
    legBL: 0,
    legFL: 0,
    hindLeg: 2,
    tail: 1,
    torso: 2,
    head: 3,
    ears: 4,
    foreLeg: 4,
    paws: 4,
    armBamboo: 4,
    legBR: 5,
    legFR: 5,
  }

  const parts = {}

  Object.entries(spec.parts).forEach(([partName, p]) => {
    const pw = p.w * height
    const ph = p.h * height
    const geo = new THREE.PlaneGeometry(pw, ph, 2, 2)

    // Shift geometry cleanly around its exact anatomical pivot inside the tile
    geo.translate((0.5 - p.pivX) * pw, (0.5 - p.pivY) * ph, 0)

    // Remap sub-UV bounds tightly to this part's atlas rectangle
    const uvAttr = geo.attributes.uv
    for (let i = 0; i < uvAttr.count; i += 1) {
      const u = uvAttr.getX(i)
      const v = uvAttr.getY(i)
      uvAttr.setXY(i, p.u0 + u * (p.u1 - p.u0), p.v0 + v * (p.v1 - p.v0))
    }
    uvAttr.needsUpdate = true

    const mat = new THREE.ShaderMaterial({
      vertexShader: RIG_PART_VERT,
      fragmentShader: RIG_PART_FRAG,
      uniforms: {
        u_map: { value: tex },
        u_opacity: biomeUniforms.u_opacity,
        u_dark: { value: p.dark ?? 1.0 },
        u_tint: biomeUniforms.u_tint,
        u_rimTint: biomeUniforms.u_rimTint,
        u_rimStrength: biomeUniforms.u_rimStrength,
        u_fogColor: biomeUniforms.u_fogColor,
        u_fogDensity: biomeUniforms.u_fogDensity,
      },
      transparent: true,
      depthTest: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    })

    const mesh = new THREE.Mesh(geo, mat)
    mesh.renderOrder = baseRenderOrder + (layerOrderMap[partName] ?? 2)
    mesh.frustumCulled = false

    const pivot = new THREE.Group()
    pivot.position.set(p.anchorX * height, p.anchorY * height, p.z * 0.7)
    pivot.add(mesh)
    bodyRig.add(pivot)

    parts[partName] = { pivot, mesh, mat, baseAnchorY: p.anchorY * height }
    disposables.push(geo, mat)
  })

  return {
    root,
    rigFlip,
    bodyRig,
    parts,
    height,
    yaw: 0.14,
  }
}

function steerRigAndPlace(actor, x, z, dir, alertGlance, dt, liftY = 0, pitchZ = 0) {
  const groundY = meadowGroundHeight(x, z - 4)
  actor.root.position.set(x, groundY + liftY, z)
  // Smooth 3D yaw turn around Y axis (faces +X at yaw=0, -X at yaw=PI)
  const baseYaw = dir >= 0 ? 0.12 : Math.PI - 0.12
  const targetYaw = baseYaw + (dir >= 0 ? alertGlance : -alertGlance)
  let delta = targetYaw - actor.yaw
  while (delta > Math.PI) delta -= Math.PI * 2
  while (delta < -Math.PI) delta += Math.PI * 2
  actor.yaw += delta * Math.min(1.0, dt * 6.8)
  actor.root.rotation.y = actor.yaw
  actor.bodyRig.rotation.z = pitchZ
}

// ============================================================================
// SPECIES-AUTHENTIC ARTICULATED LIMB ANIMATORS
// ============================================================================
function updateRigDeerPair(stag, fawn, t, dt, minX, maxX, zStag, zFawn, phase) {
  const cyc = ((t + phase) / 24.0) % 1.0
  const walkRight = cyc < 0.36
  const scanRight = cyc >= 0.36 && cyc < 0.42
  const grazeRight = cyc >= 0.42 && cyc < 0.52
  const walkLeft = cyc >= 0.52 && cyc < 0.88
  const dir = cyc < 0.52 ? 1 : -1

  let normX = 0
  if (walkRight) normX = cyc / 0.36
  else if (cyc < 0.52) normX = 1.0
  else if (walkLeft) normX = 1.0 - (cyc - 0.52) / 0.36
  else normX = 0.0
  normX = normX * normX * (3 - 2 * normX)

  const sx = minX + (maxX - minX) * normX
  const walkAmp = (walkRight || walkLeft) ? 1.0 : 0.0
  const stridePhase = t * 5.8

  // Real alternating 4-leg stride on painted deer leg layers
  if (walkAmp > 0.1) {
    stag.parts.legFL.pivot.rotation.z = Math.sin(stridePhase) * 0.34
    stag.parts.legBR.pivot.rotation.z = Math.sin(stridePhase + 0.35) * 0.32
    stag.parts.legFR.pivot.rotation.z = Math.sin(stridePhase + Math.PI) * 0.34
    stag.parts.legBL.pivot.rotation.z = Math.sin(stridePhase + Math.PI + 0.35) * 0.32
  } else {
    ;['legFL', 'legFR', 'legBL', 'legBR'].forEach((k) => {
      stag.parts[k].pivot.rotation.z *= 0.85
    })
  }

  const bounceY = walkAmp * Math.abs(Math.sin(stridePhase)) * 0.032
  steerRigAndPlace(stag, sx, zStag, dir, scanRight ? Math.sin(t * 2.2) * 0.32 : 0.04, dt, bounceY)

  // Deep head/neck grazing hinge & alert nod
  const graze = grazeRight || cyc >= 0.92
    ? Math.sin(((grazeRight ? (cyc - 0.42) / 0.10 : (cyc - 0.92) / 0.08)) * Math.PI) * 0.52
    : 0
  stag.parts.head.pivot.rotation.z = -graze + walkAmp * Math.sin(stridePhase) * 0.045
  stag.parts.head.pivot.rotation.y = scanRight ? Math.sin(t * 2.5) * 0.25 : 0

  // Spotted Fawn: playful trot + occasional 4-leg pronk spring!
  const fCyc = ((t + phase + 2.8) / 20.0) % 1.0
  const fDir = fCyc < 0.5 ? 1 : -1
  const fWalk = (fCyc < 0.40 || (fCyc >= 0.52 && fCyc < 0.92)) ? 1.0 : 0.0
  const fnX = fCyc < 0.40 ? fCyc / 0.40 : fCyc < 0.52 ? 1 : fCyc < 0.92 ? 1 - (fCyc - 0.52) / 0.40 : 0
  const fx = (minX + 0.3) + (maxX - minX - 1.2) * (fnX * fnX * (3 - 2 * fnX))
  const pronkWin = Math.abs(fCyc - 0.22) < 0.045 || Math.abs(fCyc - 0.72) < 0.045
  const pronkP = pronkWin ? ((fCyc % 0.5) - 0.175) / 0.09 : 0
  const pronkY = pronkWin ? Math.sin(THREE.MathUtils.clamp(pronkP, 0, 1) * Math.PI) * 0.34 : 0
  const fStride = t * 7.2

  if (pronkWin) {
    fawn.parts.legFL.pivot.rotation.z = 0.42
    fawn.parts.legFR.pivot.rotation.z = 0.46
    fawn.parts.legBL.pivot.rotation.z = -0.42
    fawn.parts.legBR.pivot.rotation.z = -0.46
  } else if (fWalk > 0.1) {
    fawn.parts.legFL.pivot.rotation.z = Math.sin(fStride) * 0.38
    fawn.parts.legBR.pivot.rotation.z = Math.sin(fStride + 0.3) * 0.36
    fawn.parts.legFR.pivot.rotation.z = Math.sin(fStride + Math.PI) * 0.38
    fawn.parts.legBL.pivot.rotation.z = Math.sin(fStride + Math.PI + 0.3) * 0.36
  } else {
    ;['legFL', 'legFR', 'legBL', 'legBR'].forEach((k) => {
      fawn.parts[k].pivot.rotation.z *= 0.85
    })
  }
  steerRigAndPlace(fawn, fx, zFawn, fDir, Math.sin(t * 2.0) * 0.08, dt, pronkY + fWalk * Math.abs(Math.sin(fStride)) * 0.025, pronkWin ? 0.14 : 0)
  fawn.parts.head.pivot.rotation.z = fWalk < 0.5 ? -0.42 * Math.max(0, Math.sin(t * 2.8)) : Math.sin(fStride) * 0.05
}

function updateRigFox(fox, t, dt, minX, maxX, zPos, phase) {
  const cyc = ((t + phase) / 16.5) % 1.0
  let normX = 0
  let dir = 1
  let trotAmp = 0
  let liftY = 0
  let pitch = 0
  let crouch = 0

  if (cyc < 0.30) {
    normX = (cyc / 0.30) * 0.62
    dir = 1
    trotAmp = 1.0
  } else if (cyc < 0.40) {
    normX = 0.62 + ((cyc - 0.30) / 0.10) * 0.06
    dir = 1
    crouch = 0.10
    trotAmp = 0.25
  } else if (cyc < 0.48) {
    const p = (cyc - 0.40) / 0.08
    normX = 0.68 + p * 0.32
    dir = 1
    liftY = Math.sin(p * Math.PI) * 0.56
    pitch = Math.cos(p * Math.PI) * 0.34
    fox.parts.legFL.pivot.rotation.z = 0.55
    fox.parts.legFR.pivot.rotation.z = 0.50
    fox.parts.legBL.pivot.rotation.z = -0.58
    fox.parts.legBR.pivot.rotation.z = -0.62
  } else if (cyc < 0.56) {
    normX = 1.0
    dir = 1
    fox.parts.head.pivot.rotation.z = -0.35
  } else if (cyc < 0.90) {
    normX = 1.0 - (cyc - 0.56) / 0.34
    dir = -1
    trotAmp = 1.05
  } else {
    normX = 0.0
    dir = -1
  }

  const stride = t * 9.2
  if (cyc < 0.40 || cyc >= 0.48) {
    if (trotAmp > 0.1) {
      fox.parts.legFL.pivot.rotation.z = Math.sin(stride) * 0.42 * trotAmp
      fox.parts.legBR.pivot.rotation.z = Math.sin(stride + 0.25) * 0.40 * trotAmp
      fox.parts.legFR.pivot.rotation.z = Math.sin(stride + Math.PI) * 0.42 * trotAmp
      fox.parts.legBL.pivot.rotation.z = Math.sin(stride + Math.PI + 0.25) * 0.40 * trotAmp
    } else {
      ;['legFL', 'legFR', 'legBL', 'legBR'].forEach((k) => {
        fox.parts[k].pivot.rotation.z *= 0.85
      })
    }
    if (cyc < 0.48) fox.parts.head.pivot.rotation.z = -crouch * 1.4
  }

  const fx = minX + (maxX - minX) * normX
  const bounce = trotAmp * Math.abs(Math.sin(stride)) * 0.025
  steerRigAndPlace(fox, fx, zPos, dir, cyc >= 0.90 ? Math.sin(t * 2.5) * 0.28 : 0, dt, liftY + bounce - crouch, pitch)
  fox.parts.tail.pivot.rotation.z = Math.sin(t * 6.2) * (crouch > 0 ? 0.28 : 0.14) + (cyc >= 0.40 && cyc < 0.48 ? 0.22 : 0)
  fox.parts.head.pivot.rotation.y = cyc >= 0.90 ? Math.sin(t * 3.0) * 0.25 : 0
}

function updateRigRabbit(rab, t, dt, minX, maxX, zPos, phase, mouseWorldX) {
  const curX = rab.root.position.x || (minX + maxX) * 0.5
  const spooked = Math.abs(mouseWorldX - curX) < 1.65
  const cyc = ((t * (spooked ? 1.25 : 1.0) + phase) / 13.0) % 1.0
  const hops = 3

  let normX = 0
  let dir = 1
  let liftY = 0
  let pitch = 0
  let uprightSit = 0

  const runHops = (localU, forward) => {
    const seg = localU * hops
    const idx = Math.min(hops - 1, Math.floor(seg))
    const u = seg - idx
    let sf = 0
    if (u < 0.18) {
      const c = u / 0.18
      pitch = -0.14 * c
      rab.parts.hindLeg.pivot.rotation.z = 0.22 * c
      rab.parts.foreLeg.pivot.rotation.z = -0.18 * c
    } else if (u < 0.80) {
      const h = (u - 0.18) / 0.62
      sf = h * h * (3 - 2 * h)
      liftY = Math.sin(h * Math.PI) * 0.42
      pitch = Math.cos(h * Math.PI) * 0.30
      const kick = Math.sin(h * Math.PI)
      rab.parts.hindLeg.pivot.rotation.z = -kick * 0.68 // kicks realistic furred hind haunches backward!
      rab.parts.foreLeg.pivot.rotation.z = kick * 0.52 // reaches furred forepaws forward!
    } else {
      const l = (u - 0.80) / 0.20
      sf = 1.0
      pitch = -Math.sin(l * Math.PI) * 0.16
      rab.parts.hindLeg.pivot.rotation.z = 0.16
      rab.parts.foreLeg.pivot.rotation.z = -0.12
    }
    const total = (idx + sf) / hops
    return forward ? total : 1.0 - total
  }

  if (cyc < 0.38) {
    normX = runHops(cyc / 0.38, true)
    dir = 1
  } else if (cyc < 0.50) {
    normX = 1.0
    dir = 1
    uprightSit = 1.0
  } else if (cyc < 0.88) {
    normX = runHops((cyc - 0.50) / 0.38, false)
    dir = -1
  } else {
    normX = 0.0
    dir = -1
    uprightSit = 1.0
  }

  if (uprightSit > 0.5) {
    pitch = 0.18
    rab.parts.hindLeg.pivot.rotation.z *= 0.82
    rab.parts.foreLeg.pivot.rotation.z = -0.16 + Math.sin(t * 9.0) * 0.06
  }

  const rx = minX + (maxX - minX) * normX
  steerRigAndPlace(rab, rx, zPos, dir, uprightSit > 0.5 ? Math.sin(t * 2.8) * 0.35 : 0, dt, liftY, pitch)
  rab.parts.head.pivot.rotation.z = uprightSit > 0.5 ? Math.sin(t * 11.0) * 0.06 : -0.06
  rab.parts.head.pivot.rotation.y = uprightSit > 0.5 ? Math.sin(t * 3.0) * 0.24 : 0
  const twitch = (uprightSit > 0.5 || spooked) ? Math.pow(Math.max(0, Math.sin(t * 15.0)), 4) * 0.26 : 0.04
  rab.parts.ears.pivot.rotation.z = twitch
  rab.parts.tail.pivot.rotation.z = Math.sin(t * 7.5) * 0.15
  if (rab.shadowMat) rab.shadowMat.opacity = 0.62 * Math.max(0.28, 1 - liftY * 1.4)
}

function updateRigSquirrel(sq, t, dt, minX, maxX, zPos, phase) {
  const cyc = ((t + phase) / 10.5) % 1.0
  let normX = 0
  let dir = 1
  let liftY = 0
  let sitPose = 0
  let tailWhip = 0

  if (cyc < 0.18) {
    const p = cyc / 0.18
    normX = p * 0.55
    liftY = Math.abs(Math.sin(p * Math.PI * 2)) * 0.20
    dir = 1
  } else if (cyc < 0.38) {
    normX = 0.55
    dir = 1
    sitPose = 1.0
    tailWhip = Math.sin(t * 11.0) * 0.28
  } else if (cyc < 0.52) {
    const p = (cyc - 0.38) / 0.14
    normX = 0.55 + p * 0.45
    liftY = Math.abs(Math.sin(p * Math.PI * 2)) * 0.22
    dir = 1
  } else if (cyc < 0.72) {
    normX = 1.0 - ((cyc - 0.52) / 0.20) * 0.6
    liftY = Math.abs(Math.sin(((cyc - 0.52) / 0.20) * Math.PI * 3)) * 0.18
    dir = -1
  } else if (cyc < 0.88) {
    normX = 0.40
    dir = -1
    sitPose = 1.0
    tailWhip = Math.cos(t * 10.0) * 0.32
  } else {
    normX = 0.40 * (1 - (cyc - 0.88) / 0.12)
    liftY = Math.abs(Math.sin(((cyc - 0.88) / 0.12) * Math.PI * 2)) * 0.16
    dir = -1
  }

  const sx = minX + (maxX - minX) * normX
  const pitch = liftY > 0.04 ? Math.sin(t * 14.0) * 0.14 : 0
  steerRigAndPlace(sq, sx, zPos, dir, sitPose > 0.5 ? 0.26 : 0, dt, liftY, pitch)
  sq.parts.paws.pivot.rotation.z = sitPose > 0.5 ? Math.sin(t * 16.0) * 0.16 : -0.15
  sq.parts.head.pivot.rotation.z = sitPose > 0.5 ? -0.08 + Math.sin(t * 16.0) * 0.08 : 0.05
  sq.parts.tail.pivot.rotation.z = tailWhip + Math.sin(t * 4.5) * 0.08
}

function updateRigPanda(panda, t, dt) {
  const cyc = (t * 0.055) % 1.0
  const sitFirst = cyc < 0.48
  const walkA = cyc >= 0.48 && cyc < 0.74
  const dir = cyc < 0.74 ? 1 : -1

  let px = -3.75
  if (sitFirst) px = -3.75
  else if (walkA) px = -3.75 + ((cyc - 0.48) / 0.26) * 1.35
  else px = -2.40 - ((cyc - 0.74) / 0.26) * 1.35

  const waddleY = sitFirst ? 0 : Math.abs(Math.sin(t * 4.6)) * 0.04
  const waddlePitch = sitFirst ? Math.sin(t * 1.5) * 0.035 : Math.sin(t * 4.6) * 0.055
  steerRigAndPlace(panda, px, -9.85, dir, sitFirst ? 0.30 : 0.12, dt, waddleY, waddlePitch)

  panda.parts.head.pivot.rotation.z = sitFirst ? -0.06 + Math.sin(t * 4.2) * 0.08 : 0.04
  panda.parts.head.pivot.rotation.y = Math.sin(t * 1.3) * 0.22
  panda.parts.armBamboo.pivot.rotation.z = sitFirst ? Math.sin(t * 4.2) * 0.22 : Math.sin(t * 4.6) * 0.12
}

// ============================================================================
// MAIN EXPORTED SCENE CONTROLLER (High-Res NatGeo Articulated Rigs)
// ============================================================================
export function createSkeletalAnimals3D(scene, disposables, renderer) {
  const maxAniso = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy() || 4) : 4
  const loader = new THREE.TextureLoader()

  const rigTextures = {
    deer: loadRigAtlasTexture(loader, WILDLIFE_RIGS.deer.url, maxAniso, disposables),
    fawn: loadRigAtlasTexture(loader, WILDLIFE_RIGS.fawn.url, maxAniso, disposables),
    fox: loadRigAtlasTexture(loader, WILDLIFE_RIGS.fox.url, maxAniso, disposables),
    rabbit: loadRigAtlasTexture(loader, WILDLIFE_RIGS.rabbit.url, maxAniso, disposables),
    squirrel: loadRigAtlasTexture(loader, WILDLIFE_RIGS.squirrel.url, maxAniso, disposables),
    panda: loadRigAtlasTexture(loader, WILDLIFE_RIGS.panda.url, maxAniso, disposables),
  }

  const makeUniformSet = (tintHex, rimHex, rimStrength) => ({
    u_opacity: { value: 1.0 },
    u_tint: { value: new THREE.Color(tintHex) },
    u_rimTint: { value: new THREE.Color(rimHex) },
    u_rimStrength: { value: rimStrength },
    u_fogColor: { value: new THREE.Color('#B4A476') },
    u_fogDensity: { value: 0.0085 },
  })
  const meadowUniforms = makeUniformSet('#EFE4CE', '#FFE090', 0.28)
  const forestUniforms = makeUniformSet('#A8CBB8', '#42A880', 0.34)

  // Soft Ground AO Disc
  const aoC = document.createElement('canvas')
  aoC.width = 64
  aoC.height = 64
  const aoCtx = aoC.getContext('2d')
  const aoGrad = aoCtx.createRadialGradient(32, 32, 2, 32, 32, 30)
  aoGrad.addColorStop(0, 'rgba(5, 11, 7, 0.72)')
  aoGrad.addColorStop(0.65, 'rgba(5, 11, 7, 0.24)')
  aoGrad.addColorStop(1, 'rgba(5, 11, 7, 0)')
  aoCtx.fillStyle = aoGrad
  aoCtx.fillRect(0, 0, 64, 64)
  const aoTex = new THREE.CanvasTexture(aoC)
  const aoGeo = new THREE.PlaneGeometry(1.3, 0.7)
  aoGeo.rotateX(-Math.PI / 2)
  disposables.push(aoTex, aoGeo)

  const addGroundShadow = (actor, sx, sz) => {
    const sm = new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false, opacity: 0.65 })
    const m = new THREE.Mesh(aoGeo, sm)
    m.position.y = 0.03
    m.scale.set(sx, 1, sz)
    m.renderOrder = 3
    actor.root.add(m)
    actor.shadowMat = sm
    disposables.push(sm)
  }

  // Biome 1 Meadow Rigs (ordered back-to-front cleanly by renderOrder)
  const mStag = buildRigActor('deer', rigTextures.deer, 2.25, 10, meadowUniforms, disposables)
  const mFawn = buildRigActor('fawn', rigTextures.fawn, 1.48, 17, meadowUniforms, disposables)
  const mFox = buildRigActor('fox', rigTextures.fox, 1.12, 24, meadowUniforms, disposables)
  const mRabbit = buildRigActor('rabbit', rigTextures.rabbit, 0.94, 31, meadowUniforms, disposables)
  const mSquirrel = buildRigActor('squirrel', rigTextures.squirrel, 1.04, 38, meadowUniforms, disposables)
  ;[mStag, mFawn, mFox, mRabbit, mSquirrel].forEach((a) => scene.add(a.root))
  addGroundShadow(mStag, 1.25, 0.95)
  addGroundShadow(mFawn, 0.88, 0.75)
  addGroundShadow(mFox, 1.05, 0.65)
  addGroundShadow(mRabbit, 0.58, 0.55)
  addGroundShadow(mSquirrel, 0.52, 0.45)

  // Biome 2 Forest Rigs
  const fPanda = buildRigActor('panda', rigTextures.panda, 2.05, 10, forestUniforms, disposables)
  const fStag = buildRigActor('deer', rigTextures.deer, 2.35, 17, forestUniforms, disposables)
  const fFawn = buildRigActor('fawn', rigTextures.fawn, 1.52, 24, forestUniforms, disposables)
  const fRabbit = buildRigActor('rabbit', rigTextures.rabbit, 0.94, 31, forestUniforms, disposables)
  const fFox = buildRigActor('fox', rigTextures.fox, 1.10, 38, forestUniforms, disposables)
  const fSquirrel = buildRigActor('squirrel', rigTextures.squirrel, 1.02, 45, forestUniforms, disposables)
  ;[fPanda, fStag, fFawn, fRabbit, fFox, fSquirrel].forEach((a) => scene.add(a.root))
  addGroundShadow(fPanda, 1.25, 0.95)
  addGroundShadow(fStag, 1.28, 0.95)
  addGroundShadow(fFawn, 0.90, 0.75)
  addGroundShadow(fRabbit, 0.58, 0.55)
  addGroundShadow(fFox, 1.05, 0.65)
  addGroundShadow(fSquirrel, 0.52, 0.45)

  const meadowRoots = [mStag.root, mFawn.root, mFox.root, mRabbit.root, mSquirrel.root]
  const forestRoots = [fPanda.root, fStag.root, fFawn.root, fRabbit.root, fFox.root, fSquirrel.root]

  const update = (t, weights, fogExp, dtRaw = 0.016, interaction = {}) => {
    const dt = Math.min(0.05, Math.max(0.005, dtRaw))
    const mouseWorldX = ((interaction.mouseX ?? 0.5) - 0.5) * 9.0
    const mVis = Math.min(1, weights.meadow * 1.18)
    const fVis = Math.min(1, weights.forest * 1.2)
    if (fogExp?.color) {
      meadowUniforms.u_fogColor.value.copy(fogExp.color)
      forestUniforms.u_fogColor.value.copy(fogExp.color)
    }
    meadowUniforms.u_fogDensity.value = fogExp?.density ?? 0.01
    forestUniforms.u_fogDensity.value = fogExp?.density ?? 0.01

    if (mVis > 0.015) {
      meadowUniforms.u_opacity.value = mVis
      updateRigDeerPair(mStag, mFawn, t, dt, -0.4, 4.2, 0.85, 0.45, 2.0)
      updateRigFox(mFox, t, dt, -2.0, 2.2, 1.35, 3.5)
      updateRigRabbit(mRabbit, t, dt, -1.8, 1.5, 1.75, 1.2, mouseWorldX)
      updateRigSquirrel(mSquirrel, t, dt, -3.4, -1.3, 2.15, 3.5)
    }
    meadowRoots.forEach((r) => {
      r.visible = mVis > 0.015
    })
    ;[mStag, mFawn, mFox, mSquirrel].forEach((a) => {
      if (a.shadowMat) a.shadowMat.opacity = 0.62 * mVis
    })
    if (mRabbit.shadowMat) mRabbit.shadowMat.opacity *= mVis

    if (fVis > 0.015) {
      forestUniforms.u_opacity.value = fVis
      updateRigPanda(fPanda, t, dt)
      updateRigDeerPair(fStag, fFawn, t, dt, 0.8, 4.4, -10.3, -9.15, 4.5)
      updateRigFox(fFox, t, dt, -1.4, 1.8, -7.25, 2.2)
      updateRigRabbit(fRabbit, t, dt, -2.2, 1.2, -8.55, 7.5, mouseWorldX)
      updateRigSquirrel(fSquirrel, t, dt, 1.4, 3.3, -7.75, 1.5)
    }
    forestRoots.forEach((r) => {
      r.visible = fVis > 0.015
    })
    ;[fPanda, fStag, fFawn, fFox, fSquirrel].forEach((a) => {
      if (a.shadowMat) a.shadowMat.opacity = 0.65 * fVis
    })
    if (fRabbit.shadowMat) fRabbit.shadowMat.opacity *= fVis
  }

  return { update }
}
