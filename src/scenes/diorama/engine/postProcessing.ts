import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { SMAAPass } from 'three/examples/jsm/postprocessing/SMAAPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { createCinemaGodRayPass } from '../cinemaPass'

/** 正交的后处理管线：Render → Bloom → GodRay → SMAA → Output。 */
export class PostProcessingPipeline {
  readonly composer: EffectComposer
  readonly bloomPass: UnrealBloomPass
  readonly cinemaPass: ReturnType<typeof createCinemaGodRayPass>
  readonly smaaPass: SMAAPass
  readonly outputPass: OutputPass

  constructor(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    width: number,
    height: number,
  ) {
    this.composer = new EffectComposer(renderer)
    const renderPass = new RenderPass(scene, camera)
    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.26, 0.48, 0.8)
    this.cinemaPass = createCinemaGodRayPass()
    this.smaaPass = new SMAAPass()
    this.outputPass = new OutputPass()
    this.composer.addPass(renderPass)
    this.composer.addPass(this.bloomPass)
    this.composer.addPass(this.cinemaPass.pass)
    this.composer.addPass(this.smaaPass)
    this.composer.addPass(this.outputPass)
  }

  resize(width: number, height: number, pixelRatio: number) {
    this.composer.setPixelRatio(pixelRatio)
    this.composer.setSize(width, height)
  }

  render() {
    this.composer.render()
  }

  dispose() {
    this.cinemaPass.pass.dispose()
    this.bloomPass.dispose()
    this.smaaPass.dispose()
    this.outputPass.dispose()
    this.composer.dispose()
  }
}
