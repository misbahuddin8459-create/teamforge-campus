import * as THREE from 'three'
import { meadowGroundHeight } from './threeBiomes'

// ============================================================================
// HIGH-DEFINITION WILDLIFE SYSTEM (HD Matte-Extracted RGBA Textures + GLSL)
// Local static /assets/wildlife/*.png bundled via Vite public/assets, zero
// external URLs, true ground-pinned anatomical breathing/sway & FogExp2 blend.
// ============================================================================

const WILDLIFE_URLS = {
  deer: '/assets/wildlife/deer.png',
  fawn: '/assets/wildlife/fawn.png',
  rabbit: '/assets/wildlife/rabbit.png',
  squirrel: '/assets/wildlife/squirrel.png',
  panda: '/assets/wildlife/panda.png',
  fox: '/assets/wildlife/fox.png',
}

const ASPECT_RATIOS = {
  deer: 661 / 768,
  fawn: 686 / 728,
  rabbit: 768 / 723,
  squirrel: 620 / 768,
  panda: 618 / 768,
  fox: 768 / 393,
}

const WILDLIFE_VERT = `
  uniform float u_time;
  uniform float u_phase;
  uniform float u_swayScale;
  uniform float u_breatheAmp;
  uniform float u_tailSide;

  varying vec2 vUv;
  varying float vFogDepth;

  void main() {
    vUv = uv;
    vec3 pos = position;

    // Grounded limbs (uv.y == 0) stay pinned tightly to terrain contact shadow
    float heightMask = smoothstep(0.08, 0.92, uv.y);
    float chestBand = smoothstep(0.18, 0.56, uv.y) * smoothstep(0.92, 0.56, uv.y);
    float headBand = smoothstep(0.62, 1.0, uv.y);

    // Subtle ribcage breathing expansion
    float breathe = sin(u_time * 2.1 + u_phase) * u_breatheAmp * chestBand;
    pos.x *= 1.0 + breathe;
    pos.y += breathe * 0.16 * heightMask;

    // Gentle alert head/ear sway + wind breeze
    pos.x += sin(u_time * 1.45 + u_phase * 1.7) * 0.028 * u_swayScale * headBand;
    pos.y += cos(u_time * 1.9 + u_phase) * 0.015 * u_swayScale * headBand;

    // Tail breeze flutter (when u_tailSide != 0: +1 right tail, -1 left tail)
    if (abs(u_tailSide) > 0.1) {
      float tailZone = u_tailSide > 0.0
        ? smoothstep(0.55, 0.98, uv.x)
        : smoothstep(0.45, 0.02, uv.x);
      pos.y += sin(u_time * 3.8 + u_phase + uv.x * 4.0) * 0.026 * tailZone * heightMask;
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

    // Crisp coat contrast & biome color temperature harmony
    vec3 col = pow(max(tex.rgb, vec3(0.001)), vec3(1.18)) * u_tint;

    // Soft atmospheric rim glow near upper/edge contours
    float edgeHighlight = smoothstep(0.25, 0.95, vUv.y) * smoothstep(0.96, 0.45, tex.a);
    col += u_rimTint * edgeHighlight * u_rimStrength;

    // Subtle exponential Three.js FogExp2 blend keeping coat details crisp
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
    renderOrder = 12,
  } = {},
  disposables
) {
  const aspect = ASPECT_RATIOS[speciesKey] || 1.0
  const width = height * aspect
  const geo = new THREE.PlaneGeometry(width, height, 6, 8)
  // Translate bottom of quad strictly to local y = 0 so animal sits flush on ground shadow
  geo.translate(0, height * 0.5 - 0.02, 0)

  const mat = new THREE.ShaderMaterial({
    vertexShader: WILDLIFE_VERT,
    fragmentShader: WILDLIFE_FRAG,
    uniforms: {
      u_map: { value: tex },
      u_opacity: { value: 1.0 },
      u_tint: { value: new THREE.Color('#F5EFE4') },
      u_rimTint: { value: new THREE.Color('#FFE09A') },
      u_rimStrength: { value: 0.14 },
      u_fogColor: { value: new THREE.Color('#DEC998') },
      u_fogDensity: { value: 0.0085 },
      u_time: { value: 0 },
      u_phase: { value: phase },
      u_swayScale: { value: swayScale },
      u_breatheAmp: { value: breatheAmp },
      u_tailSide: { value: tailSide },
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
// FULL WORLD WILDLIFE PLACEMENT (BIOME 1 MEADOW + BIOME 2 FOREST)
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
  }

  // Soft Ground AO Shadow Disc underneath every animal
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

  // --- BIOME 1: SUNLIT MEADOW (Framed left/right/lower foreground so headlines stay clear) ---
  const meadowStag = createAnimalCard(
    textures.deer,
    'deer',
    { height: 2.38, facing: -1, phase: 0.2, swayScale: 1.0, breatheAmp: 0.014, renderOrder: 11 },
    disposables
  )
  meadowStag.root.position.set(4.15, meadowGroundHeight(4.15, 0.75 - 4) + 0.03, 0.75)
  attachGroundShadow(meadowStag, 1.35, 1.0)
  scene.add(meadowStag.root)

  const meadowFawn = createAnimalCard(
    textures.fawn,
    'fawn',
    { height: 1.58, facing: -1, phase: 1.4, swayScale: 1.15, breatheAmp: 0.018, renderOrder: 12 },
    disposables
  )
  meadowFawn.root.position.set(2.2, meadowGroundHeight(2.2, 0.85 - 4) + 0.05, 0.85)
  attachGroundShadow(meadowFawn, 0.9, 0.8)
  scene.add(meadowFawn.root)

  const meadowRabbit = createAnimalCard(
    textures.rabbit,
    'rabbit',
    { height: 0.98, facing: -1, phase: 0.8, swayScale: 0.85, breatheAmp: 0.024, renderOrder: 20 },
    disposables
  )
  const mrZ = 3.75
  const mrGy = meadowGroundHeight(-1.45, mrZ - 4) + 0.1
  meadowRabbit.root.position.set(-1.45, mrGy, mrZ)
  meadowRabbit.baseGroundY = mrGy
  attachGroundShadow(meadowRabbit, 0.65, 0.6, 0.02)
  scene.add(meadowRabbit.root)

  const meadowSquirrel = createAnimalCard(
    textures.squirrel,
    'squirrel',
    { height: 1.14, facing: 1, phase: 2.1, swayScale: 1.1, breatheAmp: 0.02, tailSide: -1, renderOrder: 22 },
    disposables
  )
  meadowSquirrel.root.position.set(-4.35, meadowGroundHeight(-4.35, 2.45 - 4) + 0.16, 2.45)
  attachGroundShadow(meadowSquirrel, 0.72, 0.55, -0.05)
  scene.add(meadowSquirrel.root)

  const meadowFox = createAnimalCard(
    textures.fox,
    'fox',
    { height: 1.14, facing: 1, phase: 3.1, swayScale: 0.95, breatheAmp: 0.016, tailSide: 1, renderOrder: 19 },
    disposables
  )
  const mfZ = 2.45
  meadowFox.root.position.set(3.85, meadowGroundHeight(3.85, mfZ - 4) + 0.08, mfZ)
  attachGroundShadow(meadowFox, 1.1, 0.65)
  scene.add(meadowFox.root)

  // --- BIOME 2: MISTY LIVING FOREST (All 6 species framed around Misty Grove & camera spline) ---
  const forestPanda = createAnimalCard(
    textures.panda,
    'panda',
    { height: 2.08, facing: -1, phase: 0.5, swayScale: 1.1, breatheAmp: 0.022, renderOrder: 14 },
    disposables
  )
  forestPanda.root.position.set(-3.65, meadowGroundHeight(-3.65, -9.95 - 4) + 0.06, -9.95)
  attachGroundShadow(forestPanda, 1.28, 1.05)
  scene.add(forestPanda.root)

  const forestStag = createAnimalCard(
    textures.deer,
    'deer',
    { height: 2.48, facing: -1, phase: 1.1, swayScale: 1.0, breatheAmp: 0.014, renderOrder: 11 },
    disposables
  )
  forestStag.root.position.set(3.95, meadowGroundHeight(3.95, -10.4 - 4) + 0.06, -10.4)
  attachGroundShadow(forestStag, 1.38, 1.0)
  scene.add(forestStag.root)

  const forestFawn = createAnimalCard(
    textures.fawn,
    'fawn',
    { height: 1.56, facing: -1, phase: 2.4, swayScale: 1.15, breatheAmp: 0.018, renderOrder: 13 },
    disposables
  )
  forestFawn.root.position.set(2.35, meadowGroundHeight(2.35, -9.15 - 4) + 0.06, -9.15)
  attachGroundShadow(forestFawn, 0.92, 0.8)
  scene.add(forestFawn.root)

  const forestFox = createAnimalCard(
    textures.fox,
    'fox',
    { height: 1.08, facing: -1, phase: 0.9, swayScale: 0.95, breatheAmp: 0.016, tailSide: 1, renderOrder: 19 },
    disposables
  )
  const ffZ = -7.35
  forestFox.root.position.set(-2.15, meadowGroundHeight(-2.15, ffZ - 4) + 0.05, ffZ)
  attachGroundShadow(forestFox, 1.08, 0.62)
  scene.add(forestFox.root)

  const forestRabbit = createAnimalCard(
    textures.rabbit,
    'rabbit',
    { height: 0.92, facing: -1, phase: 1.8, swayScale: 0.9, breatheAmp: 0.024, renderOrder: 20 },
    disposables
  )
  const frZ = -8.65
  const frGy = meadowGroundHeight(-0.65, frZ - 4) + 0.06
  forestRabbit.root.position.set(-0.65, frGy, frZ)
  forestRabbit.baseGroundY = frGy
  attachGroundShadow(forestRabbit, 0.64, 0.58, 0.02)
  scene.add(forestRabbit.root)

  const forestSquirrel = createAnimalCard(
    textures.squirrel,
    'squirrel',
    { height: 1.08, facing: -1, phase: 2.9, swayScale: 1.15, breatheAmp: 0.02, tailSide: -1, renderOrder: 22 },
    disposables
  )
  forestSquirrel.root.position.set(2.95, meadowGroundHeight(2.95, -7.85 - 4) + 0.14, -7.85)
  attachGroundShadow(forestSquirrel, 0.70, 0.54, -0.05)
  scene.add(forestSquirrel.root)

  const meadowCards = [meadowStag, meadowFawn, meadowRabbit, meadowSquirrel, meadowFox]
  const forestCards = [forestPanda, forestStag, forestFawn, forestFox, forestRabbit, forestSquirrel]

  const tintMeadow = new THREE.Color('#E8DEC8')
  const rimMeadow = new THREE.Color('#E5B85A')
  const tintForest = new THREE.Color('#95BBA8')
  const rimForest = new THREE.Color('#42A880')

  const update = (t, weights, fogExp) => {
    const mVis = Math.min(1, weights.meadow * 1.18)
    const fVis = Math.min(1, weights.forest * 1.2)
    const fogCol = fogExp?.color
    const fogDen = fogExp?.density ?? 0.012

    if (mVis > 0.015) {
      const hopCycle = (t * 0.45) % 4.2
      const hopPhase = hopCycle < 0.7 ? hopCycle / 0.7 : 0
      const hopLift = hopPhase > 0 ? Math.sin(hopPhase * Math.PI) * 0.24 : 0
      const rx = -1.45 + Math.sin(t * 0.22) * 0.75
      const rFacing = Math.cos(t * 0.22) >= 0 ? -1 : 1
      const rGy = meadowGroundHeight(rx, mrZ - 4) + 0.1
      meadowRabbit.root.position.set(rx, rGy + hopLift, mrZ)
      meadowRabbit.mesh.scale.x = rFacing
      meadowRabbit.mesh.rotation.z = hopPhase > 0 ? Math.sin(hopPhase * Math.PI) * 0.09 * -rFacing : 0

      const fx = 3.65 + Math.sin(t * 0.19) * 0.65
      const fDir = Math.cos(t * 0.19) >= 0 ? -1 : 1
      meadowFox.root.position.set(fx, meadowGroundHeight(fx, mfZ - 4) + 0.08, mfZ)
      meadowFox.mesh.scale.x = fDir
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

    if (fVis > 0.015) {
      const hopCycle = (t * 0.42 + 1.4) % 4.4
      const hopPhase = hopCycle < 0.7 ? hopCycle / 0.7 : 0
      const hopLift = hopPhase > 0 ? Math.sin(hopPhase * Math.PI) * 0.22 : 0
      const frx = -0.75 + Math.sin(t * 0.24 + 1.2) * 0.55
      const frDir = Math.cos(t * 0.24 + 1.2) >= 0 ? -1 : 1
      forestRabbit.root.position.set(frx, meadowGroundHeight(frx, frZ - 4) + 0.06 + hopLift, frZ)
      forestRabbit.mesh.scale.x = frDir

      const ffx = -1.95 + Math.sin(t * 0.18 + 0.9) * 0.55
      const ffDir = Math.cos(t * 0.18 + 0.9) >= 0 ? -1 : 1
      forestFox.root.position.set(ffx, meadowGroundHeight(ffx, ffZ - 4) + 0.05, ffZ)
      forestFox.mesh.scale.x = ffDir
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
  }

  return { update }
}

// ============================================================================
// CANVAS 2D FALLBACK WILDLIFE PAINTER (Loads the same HD PNGs cleanly)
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

export function drawCanvas2DWildlife(ctx, w, h, t, meadowWeight, forestWeight) {
  const vis = Math.max(meadowWeight, forestWeight)
  if (vis <= 0.02) return
  const imgs = ensure2DImages()
  const groundY = h * 0.87

  const drawItem = (img, cx, baseY, heightPx, flipX, alpha) => {
    if (!img || !img.complete || img.naturalWidth === 0) return
    const widthPx = heightPx * (img.naturalWidth / img.naturalHeight)
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.fillStyle = `rgba(5, 11, 7, ${0.42 * alpha})`
    ctx.beginPath()
    ctx.ellipse(cx, baseY + 2, widthPx * 0.34, 8, 0, 0, Math.PI * 2)
    ctx.fill()

    ctx.translate(cx, baseY)
    if (flipX) ctx.scale(-1, 1)
    ctx.drawImage(img, -widthPx * 0.5, -heightPx + 4, widthPx, heightPx)
    ctx.restore()
  }

  if (forestWeight > 0.02) {
    drawItem(imgs.panda, w * 0.16, groundY, 175, true, vis * forestWeight)
  }
  drawItem(imgs.squirrel, w * 0.08, groundY - 4, 96, false, vis)
  drawItem(imgs.rabbit, w * 0.34 + Math.sin(t * 0.24) * 32, groundY, 84, true, vis)
  drawItem(imgs.fawn, w * 0.72, groundY, 145, true, vis)
  drawItem(imgs.deer, w * 0.84, groundY, 215, true, vis)
  drawItem(imgs.fox, w * 0.92, groundY + 4, 102, false, vis * 0.92)
}
