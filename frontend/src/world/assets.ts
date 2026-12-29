import * as THREE from 'three'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import {
  createAlphaLeafClusterTexture,
  createBarkTextures,
  createMeadowSoilTexture,
  createRockSoilTextures,
  createWaterNormalDataTexture,
} from '../utils/proceduralTextures'

// Build-time discovery of optional CC0 scanned assets placed under /public/assets/.
// If absent, no network requests or 404 console errors are ever emitted; procedural PBR fallbacks run instead.
const DISCOVERED_ASSETS = import.meta.glob(
  '/public/assets/{hdri,textures}/**/*.{hdr,jpg,jpeg,png,webp}',
  { query: '?url', import: 'default', eager: true }
) as Record<string, string>

export interface PBRTextureSet {
  map: THREE.Texture
  normalMap?: THREE.Texture
  bumpMap?: THREE.Texture
  roughnessMap?: THREE.Texture
  aoMap?: THREE.Texture
  displacementMap?: THREE.Texture
}

export interface WorldAssets {
  envMaps: {
    meadow: THREE.Texture | null
    forest: THREE.Texture | null
    ocean: THREE.Texture | null
  }
  bark: PBRTextureSet
  ground: PBRTextureSet
  meadowSoil: THREE.Texture
  leafCluster: THREE.Texture
  waterNormalA: THREE.DataTexture
  waterNormalB: THREE.DataTexture
  cloud3D: THREE.Data3DTexture
  blueNoise: THREE.DataTexture
  assetSources: {
    hdri: string
    bark: string
    ground: string
  }
  dispose: () => void
}

function findDiscoveredAsset(candidates: string[]): string | null {
  const entries = Object.entries(DISCOVERED_ASSETS)
  for (const candidate of candidates) {
    const suffix = candidate.toLowerCase()
    const match = entries.find(([key]) => key.toLowerCase().endsWith(suffix))
    if (match) return match[1]
  }
  return null
}

function configureTexture(
  tex: THREE.Texture,
  maxAniso: number,
  isColor: boolean,
  repeat = 1
): THREE.Texture {
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(repeat, repeat)
  tex.generateMipmaps = true
  tex.minFilter = THREE.LinearMipmapLinearFilter
  tex.magFilter = THREE.LinearFilter
  tex.anisotropy = maxAniso
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace
  tex.needsUpdate = true
  return tex
}

function bakeProceduralBiomeEnv(
  pmrem: THREE.PMREMGenerator,
  zenithHex: string,
  horizonHex: string,
  groundHex: string,
  disposables: { dispose: () => void }[]
): THREE.Texture {
  const envScene = new THREE.Scene()
  const geo = new THREE.SphereGeometry(12, 24, 16)
  const mat = new THREE.MeshBasicMaterial({ side: THREE.BackSide, vertexColors: true })
  const pos = geo.attributes.position
  const cols = new Float32Array(pos.count * 3)
  const skyC = new THREE.Color(zenithHex)
  const horC = new THREE.Color(horizonHex)
  const grdC = new THREE.Color(groundHex)
  const tmp = new THREE.Color()

  for (let i = 0; i < pos.count; i += 1) {
    const y = pos.getY(i) / 12
    if (y >= 0) tmp.copy(horC).lerp(skyC, Math.pow(y, 0.6))
    else tmp.copy(horC).lerp(grdC, Math.min(1, -y * 2.2))
    cols[i * 3] = tmp.r
    cols[i * 3 + 1] = tmp.g
    cols[i * 3 + 2] = tmp.b
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3))
  envScene.add(new THREE.Mesh(geo, mat))

  const rt = pmrem.fromScene(envScene, 0.04)
  disposables.push(rt)
  geo.dispose()
  mat.dispose()
  return rt.texture
}

function hash3(x: number, y: number, z: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453123
  return n - Math.floor(n)
}

function smoothNoise3(x: number, y: number, z: number): number {
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  const iz = Math.floor(z)
  const fx = x - ix
  const fy = y - iy
  const fz = z - iz
  const ux = fx * fx * (3 - 2 * fx)
  const uy = fy * fy * (3 - 2 * fy)
  const uz = fz * fz * (3 - 2 * fz)

  const c000 = hash3(ix, iy, iz)
  const c100 = hash3(ix + 1, iy, iz)
  const c010 = hash3(ix, iy + 1, iz)
  const c110 = hash3(ix + 1, iy + 1, iz)
  const c001 = hash3(ix, iy, iz + 1)
  const c101 = hash3(ix + 1, iy, iz + 1)
  const c011 = hash3(ix, iy + 1, iz + 1)
  const c111 = hash3(ix + 1, iy + 1, iz + 1)

  const x00 = c000 + (c100 - c000) * ux
  const x10 = c010 + (c110 - c010) * ux
  const x01 = c001 + (c101 - c001) * ux
  const x11 = c011 + (c111 - c011) * ux
  const y0 = x00 + (x10 - x00) * uy
  const y1 = x01 + (x11 - x01) * uy
  return y0 + (y1 - y0) * uz
}

/**
 * Bakes a tileable 3D FBM cloud density Data3DTexture once at startup so volumetric
 * sky clouds evaluate smoothly in fragment shaders with low sample count.
 */
function createBaked3DFBMCloudTexture(size = 32): THREE.Data3DTexture {
  const data = new Uint8Array(size * size * size)
  let idx = 0
  for (let z = 0; z < size; z += 1) {
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const nx = (x / size) * 4.0
        const ny = (y / size) * 4.0
        const nz = (z / size) * 4.0
        const fbm =
          smoothNoise3(nx, ny, nz) * 0.55 +
          smoothNoise3(nx * 2.1 + 3.7, ny * 2.1, nz * 2.1 + 1.9) * 0.30 +
          smoothNoise3(nx * 4.3 + 8.1, ny * 4.3, nz * 4.3 + 5.2) * 0.15
        // Shape gentle billowing puff falloff vertically inside the slab
        const vNorm = y / Math.max(1, size - 1)
        const heightEnvelope = Math.sin(vNorm * Math.PI)
        const density = Math.max(0, Math.min(1, (fbm * 0.8 + heightEnvelope * 0.35 - 0.36) * 2.1))
        data[idx++] = Math.round(density * 255)
      }
    }
  }
  const tex = new THREE.Data3DTexture(data, size, size, size)
  tex.format = THREE.RedFormat
  tex.minFilter = THREE.LinearFilter
  tex.magFilter = THREE.LinearFilter
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.ClampToEdgeWrapping
  tex.wrapR = THREE.RepeatWrapping
  tex.unpackAlignment = 1
  tex.needsUpdate = true
  return tex
}

/**
 * Generates an interleaved blue-noise-like low-discrepancy jitter tile (64x64)
 * to break up volumetric raymarching banding in clouds and god-ray shafts.
 */
function createBlueNoiseTileTexture(size = 64): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      // Interleaved Gradient Noise + R2 quasirandom offset approximates blue noise spectral distribution
      const ign = ((52.9829189 * ((0.06711056 * x + 0.00583715 * y) % 1)) % 1 + 1) % 1
      const r2 = ((0.7548776662 * x + 0.5698402909 * y) % 1 + 1) % 1
      const val = Math.round(((ign * 0.65 + r2 * 0.35) % 1) * 255)
      const i = (y * size + x) * 4
      data[i] = val
      data[i + 1] = val
      data[i + 2] = val
      data[i + 3] = 255
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.minFilter = THREE.NearestFilter
  tex.magFilter = THREE.NearestFilter
  tex.needsUpdate = true
  return tex
}

function tryLoadPBRSet(
  loader: THREE.TextureLoader,
  prefix: 'bark' | 'ground',
  maxAniso: number,
  repeat: number,
  disposables: { dispose: () => void }[]
): { set: Partial<PBRTextureSet>; source: string } {
  const colorUrl = findDiscoveredAsset([
    `${prefix}_color.jpg`,
    `${prefix}_color.png`,
    `${prefix}_albedo.jpg`,
    `${prefix}_albedo.png`,
    `${prefix}_diff.jpg`,
  ])
  const normalUrl = findDiscoveredAsset([`${prefix}_normal.jpg`, `${prefix}_normal.png`, `${prefix}_nor_gl.jpg`])
  const roughUrl = findDiscoveredAsset([`${prefix}_roughness.jpg`, `${prefix}_roughness.png`, `${prefix}_rough.jpg`])
  const aoUrl = findDiscoveredAsset([`${prefix}_ao.jpg`, `${prefix}_ao.png`])
  const dispUrl = findDiscoveredAsset([`${prefix}_displacement.jpg`, `${prefix}_disp.png`, `${prefix}_height.png`])

  const set: Partial<PBRTextureSet> = {}
  let loadedCount = 0
  if (colorUrl) {
    set.map = configureTexture(loader.load(colorUrl), maxAniso, true, repeat)
    disposables.push(set.map)
    loadedCount += 1
  }
  if (normalUrl) {
    set.normalMap = configureTexture(loader.load(normalUrl), maxAniso, false, repeat)
    disposables.push(set.normalMap)
  }
  if (roughUrl) {
    set.roughnessMap = configureTexture(loader.load(roughUrl), maxAniso, false, repeat)
    disposables.push(set.roughnessMap)
  }
  if (aoUrl) {
    set.aoMap = configureTexture(loader.load(aoUrl), maxAniso, false, repeat)
    disposables.push(set.aoMap)
  }
  if (dispUrl) {
    set.displacementMap = configureTexture(loader.load(dispUrl), maxAniso, false, repeat)
    disposables.push(set.displacementMap)
  }

  return {
    set,
    source: loadedCount > 0 ? `/public/assets/textures/${prefix}_*` : 'procedural-pbr',
  }
}

export function loadWorldAssets(renderer: THREE.WebGLRenderer): WorldAssets {
  const disposables: { dispose: () => void }[] = []
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1)
  const texLoader = new THREE.TextureLoader()
  const hdrLoader = new HDRLoader()
  const pmrem = new THREE.PMREMGenerator(renderer)
  pmrem.compileEquirectangularShader()

  // 1. Optional CC0 HDRIs via HDRLoader + PMREMGenerator, backed cleanly by procedural IBL domes
  const envMaps: WorldAssets['envMaps'] = {
    meadow: bakeProceduralBiomeEnv(pmrem, '#6FA4D4', '#F2D59B', '#274723', disposables),
    forest: bakeProceduralBiomeEnv(pmrem, '#12292D', '#2D584B', '#08140F', disposables),
    ocean: bakeProceduralBiomeEnv(pmrem, '#1A4054', '#DDA368', '#091E26', disposables),
  }

  let hdriSource = 'procedural-pmrem'
  const hdrSpecs: Array<{ key: keyof WorldAssets['envMaps']; file: string }> = [
    { key: 'meadow', file: 'meadow_golden.hdr' },
    { key: 'forest', file: 'forest_mist.hdr' },
    { key: 'ocean', file: 'coast_sunset.hdr' },
  ]
  hdrSpecs.forEach(({ key, file }) => {
    const url = findDiscoveredAsset([`hdri/${file}`, file])
    if (url) {
      hdriSource = '/public/assets/hdri/*.hdr'
      hdrLoader.load(
        url,
        (hdrTex: THREE.DataTexture) => {
          const rt = pmrem.fromEquirectangular(hdrTex)
          envMaps[key] = rt.texture
          disposables.push(rt)
          hdrTex.dispose()
        },
        undefined,
        (err: unknown) => {
          console.warn(`[WorldAssets] Failed to load HDRI ${file}, keeping procedural PMREM:`, err)
        }
      )
    }
  })

  // Dispose PMREM compiler helper asynchronously? No, keep synchronous cleanup if all HDRIs absent
  const hasAnyHdriUrl = hdrSpecs.some(({ file }) => Boolean(findDiscoveredAsset([`hdri/${file}`, file])))
  if (!hasAnyHdriUrl) {
    pmrem.dispose()
  } else {
    disposables.push(pmrem)
  }

  // 2. Bark & Ground PBR texture sets (scanned local files if present, else procedural PBR)
  const procBark = createBarkTextures(maxAniso)
  const procRock = createRockSoilTextures(maxAniso)
  const procSoil = createMeadowSoilTexture(maxAniso)
  const procLeaf = createAlphaLeafClusterTexture(maxAniso)
  const waterNormalA = createWaterNormalDataTexture(128, 1.0, 0.0, maxAniso)
  const waterNormalB = createWaterNormalDataTexture(128, 1.8, 2.1, maxAniso)
  const cloud3D = createBaked3DFBMCloudTexture(32)
  const blueNoise = createBlueNoiseTileTexture(64)

  disposables.push(
    procBark.map,
    procBark.bumpMap,
    procBark.roughnessMap,
    procRock.map,
    procRock.bumpMap,
    procRock.roughnessMap,
    procSoil,
    procLeaf,
    waterNormalA,
    waterNormalB,
    cloud3D,
    blueNoise
  )

  const scannedBark = tryLoadPBRSet(texLoader, 'bark', maxAniso, 2, disposables)
  const scannedGround = tryLoadPBRSet(texLoader, 'ground', maxAniso, 4, disposables)

  const bark: PBRTextureSet = {
    map: scannedBark.set.map || procBark.map,
    normalMap: scannedBark.set.normalMap,
    bumpMap: scannedBark.set.normalMap ? undefined : procBark.bumpMap,
    roughnessMap: scannedBark.set.roughnessMap || procBark.roughnessMap,
    aoMap: scannedBark.set.aoMap,
    displacementMap: scannedBark.set.displacementMap,
  }

  const ground: PBRTextureSet = {
    map: scannedGround.set.map || procRock.map,
    normalMap: scannedGround.set.normalMap,
    bumpMap: scannedGround.set.normalMap ? undefined : procRock.bumpMap,
    roughnessMap: scannedGround.set.roughnessMap || procRock.roughnessMap,
    aoMap: scannedGround.set.aoMap,
    displacementMap: scannedGround.set.displacementMap,
  }

  return {
    envMaps,
    bark,
    ground,
    meadowSoil: scannedGround.set.map || procSoil,
    leafCluster: procLeaf,
    waterNormalA,
    waterNormalB,
    cloud3D,
    blueNoise,
    assetSources: {
      hdri: hdriSource,
      bark: scannedBark.source,
      ground: scannedGround.source,
    },
    dispose: () => {
      disposables.forEach((d) => {
        try {
          d.dispose()
        } catch {
          // ignore already-disposed resources
        }
      })
    },
  }
}
