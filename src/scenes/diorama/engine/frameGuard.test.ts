import * as THREE from 'three'
import { describe, expect, it, vi } from 'vitest'
import { FrameGuard } from './frameGuard'
import { disposeSceneTree } from './sceneDisposer'

describe('FrameGuard', () => {
  function feedLowFps(guard: FrameGuard, windows: number) {
    for (let w = 0; w < windows; w += 1) {
      for (let frame = 0; frame < 8; frame += 1) guard.update(0.2)
    }
  }

  it('stays at full quality while frame rate is healthy', () => {
    const levels: number[] = []
    const guard = new FrameGuard({ enabled: true, onDegrade: (level) => levels.push(level) })
    for (let frame = 0; frame < 120; frame += 1) guard.update(1 / 60)
    expect(levels).toEqual([])
  })

  it('degrades one level after two sustained low-fps windows and then again', () => {
    const levels: number[] = []
    const guard = new FrameGuard({ enabled: true, onDegrade: (level) => levels.push(level) })
    feedLowFps(guard, 2)
    expect(levels).toEqual([1])
    feedLowFps(guard, 5)
    expect(levels).toEqual([1, 2])
    feedLowFps(guard, 6)
    expect(levels).toEqual([1, 2])
  })

  it('never degrades when disabled', () => {
    const levels: number[] = []
    const guard = new FrameGuard({ enabled: false, onDegrade: (level) => levels.push(level) })
    feedLowFps(guard, 6)
    expect(levels).toEqual([])
  })
})

describe('disposeSceneTree', () => {
  it('disposes temporary geometry, materials, textures and render targets while sparing shared textures', () => {
    const geometry = new THREE.BufferGeometry()
    const geometryDispose = vi.spyOn(geometry, 'dispose')
    const texture = new THREE.Texture()
    const textureDispose = vi.spyOn(texture, 'dispose')
    const sharedTexture = new THREE.Texture()
    const sharedDispose = vi.spyOn(sharedTexture, 'dispose')
    const material = new THREE.MeshBasicMaterial({ map: texture })
    const materialDispose = vi.spyOn(material, 'dispose')
    const sharedMaterial = new THREE.MeshBasicMaterial({ map: sharedTexture })
    const mesh = new THREE.Mesh(geometry, material)
    const sharedMesh = new THREE.Mesh(new THREE.BufferGeometry(), sharedMaterial)
    const renderTarget = new THREE.WebGLRenderTarget(2, 2)
    const targetDispose = vi.spyOn(renderTarget, 'dispose')
    const reflective = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial())
    ;(reflective as unknown as { getRenderTarget: () => THREE.WebGLRenderTarget }).getRenderTarget = () =>
      renderTarget
    const root = new THREE.Group()
    root.add(mesh, sharedMesh, reflective)

    disposeSceneTree(root, { keepTextures: new Set([sharedTexture]) })

    expect(geometryDispose).toHaveBeenCalled()
    expect(textureDispose).toHaveBeenCalled()
    expect(materialDispose).toHaveBeenCalled()
    expect(sharedDispose).not.toHaveBeenCalled()
    expect(targetDispose).toHaveBeenCalled()
  })
})
