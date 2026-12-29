import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { CSM } from 'three/addons/csm/CSM.js'
import { N8AOPass } from 'n8ao'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { loadWorldAssets } from '../world/assets'
import { getWindGust } from '../utils/windPhysics'
import { getNormalizedBiomeWeights } from '../constants/motionConfig'
import {
  buildEZNatureForest,
  createBoidsFlock,
  createCoastalRadialOcean,
  createDisplacedTerrainAndCliffs,
  createLODInstancedMeadow,
  createSkyAndVolumetricAtmosphere,
  curlNoise2D,
  stepBoidsFlock,
} from '../utils/threeBiomes'
import {
  createBarkPattern,
  createCanvasGrassField,
  createHeroTrees,
  createMistyForestTrees,
  createRealisticCanopyStamps,
  drawCanvas2DBackdrop,
  drawMistyForestTree,
  drawRainOverlay2D,
  drawRealisticHeroTree,
} from '../utils/realisticBackdrop'
import { createRainParticleSystem } from '../utils/proceduralGeo'

// ============================================================================
// CUSTOM LINEAR-SPACE GRADING + VELOCITY BLUR + DITHERING PASS (Before OutputPass)
// ============================================================================
const PostColorAndBlurShader = {
  uniforms: {
    tDiffuse: { value: null },
    u_time: { value: 0 },
    u_scroll: { value: 0 },
    u_velocity: { value: 0 },
    u_calm: { value: 0 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float u_time;
    uniform float u_scroll;
    uniform float u_velocity;
    uniform float u_calm;
    varying vec2 vUv;

    float ignDither(vec2 p) {
      vec3 magic = vec3(0.06711056, 0.00583715, 52.9829189);
      return fract(magic.z * fract(dot(p, magic.xy)));
    }

    void main() {
      vec2 uv = vUv;
      float vel = (1.0 - u_calm) * clamp(u_velocity, -1.0, 1.0);
      float blurAmt = abs(vel) * 0.013;

      vec3 col = texture2D(tDiffuse, uv).rgb;
      if (blurAmt > 0.0005) {
        vec2 dir = (uv - 0.5) * 0.38 + vec2(0.0, sign(vel) * 0.85);
        vec3 acc = col;
        float wSum = 1.0;
        for (int i = -3; i <= 3; i++) {
          if (i == 0) continue;
          float fi = float(i) / 3.0;
          vec2 suv = clamp(uv + dir * fi * blurAmt, 0.002, 0.998);
          float w = 1.0 - abs(fi) * 0.45;
          acc += texture2D(tDiffuse, suv).rgb * w;
          wSum += w;
        }
        col = acc / wSum;
      }

      float b1 = 1.0 - smoothstep(0.24, 0.39, u_scroll);
      float b23 = 1.0 - b1;
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));

      vec3 goldenShadow = vec3(0.10, 0.14, 0.21);
      vec3 goldenHigh = vec3(1.05, 0.97, 0.85);
      vec3 g1 = mix(col, mix(col, goldenShadow, 0.16), 1.0 - smoothstep(0.0, 0.35, luma));
      g1 = mix(g1, g1 * goldenHigh, smoothstep(0.45, 0.95, luma) * 0.42);

      vec3 noctShadow = vec3(0.03, 0.08, 0.12);
      vec3 noctMid = vec3(0.89, 0.99, 0.96);
      vec3 noctHigh = vec3(1.09, 0.90, 0.66);
      vec3 g2 = mix(col, noctShadow, (1.0 - smoothstep(0.0, 0.36, luma)) * 0.20);
      g2 = mix(g2 * noctMid, g2 * noctHigh, smoothstep(0.55, 0.98, luma));

      col = mix(g1, g2, b23);

      // Subtle vignette + IGN dithering & film grain to eliminate sky/fog banding
      float vignette = smoothstep(1.22, 0.35, length((uv - 0.5) * vec2(1.10, 0.95)));
      col *= mix(0.84, 1.0, vignette);
      float grain = ignDither(gl_FragCoord.xy + fract(u_time) * 24.0) - 0.5;
      col += grain / 150.0;

      gl_FragColor = vec4(max(col, 0.0), 1.0);
    }
  `,
}

// ============================================================================
// VOLUMETRIC MIST BILLBOARD SHADER (BIOME 2)
// ============================================================================
const MIST_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const MIST_FRAG = `
  uniform float u_time;
  uniform float u_opacity;
  uniform float u_seed;
  varying vec2 vUv;

  float h21(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  float n2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x),
      mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  void main() {
    if (u_opacity <= 0.01) discard;
    vec2 p = vec2(vUv.x * 3.4 - u_time * 0.14 + u_seed, vUv.y * 2.2);
    float m = n2(p) * 0.65 + n2(p * 2.2 + 3.1) * 0.35;
    float edgeX = pow(sin(vUv.x * 3.14159265), 1.6);
    float edgeY = smoothstep(0.02, 0.48, vUv.y) * smoothstep(0.98, 0.36, vUv.y);
    gl_FragColor = vec4(vec3(0.42, 0.68, 0.58), m * edgeX * edgeY * u_opacity * 0.26);
  }
`

function drawDeerSilhouette(ctx, x, groundY, walkPhase, grazeMix, alpha) {
  if (alpha <= 0.01) return
  ctx.save()
  ctx.translate(x, groundY)
  ctx.globalAlpha = alpha
  ctx.fillStyle = '#071711'

  const strideA = Math.sin(walkPhase) * 8 * (1 - grazeMix)
  const strideB = Math.sin(walkPhase + Math.PI) * 8 * (1 - grazeMix)
  const neckDrop = grazeMix * 17

  ctx.lineCap = 'round'
  ctx.lineWidth = 3.2
  ctx.strokeStyle = '#071711'
  const legPairs = [
    [-16, -24, -18 + strideA],
    [-12, -24, -10 + strideB],
    [13, -24, 14 + strideB],
    [17, -24, 18 + strideA],
  ]
  for (const [lx, top, footX] of legPairs) {
    ctx.beginPath()
    ctx.moveTo(lx, top)
    ctx.lineTo((lx + footX) * 0.5 + 1.5, -12)
    ctx.lineTo(footX, 0)
    ctx.stroke()
  }

  ctx.beginPath()
  ctx.ellipse(0, -28, 22, 9.5, -0.04, 0, Math.PI * 2)
  ctx.fill()

  const headX = 27 + grazeMix * 7
  const headY = -44 + neckDrop
  ctx.lineWidth = 6.5
  ctx.beginPath()
  ctx.moveTo(15, -31)
  ctx.quadraticCurveTo(22, -37 + neckDrop * 0.4, headX, headY)
  ctx.stroke()

  ctx.beginPath()
  ctx.ellipse(headX + 5, headY + 1, 8.5, 4.5, grazeMix * 0.5, 0, Math.PI * 2)
  ctx.fill()

  ctx.lineWidth = 1.6
  ctx.beginPath()
  ctx.moveTo(headX + 1, headY - 3)
  ctx.lineTo(headX - 3, headY - 14)
  ctx.moveTo(headX - 1, headY - 8)
  ctx.lineTo(headX + 4, headY - 12)
  ctx.moveTo(headX - 3, headY - 11)
  ctx.lineTo(headX - 7, headY - 16)
  ctx.stroke()
  ctx.restore()
}

export function NatureWorldCanvas({
  scrollProgressRef,
  scrollVelocityRef,
  quality = 'high',
  motionMode = 'full',
  onStatusMeta,
}) {
  const glContainerRef = useRef(null)
  const overlayCanvasRef = useRef(null)
  const qualityRef = useRef(quality)
  const motionModeRef = useRef(motionMode)

  useEffect(() => {
    qualityRef.current = quality
  }, [quality])

  useEffect(() => {
    motionModeRef.current = motionMode
  }, [motionMode])

  useEffect(() => {
    const glContainer = glContainerRef.current
    const canvas = overlayCanvasRef.current
    if (!glContainer || !canvas) return
    const ctx2d = canvas.getContext('2d')
    if (!ctx2d) return

    let rafId = 0
    let renderer = null
    let composer = null
    let n8aoPass = null
    let bloomPass = null
    let smaaPass = null
    let postPass = null
    let csm = null
    let worldAssets = null
    let glCanvas = null
    let useCanvasFallback = true
    let contextLost = false
    const disposables = []

    const mouse = { x: 0.5, y: 0.5, px: -999, py: -999, vx: 0, vy: 0 }
    const handlePointerMove = (e) => {
      if (mouse.px > -500) {
        mouse.vx = Math.max(-28, Math.min(28, e.clientX - mouse.px))
        mouse.vy = Math.max(-28, Math.min(28, e.clientY - mouse.py))
      }
      mouse.px = e.clientX
      mouse.py = e.clientY
      mouse.x = e.clientX / Math.max(1, window.innerWidth)
      mouse.y = 1.0 - e.clientY / Math.max(1, window.innerHeight)
    }
    window.addEventListener('pointermove', handlePointerMove, { passive: true })

    // Overlay particles (Curl-Noise Wind Ribbons, Leaves/Seeds, Boids Birds, Fireflies, Rain)
    const windRibbons = Array.from({ length: 8 }, (_, i) => ({
      x: ((i * 220) % 1600) - 200,
      yFrac: 0.14 + (i % 6) * 0.115,
      len: 195 + (i % 4) * 55,
      baseSpeed: 2.2 + (i % 5) * 0.52,
      amp: 11 + (i % 3) * 8,
      phase: i * 0.9,
      alpha: 0.22 + (i % 4) * 0.055,
      dashCycle: i * 1.4,
    }))

    const particles = Array.from({ length: 48 }, (_, i) => ({
      kind: i < 34 ? 'leaf' : 'seed',
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      vx: 0.4 + Math.random() * 0.7,
      vy: i < 34 ? 0.32 + Math.random() * 0.55 : 0.06 + Math.random() * 0.20,
      size: i < 34 ? 5.2 + Math.random() * 4.8 : 5 + Math.random() * 3.5,
      yaw: Math.random() * Math.PI * 2,
      pitch: Math.random() * Math.PI * 2,
      roll: Math.random() * Math.PI * 2,
      spinYaw: (Math.random() - 0.5) * 0.06,
      spinPitch: (Math.random() - 0.5) * 0.075,
      spinRoll: (Math.random() - 0.5) * 0.04,
      color: i % 4 === 0 ? '#4D7C0F' : i % 4 === 1 ? '#B45309' : i % 4 === 2 ? '#3F6212' : '#CA8A04',
    }))

    const boidsFlock = createBoidsFlock(12)
    const fireflies = Array.from({ length: 32 }, (_, i) => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: 1.4 + Math.random() * 2.1,
      vy: -0.22 - Math.random() * 0.34,
      phase: Math.random() * Math.PI * 2,
      color: i % 3 === 0 ? '134, 239, 172' : '245, 196, 81',
    }))
    const canvasRainDrops = Array.from({ length: 72 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      len: 14 + Math.random() * 20,
      speed: 9 + Math.random() * 8,
      depth: 0.2 + Math.random() * 0.8,
      phase: Math.random(),
    }))

    let fallbackAssets = null
    const ensureFallbackAssets = () => {
      if (fallbackAssets) return fallbackAssets
      fallbackAssets = {
        foliageStamps: createRealisticCanopyStamps(),
        barkPattern: createBarkPattern(ctx2d),
        heroTrees: createHeroTrees(),
        mistyTrees: createMistyForestTrees(18),
        canvasGrassField: createCanvasGrassField(680),
      }
      return fallbackAssets
    }

    let viewW = window.innerWidth
    let viewH = window.innerHeight

    let scene = null
    let camera = null
    let fogExp = null
    let hemiLight = null
    let lanternLight = null
    let skySetup = null
    let terrainSetup = null
    let forestSetup = null
    let grassSetup = null
    let oceanSetup = null
    let rainSystem = null
    const mistMaterials = []

    const sunDirUniform = { value: new THREE.Vector3(0.56, 0.38, -0.73).normalize() }
    const sharedWindUniforms = {
      u_time: { value: 0 },
      u_velocity: { value: 0 },
    }

    const forestSpline = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, 2.55, 11.2),
      new THREE.Vector3(-0.75, 2.20, 6.2),
      new THREE.Vector3(0.95, 2.10, 0.5),
      new THREE.Vector3(-0.40, 2.45, -4.8),
      new THREE.Vector3(0.15, 3.05, 8.2),
    ])

    const osReducedMotion =
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)

    // Request discrete GPU via high-performance while keeping fallback enabled
    const contextOptions = {
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
      failIfMajorPerformanceCaveat: false,
    }

    glCanvas = document.createElement('canvas')
    const rawGl2 = glCanvas.getContext('webgl2', contextOptions)
    const rawGl1 = rawGl2 ? null : glCanvas.getContext('webgl', contextOptions)
    const activeGl = rawGl2 || rawGl1

    const handleContextLost = (ev) => {
      ev.preventDefault()
      contextLost = true
      useCanvasFallback = true
      console.error('[TeamForge WebGL ERROR] WebGL context lost — falling back to Canvas 2D.')
      onStatusMeta?.({
        osReducedMotion,
        isSoftwareRenderer: false,
        webglFailed: true,
        engine: 'Canvas 2D',
      })
    }

    const handleContextRestored = () => {
      contextLost = false
      useCanvasFallback = !renderer
      onStatusMeta?.({
        osReducedMotion,
        isSoftwareRenderer: false,
        webglFailed: false,
        engine: rawGl2 ? 'WebGL2 + N8AO + CSM' : 'WebGL',
      })
    }

    if (!activeGl) {
      console.error('[TeamForge WebGL ERROR] Both WebGL2 and WebGL returned null — falling back to Canvas 2D!')
      useCanvasFallback = true
      ensureFallbackAssets()
      onStatusMeta?.({
        osReducedMotion,
        isSoftwareRenderer: false,
        webglFailed: true,
        engine: 'Canvas 2D',
      })
    } else {
      try {
        const rendererStr = String(activeGl.getParameter(activeGl.RENDERER) || 'Unknown WebGL')
        console.info('[TeamForge WebGL] gl.RENDERER =', rendererStr)

        scene = new THREE.Scene()
        fogExp = new THREE.FogExp2('#DEC998', 0.0085)
        scene.fog = fogExp

        camera = new THREE.PerspectiveCamera(48, viewW / Math.max(1, viewH), 0.1, 140)
        camera.position.set(0, 2.55, 11.2)
        camera.lookAt(0, 0.75, -8)

        renderer = new THREE.WebGLRenderer({
          canvas: glCanvas,
          context: activeGl,
          ...contextOptions,
        })
        renderer.outputColorSpace = THREE.SRGBColorSpace
        renderer.toneMapping = THREE.ACESFilmicToneMapping
        renderer.toneMappingExposure = 1.0
        renderer.shadowMap.enabled = true
        renderer.shadowMap.type = THREE.PCFShadowMap
        renderer.shadowMap.autoUpdate = false
        renderer.shadowMap.needsUpdate = true

        const fxHighInit = qualityRef.current === 'high'
        const dpr = fxHighInit ? Math.min(window.devicePixelRatio || 1, 1.25) : 1.0
        renderer.setPixelRatio(dpr)
        renderer.setSize(viewW, viewH)
        renderer.domElement.style.width = '100%'
        renderer.domElement.style.height = '100%'
        renderer.domElement.style.display = 'block'

        glCanvas.addEventListener('webglcontextlost', handleContextLost)
        glCanvas.addEventListener('webglcontextrestored', handleContextRestored)
        glContainer.appendChild(renderer.domElement)

        const debugExt = activeGl.getExtension('WEBGL_debug_renderer_info')
        const unmasked = debugExt ? String(activeGl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL) || '') : rendererStr
        const isSoftwareRenderer = /SwiftShader|llvmpipe|Software Rasterizer/i.test(unmasked)
        const isLowPowerGpu = isSoftwareRenderer || /Intel.*(UHD|HD Graphics)/i.test(unmasked)
        const adaptiveDowngradeInit = isLowPowerGpu

        useCanvasFallback = false
        onStatusMeta?.({
          osReducedMotion,
          isSoftwareRenderer,
          webglFailed: false,
          renderer: unmasked || rendererStr,
          engine: isSoftwareRenderer
            ? 'WebGL (Software Fast)'
            : isLowPowerGpu
              ? 'WebGL2 (iGPU 60fps)'
              : rawGl2
                ? 'WebGL2 + N8AO + CSM'
                : 'WebGL',
        })
        if (typeof window !== 'undefined') {
          window.__TF_PERF = {
            renderer: unmasked || rendererStr,
            isSoftwareRenderer,
            isLowPowerGpu,
            fps: 60,
            frameMs: 16.6,
            adaptiveDowngrade: adaptiveDowngradeInit,
          }
        }

        // Local CC0 asset loader (HDRIs + PBR bark/ground sets + 3D FBM Cloud + Blue Noise)
        worldAssets = loadWorldAssets(renderer)
        disposables.push(worldAssets)

        // Cascaded Shadow Maps (2 practical cascades keep shadow fillrate 4x lighter for locked 60fps)
        csm = new CSM({
          maxFar: 44,
          cascades: 2,
          mode: 'practical',
          parent: scene,
          shadowMapSize: fxHighInit ? 1024 : 512,
          lightDirection: sunDirUniform.value.clone().negate(),
          lightIntensity: 2.35,
          camera,
        })
        csm.fade = true

        // Sky Fill Hemisphere + Forest Lantern
        hemiLight = new THREE.HemisphereLight('#8EC2E6', '#264224', 0.92)
        lanternLight = new THREE.PointLight('#E5A93C', 0, 16, 1.5)
        scene.add(hemiLight, lanternLight)

        // 1-6: Atmospheric 3D World Builders
        skySetup = createSkyAndVolumetricAtmosphere(renderer, scene, worldAssets, disposables)
        terrainSetup = createDisplacedTerrainAndCliffs(scene, worldAssets, csm, disposables)
        forestSetup = buildEZNatureForest(scene, worldAssets, csm, sunDirUniform, fxHighInit, disposables)
        grassSetup = createLODInstancedMeadow(scene, sunDirUniform, sharedWindUniforms, disposables)
        oceanSetup = createCoastalRadialOcean(scene, worldAssets, fxHighInit, disposables)
        rainSystem = createRainParticleSystem(scene, 1400, disposables)

        // Biome 2 Mist planes (sunk smoothly below terrain so there is zero horizontal seam)
        const mistGeo = new THREE.PlaneGeometry(36, 8.6)
        disposables.push(mistGeo)
        ;[
          { pos: [0, -1.1, 1.8], seed: 1.2 },
          { pos: [0, -0.5, -4.0], seed: 5.7 },
          { pos: [0, 0.1, -9.6], seed: 9.4 },
        ].forEach((mc) => {
          const mMat = new THREE.ShaderMaterial({
            vertexShader: MIST_VERT,
            fragmentShader: MIST_FRAG,
            uniforms: { u_time: { value: 0 }, u_opacity: { value: 0 }, u_seed: { value: mc.seed } },
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
          })
          const mistPlane = new THREE.Mesh(mistGeo, mMat)
          mistPlane.position.set(mc.pos[0], mc.pos[1], mc.pos[2])
          scene.add(mistPlane)
          mistMaterials.push(mMat)
          disposables.push(mMat)
        })

        // Post-Processing Order: N8AOPass -> UnrealBloomPass -> SMAAPass -> Grading/Dither -> OutputPass
        composer = new EffectComposer(renderer)
        composer.setPixelRatio(dpr)
        composer.setSize(viewW, viewH)

        n8aoPass = new N8AOPass(scene, camera, viewW, viewH)
        n8aoPass.configuration.halfRes = true
        n8aoPass.configuration.depthAwareUpsampling = true
        n8aoPass.configuration.aoRadius = 2.4
        n8aoPass.configuration.distanceFalloff = 1.25
        n8aoPass.configuration.intensity = 1.65
        n8aoPass.setQualityMode('Performance')
        n8aoPass.configuration.denoiseIterations = 1
        composer.addPass(n8aoPass)

        bloomPass = new UnrealBloomPass(
          new THREE.Vector2(Math.floor(viewW * 0.5), Math.floor(viewH * 0.5)),
          0.26, // restrained highlight bloom
          0.36,
          0.90  // strictly sun glints, ocean glitter, fireflies
        )
        composer.addPass(bloomPass)

        smaaPass = new SMAAPass()
        composer.addPass(smaaPass)

        postPass = new ShaderPass(PostColorAndBlurShader)
        composer.addPass(postPass)
        composer.addPass(new OutputPass())
      } catch (err) {
        console.error('[TeamForge WebGL ERROR] Three.js scene/postprocessing failed:', err)
        useCanvasFallback = true
        ensureFallbackAssets()
        if (csm) {
          csm.remove()
          csm.dispose()
          csm = null
        }
        if (composer) {
          composer.dispose()
          composer = null
        }
        if (renderer) {
          renderer.dispose()
          renderer = null
        }
        onStatusMeta?.({
          osReducedMotion,
          isSoftwareRenderer: false,
          webglFailed: true,
          engine: 'Canvas 2D',
        })
      }
    }

    let adaptiveDowngrade = Boolean(typeof window !== 'undefined' && window.__TF_PERF?.adaptiveDowngrade)

    const syncSizes = () => {
      viewW = window.innerWidth
      viewH = window.innerHeight
      const fxHigh = qualityRef.current === 'high' && !adaptiveDowngrade
      const dpr = fxHigh ? Math.min(window.devicePixelRatio || 1, 1.15) : 1.0
      // Keep 2D overlay canvas at 1x resolution to avoid 4x compositor texture upload cost
      canvas.width = Math.max(1, viewW)
      canvas.height = Math.max(1, viewH)
      canvas.style.width = `${viewW}px`
      canvas.style.height = `${viewH}px`
      ctx2d.setTransform(1, 0, 0, 1, 0, 0)

      if (grassSetup?.tiles) {
        grassSetup.tiles.forEach((tile) => {
          tile.mesh.count = fxHigh ? tile.maxCount : tile.liteCount
        })
      }
      if (rainSystem?.geo) {
        rainSystem.geo.setDrawRange(0, fxHigh ? 2200 : 900)
      }
      if (skySetup?.skyUniforms) {
        skySetup.skyUniforms.u_resolution.value.set(viewW, viewH)
      }
      if (bloomPass) {
        bloomPass.enabled = fxHigh
      }
      if (smaaPass) {
        smaaPass.enabled = fxHigh
      }
      if (n8aoPass) {
        n8aoPass.enabled = fxHigh
        n8aoPass.setQualityMode('Performance')
      }

      if (renderer && camera && !contextLost) {
        renderer.setPixelRatio(dpr)
        renderer.setSize(viewW, viewH)
        camera.aspect = viewW / Math.max(1, viewH)
        camera.updateProjectionMatrix()
        csm?.updateFrustums()
        if (composer) {
          composer.setPixelRatio(dpr)
          composer.setSize(viewW, viewH)
        }
      }
    }
    syncSizes()
    window.addEventListener('resize', syncSizes, { passive: true })

    let deerX = viewW * 0.24
    let lastFrameMs = performance.now()
    let windClock = 0
    let lastDprMode = qualityRef.current
    let avgFrameDt = 0.016
    let slowFrameStreak = 0
    let frameCounter = 0

    const clamp01 = (v) => Math.max(0, Math.min(1, v))
    const smoothstep = (e0, e1, x) => {
      const k = clamp01((x - e0) / Math.max(0.0001, e1 - e0))
      return k * k * (3 - 2 * k)
    }

    const lookTarget = new THREE.Vector3(0, 0.75, -8)
    const fogColorMeadow = new THREE.Color('#DEC998')
    const fogColorForest = new THREE.Color('#0C231D')
    const fogColorOcean = new THREE.Color('#0B1F28')
    const sunColGolden = new THREE.Color('#FFE0A6')
    const sunColNocturne = new THREE.Color('#6D97CC')
    const sunColOcean = new THREE.Color('#E8B674')
    const hemiSkyMeadow = new THREE.Color('#8EC2E6')
    const hemiSkyNocturne = new THREE.Color('#224B4A')
    const rainGolden = new THREE.Color('#FFF2CC')
    const rainNocturne = new THREE.Color('#9ED8D2')
    const csmSunColor = new THREE.Color()
    let smoothVel = 0
    let smoothScroll = clamp01(scrollProgressRef?.current ?? 0)
    let smoothMouseX = 0.5
    let smoothMouseY = 0.5

    const tick = (nowMs) => {
      if (lastDprMode !== qualityRef.current) {
        lastDprMode = qualityRef.current
        adaptiveDowngrade = false
        slowFrameStreak = 0
        syncSizes()
      }

      mouse.vx *= 0.88
      mouse.vy *= 0.88

      const rawDt = Math.max(0.001, (nowMs - lastFrameMs) * 0.001)
      const dt = Math.min(0.05, rawDt)
      lastFrameMs = nowMs
      frameCounter += 1

      // Fast adaptive FPS governor: if sustained frame time exceeds 21ms (< 48 FPS) for 8 frames,
      // bypass multi-pass N8AO/Bloom/SMAA postprocessing so scrolling stays locked near 60 FPS
      if (rawDt < 0.25) {
        avgFrameDt = avgFrameDt * 0.80 + rawDt * 0.20
        if (typeof window !== 'undefined' && window.__TF_PERF) {
          window.__TF_PERF.fps = Math.round(1 / Math.max(0.004, avgFrameDt))
          window.__TF_PERF.frameMs = Number((avgFrameDt * 1000).toFixed(1))
          window.__TF_PERF.adaptiveDowngrade = adaptiveDowngrade
        }
        if (qualityRef.current === 'high' && !adaptiveDowngrade) {
          if (avgFrameDt > 0.021) {
            slowFrameStreak += 1
            if (slowFrameStreak >= 8) {
              adaptiveDowngrade = true
              syncSizes()
              onStatusMeta?.((prev) => ({
                ...prev,
                engine: 'WebGL2 Fast (Auto-Scaled)',
              }))
            }
          } else {
            slowFrameStreak = Math.max(0, slowFrameStreak - 1)
          }
        }
      }

      const fxHigh = qualityRef.current === 'high' && !adaptiveDowngrade
      const isCalmMotion = motionModeRef.current === 'calm'
      const scrollVel = scrollVelocityRef?.current ?? 0
      const dampFast = 1 - Math.exp(-12.0 * dt)
      const dampCam = 1 - Math.exp(-9.0 * dt)
      smoothVel += (scrollVel - smoothVel) * dampFast
      const rawScroll = clamp01(scrollProgressRef?.current ?? 0)
      smoothScroll += (rawScroll - smoothScroll) * (isCalmMotion ? 1.0 : dampCam)
      smoothMouseX += (mouse.x - smoothMouseX) * dampCam
      smoothMouseY += (mouse.y - smoothMouseY) * dampCam

      const velMag = isCalmMotion ? 0 : Math.min(1.5, Math.abs(smoothVel))
      const motionScale = isCalmMotion ? 0.35 : 1 + velMag * 1.45
      windClock += dt * motionScale
      const t = windClock

      const scroll = smoothScroll
      const weights = getNormalizedBiomeWeights(scroll)
      const meadowWeight = weights.meadow
      const forestWeight = weights.forest
      const oceanWeight = weights.ocean

      if (!useCanvasFallback && !contextLost && renderer && scene && camera) {
        const camT = clamp01(smoothstep(0.06, 0.86, scroll))
        const splinePos = forestSpline.getPoint(camT)
        const mxOffset = (smoothMouseX - 0.5) * 0.55
        const myOffset = (smoothMouseY - 0.5) * 0.25

        camera.position.set(
          splinePos.x + mxOffset,
          splinePos.y + myOffset + oceanWeight * 0.95,
          splinePos.z + oceanWeight * 2.8
        )
        lookTarget.set(
          (smoothMouseX - 0.5) * 0.9,
          0.75 - forestWeight * 0.15 - oceanWeight * 0.25,
          -9 - forestWeight * 5.0
        )
        camera.lookAt(lookTarget)
        camera.rotation.z = isCalmMotion ? 0 : -splinePos.x * 0.018 + smoothVel * 0.022

        const targetFov = isCalmMotion ? 48 : 48 + velMag * 3.4
        if (Math.abs(camera.fov - targetFov) > 0.05) {
          camera.fov += (targetFov - camera.fov) * dampCam
          camera.updateProjectionMatrix()
          csm?.updateFrustums()
        }

        // Dynamic sun direction, PMREM environment, CSM lights & FogExp2
        sunDirUniform.value
          .set(0.56 + (smoothMouseX - 0.5) * 0.06, 0.38 + (smoothMouseY - 0.5) * 0.04, -0.73)
          .normalize()
        sharedWindUniforms.u_time.value = t
        sharedWindUniforms.u_velocity.value = smoothVel

        if (worldAssets?.envMaps) {
          if (oceanWeight > 0.48 && worldAssets.envMaps.ocean) {
            scene.environment = worldAssets.envMaps.ocean
          } else if (forestWeight > meadowWeight && worldAssets.envMaps.forest) {
            scene.environment = worldAssets.envMaps.forest
          } else if (worldAssets.envMaps.meadow) {
            scene.environment = worldAssets.envMaps.meadow
          }
        }

        if (fogExp) {
          fogExp.color
            .copy(fogColorMeadow)
            .lerp(fogColorForest, smoothstep(0.24, 0.44, scroll))
            .lerp(fogColorOcean, oceanWeight)
          fogExp.density = 0.0085 * meadowWeight + 0.025 * forestWeight + 0.015 * oceanWeight
        }

        csmSunColor
          .copy(sunColGolden)
          .lerp(sunColNocturne, forestWeight)
          .lerp(sunColOcean, oceanWeight)
        const sunIntensity = 2.45 * meadowWeight + 1.55 * forestWeight + 1.95 * oceanWeight

        if (csm && oceanWeight < 0.9) {
          csm.lightDirection.copy(sunDirUniform.value).negate()
          const cascadeCount = Math.max(1, csm.lights.length)
          csm.lights.forEach((cl) => {
            cl.color.copy(csmSunColor)
            cl.intensity = sunIntensity / cascadeCount
          })
          // Throttle shadow-map rasterization (every 3rd frame High, every 8th frame Fast/Lite) to slash GPU pass cost
          const shadowStride = fxHigh ? 3 : 8
          if (frameCounter % shadowStride === 0) {
            csm.update()
            renderer.shadowMap.needsUpdate = true
          }
        }

        if (hemiLight && lanternLight) {
          hemiLight.color.copy(hemiSkyMeadow).lerp(hemiSkyNocturne, forestWeight + oceanWeight)
          lanternLight.position.set(camera.position.x + 0.8, camera.position.y - 0.4, camera.position.z - 4.2)
          lanternLight.intensity = forestWeight * 4.2
        }

        if (skySetup) {
          skySetup.skyUniforms.u_time.value = t
          skySetup.skyUniforms.u_scroll.value = scroll
          skySetup.skyUniforms.u_mouse.value.set(smoothMouseX, smoothMouseY)
          skySetup.skyUniforms.u_high.value = fxHigh ? 1.0 : 0.0
          skySetup.rayMat.uniforms.u_time.value = t
          skySetup.rayMat.uniforms.u_opacity.value = meadowWeight
          skySetup.godRays.forEach((gr) => {
            gr.visible = meadowWeight > 0.02
          })
        }

        if (terrainSetup) {
          const meadowVis = meadowWeight + forestWeight * 0.9
          terrainSetup.meadowMesh.visible = meadowVis > 0.02
          terrainSetup.meadowMat.opacity = Math.min(1, meadowVis)
          terrainSetup.farRidgeMesh.visible = oceanWeight < 0.85
          terrainSetup.ridgeMat.opacity = Math.max(0.32, meadowWeight * 0.96 + forestWeight * 0.7)
          terrainSetup.leftCliff.visible = oceanWeight > 0.02
          terrainSetup.rightCliff.visible = oceanWeight > 0.02
          terrainSetup.cliffMat.opacity = oceanWeight
        }

        if (forestSetup) {
          const showMeadowHero = meadowWeight > 0.02
          const showCorridor = forestWeight > 0.02 || meadowWeight > 0.25
          forestSetup.updateWind(t)

          forestSetup.heroTrees.forEach((tr, idx) => {
            tr.visible = showMeadowHero || forestWeight > 0.1
            if (tr.visible) {
              const g = getWindGust(idx * 220, t)
              tr.rotation.z = Math.sin(t * 0.85 + idx) * (0.01 + g.gustFactor * 0.018)
            }
          })
          forestSetup.bushes.forEach((b) => {
            b.visible = meadowWeight > 0.02
          })
          forestSetup.corridorTrees.forEach(({ group }) => {
            group.visible = showCorridor
          })
          forestSetup.boulders.forEach((rk) => {
            rk.visible = forestWeight > 0.02 || meadowWeight > 0.1
          })
        }

        if (grassSetup) {
          grassSetup.grassUniforms.u_scroll.value = scroll
          grassSetup.grassUniforms.u_mouse.value.set(smoothMouseX, smoothMouseY)
          grassSetup.grassUniforms.u_opacity.value = meadowWeight
          grassSetup.tiles.forEach((tile) => {
            tile.mesh.visible = meadowWeight > 0.01
          })
        }

        if (oceanSetup) {
          const showOcean = oceanWeight > 0.02
          oceanSetup.oceanMesh.visible = showOcean
          oceanSetup.oceanUniforms.u_time.value = t
          oceanSetup.oceanUniforms.u_wind.value = 0.65 + 0.35 * Math.sin(t * 0.42) + velMag * 0.35
          oceanSetup.oceanUniforms.u_opacity.value = oceanWeight
          oceanSetup.oceanUniforms.u_cameraPos.value.copy(camera.position)
        }

        if (rainSystem) {
          const rainIntensity = meadowWeight * 0.12 + forestWeight * 0.78 + oceanWeight * 0.42
          rainSystem.lines.visible = rainIntensity > 0.02
          rainSystem.uniforms.u_time.value = t
          rainSystem.uniforms.u_wind.value = 0.5 + 0.35 * Math.sin(t * 0.6)
          rainSystem.uniforms.u_velocity.value = isCalmMotion ? 0 : smoothVel
          rainSystem.uniforms.u_opacity.value = rainIntensity
          rainSystem.uniforms.u_color.value
            .copy(rainGolden)
            .lerp(rainNocturne, smoothstep(0.22, 0.44, scroll))
        }

        mistMaterials.forEach((mm) => {
          mm.uniforms.u_time.value = t
          mm.uniforms.u_opacity.value = forestWeight
        })

        if (composer && postPass && fxHigh) {
          postPass.uniforms.u_time.value = t
          postPass.uniforms.u_scroll.value = scroll
          postPass.uniforms.u_velocity.value = smoothVel
          postPass.uniforms.u_calm.value = isCalmMotion ? 1.0 : 0.0
          composer.render()
        } else {
          renderer.render(scene, camera)
        }
      }

      // Render Canvas 2D Overlay (Curl Noise Ribbons/Leaves, Boids Flock, Fireflies, Stag & Fallback)
      // On Fast/Lite profile with active WebGL, update 2D overlay on even frames to cut CPU+GPU upload load in half
      if (!useCanvasFallback && !contextLost && !fxHigh && frameCounter % 2 !== 0) {
        rafId = requestAnimationFrame(tick)
        return
      }
      ctx2d.clearRect(0, 0, viewW, viewH)

      if (useCanvasFallback || contextLost) {
        const assets = ensureFallbackAssets()
        drawCanvas2DBackdrop({
          ctx: ctx2d,
          w: viewW,
          h: viewH,
          t,
          scroll,
          weights,
          grassField: assets.canvasGrassField,
          mouse,
          fxHigh,
        })
        if (forestWeight > 0.02) {
          const forestZoom = smoothstep(0.30, 0.68, scroll)
          const maxMisty = fxHigh ? assets.mistyTrees.length : 10
          for (let i = 0; i < maxMisty; i += 1) {
            drawMistyForestTree(ctx2d, assets.mistyTrees[i], assets.foliageStamps, viewW, viewH, t, forestWeight, forestZoom)
          }
        }
        if (meadowWeight > 0.01) {
          const parting = smoothstep(0.24, 0.42, scroll) * (viewW * 0.24)
          assets.heroTrees.forEach((ht) =>
            drawRealisticHeroTree(ctx2d, ht, assets.foliageStamps, assets.barkPattern, viewW, viewH, t, meadowWeight, parting)
          )
        }
      }

      // 1. Curl-Noise Wind-Gust Ribbons
      const ribbonVisibility = Math.max(meadowWeight, oceanWeight * 0.45, forestWeight * 0.32)
      if (ribbonVisibility > 0.02) {
        const ribbonCount = fxHigh ? windRibbons.length : 6
        for (let i = 0; i < ribbonCount; i += 1) {
          const rb = windRibbons[i]
          const wind = getWindGust(rb.x, t)
          const curl = curlNoise2D(rb.x, viewH * rb.yFrac, t)
          rb.x += rb.baseSpeed + wind.velocityX * 1.4 + curl.vx * 0.45
          if (rb.x > viewW + rb.len + 60) rb.x = -rb.len - 40

          const baseY = viewH * rb.yFrac + Math.sin(t * 1.15 + rb.phase) * 14 + curl.vy * 14
          const pulse = 0.52 + 0.48 * wind.gustFactor
          const alpha = Math.min(0.36, rb.alpha * pulse) * ribbonVisibility

          const x0 = rb.x - rb.len
          const x3 = rb.x
          const grad = ctx2d.createLinearGradient(x0, baseY, x3, baseY)
          const goldTint = meadowWeight > 0.4 ? '255, 245, 204' : '188, 226, 214'
          grad.addColorStop(0, `rgba(${goldTint}, 0)`)
          grad.addColorStop(0.35, `rgba(255, 255, 255, ${alpha})`)
          grad.addColorStop(0.75, `rgba(${goldTint}, ${alpha * 1.1})`)
          grad.addColorStop(1, `rgba(${goldTint}, 0)`)

          ctx2d.save()
          ctx2d.strokeStyle = grad
          ctx2d.lineWidth = 1.9 + wind.gustFactor * 2.0
          ctx2d.lineCap = 'round'
          ctx2d.setLineDash([rb.len * 0.65, rb.len * 0.35])
          ctx2d.lineDashOffset = -t * 120 + rb.dashCycle * 35
          ctx2d.beginPath()
          ctx2d.moveTo(x0, baseY + Math.sin(rb.phase + t) * rb.amp * 0.4)
          ctx2d.bezierCurveTo(
            rb.x - rb.len * 0.65,
            baseY - rb.amp * (0.95 + wind.gustFactor * 0.5),
            rb.x - rb.len * 0.30,
            baseY + rb.amp * (0.85 + wind.gustFactor * 0.4),
            x3,
            baseY - rb.amp * 0.25
          )
          ctx2d.stroke()
          ctx2d.restore()
        }
      }

      // 2. Curl-Noise Swirling Leaves & Dandelion Seeds
      const foliagePresence = Math.max(meadowWeight, forestWeight * 0.6)
      if (foliagePresence > 0.02) {
        const activeParticles = fxHigh ? particles.length : 44
        for (let i = 0; i < activeParticles; i += 1) {
          const p = particles[i]
          const wind = getWindGust(p.x, t)
          const curl = curlNoise2D(p.x, p.y, t)

          p.x += p.vx + wind.velocityX * (p.kind === 'seed' ? 1.1 : 0.9) + curl.vx * 0.65
          p.y += p.vy + wind.liftY * (p.kind === 'seed' ? 1.35 : 0.65) + curl.vy * 0.72
          p.yaw += p.spinYaw * (0.8 + wind.gustFactor)
          p.pitch += p.spinPitch * (0.8 + wind.gustFactor)
          p.roll += p.spinRoll

          const dx = p.x - mouse.px
          const dy = p.y - mouse.py
          const dist = Math.hypot(dx, dy)
          if (dist < 155 && dist > 1) {
            const factor = 1 - dist / 155
            const invDist = 1 / dist
            p.x += (dx * invDist * 1.6 - dy * invDist * 1.9 + mouse.vx * 0.14) * factor
            p.y += (dy * invDist * 1.6 + dx * invDist * 1.9 + mouse.vy * 0.14) * factor
            p.yaw += 0.11 * factor
          }

          if (p.x > viewW + 30) p.x = -25
          if (p.x < -30) p.x = viewW + 25
          if (p.y > viewH + 30) {
            p.y = -25
            p.x = Math.random() * viewW
          }
          if (p.y < -35) p.y = viewH + 20

          ctx2d.save()
          ctx2d.translate(p.x, p.y)
          ctx2d.globalAlpha = foliagePresence * (p.kind === 'seed' ? 0.78 : 0.85)
          if (p.kind === 'leaf') {
            ctx2d.rotate(p.roll)
            const sx = Math.max(0.28, Math.abs(Math.cos(p.yaw))) * (Math.cos(p.yaw) < 0 ? -1 : 1)
            const sy = Math.max(0.28, Math.abs(Math.cos(p.pitch)))
            ctx2d.scale(sx, sy)
            const sz = p.size
            ctx2d.fillStyle = p.color
            ctx2d.beginPath()
            ctx2d.moveTo(0, -sz * 1.2)
            ctx2d.bezierCurveTo(sz * 0.85, -sz * 0.4, sz * 0.72, sz * 0.75, 0, sz * 1.1)
            ctx2d.bezierCurveTo(-sz * 0.72, sz * 0.75, -sz * 0.85, -sz * 0.4, 0, -sz * 1.2)
            ctx2d.fill()
          } else {
            ctx2d.rotate(p.roll * 0.45 + wind.strength * 0.28)
            ctx2d.strokeStyle = 'rgba(255, 251, 236, 0.85)'
            ctx2d.lineWidth = 0.9
            const r = p.size * 0.95
            ctx2d.beginPath()
            ctx2d.moveTo(0, 0)
            ctx2d.lineTo(0, r * 1.25)
            for (let f = -3; f <= 3; f += 1) {
              const fa = f * 0.26
              ctx2d.moveTo(0, 0)
              ctx2d.lineTo(Math.sin(fa) * r, -Math.cos(fa) * r * 0.85)
            }
            ctx2d.stroke()
            ctx2d.fillStyle = '#EAB308'
            ctx2d.beginPath()
            ctx2d.arc(0, r * 1.25, 1.4, 0, Math.PI * 2)
            ctx2d.fill()
          }
          ctx2d.restore()
        }
      }

      // 3. Boids Flocking Birds across Biomes
      const activeBirdFlock = fxHigh ? boidsFlock : boidsFlock.slice(0, 9)
      stepBoidsFlock(activeBirdFlock, t, viewW, viewH, velMag)
      const birdAlpha = Math.max(forestWeight, meadowWeight * 0.55, oceanWeight * 0.75)
      if (birdAlpha > 0.02) {
        for (let i = 0; i < activeBirdFlock.length; i += 1) {
          const b = activeBirdFlock[i]
          const flap = Math.sin(t * b.flapFreq + b.phase) * (b.span * 0.65)
          ctx2d.save()
          ctx2d.strokeStyle =
            meadowWeight > 0.5
              ? `rgba(18, 42, 28, ${0.72 * birdAlpha})`
              : `rgba(242, 239, 233, ${0.76 * birdAlpha})`
          ctx2d.lineWidth = 1.85
          ctx2d.lineCap = 'round'
          ctx2d.beginPath()
          ctx2d.moveTo(b.x - b.span, b.y - flap)
          ctx2d.quadraticCurveTo(b.x - b.span * 0.45, b.y - flap * 0.6 - 3, b.x, b.y)
          ctx2d.quadraticCurveTo(b.x + b.span * 0.45, b.y - flap * 0.6 - 3, b.x + b.span, b.y - flap)
          ctx2d.stroke()
          ctx2d.restore()
        }
      }

      // 4. Biome 2 Glowing Fireflies + Deer Silhouette
      if (forestWeight > 0.03) {
        const activeFireflies = fxHigh ? fireflies.length : 22
        for (let i = 0; i < activeFireflies; i += 1) {
          const ff = fireflies[i]
          ff.y += ff.vy
          ff.x += Math.sin(t * 0.9 + ff.phase) * 0.35
          if (ff.y < -20) {
            ff.y = viewH + 20
            ff.x = Math.random() * viewW
          }
          const pulse = (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 2.5 + ff.phase))) * forestWeight
          ctx2d.fillStyle = `rgba(${ff.color}, ${pulse})`
          ctx2d.beginPath()
          ctx2d.arc(ff.x, ff.y, ff.r, 0, Math.PI * 2)
          ctx2d.fill()
          if (fxHigh) {
            ctx2d.fillStyle = `rgba(${ff.color}, ${pulse * 0.22})`
            ctx2d.beginPath()
            ctx2d.arc(ff.x, ff.y, ff.r * 3.6, 0, Math.PI * 2)
            ctx2d.fill()
          }
        }

        const grazeCycle = Math.sin(t * 0.34)
        const isGrazing = grazeCycle > 0.25
        const grazeMix = smoothstep(0.25, 0.75, grazeCycle)
        if (!isGrazing) {
          deerX += 0.4
          if (deerX > viewW * 0.78) deerX = viewW * 0.22
        }
        drawDeerSilhouette(ctx2d, deerX, viewH * 0.87, t * 3.2, grazeMix, forestWeight * 0.82)
      }

      // 5. Foreground Specular Rain Streaks & Splash Ripples
      const rain2dOpacity =
        useCanvasFallback || contextLost
          ? meadowWeight * 0.14 + forestWeight * 0.72 + oceanWeight * 0.40
          : forestWeight * 0.40 + oceanWeight * 0.20
      if (rain2dOpacity > 0.02) {
        const activeRain = fxHigh ? canvasRainDrops : canvasRainDrops.slice(0, 60)
        const rainTint = meadowWeight > 0.45 ? '255, 240, 198' : '168, 224, 218'
        drawRainOverlay2D(ctx2d, activeRain, viewW, viewH, t, rain2dOpacity, velMag, rainTint)
      }

      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('resize', syncSizes)
      if (glCanvas) {
        glCanvas.removeEventListener('webglcontextlost', handleContextLost)
        glCanvas.removeEventListener('webglcontextrestored', handleContextRestored)
      }
      if (csm) {
        csm.remove()
        csm.dispose()
      }
      if (n8aoPass) n8aoPass.dispose()
      if (smaaPass) smaaPass.dispose()
      if (bloomPass) bloomPass.dispose()
      if (composer) composer.dispose()
      disposables.forEach((d) => {
        if (typeof d?.dispose === 'function') d.dispose()
      })
      if (renderer) {
        renderer.dispose()
        if (renderer.domElement && glContainer.contains(renderer.domElement)) {
          glContainer.removeChild(renderer.domElement)
        }
      }
    }
  }, [onStatusMeta, scrollProgressRef, scrollVelocityRef])

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden"
    >
      <div ref={glContainerRef} className="absolute inset-0" />
      <canvas ref={overlayCanvasRef} className="absolute inset-0" />
    </div>
  )
}
