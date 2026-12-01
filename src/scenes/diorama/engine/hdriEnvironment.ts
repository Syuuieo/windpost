import * as THREE from 'three'
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js'
import type { DioramaMood } from '../types'

export interface HdriEnvironmentRequest {
  scene: THREE.Scene
  hdriPath: string | null
  mood: DioramaMood
  isNative: boolean
  skyMaterial: THREE.Material
}

/**
 * HDRI 环境缓存：异步加载 → PMREM 预过滤 → 按路径复用 RenderTarget；
 * 同步天空穹顶生成的 envRT 作为 HDRI 到达前的兜底环境。
 */
export class HdriEnvironmentCache {
  private readonly pmrem: THREE.PMREMGenerator
  private readonly loader = new RGBELoader()
  private readonly cache = new Map<string, THREE.WebGLRenderTarget>()
  private envRT: THREE.WebGLRenderTarget | null = null
  private token = 0
  private disposed = false

  constructor(renderer: THREE.WebGLRenderer) {
    this.pmrem = new THREE.PMREMGenerator(renderer)
    this.pmrem.compileEquirectangularShader()
  }

  apply(request: HdriEnvironmentRequest) {
    if (this.disposed) return
    const { scene, hdriPath, mood, isNative, skyMaterial } = request
    if (!isNative) {
      scene.environment = null
      return
    }

    if (hdriPath && typeof window !== 'undefined') {
      const cached = this.cache.get(hdriPath)
      if (cached) {
        scene.environment = cached.texture
        scene.environmentIntensity = mood === 'night' ? 0.22 : 0.32
        return
      }
      const token = ++this.token
      this.loader.load(hdriPath, (hdrTex) => {
        if (this.disposed || token !== this.token) {
          hdrTex.dispose()
          return
        }
        const rt = this.pmrem.fromEquirectangular(hdrTex)
        hdrTex.dispose()
        this.cache.set(hdriPath, rt)
        scene.environment = rt.texture
        scene.environmentIntensity = mood === 'night' ? 0.22 : 0.32
        this.envRT?.dispose()
        this.envRT = null
      })
    }

    const envScene = new THREE.Scene()
    const envSky = new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), skyMaterial)
    envScene.add(envSky)
    const nextRT = this.pmrem.fromScene(envScene, 0.035)
    envSky.geometry.dispose()
    this.envRT?.dispose()
    this.envRT = nextRT
    scene.environment = nextRT.texture
    scene.environmentIntensity = mood === 'night' ? 0.28 : 0.42
  }

  dispose() {
    this.disposed = true
    this.token += 1
    this.envRT?.dispose()
    this.envRT = null
    this.cache.forEach((rt) => rt.dispose())
    this.cache.clear()
    this.pmrem.dispose()
  }
}
