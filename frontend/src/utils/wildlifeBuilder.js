import * as THREE from 'three'
import { meadowGroundHeight } from './threeBiomes'

// ============================================================================
// HIGH-DEFINITION ANIMATED WILDLIFE SYSTEM (LAND + OCEAN MARINE ECOSYSTEM)
// Shader-driven walking leg stride, grazing head dips, hopping/scampering
// patrols, leaping dolphin pod with splash foam rings, swimming fish schools,
// and gliding sea turtle — all bundled locally under /assets/wildlife/*.png.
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

const ASPECT_RATIOS = {
  deer: 661 / 768,
  fawn: 686 / 728,
  rabbit: 768 / 723,
  squirrel: 620 / 768,
  panda: 618 / 768,
  fox: 768 / 393,
  dolphin: 768 / 404,
  fish: 640 / 272,
  fishGold: 640 / 272,
  turtle: 680 / 328,
}

const WILDLIFE_VERT = `
  uniform float u_time;
  uniform float u_phase;
  uniform float u_swayScale;
  uniform float u_breatheAmp;
  uniform float u_tailSide;
  uniform float u_walkCycle;
  uniform float u_walkAmp;
  uniform float u_headDip;
  uniform float u_swimAmp;

  varying vec2 vUv;
  varying float vFogDepth;

  void main() {
    vUv = uv;
    vec3 pos = position;

    float heightMask = smoothstep(0.08, 0.92, uv.y);
    float chestBand = smoothstep(0.18, 0.56, uv.y) * smoothstep(0.92, 0.56, uv.y);
    float headBand = smoothstep(0.56, 0.98, uv.y);

    // 1. Ribcage breathing expansion + stride torso bounce
    float breathe = sin(u_time * 2.4 + u_phase) * u_breatheAmp * chestBand;
    pos.x *= 1.0 + breathe;
    pos.y += breathe * 0.16 * heightMask + abs(sin(u_walkCycle)) * 0.045 * u_walkAmp * heightMask;

    // 2. Dynamic leg stride gait (front vs rear legs swing in opposite phase!)
    if (u_walkAmp > 0.005) {
      float legBand = smoothstep(0.46, 0.02, uv.y);
      float frontVsRear = (uv.x - 0.48) * 2.0;
      float stride = sin(u_walkCycle + frontVsRear * 2.15) * u_walkAmp * legBand;
      pos.x += stride * 0.24;
      pos.y += max(0.0, cos(u_walkCycle + frontVsRear * 2.15)) * u_walkAmp * legBand * 0.09;
    }

    // 3. Head dip to graze / nibble + alert head sway
    if (u_headDip > 0.005) {
      float headHoriz = smoothstep(0.28, 0.85, uv.x);
      pos.y -= u_headDip * 0.36 * headBand * headHoriz;
      pos.x += u_headDip * 0.14 * headBand * headHoriz;
    }
    pos.x += sin(u_time * 1.65 + u_phase * 1.7) * 0.028 * u_swayScale * headBand;
    pos.y += cos(u_time * 2.1 + u_phase) * 0.016 * u_swayScale * headBand;

    // 4. Tail breeze / energetic flick flutter
    if (abs(u_tailSide) > 0.1) {
      float tailZone = u_tailSide > 0.0
        ? smoothstep(0.54, 0.98, uv.x)
        : smoothstep(0.46, 0.02, uv.x);
      pos.y += sin(u_time * 4.8 + u_phase + uv.x * 4.5) * 0.036 * tailZone * heightMask;
      pos.x += cos(u_time * 4.2 + u_phase) * 0.018 * tailZone * heightMask;
    }

    // 5. Marine S-curve swimming body undulation (dolphins, fish tails, sea turtle flippers)
    if (u_swimAmp > 0.002) {
      float bodyFlex = 1.0 - uv.x * 0.65;
      float swimWave = sin(u_time * 6.8 - uv.x * 5.2 + u_phase) * u_swimAmp * bodyFlex;
      pos.z += swimWave * 0.35;
      pos.y += swimWave * 0.14;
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

    vec3 col = pow(max(tex.rgb, vec3(0.001)), vec3(1.16)) * u_tint;
    float edgeHighlight = smoothstep(0.25, 0.95, vUv.y) * smoothstep(0.96, 0.45, tex.a);
    col += u_rimTint * edgeHighlight * u_rimStrength;

    float effectiveFog = u_fogDensity * 0.32;
    float fogFactor = 1.0 - exp(-effectiveFog * effectiveFog * vFogDepth * vFogDepth);
    col = mix(col, u_fogColor, clamp(fogFactor, 0.0, 0.56));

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
    centerY = false,
    renderOrder = 12,
  } = {},
  disposables
) {
  const aspect = ASPECT_RATIOS[speciesKey] || 1.0
  const width = height * aspect
  const geo = new THREE.PlaneGeometry(width, height, 8, 8)
  if (!centerY) {
    geo.translate(0, height * 0.5 - 0.02, 0)
  }

  const mat = new THREE.ShaderMaterial({
    vertexShader: WILDLIFE_VERT,
    fragmentShader: WILDLIFE_FRAG,
    uniforms: {
      u_map: { value: tex },
      u_opacity: { value: 1.0 },
      u_tint: { value: new THREE.Color('#F0E6D2') },
      u_rimTint: { value: new THREE.Color('#FFE094') },
      u_rimStrength: { value: 0.14 },
      u_fogColor: { value: new THREE.Color('#B4A476') },
      u_fogDensity: { value: 0.0085 },
      u_time: { value: 0 },
      u_phase: { value: phase },
      u_swayScale: { value: swayScale },
      u_breatheAmp: { value: breatheAmp },
      u_tailSide: { value: tailSide },
      u_walkCycle: { value: 0 },
      u_walkAmp: { value: 0 },
      u_headDip: { value: 0 },
      u_swimAmp: { value: swimAmp },
    },
    transparent: true,
    depthTest: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  })

  const mesh = new THREE.Mesh(geo, mat)
  mesh.scale.x = facing
  mesh.renderOrder = renderOrder
  mesh.frustumCulled = false
  disposables.push(geo, mat)

  const root = new THREE.Group()
  root.add(mesh)
  return { root, mesh, mat, baseWidth: width, baseHeight: height }
}

// Patrol helper: walks smoothly back & forth between [minX..maxX], pausing periodically to graze
function evalPatrolWithGraze(t, minX, maxX, cycleSec, phaseOffset = 0) {
  const cyc = ((t + phaseOffset) / cycleSec) % 1.0
  // 0..0.38 walk forward, 0.38..0.50 pause & graze, 0.50..0.88 walk back, 0.88..1.00 pause & graze
  let normX = 0
  let dir = 1
  let isWalking = 0
  let grazeMix = 0

  if (cyc < 0.38) {
    const p = cyc / 0.38
    normX = p * p * (3 - 2 * p)
    dir = 1
    isWalking = 1
  } else if (cyc < 0.50) {
    normX = 1.0
    dir = 1
    grazeMix = Math.sin(((cyc - 0.38) / 0.12) * Math.PI)
  } else if (cyc < 0.88) {
    const p = (cyc - 0.50) / 0.38
    normX = 1.0 - p * p * (3 - 2 * p)
    dir = -1
    isWalking = 1
  } else {
    normX = 0.0
    dir = -1
    grazeMix = Math.sin(((cyc - 0.88) / 0.12) * Math.PI)
  }

  return {
    x: minX + (maxX - minX) * normX,
    dir,
    isWalking,
    grazeMix,
  }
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
// FULL WORLD WILDLIFE PLACEMENT (MOVING LAND ANIMALS + OCEAN DOLPHINS/FISH)
// ============================================================================
export function createBiomeWildlife(scene, renderer, disposables) {
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 4)
  const loader = new THREE.TextureLoader()

  const textures = {
    deer: loadWildlifeTexture(loader, WILDLIFE_URLS.deer, maxAniso, disposables),
    fawn: loadWildlifeTexture(loader, WILDLIFE_URLS.fawn, maxAniso, disposables),
    rabbit: loadWildlifeTexture(loader, WILDLIFE_URLS.rabbit, maxAniso, disposables),
    squirrel: loadWildlifeTexture(loader, WILDLIFE_URLS.squirrel, maxAniso, disposables),
    panda: loadWildlifeTexture(loader, WILDLIFE_URLS.panda, maxAniso, disposables),
    fox: loadWildlifeTexture(loader, WILDLIFE_URLS.fox, maxAniso, disposables),
    dolphin: loadWildlifeTexture(loader, WILDLIFE_URLS.dolphin, maxAniso, disposables),
    fish: loadWildlifeTexture(loader, WILDLIFE_URLS.fish, maxAniso, disposables),
    fishGold: loadWildlifeTexture(loader, WILDLIFE_URLS.fishGold, maxAniso, disposables),
    turtle: loadWildlifeTexture(loader, WILDLIFE_URLS.turtle, maxAniso, disposables),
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

  // Seafoam Splash Ring Texture for leaping dolphins & skipping fish
  const spC = document.createElement('canvas')
  spC.width = 96
  spC.height = 96
  const spCtx = spC.getContext('2d')
  const spGrad = spCtx.createRadialGradient(48, 48, 18, 48, 48, 46)
  spGrad.addColorStop(0, 'rgba(235, 250, 248, 0.0)')
  spGrad.addColorStop(0.55, 'rgba(225, 248, 246, 0.35)')
  spGrad.addColorStop(0.78, 'rgba(248, 255, 255, 0.92)')
  spGrad.addColorStop(1, 'rgba(235, 250, 248, 0.0)')
  spCtx.fillStyle = spGrad
  spCtx.fillRect(0, 0, 96, 96)
  const splashTex = new THREE.CanvasTexture(spC)
  const splashGeo = new THREE.PlaneGeometry(1.9, 1.9)
  splashGeo.rotateX(-Math.PI / 2)
  disposables.push(splashTex, splashGeo)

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
    { height: 0.98, facing: -1, phase: 0.8, swayScale: 1.0, breatheAmp: 0.025, renderOrder: 20 },
    disposables
  )
  attachGroundShadow(meadowRabbit, 0.65, 0.6, 0.02)
  scene.add(meadowRabbit.root)

  const meadowSquirrel = createAnimalCard(
    textures.squirrel,
    'squirrel',
    { height: 1.14, facing: 1, phase: 2.1, swayScale: 1.35, breatheAmp: 0.022, tailSide: -1, renderOrder: 22 },
    disposables
  )
  attachGroundShadow(meadowSquirrel, 0.72, 0.55, -0.05)
  scene.add(meadowSquirrel.root)

  const meadowFox = createAnimalCard(
    textures.fox,
    'fox',
    { height: 1.14, facing: 1, phase: 3.1, swayScale: 1.0, breatheAmp: 0.018, tailSide: 1, renderOrder: 19 },
    disposables
  )
  attachGroundShadow(meadowFox, 1.1, 0.65)
  scene.add(meadowFox.root)

  // --- BIOME 2: MOVING MISTY FOREST WILDLIFE ---
  const forestPanda = createAnimalCard(
    textures.panda,
    'panda',
    { height: 2.08, facing: -1, phase: 0.5, swayScale: 1.35, breatheAmp: 0.026, renderOrder: 14 },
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
    { height: 1.56, facing: -1, phase: 2.4, swayScale: 1.25, breatheAmp: 0.018, renderOrder: 13 },
    disposables
  )
  attachGroundShadow(forestFawn, 0.92, 0.8)
  scene.add(forestFawn.root)

  const forestFox = createAnimalCard(
    textures.fox,
    'fox',
    { height: 1.08, facing: -1, phase: 0.9, swayScale: 1.0, breatheAmp: 0.018, tailSide: 1, renderOrder: 19 },
    disposables
  )
  attachGroundShadow(forestFox, 1.08, 0.62)
  scene.add(forestFox.root)

  const forestRabbit = createAnimalCard(
    textures.rabbit,
    'rabbit',
    { height: 0.92, facing: -1, phase: 1.8, swayScale: 1.0, breatheAmp: 0.024, renderOrder: 20 },
    disposables
  )
  attachGroundShadow(forestRabbit, 0.64, 0.58, 0.02)
  scene.add(forestRabbit.root)

  const forestSquirrel = createAnimalCard(
    textures.squirrel,
    'squirrel',
    { height: 1.08, facing: -1, phase: 2.9, swayScale: 1.35, breatheAmp: 0.022, tailSide: -1, renderOrder: 22 },
    disposables
  )
  attachGroundShadow(forestSquirrel, 0.70, 0.54, -0.05)
  scene.add(forestSquirrel.root)

  // --- BIOME 3: COASTAL OCEAN WILDLIFE (LEAPING DOLPHINS, SWIMMING FISH SCHOOL & SEA TURTLE) ---
  const createSplashRing = () => {
    const mat = new THREE.MeshBasicMaterial({
      map: splashTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.0,
    })
    const mesh = new THREE.Mesh(splashGeo, mat)
    mesh.renderOrder = 18
    scene.add(mesh)
    disposables.push(mat)
    return { mesh, mat }
  }

  const dolphinLead = createAnimalCard(
    textures.dolphin,
    'dolphin',
    { height: 1.48, facing: 1, phase: 0.3, swayScale: 0.4, breatheAmp: 0.01, swimAmp: 0.14, centerY: true, renderOrder: 16 },
    disposables
  )
  scene.add(dolphinLead.root)
  const splashLead = createSplashRing()

  const dolphinPair = createAnimalCard(
    textures.dolphin,
    'dolphin',
    { height: 1.18, facing: -1, phase: 1.9, swayScale: 0.4, breatheAmp: 0.01, swimAmp: 0.14, centerY: true, renderOrder: 15 },
    disposables
  )
  scene.add(dolphinPair.root)
  const splashPair = createSplashRing()

  const oceanTurtle = createAnimalCard(
    textures.turtle,
    'turtle',
    { height: 0.92, facing: 1, phase: 0.8, swayScale: 0.7, breatheAmp: 0.015, swimAmp: 0.08, centerY: true, renderOrder: 17 },
    disposables
  )
  scene.add(oceanTurtle.root)

  // School of 6 swimming ocean fish (mix of silver-teal coastal bass & golden dorado)
  const fishConfigs = [
    { key: 'fish', height: 0.46, z: 2.8, yOff: -1.42, minX: -5.2, maxX: 5.2, speed: 0.92, phase: 0.0, jumpBias: 1.0 },
    { key: 'fishGold', height: 0.44, z: 1.6, yOff: -1.36, minX: -4.8, maxX: 5.4, speed: 1.06, phase: 1.4, jumpBias: 0.0 },
    { key: 'fish', height: 0.40, z: 3.3, yOff: -1.48, minX: -5.6, maxX: 4.8, speed: 0.84, phase: 2.7, jumpBias: 0.0 },
    { key: 'fishGold', height: 0.48, z: -0.4, yOff: -1.32, minX: -5.0, maxX: 5.6, speed: 0.96, phase: 3.9, jumpBias: 1.0 },
    { key: 'fish', height: 0.38, z: 0.8, yOff: -1.40, minX: -5.4, maxX: 4.6, speed: 1.15, phase: 5.1, jumpBias: 0.0 },
    { key: 'fish', height: 0.42, z: -1.8, yOff: -1.38, minX: -5.8, maxX: 5.8, speed: 0.88, phase: 6.4, jumpBias: 0.0 },
  ]
  const oceanFish = fishConfigs.map((fc, idx) => {
    const card = createAnimalCard(
      textures[fc.key],
      fc.key,
      { height: fc.height, facing: 1, phase: fc.phase, swayScale: 0.3, breatheAmp: 0.01, swimAmp: 0.16, centerY: true, renderOrder: 19 + idx },
      disposables
    )
    scene.add(card.root)
    return { ...fc, card }
  })

  const meadowCards = [meadowStag, meadowFawn, meadowRabbit, meadowSquirrel, meadowFox]
  const forestCards = [forestPanda, forestStag, forestFawn, forestFox, forestRabbit, forestSquirrel]
  const oceanCards = [dolphinLead, dolphinPair, oceanTurtle, ...oceanFish.map((f) => f.card)]

  const tintMeadow = new THREE.Color('#E8DEC8')
  const rimMeadow = new THREE.Color('#E5B85A')
  const tintForest = new THREE.Color('#95BBA8')
  const rimForest = new THREE.Color('#42A880')
  const tintOcean = new THREE.Color('#E4F4F4')
  const rimOcean = new THREE.Color('#FFD27A')

  const update = (t, weights, fogExp) => {
    const mVis = Math.min(1, weights.meadow * 1.18)
    const fVis = Math.min(1, weights.forest * 1.2)
    const oVis = Math.min(1, weights.ocean * 1.2)
    const fogCol = fogExp?.color
    const fogDen = fogExp?.density ?? 0.012

    // ------------------------------------------------------------------------
    // BIOME 1: MOVING MEADOW ANIMALS (Continuous Patrols, Stride & Grazing)
    // ------------------------------------------------------------------------
    if (mVis > 0.015) {
      // Stag walks across meadow clearing [-0.5 .. +4.8], pauses to lower antlers & graze
      const stagP = evalPatrolWithGraze(t, -0.5, 4.8, 26.0, 2.0)
      meadowStag.root.position.set(stagP.x, meadowGroundHeight(stagP.x, 0.75 - 4) + 0.03, 0.75)
      meadowStag.mesh.scale.x = stagP.dir * -1 // deer.png faces RIGHT -> +1 walks right? Wait: mesh.scale.x=1 faces RIGHT!
      meadowStag.mesh.scale.x = stagP.dir
      meadowStag.mat.uniforms.u_walkCycle.value = t * 6.2
      meadowStag.mat.uniforms.u_walkAmp.value = stagP.isWalking * 0.85
      meadowStag.mat.uniforms.u_headDip.value = stagP.grazeMix

      // Fawn follows briskly [-1.6 .. +3.2]
      const fawnP = evalPatrolWithGraze(t, -1.6, 3.2, 22.0, 6.5)
      meadowFawn.root.position.set(fawnP.x, meadowGroundHeight(fawnP.x, 0.35 - 4) + 0.04, 0.35)
      meadowFawn.mesh.scale.x = fawnP.dir
      meadowFawn.mat.uniforms.u_walkCycle.value = t * 7.2
      meadowFawn.mat.uniforms.u_walkAmp.value = fawnP.isWalking * 0.95
      meadowFawn.mat.uniforms.u_headDip.value = fawnP.grazeMix * 0.8

      // Rabbit actively hops across wide foreground lawn [-3.2 .. +1.5]
      const rabP = evalPatrolWithGraze(t, -3.2, 1.5, 16.0, 1.2)
      const hopPhase = rabP.isWalking ? ((t * 1.45) % 1.0) : 0
      const hopLift = hopPhase > 0 ? Math.sin(hopPhase * Math.PI) * 0.28 : 0
      const rabZ = 3.75
      meadowRabbit.root.position.set(rabP.x, meadowGroundHeight(rabP.x, rabZ - 4) + 0.1 + hopLift, rabZ)
      meadowRabbit.mesh.scale.x = rabP.dir * -1 // rabbit.png faces LEFT -> -1 faces RIGHT when walking right
      meadowRabbit.mesh.rotation.z = hopPhase > 0 ? Math.sin(hopPhase * Math.PI) * 0.12 * -rabP.dir : 0
      meadowRabbit.mat.uniforms.u_headDip.value = (1 - rabP.isWalking) * Math.abs(Math.sin(t * 4.5)) * 0.35

      // Squirrel scampers on mossy left perch [-5.2 .. -2.9] & nibbles acorn
      const sqP = evalPatrolWithGraze(t, -5.2, -2.9, 14.0, 4.0)
      const sqHop = sqP.isWalking ? Math.abs(Math.sin(t * 6.5)) * 0.12 : 0
      meadowSquirrel.root.position.set(sqP.x, meadowGroundHeight(sqP.x, 2.45 - 4) + 0.16 + sqHop, 2.45)
      meadowSquirrel.mesh.scale.x = sqP.dir // squirrel.png faces RIGHT
      meadowSquirrel.mat.uniforms.u_headDip.value = (1 - sqP.isWalking) * Math.abs(Math.sin(t * 9.5)) * 0.25

      // Red Fox trots across sunlit meadow [-1.8 .. +4.6]
      const foxP = evalPatrolWithGraze(t, -1.8, 4.6, 18.0, 9.0)
      const foxZ = 2.45
      meadowFox.root.position.set(foxP.x, meadowGroundHeight(foxP.x, foxZ - 4) + 0.08, foxZ)
      meadowFox.mesh.scale.x = foxP.dir * -1 // fox.png faces LEFT -> -1 faces RIGHT
      meadowFox.mat.uniforms.u_walkCycle.value = t * 7.8
      meadowFox.mat.uniforms.u_walkAmp.value = foxP.isWalking * 0.95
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
      if (card.shadowMat) card.shadowMat.opacity = 0.65 * mVis
    })

    // ------------------------------------------------------------------------
    // BIOME 2: MOVING FOREST ANIMALS (Panda Sway/Chew + Forest Patrols)
    // ------------------------------------------------------------------------
    if (fVis > 0.015) {
      // Panda sways & munches bamboo dynamically
      forestPanda.root.rotation.z = Math.sin(t * 1.4) * 0.045
      forestPanda.mat.uniforms.u_headDip.value = (0.5 + 0.5 * Math.sin(t * 3.8)) * 0.28

      // Forest Stag patrol [+1.2 .. +4.5]
      const fStagP = evalPatrolWithGraze(t, 1.2, 4.5, 24.0, 3.0)
      forestStag.root.position.set(fStagP.x, meadowGroundHeight(fStagP.x, -10.4 - 4) + 0.06, -10.4)
      forestStag.mesh.scale.x = fStagP.dir
      forestStag.mat.uniforms.u_walkCycle.value = t * 5.8
      forestStag.mat.uniforms.u_walkAmp.value = fStagP.isWalking * 0.85
      forestStag.mat.uniforms.u_headDip.value = fStagP.grazeMix

      // Forest Fawn patrol [+0.4 .. +3.2]
      const fFawnP = evalPatrolWithGraze(t, 0.4, 3.2, 20.0, 11.0)
      forestFawn.root.position.set(fFawnP.x, meadowGroundHeight(fFawnP.x, -9.15 - 4) + 0.06, -9.15)
      forestFawn.mesh.scale.x = fFawnP.dir
      forestFawn.mat.uniforms.u_walkCycle.value = t * 6.8
      forestFawn.mat.uniforms.u_walkAmp.value = fFawnP.isWalking * 0.9
      forestFawn.mat.uniforms.u_headDip.value = fFawnP.grazeMix * 0.75

      // Forest Fox trots [-3.4 .. +0.4]
      const fFoxP = evalPatrolWithGraze(t, -3.4, 0.4, 17.0, 5.2)
      const ffZ = -7.35
      forestFox.root.position.set(fFoxP.x, meadowGroundHeight(fFoxP.x, ffZ - 4) + 0.05, ffZ)
      forestFox.mesh.scale.x = fFoxP.dir * -1
      forestFox.mat.uniforms.u_walkCycle.value = t * 7.6
      forestFox.mat.uniforms.u_walkAmp.value = fFoxP.isWalking * 0.92

      // Woodland Rabbit bounds [-2.2 .. +1.2]
      const fRabP = evalPatrolWithGraze(t, -2.2, 1.2, 15.0, 8.0)
      const fHop = fRabP.isWalking ? Math.sin(((t * 1.4) % 1.0) * Math.PI) * 0.25 : 0
      const frZ = -8.65
      forestRabbit.root.position.set(fRabP.x, meadowGroundHeight(fRabP.x, frZ - 4) + 0.06 + fHop, frZ)
      forestRabbit.mesh.scale.x = fRabP.dir * -1
      forestRabbit.mesh.rotation.z = fHop > 0.01 ? 0.1 * -fRabP.dir : 0

      // Forest Squirrel scampers [+1.6 .. +3.6]
      const fSqP = evalPatrolWithGraze(t, 1.6, 3.6, 13.0, 1.5)
      const fSqHop = fSqP.isWalking ? Math.abs(Math.sin(t * 6.8)) * 0.1 : 0
      forestSquirrel.root.position.set(fSqP.x, meadowGroundHeight(fSqP.x, -7.85 - 4) + 0.14 + fSqHop, -7.85)
      forestSquirrel.mesh.scale.x = fSqP.dir
      forestSquirrel.mat.uniforms.u_headDip.value = (1 - fSqP.isWalking) * Math.abs(Math.sin(t * 9.0)) * 0.25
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

    // ------------------------------------------------------------------------
    // BIOME 3: LEAPING DOLPHIN POD, SWIMMING FISH SCHOOL & GLIDING SEA TURTLE
    // ------------------------------------------------------------------------
    if (oVis > 0.015) {
      // Dolphin Leap Updater: arcing smoothly above ocean plane (y = -1.55) with splash foam ring
      const updateDolphinArc = (card, splash, dir, startX, endX, zPos, period, phase, peakHeight) => {
        const u = ((t + phase) % period) / period
        // 0..0.62 active parabolic leap out of water; 0.62..1.0 underwater swim reset
        const activeArc = u < 0.62
        if (activeArc) {
          const p = u / 0.62
          const x = startX + (endX - startX) * p
          const arcY = -2.15 + Math.sin(p * Math.PI) * peakHeight
          const dy = Math.cos(p * Math.PI) * peakHeight
          const pitch = Math.atan2(dy, Math.abs(endX - startX) * 0.72)
          card.root.visible = true
          card.root.position.set(x, arcY, zPos)
          card.mesh.scale.x = dir
          card.mesh.rotation.z = dir > 0 ? pitch * 0.65 : -pitch * 0.65

          // Water entry/exit splash ring on ocean surface (y = -1.48)
          const nearExit = p < 0.25 ? 1 - p / 0.25 : 0
          const nearSplashdown = p > 0.75 ? (p - 0.75) / 0.25 : 0
          const splashLife = nearExit > 0 ? 1 - nearExit : nearSplashdown
          const showSplash = nearExit > 0 || nearSplashdown > 0
          splash.mesh.visible = showSplash
          if (showSplash) {
            const sx = nearExit > 0 ? startX + (endX - startX) * 0.12 : startX + (endX - startX) * 0.88
            splash.mesh.position.set(sx, -1.46, zPos)
            const ringScale = 0.45 + splashLife * 1.45
            splash.mesh.scale.set(ringScale, ringScale, 1)
            splash.mat.opacity = Math.sin(splashLife * Math.PI) * 0.88 * oVis
          }
        } else {
          card.root.visible = false
          splash.mesh.visible = false
        }
      }

      updateDolphinArc(dolphinLead, splashLead, 1, -3.6, 2.4, 0.2, 4.4, 0.4, 2.25)
      updateDolphinArc(dolphinPair, splashPair, -1, 4.4, -1.2, -2.6, 5.2, 2.5, 1.95)

      // Sea Turtle gliding steadily across foreground swells [-5.2 .. +5.2]
      const tu = ((t * 0.085) % 1.0)
      const tx = -5.2 + tu * 10.4
      const ty = -1.45 + Math.sin(t * 1.65) * 0.11
      oceanTurtle.root.visible = true
      oceanTurtle.root.position.set(tx, ty, 2.55)
      oceanTurtle.mesh.scale.x = 1
      oceanTurtle.mesh.rotation.z = Math.sin(t * 1.65) * 0.09

      // Swimming Coastal Fish School (smooth curving glide + periodic wave-crest skip!)
      oceanFish.forEach((fc) => {
        const cyc = ((t * fc.speed * 0.11 + fc.phase) % 1.0)
        const dir = fc.phase % 2 < 1 ? 1 : -1
        const x = dir > 0
          ? fc.minX + (fc.maxX - fc.minX) * cyc
          : fc.maxX - (fc.maxX - fc.minX) * cyc
        const crestHop = fc.jumpBias > 0.5 && cyc > 0.35 && cyc < 0.65
          ? Math.sin(((cyc - 0.35) / 0.30) * Math.PI) * 0.48
          : 0
        const y = fc.yOff + Math.sin(t * 2.4 + fc.phase) * 0.07 + crestHop
        fc.card.root.visible = true
        fc.card.root.position.set(x, y, fc.z)
        fc.card.mesh.scale.x = dir // fish.png faces RIGHT -> +1 right, -1 left
        fc.card.mesh.rotation.z = crestHop > 0.02 ? Math.cos(((cyc - 0.35) / 0.30) * Math.PI) * 0.28 * dir : 0
      })
    } else {
      oceanCards.forEach((c) => {
        c.root.visible = false
      })
      splashLead.mesh.visible = false
      splashPair.mesh.visible = false
    }

    oceanCards.forEach((card) => {
      card.mat.uniforms.u_opacity.value = oVis
      card.mat.uniforms.u_time.value = t
      card.mat.uniforms.u_tint.value.copy(tintOcean)
      card.mat.uniforms.u_rimTint.value.copy(rimOcean)
      card.mat.uniforms.u_rimStrength.value = 0.22
      if (fogCol) card.mat.uniforms.u_fogColor.value.copy(fogCol)
      card.mat.uniforms.u_fogDensity.value = fogDen * 0.65
    })
  }

  return { update }
}

// ============================================================================
// CANVAS 2D FALLBACK WILDLIFE PAINTER (Moving Land + Marine Animals)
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

  const drawItem = (img, cx, baseY, heightPx, flipX, alpha, rot = 0, shadow = true) => {
    if (!img || !img.complete || img.naturalWidth === 0 || alpha <= 0.02) return
    const widthPx = heightPx * (img.naturalWidth / img.naturalHeight)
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
    if (flipX) ctx.scale(-1, 1)
    ctx.drawImage(img, -widthPx * 0.5, -heightPx + 4, widthPx, heightPx)
    ctx.restore()
  }

  if (landVis > 0.02) {
    if (forestWeight > 0.02) {
      drawItem(imgs.panda, w * 0.16, groundY, 175, true, landVis * forestWeight, Math.sin(t * 1.4) * 0.04)
    }
    const sqP = evalPatrolWithGraze(t, w * 0.06, w * 0.16, 14.0, 4.0)
    drawItem(imgs.squirrel, sqP.x, groundY - 4, 96, sqP.dir < 0, landVis)

    const rabP = evalPatrolWithGraze(t, w * 0.25, w * 0.48, 16.0, 1.2)
    const rabHop = rabP.isWalking ? Math.sin(((t * 1.45) % 1.0) * Math.PI) * 26 : 0
    drawItem(imgs.rabbit, rabP.x, groundY - rabHop, 84, rabP.dir > 0, landVis)

    const stagP = evalPatrolWithGraze(t, w * 0.60, w * 0.86, 26.0, 2.0)
    drawItem(imgs.deer, stagP.x, groundY, 215, stagP.dir < 0, landVis)

    const fawnP = evalPatrolWithGraze(t, w * 0.54, w * 0.78, 22.0, 6.5)
    drawItem(imgs.fawn, fawnP.x, groundY, 145, fawnP.dir < 0, landVis)

    const foxP = evalPatrolWithGraze(t, w * 0.66, w * 0.94, 18.0, 9.0)
    drawItem(imgs.fox, foxP.x, groundY + 4, 102, foxP.dir > 0, landVis * 0.94)
  }

  if (oceanWeight > 0.02) {
    const du = ((t + 0.4) % 4.4) / 4.4
    if (du < 0.62) {
      const dp = du / 0.62
      const dx = w * (0.24 + dp * 0.42)
      const dy = h * 0.80 - Math.sin(dp * Math.PI) * (h * 0.20)
      drawItem(imgs.dolphin, dx, dy, 130, false, oceanWeight, -Math.cos(dp * Math.PI) * 0.45, false)
    }
    const tx = w * (((t * 0.08) % 1.0) * 0.9 + 0.05)
    drawItem(imgs.turtle, tx, h * 0.84 + Math.sin(t * 1.6) * 8, 76, false, oceanWeight, 0, false)
    for (let i = 0; i < 4; i += 1) {
      const fu = (t * (0.09 + i * 0.015) + i * 0.27) % 1.0
      const fx = i % 2 === 0 ? w * fu : w * (1 - fu)
      const fy = h * (0.76 + (i % 3) * 0.04) + Math.sin(t * 2.5 + i) * 7
      drawItem(i % 2 === 0 ? imgs.fish : imgs.fishGold, fx, fy, 42, i % 2 !== 0, oceanWeight * 0.92, 0, false)
    }
  }
}
