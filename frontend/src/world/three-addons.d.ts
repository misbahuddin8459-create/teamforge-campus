declare module 'three' {
  export class Texture {
    wrapS: number
    wrapT: number
    repeat: { set(x: number, y: number): void }
    generateMipmaps: boolean
    minFilter: number
    magFilter: number
    anisotropy: number
    colorSpace: string
    needsUpdate: boolean
    dispose(): void
  }
  export class DataTexture extends Texture {
    constructor(data?: any, width?: number, height?: number, format?: number)
  }
  export class Data3DTexture extends Texture {
    format: number
    wrapR: number
    unpackAlignment: number
    constructor(data?: any, width?: number, height?: number, depth?: number)
  }
  export class TextureLoader {
    load(url: string): Texture
  }
  export class WebGLRenderer {
    capabilities: { getMaxAnisotropy(): number }
  }
  export class PMREMGenerator {
    constructor(renderer: WebGLRenderer)
    compileEquirectangularShader(): void
    fromScene(scene: any, sigma?: number): { texture: Texture; dispose(): void }
    fromEquirectangular(tex: Texture): { texture: Texture; dispose(): void }
    dispose(): void
  }
  export class Scene {
    add(...objs: any[]): void
  }
  export class SphereGeometry {
    attributes: { position: { count: number; getY(i: number): number } }
    constructor(r?: number, w?: number, h?: number)
    setAttribute(name: string, attr: any): void
    dispose(): void
  }
  export class MeshBasicMaterial {
    constructor(params?: any)
    dispose(): void
  }
  export class Mesh {
    constructor(geo?: any, mat?: any)
  }
  export class Color {
    r: number
    g: number
    b: number
    constructor(hex?: string | number)
    copy(c: Color): this
    lerp(c: Color, alpha: number): this
  }
  export class BufferAttribute {
    constructor(array: Float32Array, itemSize: number)
  }
  export const RepeatWrapping: number
  export const ClampToEdgeWrapping: number
  export const LinearMipmapLinearFilter: number
  export const LinearFilter: number
  export const NearestFilter: number
  export const SRGBColorSpace: string
  export const NoColorSpace: string
  export const BackSide: number
  export const RedFormat: number
  export const RGBAFormat: number
}

declare module 'three/addons/loaders/HDRLoader.js' {
  export class HDRLoader {
    load(
      url: string,
      onLoad?: (texture: any) => void,
      onProgress?: (event: ProgressEvent) => void,
      onError?: (error: unknown) => void
    ): void
  }
}

declare module '../utils/proceduralTextures' {
  export function createBarkTextures(maxAniso?: number): {
    map: any
    bumpMap: any
    roughnessMap: any
  }
  export function createRockSoilTextures(maxAniso?: number): {
    map: any
    bumpMap: any
    roughnessMap: any
  }
  export function createMeadowSoilTexture(maxAniso?: number): any
  export function createAlphaLeafClusterTexture(maxAniso?: number): any
  export function createWaterNormalDataTexture(
    size?: number,
    freq?: number,
    phase?: number,
    maxAniso?: number
  ): any
}
