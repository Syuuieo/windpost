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
  private volcanicRT: THREE.WebGLRenderTarget | null = null
  private token = 0
  private disposed = false

  constructor(renderer: THREE.WebGLRenderer) {
    this.pmrem = new THREE.PMREMGenerator(renderer)
    this.pmrem.compileEquirectangularShader()
  }

  private getOrCreateVolcanicEnv(): THREE.WebGLRenderTarget {
    if (this.volcanicRT) return this.volcanicRT

    const envScene = new THREE.Scene()
    const domeGeo = new THREE.SphereGeometry(20, 24, 16)
    const domeMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vec3 d = normalize(vDir);
          vec3 roofCol = vec3(0.06, 0.04, 0.08);
          vec3 basaltRim = vec3(0.28, 0.11, 0.07);
          vec3 magmaGlow = vec3(1.55, 0.56, 0.14);
          vec3 coreHot = vec3(2.1, 1.05, 0.34);

          float horizonBand = smoothstep(0.45, -0.05, d.y);
          float magmaBand = smoothstep(0.05, -0.45, d.y);
          float corePool = smoothstep(-0.35, -0.95, d.y);

          vec3 col = mix(roofCol, basaltRim, horizonBand);
          col = mix(col, magmaGlow, magmaBand * 0.85);
          col = mix(col, coreHot, corePool * 0.65);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
    const dome = new THREE.Mesh(domeGeo, domeMat)
    envScene.add(dome)

    const magmaLight = new THREE.PointLight('#ff7c32', 4.5, 30, 1.2)
    magmaLight.position.set(0, -6, 0)
    envScene.add(magmaLight)

    const rt = this.pmrem.fromScene(envScene, 0.04)
    domeGeo.dispose()
    domeMat.dispose()
    this.volcanicRT = rt
    return rt
  }

  apply(request: HdriEnvironmentRequest) {
    if (this.disposed) return
    const { scene, hdriPath, mood, isNative, skyMaterial } = request
    if (!isNative || !hdriPath) {
      if (!isNative) {
        const volcanic = this.getOrCreateVolcanicEnv()
        scene.environment = volcanic.texture
        scene.environmentIntensity = mood === 'night' ? 0.48 : 0.62
        return
      }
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
    this.volcanicRT?.dispose()
    this.volcanicRT = null
    this.cache.forEach((rt) => rt.dispose())
    this.cache.clear()
    this.pmrem.dispose()
  }
}
