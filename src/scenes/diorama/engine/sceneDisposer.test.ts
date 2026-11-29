import * as THREE from 'three'
import { describe, expect, it, vi } from 'vitest'
import { disposeSceneTree } from './sceneDisposer'

describe('disposeSceneTree', () => {
  it('disposes Textures held inside shader uniform value wrappers', () => {
    const temp = new THREE.Texture()
    const kept = new THREE.Texture()
    const tempDispose = vi.spyOn(temp, 'dispose')
    const keptDispose = vi.spyOn(kept, 'dispose')
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTemp: { value: temp },
        uKept: { value: kept },
      },
    })
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material)
    const root = new THREE.Group()
    root.add(mesh)

    disposeSceneTree(root, { keepTextures: new Set([kept]) })

    expect(tempDispose).toHaveBeenCalledTimes(1)
    expect(keptDispose).not.toHaveBeenCalled()
  })

  it('disposes Texture arrays inside uniform values', () => {
    const first = new THREE.Texture()
    const second = new THREE.Texture()
    const firstDispose = vi.spyOn(first, 'dispose')
    const secondDispose = vi.spyOn(second, 'dispose')
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uMaps: { value: [first, second] },
      },
    })
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material)
    const root = new THREE.Group()
    root.add(mesh)

    disposeSceneTree(root)

    expect(firstDispose).toHaveBeenCalledTimes(1)
    expect(secondDispose).toHaveBeenCalledTimes(1)
  })
})
