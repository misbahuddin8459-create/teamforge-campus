import * as THREE from 'three'
import { meadowGroundHeight } from './threeBiomes'

// ============================================================================
// ARTICULATED SKELETAL 3D WILDLIFE BUILDER (MEADOW & FOREST ECOSYSTEMS)
// Genuine multi-joint 3D animals (Stag, Fawn, Red Fox, Cottontail Rabbit,
// Bushy-Tailed Squirrel, Giant Panda) with hinged hip/knee legs, neck & head
// pivots, articulated ears/tails, fur-strand PBR shading, and species-authentic
// gait biomechanics (4-beat walk, diagonal fox trot + pounce, rabbit hop kick,
// squirrel upright acorn nibble, and panda quadruped stroll -> sit & bamboo munch).
// ============================================================================

const ANIMAL_FUR_VERT = `
  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;

  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`

const ANIMAL_FUR_FRAG = `
  uniform sampler2D u_map;
  uniform float u_hasMap;
  uniform vec3 u_baseColor;
  uniform float u_opacity;
  uniform vec3 u_tint;
  uniform vec3 u_rimTint;
  uniform float u_rimStrength;
  uniform vec3 u_sunDir;
  uniform vec3 u_fogColor;
  uniform float u_fogDensity;
  uniform float u_gloss;

  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;

  void main() {
    if (u_opacity <= 0.015) discard;

    vec3 N = normalize(vNormalWorld);
    vec3 L = normalize(u_sunDir);
    vec3 texCol = u_hasMap > 0.5 ? texture2D(u_map, vUv).rgb : u_baseColor;

    // Warm sunlit key + cool sky hemisphere fill + soft velvety fur wrap
    float NdotL = dot(N, L);
    float diff = clamp(NdotL * 0.58 + 0.42, 0.0, 1.0);
    float skyFill = clamp(N.y * 0.5 + 0.5, 0.0, 1.0);

    vec3 lit = texCol * u_tint * (0.34 + 0.36 * skyFill + 0.68 * diff);

    // Backlit rim light for soft fur contour separation
    vec3 V = normalize(cameraPosition - vWorldPos);
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.8);
    lit += u_rimTint * fresnel * u_rimStrength * (0.45 + 0.55 * skyFill);

    // Optional wet/glossy highlight (eyes, hooves, nose)
    if (u_gloss > 0.05) {
      vec3 H = normalize(L + V);
      float spec = pow(max(dot(N, H), 0.0), 48.0) * u_gloss;
      lit += vec3(1.0, 0.96, 0.88) * spec;
    }

    float dist = length(cameraPosition - vWorldPos);
    float effectiveFog = u_fogDensity * 0.28;
    float fogFactor = 1.0 - exp(-effectiveFog * effectiveFog * dist * dist);
    lit = mix(lit, u_fogColor, clamp(fogFactor, 0.0, 0.52));

    gl_FragColor = vec4(lit, u_opacity);
  }
`

function createFurCoatTexture(species, disposables) {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const ctx = c.getContext('2d')

  if (species === 'stag' || species === 'fawn') {
    const g = ctx.createLinearGradient(0, 0, 0, 256)
    if (species === 'stag') {
      g.addColorStop(0.0, '#6B4226')
      g.addColorStop(0.45, '#9A6338')
      g.addColorStop(0.82, '#C8986B')
      g.addColorStop(1.0, '#E9DBC8')
    } else {
      g.addColorStop(0.0, '#965D32')
      g.addColorStop(0.5, '#BC7E48')
      g.addColorStop(0.84, '#DEC19A')
      g.addColorStop(1.0, '#F4ECE0')
    }
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 256, 256)

    // Fine fur strands
    ctx.strokeStyle = 'rgba(42, 24, 12, 0.16)'
    ctx.lineWidth = 1
    for (let i = 0; i < 420; i += 1) {
      const x = (i * 73) % 256
      const y = (i * 41) % 256
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + 7, y + 3)
      ctx.stroke()
    }

    if (species === 'fawn') {
      // Crisp cream-white dorsal fawn spots
      ctx.fillStyle = 'rgba(250, 242, 224, 0.88)'
      for (let i = 0; i < 38; i += 1) {
        const sx = 24 + ((i * 47) % 208)
        const sy = 26 + ((i * 31) % 108)
        ctx.beginPath()
        ctx.ellipse(sx, sy, 4 + (i % 3), 3 + (i % 2), 0.2, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  } else if (species === 'fox') {
    const g = ctx.createLinearGradient(0, 0, 0, 256)
    g.addColorStop(0.0, '#9D3B18')
    g.addColorStop(0.45, '#D45B24')
    g.addColorStop(0.78, '#E68346')
    g.addColorStop(1.0, '#F4EFE6')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 256, 256)
    ctx.strokeStyle = 'rgba(92, 28, 8, 0.20)'
    for (let i = 0; i < 360; i += 1) {
      const x = (i * 67) % 256
      const y = (i * 39) % 256
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + 8, y + 2)
      ctx.stroke()
    }
  } else if (species === 'rabbit') {
    const g = ctx.createLinearGradient(0, 0, 0, 256)
    g.addColorStop(0.0, '#8A7662')
    g.addColorStop(0.45, '#AE9982')
    g.addColorStop(0.80, '#CFC0AC')
    g.addColorStop(1.0, '#EFE9DF')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 256, 256)
    ctx.strokeStyle = 'rgba(58, 46, 36, 0.18)'
    for (let i = 0; i < 400; i += 1) {
      const x = (i * 59) % 256
      const y = (i * 47) % 256
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + 6, y + 3)
      ctx.stroke()
    }
  } else if (species === 'squirrel') {
    const g = ctx.createLinearGradient(0, 0, 0, 256)
    g.addColorStop(0.0, '#824624')
    g.addColorStop(0.5, '#B66A36')
    g.addColorStop(0.82, '#D99E68')
    g.addColorStop(1.0, '#F0DEC8')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 256, 256)
  } else {
    // Giant panda cream-white fluffy fur base
    const g = ctx.createLinearGradient(0, 0, 0, 256)
    g.addColorStop(0.0, '#F5F0E6')
    g.addColorStop(1.0, '#DDD6C7')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 256, 256)
  }

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  disposables.push(tex)
  return tex
}

function createFurMat(sharedUniforms, { map = null, color = '#9A6338', gloss = 0.0 } = {}, disposables) {
  const mat = new THREE.ShaderMaterial({
    vertexShader: ANIMAL_FUR_VERT,
    fragmentShader: ANIMAL_FUR_FRAG,
    uniforms: {
      u_map: { value: map },
      u_hasMap: { value: map ? 1.0 : 0.0 },
      u_baseColor: { value: new THREE.Color(color) },
      u_opacity: sharedUniforms.u_opacity,
      u_tint: sharedUniforms.u_tint,
      u_rimTint: sharedUniforms.u_rimTint,
      u_rimStrength: sharedUniforms.u_rimStrength,
      u_sunDir: sharedUniforms.u_sunDir,
      u_fogColor: sharedUniforms.u_fogColor,
      u_fogDensity: sharedUniforms.u_fogDensity,
      u_gloss: { value: gloss },
    },
    transparent: true,
    depthTest: true,
    depthWrite: true,
    side: THREE.FrontSide,
  })
  disposables.push(mat)
  return mat
}

// Helper for 2-segment articulated quadruped leg (Shoulder/Hip -> Upper -> Knee -> Lower -> Hoof/Paw)
function createJointedLeg(upperLen, lowerLen, topR, midR, botR, upperMat, lowerMat, hoofMat, disposables) {
  const hipPivot = new THREE.Group()

  const upperGeo = new THREE.CylinderGeometry(topR, midR, upperLen, 10)
  upperGeo.translate(0, -upperLen * 0.5, 0)
  const upperMesh = new THREE.Mesh(upperGeo, upperMat)
  hipPivot.add(upperMesh)

  const kneePivot = new THREE.Group()
  kneePivot.position.set(0, -upperLen, 0)
  hipPivot.add(kneePivot)

  const lowerGeo = new THREE.CylinderGeometry(midR * 0.92, botR, lowerLen, 9)
  lowerGeo.translate(0, -lowerLen * 0.5, 0)
  const lowerMesh = new THREE.Mesh(lowerGeo, lowerMat)
  kneePivot.add(lowerMesh)

  const hoofGeo = new THREE.SphereGeometry(botR * 1.25, 8, 8)
  hoofGeo.scale(1.15, 0.72, 1.35)
  hoofGeo.translate(0, -lowerLen, botR * 0.25)
  const hoofMesh = new THREE.Mesh(hoofGeo, hoofMat)
  kneePivot.add(hoofMesh)

  disposables.push(upperGeo, lowerGeo, hoofGeo)
  return { hipPivot, kneePivot }
}

// ============================================================================
// 1. 3D ARTICULATED STAG & FAWN (+Z forward facing!)
// ============================================================================
function build3DDeer(sharedUniforms, { isFawn = false } = {}, disposables) {
  const root = new THREE.Group()
  const scale = isFawn ? 0.80 : 1.12
  const bodyGroup = new THREE.Group()
  bodyGroup.position.y = 0.86
  root.add(bodyGroup)

  const coatTex = createFurCoatTexture(isFawn ? 'fawn' : 'stag', disposables)
  const coatMat = createFurMat(sharedUniforms, { map: coatTex }, disposables)
  const bellyMat = createFurMat(sharedUniforms, { color: '#EADCC6' }, disposables)
  const darkMat = createFurMat(sharedUniforms, { color: '#241B15', gloss: 0.65 }, disposables)
  const antlerMat = createFurMat(sharedUniforms, { color: '#C9B290', gloss: 0.22 }, disposables)

  // Sculpted Torso (+Z front chest, -Z rounded rump)
  const torsoGeo = new THREE.SphereGeometry(0.28, 18, 14)
  torsoGeo.scale(0.84, 0.92, 1.85)
  const torsoMesh = new THREE.Mesh(torsoGeo, coatMat)
  bodyGroup.add(torsoMesh)

  // White rump tail patch
  const tailPivot = new THREE.Group()
  tailPivot.position.set(0, 0.06, -0.50)
  const tailGeo = new THREE.ConeGeometry(0.065, 0.18, 8)
  tailGeo.rotateX(-Math.PI * 0.62)
  tailGeo.translate(0, -0.04, -0.07)
  tailPivot.add(new THREE.Mesh(tailGeo, bellyMat))
  bodyGroup.add(tailPivot)

  // Muscular Neck seated cleanly into chest shoulder -> Head -> Ears -> Antlers
  const neckPivot = new THREE.Group()
  neckPivot.position.set(0, 0.06, 0.33)
  bodyGroup.add(neckPivot)

  const collarGeo = new THREE.SphereGeometry(0.18, 12, 10)
  collarGeo.scale(0.92, 1.0, 1.05)
  neckPivot.add(new THREE.Mesh(collarGeo, coatMat))

  const neckGeo = new THREE.CylinderGeometry(0.092, 0.155, 0.54, 12)
  neckGeo.rotateX(0.32)
  neckGeo.translate(0, 0.23, 0.09)
  neckPivot.add(new THREE.Mesh(neckGeo, coatMat))

  const headPivot = new THREE.Group()
  headPivot.position.set(0, 0.46, 0.16)
  neckPivot.add(headPivot)

  const craniumGeo = new THREE.SphereGeometry(0.12, 14, 12)
  craniumGeo.scale(0.86, 0.92, 1.48)
  craniumGeo.translate(0, 0.02, 0.08)
  headPivot.add(new THREE.Mesh(craniumGeo, coatMat))

  const muzzleGeo = new THREE.CylinderGeometry(0.048, 0.075, 0.18, 10)
  muzzleGeo.rotateX(Math.PI * 0.46)
  muzzleGeo.translate(0, -0.01, 0.22)
  headPivot.add(new THREE.Mesh(muzzleGeo, coatMat))

  const noseGeo = new THREE.SphereGeometry(0.032, 8, 8)
  noseGeo.translate(0, -0.01, 0.31)
  headPivot.add(new THREE.Mesh(noseGeo, darkMat))

  // Glossy eyes & large articulated alert ears
  const eyeGeo = new THREE.SphereGeometry(0.022, 8, 8)
  const earGeo = new THREE.SphereGeometry(0.045, 10, 8)
  earGeo.scale(0.55, 1.85, 0.72)
  earGeo.translate(0, 0.08, 0)

  const leftEarPivot = new THREE.Group()
  leftEarPivot.position.set(-0.075, 0.10, -0.01)
  leftEarPivot.rotation.set(-0.2, 0, 0.55)
  leftEarPivot.add(new THREE.Mesh(earGeo, coatMat))
  headPivot.add(leftEarPivot)

  const rightEarPivot = new THREE.Group()
  rightEarPivot.position.set(0.075, 0.10, -0.01)
  rightEarPivot.rotation.set(-0.2, 0, -0.55)
  rightEarPivot.add(new THREE.Mesh(earGeo, coatMat))
  headPivot.add(rightEarPivot)

  ;[-1, 1].forEach((sx) => {
    const e = new THREE.Mesh(eyeGeo, darkMat)
    e.position.set(sx * 0.084, 0.045, 0.14)
    headPivot.add(e)
  })

  // Branched Stag Antlers
  const antlerParts = []
  if (!isFawn) {
    const addTine = (x0, y0, z0, len, rx, rz, rTop = 0.008, rBot = 0.018) => {
      const g = new THREE.CylinderGeometry(rTop, rBot, len, 7)
      g.translate(0, len * 0.5, 0)
      const m = new THREE.Mesh(g, antlerMat)
      m.position.set(x0, y0, z0)
      m.rotation.set(rx, 0, rz)
      headPivot.add(m)
      antlerParts.push(g)
    }
    ;[-1, 1].forEach((sx) => {
      addTine(sx * 0.048, 0.12, 0.01, 0.34, -0.18, sx * -0.45, 0.012, 0.022)
      addTine(sx * 0.15, 0.28, -0.01, 0.28, 0.12, sx * -0.12, 0.007, 0.014)
      addTine(sx * 0.12, 0.24, 0.03, 0.18, 0.55, sx * -0.18, 0.005, 0.011)
      addTine(sx * 0.17, 0.42, -0.03, 0.17, -0.24, sx * 0.15, 0.005, 0.010)
    })
  }

  // 4 Articulated Legs
  const fl = createJointedLeg(0.42, 0.44, 0.068, 0.042, 0.028, coatMat, coatMat, darkMat, disposables)
  fl.hipPivot.position.set(-0.13, -0.06, 0.30)
  const fr = createJointedLeg(0.42, 0.44, 0.068, 0.042, 0.028, coatMat, coatMat, darkMat, disposables)
  fr.hipPivot.position.set(0.13, -0.06, 0.30)
  const bl = createJointedLeg(0.44, 0.44, 0.078, 0.044, 0.028, coatMat, coatMat, darkMat, disposables)
  bl.hipPivot.position.set(-0.13, -0.04, -0.32)
  const br = createJointedLeg(0.44, 0.44, 0.078, 0.044, 0.028, coatMat, coatMat, darkMat, disposables)
  br.hipPivot.position.set(0.13, -0.04, -0.32)
  bodyGroup.add(fl.hipPivot, fr.hipPivot, bl.hipPivot, br.hipPivot)

  root.scale.setScalar(scale)
  disposables.push(torsoGeo, tailGeo, collarGeo, neckGeo, craniumGeo, muzzleGeo, noseGeo, eyeGeo, earGeo, ...antlerParts)

  return {
    root,
    bodyGroup,
    neckPivot,
    headPivot,
    leftEarPivot,
    rightEarPivot,
    tailPivot,
    legs: { fl, fr, bl, br },
    yaw: 0,
    phaseOffset: Math.random() * 10,
  }
}

// ============================================================================
// 2. 3D ARTICULATED RED FOX (Slinking Stalk + Diagonal Trot + Fluffy Tail!)
// ============================================================================
function build3DFox(sharedUniforms, disposables) {
  const root = new THREE.Group()
  const bodyGroup = new THREE.Group()
  bodyGroup.position.y = 0.48
  root.add(bodyGroup)

  const coatTex = createFurCoatTexture('fox', disposables)
  const coatMat = createFurMat(sharedUniforms, { map: coatTex }, disposables)
  const whiteMat = createFurMat(sharedUniforms, { color: '#F5EFE4' }, disposables)
  const blackStockingMat = createFurMat(sharedUniforms, { color: '#221C1A', gloss: 0.3 }, disposables)

  const torsoGeo = new THREE.SphereGeometry(0.18, 16, 12)
  torsoGeo.scale(0.84, 0.88, 1.95)
  bodyGroup.add(new THREE.Mesh(torsoGeo, coatMat))

  // White chest bib
  const bibGeo = new THREE.SphereGeometry(0.13, 12, 10)
  bibGeo.scale(0.75, 0.92, 0.85)
  bibGeo.translate(0, -0.03, 0.25)
  bodyGroup.add(new THREE.Mesh(bibGeo, whiteMat))

  // Head & Neck
  const neckPivot = new THREE.Group()
  neckPivot.position.set(0, 0.08, 0.30)
  bodyGroup.add(neckPivot)

  const foxNeckGeo = new THREE.CylinderGeometry(0.082, 0.125, 0.24, 12)
  foxNeckGeo.rotateX(0.58)
  foxNeckGeo.translate(0, 0.06, 0.04)
  neckPivot.add(new THREE.Mesh(foxNeckGeo, coatMat))

  const headPivot = new THREE.Group()
  headPivot.position.set(0, 0.13, 0.10)
  neckPivot.add(headPivot)

  const skullGeo = new THREE.SphereGeometry(0.11, 12, 10)
  skullGeo.scale(0.95, 0.85, 1.15)
  headPivot.add(new THREE.Mesh(skullGeo, coatMat))

  const snoutGeo = new THREE.ConeGeometry(0.058, 0.20, 10)
  snoutGeo.rotateX(Math.PI * 0.5)
  snoutGeo.translate(0, -0.02, 0.16)
  headPivot.add(new THREE.Mesh(snoutGeo, coatMat))

  const noseGeo = new THREE.SphereGeometry(0.022, 8, 8)
  noseGeo.translate(0, -0.02, 0.26)
  headPivot.add(new THREE.Mesh(noseGeo, blackStockingMat))

  const earGeo = new THREE.ConeGeometry(0.042, 0.11, 8)
  earGeo.translate(0, 0.055, 0)
  const leftEarPivot = new THREE.Group()
  leftEarPivot.position.set(-0.068, 0.07, -0.01)
  leftEarPivot.rotation.set(0.1, 0, 0.22)
  leftEarPivot.add(new THREE.Mesh(earGeo, blackStockingMat))
  const rightEarPivot = new THREE.Group()
  rightEarPivot.position.set(0.068, 0.07, -0.01)
  rightEarPivot.rotation.set(0.1, 0, -0.22)
  rightEarPivot.add(new THREE.Mesh(earGeo, blackStockingMat))
  headPivot.add(leftEarPivot, rightEarPivot)

  const eyeGeo = new THREE.SphereGeometry(0.018, 8, 8)
  ;[-1, 1].forEach((sx) => {
    const e = new THREE.Mesh(eyeGeo, blackStockingMat)
    e.position.set(sx * 0.065, 0.025, 0.09)
    headPivot.add(e)
  })

  // Large Bushy White-Tipped Fox Tail
  const tailPivot = new THREE.Group()
  tailPivot.position.set(0, 0.04, -0.34)
  bodyGroup.add(tailPivot)

  const tailBodyGeo = new THREE.SphereGeometry(0.105, 14, 10)
  tailBodyGeo.scale(0.82, 0.85, 2.35)
  tailBodyGeo.translate(0, -0.02, -0.24)
  tailPivot.add(new THREE.Mesh(tailBodyGeo, coatMat))

  const tailTipGeo = new THREE.SphereGeometry(0.075, 10, 8)
  tailTipGeo.scale(0.8, 0.8, 1.35)
  tailTipGeo.translate(0, -0.02, -0.49)
  tailPivot.add(new THREE.Mesh(tailTipGeo, whiteMat))

  const fl = createJointedLeg(0.22, 0.24, 0.048, 0.032, 0.022, coatMat, blackStockingMat, blackStockingMat, disposables)
  fl.hipPivot.position.set(-0.095, -0.05, 0.21)
  const fr = createJointedLeg(0.22, 0.24, 0.048, 0.032, 0.022, coatMat, blackStockingMat, blackStockingMat, disposables)
  fr.hipPivot.position.set(0.095, -0.05, 0.21)
  const bl = createJointedLeg(0.23, 0.24, 0.055, 0.032, 0.022, coatMat, blackStockingMat, blackStockingMat, disposables)
  bl.hipPivot.position.set(-0.095, -0.04, -0.22)
  const br = createJointedLeg(0.23, 0.24, 0.055, 0.032, 0.022, coatMat, blackStockingMat, blackStockingMat, disposables)
  br.hipPivot.position.set(0.095, -0.04, -0.22)
  bodyGroup.add(fl.hipPivot, fr.hipPivot, bl.hipPivot, br.hipPivot)

  root.scale.setScalar(1.18)
  disposables.push(torsoGeo, bibGeo, foxNeckGeo, skullGeo, snoutGeo, noseGeo, earGeo, eyeGeo, tailBodyGeo, tailTipGeo)

  return {
    root,
    bodyGroup,
    neckPivot,
    headPivot,
    leftEarPivot,
    rightEarPivot,
    tailPivot,
    legs: { fl, fr, bl, br },
    yaw: 0,
  }
}

// ============================================================================
// 3. 3D ARTICULATED RABBIT (Springing Hind Legs + Tall Twitching Ears!)
// ============================================================================
function build3DRabbit(sharedUniforms, disposables) {
  const root = new THREE.Group()
  const bodyGroup = new THREE.Group()
  bodyGroup.position.y = 0.22
  root.add(bodyGroup)

  const coatTex = createFurCoatTexture('rabbit', disposables)
  const coatMat = createFurMat(sharedUniforms, { map: coatTex }, disposables)
  const whiteMat = createFurMat(sharedUniforms, { color: '#F6F2EA' }, disposables)
  const darkMat = createFurMat(sharedUniforms, { color: '#1A1614', gloss: 0.78 }, disposables)
  const pinkMat = createFurMat(sharedUniforms, { color: '#DF9B9A' }, disposables)

  const torsoGeo = new THREE.SphereGeometry(0.18, 16, 12)
  torsoGeo.scale(0.88, 0.92, 1.38)
  bodyGroup.add(new THREE.Mesh(torsoGeo, coatMat))

  const headPivot = new THREE.Group()
  headPivot.position.set(0, 0.14, 0.18)
  bodyGroup.add(headPivot)

  const headGeo = new THREE.SphereGeometry(0.115, 14, 12)
  headGeo.scale(0.92, 0.92, 1.12)
  headPivot.add(new THREE.Mesh(headGeo, coatMat))

  const noseMesh = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), pinkMat)
  noseMesh.position.set(0, -0.015, 0.125)
  headPivot.add(noseMesh)
  disposables.push(noseMesh.geometry)

  const eyeGeo = new THREE.SphereGeometry(0.02, 8, 8)
  ;[-1, 1].forEach((sx) => {
    const e = new THREE.Mesh(eyeGeo, darkMat)
    e.position.set(sx * 0.082, 0.032, 0.075)
    headPivot.add(e)
  })

  // Tall Hinged Ears
  const earGeo = new THREE.SphereGeometry(0.036, 10, 8)
  earGeo.scale(0.65, 2.85, 0.42)
  earGeo.translate(0, 0.10, 0)

  const leftEarPivot = new THREE.Group()
  leftEarPivot.position.set(-0.048, 0.09, -0.01)
  leftEarPivot.rotation.set(-0.22, 0, 0.18)
  leftEarPivot.add(new THREE.Mesh(earGeo, coatMat))

  const rightEarPivot = new THREE.Group()
  rightEarPivot.position.set(0.048, 0.09, -0.01)
  rightEarPivot.rotation.set(-0.22, 0, -0.18)
  rightEarPivot.add(new THREE.Mesh(earGeo, coatMat))
  headPivot.add(leftEarPivot, rightEarPivot)

  // Cotton-ball Tail
  const tailGeo = new THREE.SphereGeometry(0.058, 10, 8)
  const tailMesh = new THREE.Mesh(tailGeo, whiteMat)
  tailMesh.position.set(0, 0.02, -0.25)
  bodyGroup.add(tailMesh)

  // Hind Haunches + Long Springing Feet & Front Forepaws
  const bl = createJointedLeg(0.14, 0.16, 0.078, 0.048, 0.03, coatMat, coatMat, whiteMat, disposables)
  bl.hipPivot.position.set(-0.12, -0.04, -0.10)
  const br = createJointedLeg(0.14, 0.16, 0.078, 0.048, 0.03, coatMat, coatMat, whiteMat, disposables)
  br.hipPivot.position.set(0.12, -0.04, -0.10)

  const fl = createJointedLeg(0.10, 0.10, 0.036, 0.026, 0.02, coatMat, coatMat, whiteMat, disposables)
  fl.hipPivot.position.set(-0.08, -0.06, 0.14)
  const fr = createJointedLeg(0.10, 0.10, 0.036, 0.026, 0.02, coatMat, coatMat, whiteMat, disposables)
  fr.hipPivot.position.set(0.08, -0.06, 0.14)

  bodyGroup.add(bl.hipPivot, br.hipPivot, fl.hipPivot, fr.hipPivot)
  root.scale.setScalar(1.18)
  disposables.push(torsoGeo, headGeo, eyeGeo, earGeo, tailGeo)

  return {
    root,
    bodyGroup,
    headPivot,
    leftEarPivot,
    rightEarPivot,
    legs: { fl, fr, bl, br },
    yaw: 0,
  }
}

// ============================================================================
// 4. 3D ARTICULATED SQUIRREL (Staccato Bounds + Sit Upright + Plume Tail Whip)
// ============================================================================
function build3DSquirrel(sharedUniforms, disposables) {
  const root = new THREE.Group()
  const bodyGroup = new THREE.Group()
  bodyGroup.position.y = 0.20
  root.add(bodyGroup)

  const coatTex = createFurCoatTexture('squirrel', disposables)
  const coatMat = createFurMat(sharedUniforms, { map: coatTex }, disposables)
  const bellyMat = createFurMat(sharedUniforms, { color: '#F0DEC8' }, disposables)
  const darkMat = createFurMat(sharedUniforms, { color: '#1A1410', gloss: 0.72 }, disposables)
  const acornMat = createFurMat(sharedUniforms, { color: '#6E4C2A', gloss: 0.25 }, disposables)

  const torsoGeo = new THREE.SphereGeometry(0.125, 14, 10)
  torsoGeo.scale(0.84, 0.92, 1.45)
  bodyGroup.add(new THREE.Mesh(torsoGeo, coatMat))

  const headPivot = new THREE.Group()
  headPivot.position.set(0, 0.11, 0.16)
  bodyGroup.add(headPivot)

  const headGeo = new THREE.SphereGeometry(0.082, 12, 10)
  headGeo.scale(0.9, 0.9, 1.1)
  headPivot.add(new THREE.Mesh(headGeo, coatMat))

  const earGeo = new THREE.ConeGeometry(0.025, 0.065, 6)
  earGeo.translate(0, 0.032, 0)
  ;[-1, 1].forEach((sx) => {
    const e = new THREE.Mesh(earGeo, coatMat)
    e.position.set(sx * 0.044, 0.072, -0.01)
    headPivot.add(e)
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), darkMat)
    eye.position.set(sx * 0.062, 0.02, 0.055)
    headPivot.add(eye)
    disposables.push(eye.geometry)
  })

  // Seamless Single-Piece Lofted S-Curve Plume Tail
  const tailPivot = new THREE.Group()
  tailPivot.position.set(0, 0.03, -0.15)
  bodyGroup.add(tailPivot)
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.0, 0.0),
    new THREE.Vector3(0, 0.13, -0.09),
    new THREE.Vector3(0, 0.28, -0.05),
    new THREE.Vector3(0, 0.35, 0.05),
    new THREE.Vector3(0, 0.30, 0.11),
  ])
  const tSegs = 20
  const tRads = 12
  const tPts = tailCurve.getPoints(tSegs)
  const tPos = []
  const tUvs = []
  const tIdx = []
  const sideVec = new THREE.Vector3()
  const axisX = new THREE.Vector3(1, 0, 0)
  for (let i = 0; i <= tSegs; i += 1) {
    const s = i / tSegs
    const p = tPts[i]
    const tg = tailCurve.getTangent(s).normalize()
    sideVec.crossVectors(tg, axisX).normalize()
    const rad = 0.030 + Math.sin(Math.pow(s, 0.65) * Math.PI) * 0.052
    for (let j = 0; j <= tRads; j += 1) {
      const th = (j / tRads) * Math.PI * 2
      tPos.push(
        p.x + Math.cos(th) * rad * 0.72,
        p.y + sideVec.y * Math.sin(th) * rad,
        p.z + sideVec.z * Math.sin(th) * rad
      )
      tUvs.push(s, j / tRads)
    }
  }
  const tStride = tRads + 1
  for (let i = 0; i < tSegs; i += 1) {
    for (let j = 0; j < tRads; j += 1) {
      const a = i * tStride + j
      const b = a + 1
      const c = (i + 1) * tStride + j
      const d = c + 1
      tIdx.push(a, c, b, b, c, d)
    }
  }
  const plumeTailGeo = new THREE.BufferGeometry()
  plumeTailGeo.setAttribute('position', new THREE.Float32BufferAttribute(tPos, 3))
  plumeTailGeo.setAttribute('uv', new THREE.Float32BufferAttribute(tUvs, 2))
  plumeTailGeo.setIndex(tIdx)
  plumeTailGeo.computeVertexNormals()
  tailPivot.add(new THREE.Mesh(plumeTailGeo, coatMat))

  // Front paws + acorn held in paws
  const pawGeo = new THREE.SphereGeometry(0.032, 8, 8)
  pawGeo.scale(0.8, 0.8, 1.4)
  const pawsPivot = new THREE.Group()
  pawsPivot.position.set(0, -0.03, 0.14)
  bodyGroup.add(pawsPivot)
  const lp = new THREE.Mesh(pawGeo, bellyMat)
  lp.position.set(-0.055, 0, 0.03)
  const rp = new THREE.Mesh(pawGeo, bellyMat)
  rp.position.set(0.055, 0, 0.03)
  const acornGeo = new THREE.SphereGeometry(0.035, 8, 8)
  const acornMesh = new THREE.Mesh(acornGeo, acornMat)
  acornMesh.position.set(0, 0.01, 0.06)
  pawsPivot.add(lp, rp, acornMesh)

  const bl = createJointedLeg(0.09, 0.09, 0.046, 0.03, 0.02, coatMat, coatMat, bellyMat, disposables)
  bl.hipPivot.position.set(-0.075, -0.04, -0.09)
  const br = createJointedLeg(0.09, 0.09, 0.046, 0.03, 0.02, coatMat, coatMat, bellyMat, disposables)
  br.hipPivot.position.set(0.075, -0.04, -0.09)
  bodyGroup.add(bl.hipPivot, br.hipPivot)

  root.scale.setScalar(1.36)
  disposables.push(torsoGeo, headGeo, earGeo, plumeTailGeo, pawGeo, acornGeo)

  return {
    root,
    bodyGroup,
    headPivot,
    tailPivot,
    pawsPivot,
    acornMesh,
    legs: { bl, br },
    yaw: 0,
  }
}

// ============================================================================
// 5. 3D ARTICULATED GIANT PANDA (Forest Walk -> Sit Back -> Pull Bamboo!)
// ============================================================================
function build3DPanda(sharedUniforms, disposables) {
  const root = new THREE.Group()
  const bodyGroup = new THREE.Group()
  bodyGroup.position.y = 0.62
  root.add(bodyGroup)

  const creamTex = createFurCoatTexture('panda', disposables)
  const whiteFur = createFurMat(sharedUniforms, { map: creamTex }, disposables)
  const blackFur = createFurMat(sharedUniforms, { color: '#171A19', gloss: 0.16 }, disposables)
  const bambooMat = createFurMat(sharedUniforms, { color: '#4E8F43', gloss: 0.2 }, disposables)
  const eyeMat = createFurMat(sharedUniforms, { color: '#101211', gloss: 0.85 }, disposables)

  const torsoGeo = new THREE.SphereGeometry(0.42, 18, 14)
  torsoGeo.scale(0.92, 0.90, 1.32)
  bodyGroup.add(new THREE.Mesh(torsoGeo, whiteFur))

  // Iconic Black Shoulder Saddle across front chest
  const saddleGeo = new THREE.CylinderGeometry(0.39, 0.41, 0.34, 16)
  saddleGeo.rotateX(Math.PI * 0.5)
  saddleGeo.scale(0.94, 0.92, 1.0)
  saddleGeo.translate(0, 0.02, 0.22)
  bodyGroup.add(new THREE.Mesh(saddleGeo, blackFur))

  // Round Panda Head + Black Ears & Eye Patches
  const headPivot = new THREE.Group()
  headPivot.position.set(0, 0.24, 0.46)
  bodyGroup.add(headPivot)

  const headGeo = new THREE.SphereGeometry(0.28, 16, 14)
  headGeo.scale(1.06, 0.96, 1.02)
  headPivot.add(new THREE.Mesh(headGeo, whiteFur))

  const snoutGeo = new THREE.SphereGeometry(0.11, 10, 10)
  snoutGeo.scale(1.1, 0.82, 0.95)
  snoutGeo.translate(0, -0.06, 0.22)
  headPivot.add(new THREE.Mesh(snoutGeo, whiteFur))

  const noseMesh = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), eyeMat)
  noseMesh.position.set(0, -0.03, 0.32)
  headPivot.add(noseMesh)
  disposables.push(noseMesh.geometry)

  const earGeo = new THREE.SphereGeometry(0.095, 10, 8)
  const patchGeo = new THREE.SphereGeometry(0.062, 10, 8)
  patchGeo.scale(0.9, 1.25, 0.45)
  ;[-1, 1].forEach((sx) => {
    const ear = new THREE.Mesh(earGeo, blackFur)
    ear.position.set(sx * 0.22, 0.22, -0.02)
    headPivot.add(ear)
    const patch = new THREE.Mesh(patchGeo, blackFur)
    patch.position.set(sx * 0.105, 0.04, 0.235)
    patch.rotation.z = sx * -0.25
    headPivot.add(patch)
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), eyeMat)
    eye.position.set(sx * 0.105, 0.045, 0.262)
    headPivot.add(eye)
    disposables.push(eye.geometry)
  })

  // Chunky Articulated Black Bear Limbs
  const fl = createJointedLeg(0.28, 0.24, 0.125, 0.10, 0.088, blackFur, blackFur, blackFur, disposables)
  fl.hipPivot.position.set(-0.24, -0.10, 0.24)
  const fr = createJointedLeg(0.28, 0.24, 0.125, 0.10, 0.088, blackFur, blackFur, blackFur, disposables)
  fr.hipPivot.position.set(0.24, -0.10, 0.24)
  const bl = createJointedLeg(0.26, 0.24, 0.135, 0.105, 0.092, blackFur, blackFur, blackFur, disposables)
  bl.hipPivot.position.set(-0.24, -0.10, -0.28)
  const br = createJointedLeg(0.26, 0.24, 0.135, 0.105, 0.092, blackFur, blackFur, blackFur, disposables)
  br.hipPivot.position.set(0.24, -0.10, -0.28)
  bodyGroup.add(fl.hipPivot, fr.hipPivot, bl.hipPivot, br.hipPivot)

  // Green Segmented Bamboo Stalk held near left forepaw when sitting
  const bambooGeo = new THREE.CylinderGeometry(0.028, 0.032, 0.85, 8)
  bambooGeo.rotateZ(0.42)
  const bambooMesh = new THREE.Mesh(bambooGeo, bambooMat)
  bambooMesh.position.set(-0.18, 0.08, 0.42)
  fl.hipPivot.add(bambooMesh)

  root.scale.setScalar(1.22)
  disposables.push(torsoGeo, saddleGeo, headGeo, snoutGeo, earGeo, patchGeo, bambooGeo)

  return {
    root,
    bodyGroup,
    headPivot,
    bambooMesh,
    legs: { fl, fr, bl, br },
    yaw: 0,
  }
}

// ============================================================================
// GAIT ANIMATORS & SMOOTH 3D ORIENTATION
// ============================================================================
function steerYawAndPlace(animal, x, z, dir, alertGlance, dt, liftY = 0, slope = 0) {
  const groundY = meadowGroundHeight(x, z - 4)
  animal.root.position.set(x, groundY + liftY, z)
  // Facing +Z when yaw=0 -> right (+X) is +Math.PI/2, left (-X) is -Math.PI/2
  const baseYaw = dir >= 0 ? Math.PI * 0.5 - 0.18 : -Math.PI * 0.5 + 0.18
  const targetYaw = baseYaw + (dir >= 0 ? alertGlance : -alertGlance)
  let delta = targetYaw - animal.yaw
  while (delta > Math.PI) delta -= Math.PI * 2
  while (delta < -Math.PI) delta += Math.PI * 2
  animal.yaw += delta * Math.min(1.0, dt * 6.5)
  animal.root.rotation.y = animal.yaw
  animal.bodyGroup.rotation.x = slope
}

function animateQuadrupedWalk(legs, phase, amp, bounceOut = { y: 0 }) {
  if (amp < 0.02) {
    Object.values(legs).forEach((l) => {
      l.hipPivot.rotation.x *= 0.86
      l.kneePivot.rotation.x *= 0.86
    })
    bounceOut.y = 0
    return
  }
  const applyLeg = (leg, offset, kneeDir = 1) => {
    const c = Math.sin(phase + offset)
    const swing = Math.max(0, Math.cos(phase + offset))
    leg.hipPivot.rotation.x = c * 0.48 * amp
    leg.kneePivot.rotation.x = swing * 0.62 * amp * kneeDir
  }
  applyLeg(legs.fl, 0, -1)
  applyLeg(legs.br, 0.2, 1)
  applyLeg(legs.fr, Math.PI, -1)
  applyLeg(legs.bl, Math.PI + 0.2, 1)
  bounceOut.y = Math.abs(Math.sin(phase)) * 0.032 * amp
}

// ============================================================================
// MAIN EXPORTED SCENE CONTROLLER (Meadow + Forest 3D Skeletal Animals)
// ============================================================================
export function createSkeletalAnimals3D(scene, disposables) {
  const makeUniformSet = (tintHex, rimHex, rimStrength) => ({
    u_opacity: { value: 1.0 },
    u_tint: { value: new THREE.Color(tintHex) },
    u_rimTint: { value: new THREE.Color(rimHex) },
    u_rimStrength: { value: rimStrength },
    u_sunDir: { value: new THREE.Vector3(0.55, 0.42, -0.72) },
    u_fogColor: { value: new THREE.Color('#B4A476') },
    u_fogDensity: { value: 0.0085 },
  })
  const meadowUniforms = makeUniformSet('#E4D2B8', '#FFD878', 0.38)
  const forestUniforms = makeUniformSet('#AECFC0', '#5CE0AA', 0.52)

  // Soft Ground AO Disc Texture
  const aoC = document.createElement('canvas')
  aoC.width = 64
  aoC.height = 64
  const aoCtx = aoC.getContext('2d')
  const aoGrad = aoCtx.createRadialGradient(32, 32, 2, 32, 32, 30)
  aoGrad.addColorStop(0, 'rgba(5, 11, 7, 0.68)')
  aoGrad.addColorStop(0.65, 'rgba(5, 11, 7, 0.22)')
  aoGrad.addColorStop(1, 'rgba(5, 11, 7, 0)')
  aoCtx.fillStyle = aoGrad
  aoCtx.fillRect(0, 0, 64, 64)
  const aoTex = new THREE.CanvasTexture(aoC)
  const aoGeo = new THREE.PlaneGeometry(1.15, 0.85)
  aoGeo.rotateX(-Math.PI / 2)
  disposables.push(aoTex, aoGeo)

  const addGroundShadow = (animal, sx, sz) => {
    const sm = new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false, opacity: 0.6 })
    const m = new THREE.Mesh(aoGeo, sm)
    m.position.y = 0.03
    m.scale.set(sx, 1, sz)
    m.renderOrder = 3
    animal.root.add(m)
    animal.shadowMat = sm
    disposables.push(sm)
  }

  // Biome 1 Meadow 3D Herd
  const mStag = build3DDeer(meadowUniforms, { isFawn: false }, disposables)
  const mFawn = build3DDeer(meadowUniforms, { isFawn: true }, disposables)
  const mFox = build3DFox(meadowUniforms, disposables)
  const mRabbit = build3DRabbit(meadowUniforms, disposables)
  const mSquirrel = build3DSquirrel(meadowUniforms, disposables)
  ;[mStag, mFawn, mFox, mRabbit, mSquirrel].forEach((a) => scene.add(a.root))
  addGroundShadow(mStag, 1.0, 1.35)
  addGroundShadow(mFawn, 0.72, 0.95)
  addGroundShadow(mFox, 0.65, 1.05)
  addGroundShadow(mRabbit, 0.45, 0.55)
  addGroundShadow(mSquirrel, 0.36, 0.45)

  // Biome 2 Forest 3D Animals
  const fPanda = build3DPanda(forestUniforms, disposables)
  const fStag = build3DDeer(forestUniforms, { isFawn: false }, disposables)
  const fFawn = build3DDeer(forestUniforms, { isFawn: true }, disposables)
  const fFox = build3DFox(forestUniforms, disposables)
  const fRabbit = build3DRabbit(forestUniforms, disposables)
  const fSquirrel = build3DSquirrel(forestUniforms, disposables)
  ;[fPanda, fStag, fFawn, fFox, fRabbit, fSquirrel].forEach((a) => scene.add(a.root))
  addGroundShadow(fPanda, 1.05, 1.15)
  addGroundShadow(fStag, 1.0, 1.35)
  addGroundShadow(fFawn, 0.72, 0.95)
  addGroundShadow(fFox, 0.65, 1.05)
  addGroundShadow(fRabbit, 0.45, 0.55)
  addGroundShadow(fSquirrel, 0.36, 0.45)

  const bounce = { y: 0 }

  // Update Deer pair helper
  const updateDeer = (stag, fawn, t, dt, minX, maxX, zStag, zFawn, phase) => {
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
    const walking = (walkRight || walkLeft) ? 1.0 : 0.0
    animateQuadrupedWalk(stag.legs, t * 5.8, walking, bounce)
    steerYawAndPlace(stag, sx, zStag, dir, scanRight ? Math.sin(t * 2.2) * 0.45 : 0.05, dt, bounce.y)

    const grazeAng = grazeRight || cyc >= 0.92
      ? Math.sin(((grazeRight ? (cyc - 0.42) / 0.10 : (cyc - 0.92) / 0.08)) * Math.PI) * 0.92
      : 0
    stag.neckPivot.rotation.x = grazeAng
    stag.headPivot.rotation.x = grazeAng * 0.35 + (walking * Math.sin(t * 5.8) * 0.06)
    stag.headPivot.rotation.y = scanRight ? Math.sin(t * 2.4) * 0.42 : Math.sin(t * 1.1) * 0.08
    stag.leftEarPivot.rotation.z = 0.55 + Math.pow(Math.max(0, Math.sin(t * 11.0)), 4) * 0.25
    stag.rightEarPivot.rotation.z = -0.55 - Math.pow(Math.max(0, Math.sin(t * 11.0 + 0.6)), 4) * 0.25
    stag.tailPivot.rotation.x = Math.sin(t * 6.5) * 0.12

    // Playful Fawn follows near stag with occasional joyful 4-leg pronk spring!
    const fCyc = ((t + phase + 2.8) / 20.0) % 1.0
    const fDir = fCyc < 0.5 ? 1 : -1
    const fWalk = (fCyc < 0.40 || (fCyc >= 0.52 && fCyc < 0.92)) ? 1.0 : 0.0
    const fnX = fCyc < 0.40 ? fCyc / 0.40 : fCyc < 0.52 ? 1 : fCyc < 0.92 ? 1 - (fCyc - 0.52) / 0.40 : 0
    const fx = (minX + 0.3) + (maxX - minX - 1.2) * (fnX * fnX * (3 - 2 * fnX))
    const pronkWin = Math.abs(fCyc - 0.22) < 0.045 || Math.abs(fCyc - 0.72) < 0.045
    const pronkP = pronkWin ? ((fCyc % 0.5) - 0.175) / 0.09 : 0
    const pronkY = pronkWin ? Math.sin(THREE.MathUtils.clamp(pronkP, 0, 1) * Math.PI) * 0.36 : 0
    animateQuadrupedWalk(fawn.legs, t * 7.4, pronkWin ? 0.2 : fWalk, bounce)
    if (pronkWin) {
      fawn.legs.fl.hipPivot.rotation.x = -0.55
      fawn.legs.fr.hipPivot.rotation.x = -0.55
      fawn.legs.bl.hipPivot.rotation.x = 0.55
      fawn.legs.br.hipPivot.rotation.x = 0.55
    }
    steerYawAndPlace(fawn, fx, zFawn, fDir, Math.sin(t * 2.0) * 0.12, dt, bounce.y + pronkY, pronkWin ? -0.16 : 0)
    fawn.neckPivot.rotation.x = fWalk < 0.5 ? 0.55 * Math.max(0, Math.sin(t * 3.0)) : 0
    fawn.tailPivot.rotation.x = Math.sin(t * 9.0) * 0.22
  }

  // Update Red Fox (trot -> belly stealth crouch -> high leap pounce!)
  const updateFox = (fox, t, dt, minX, maxX, zPos, phase) => {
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
      // Stalk crouch low into grass
      normX = 0.62 + ((cyc - 0.30) / 0.10) * 0.06
      dir = 1
      crouch = 0.16
      trotAmp = 0.25
    } else if (cyc < 0.48) {
      // High springing pounce arc!
      const p = (cyc - 0.40) / 0.08
      normX = 0.68 + p * 0.32
      dir = 1
      liftY = Math.sin(p * Math.PI) * 0.62
      pitch = -Math.cos(p * Math.PI) * 0.45
      fox.legs.fl.hipPivot.rotation.x = -0.82
      fox.legs.fr.hipPivot.rotation.x = -0.76
      fox.legs.bl.hipPivot.rotation.x = 0.78
      fox.legs.br.hipPivot.rotation.x = 0.84
    } else if (cyc < 0.56) {
      normX = 1.0
      dir = 1
      fox.neckPivot.rotation.x = 0.48
    } else if (cyc < 0.90) {
      normX = 1.0 - (cyc - 0.56) / 0.34
      dir = -1
      trotAmp = 1.05
    } else {
      normX = 0.0
      dir = -1
    }

    if (cyc < 0.40 || cyc >= 0.48) {
      fox.neckPivot.rotation.x = crouch * 1.4
      animateQuadrupedWalk(fox.legs, t * 9.5, trotAmp, bounce)
    }
    const fx = minX + (maxX - minX) * normX
    steerYawAndPlace(fox, fx, zPos, dir, cyc >= 0.90 ? Math.sin(t * 2.5) * 0.4 : 0, dt, liftY + bounce.y - crouch, pitch)
    fox.tailPivot.rotation.x = -0.15 + Math.sin(t * 6.0) * 0.14
    fox.tailPivot.rotation.y = Math.cos(t * 5.2) * (crouch > 0 ? 0.38 : 0.16)
    fox.headPivot.rotation.y = cyc >= 0.90 ? Math.sin(t * 3.0) * 0.45 : 0
  }

  // Update Rabbit (discrete parabolic kicks with hind leg extension + upright ear scan!)
  const updateRabbit = (rab, t, dt, minX, maxX, zPos, phase, mouseWorldX) => {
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
        // Coil crouch before launch
        const c = u / 0.18
        pitch = 0.18 * c
        rab.legs.bl.hipPivot.rotation.x = -0.55 * c
        rab.legs.br.hipPivot.rotation.x = -0.55 * c
      } else if (u < 0.80) {
        // Full airborne parabolic kick!
        const h = (u - 0.18) / 0.62
        sf = h * h * (3 - 2 * h)
        liftY = Math.sin(h * Math.PI) * 0.46
        pitch = -Math.cos(h * Math.PI) * 0.38
        const ext = Math.sin(h * Math.PI)
        rab.legs.bl.hipPivot.rotation.x = ext * 0.95
        rab.legs.br.hipPivot.rotation.x = ext * 0.95
        rab.legs.fl.hipPivot.rotation.x = -ext * 0.72
        rab.legs.fr.hipPivot.rotation.x = -ext * 0.72
      } else {
        // Cushion land & tuck
        const l = (u - 0.80) / 0.20
        sf = 1.0
        pitch = Math.sin(l * Math.PI) * 0.22
        rab.legs.bl.hipPivot.rotation.x = -0.35
        rab.legs.br.hipPivot.rotation.x = -0.35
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
      pitch = -0.28
      rab.legs.fl.hipPivot.rotation.x = 0.32
      rab.legs.fr.hipPivot.rotation.x = 0.32
      rab.legs.bl.hipPivot.rotation.x = -0.22
      rab.legs.br.hipPivot.rotation.x = -0.22
    }

    const rx = minX + (maxX - minX) * normX
    steerYawAndPlace(rab, rx, zPos, dir, uprightSit > 0.5 ? Math.sin(t * 2.8) * 0.55 : 0, dt, liftY, pitch)
    rab.headPivot.rotation.y = uprightSit > 0.5 ? Math.sin(t * 3.4) * 0.48 : 0
    rab.headPivot.rotation.x = uprightSit > 0.5 ? Math.sin(t * 12.0) * 0.08 : 0.12
    const twitch = (uprightSit > 0.5 || spooked) ? Math.pow(Math.max(0, Math.sin(t * 15.0)), 4) * 0.35 : 0.05
    rab.leftEarPivot.rotation.x = -0.22 - twitch
    rab.rightEarPivot.rotation.x = -0.22 - twitch * 0.85
    if (rab.shadowMat) rab.shadowMat.opacity = 0.62 * Math.max(0.28, 1 - liftY * 1.35)
  }

  // Update Squirrel (staccato dart hops + sit upright nibbling acorn + plume tail whip)
  const updateSquirrel = (sq, t, dt, minX, maxX, zPos, phase) => {
    const cyc = ((t + phase) / 10.5) % 1.0
    let normX = 0
    let dir = 1
    let liftY = 0
    let sitPose = 0
    let tailWhip = 0

    if (cyc < 0.18) {
      const p = cyc / 0.18
      normX = p * 0.55
      liftY = Math.abs(Math.sin(p * Math.PI * 2)) * 0.22
      dir = 1
    } else if (cyc < 0.38) {
      normX = 0.55
      dir = 1
      sitPose = 1.0
      tailWhip = Math.sin(t * 11.0) * 0.42
    } else if (cyc < 0.52) {
      const p = (cyc - 0.38) / 0.14
      normX = 0.55 + p * 0.45
      liftY = Math.abs(Math.sin(p * Math.PI * 2)) * 0.24
      dir = 1
    } else if (cyc < 0.72) {
      normX = 1.0 - ((cyc - 0.52) / 0.20) * 0.6
      liftY = Math.abs(Math.sin(((cyc - 0.52) / 0.20) * Math.PI * 3)) * 0.20
      dir = -1
    } else if (cyc < 0.88) {
      normX = 0.40
      dir = -1
      sitPose = 1.0
      tailWhip = Math.cos(t * 10.0) * 0.48
    } else {
      normX = 0.40 * (1 - (cyc - 0.88) / 0.12)
      liftY = Math.abs(Math.sin(((cyc - 0.88) / 0.12) * Math.PI * 2)) * 0.18
      dir = -1
    }

    const pitch = sitPose > 0.5 ? -0.62 : (liftY > 0.05 ? -0.15 : 0.1)
    const sx = minX + (maxX - minX) * normX
    steerYawAndPlace(sq, sx, zPos, dir, sitPose > 0.5 ? 0.38 : 0, dt, liftY, pitch)
    sq.pawsPivot.position.y = sitPose > 0.5 ? 0.06 + Math.sin(t * 16.0) * 0.025 : -0.05
    sq.acornMesh.visible = sitPose > 0.5
    sq.headPivot.rotation.x = sitPose > 0.5 ? 0.35 + Math.sin(t * 16.0) * 0.10 : 0.0
    sq.tailPivot.rotation.x = (sitPose > 0.5 ? 0.55 : -0.15) + tailWhip
    sq.legs.bl.hipPivot.rotation.x = liftY > 0.05 ? Math.sin(t * 18.0) * 0.6 : 0
    sq.legs.br.hipPivot.rotation.x = liftY > 0.05 ? Math.sin(t * 18.0) * 0.6 : 0
  }

  // Update Giant Panda (sit up munching green bamboo -> walk calmly between clumps!)
  const updatePanda = (panda, t, dt) => {
    const cyc = (t * 0.055) % 1.0
    const sitFirst = cyc < 0.46
    const walkA = cyc >= 0.46 && cyc < 0.72
    const walkB = cyc >= 0.72
    const dir = cyc < 0.72 ? 1 : -1

    let px = -3.85
    if (sitFirst) px = -3.85
    else if (walkA) px = -3.85 + ((cyc - 0.46) / 0.26) * 1.45
    else px = -2.40 - ((cyc - 0.72) / 0.28) * 1.45

    const walking = !sitFirst ? 1.0 : 0.0
    animateQuadrupedWalk(panda.legs, t * 4.4, walking, bounce)
    const sitPitch = sitFirst ? -0.45 : 0.0
    steerYawAndPlace(panda, px, -9.85, dir, sitFirst ? 0.55 : 0.1, dt, sitFirst ? -0.08 : bounce.y, sitPitch)

    if (sitFirst) {
      panda.legs.fl.hipPivot.rotation.x = -0.82 + Math.sin(t * 3.8) * 0.18
      panda.legs.fr.hipPivot.rotation.x = -0.70 + Math.cos(t * 2.5) * 0.12
      panda.legs.bl.hipPivot.rotation.x = -0.55
      panda.legs.br.hipPivot.rotation.x = -0.55
      panda.bambooMesh.visible = true
      panda.headPivot.rotation.x = 0.28 + Math.sin(t * 5.2) * 0.12
      panda.headPivot.rotation.y = -0.18 + Math.sin(t * 1.4) * 0.25
    } else {
      panda.bambooMesh.visible = false
      panda.headPivot.rotation.x = 0.06
      panda.headPivot.rotation.y = Math.sin(t * 1.8) * 0.12
    }
  }

  const meadowRoots = [mStag.root, mFawn.root, mFox.root, mRabbit.root, mSquirrel.root]
  const forestRoots = [fPanda.root, fStag.root, fFawn.root, fFox.root, fRabbit.root, fSquirrel.root]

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
      updateDeer(mStag, mFawn, t, dt, -0.4, 4.2, 0.85, 0.45, 2.0)
      updateFox(mFox, t, dt, -2.1, 2.2, 1.35, 3.5)
      updateRabbit(mRabbit, t, dt, -1.8, 1.5, 1.75, 1.2, mouseWorldX)
      updateSquirrel(mSquirrel, t, dt, -3.4, -1.3, 2.15, 3.5)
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
      updatePanda(fPanda, t, dt)
      updateDeer(fStag, fFawn, t, dt, 0.8, 4.4, -10.3, -9.15, 4.5)
      updateFox(fFox, t, dt, -1.4, 1.8, -7.25, 2.2)
      updateRabbit(fRabbit, t, dt, -2.2, 1.2, -8.55, 7.5, mouseWorldX)
      updateSquirrel(fSquirrel, t, dt, 1.4, 3.3, -7.75, 1.5)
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
