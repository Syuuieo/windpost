import * as THREE from 'three'

const MATERIAL_TEXTURE_SLOTS = [
  'map',
  'alphaMap',
  'aoMap',
  'bumpMap',
  'displacementMap',
  'emissiveMap',
  'lightMap',
  'metalnessMap',
  'normalMap',
  'roughnessMap',
  'specularMap',
  'gradientMap',
  'matcap',
  'clearcoatMap',
  'clearcoatNormalMap',
  'clearcoatRoughnessMap',
  'sheenColorMap',
  'sheenRoughnessMap',
  'iridescenceMap',
  'iridescenceThicknessMap',
  'transmissionMap',
  'thicknessMap',
  'anisotropyMap',
  'specularColorMap',
  'specularIntensityMap',
] as const

export interface SceneDisposeOptions {
  /** 引擎级共享纹理（如 ctx.textures 与 HDRI 环境贴图），不得随场景销毁。 */
  keepTextures?: ReadonlySet<THREE.Texture>
}

function disposeTexture(texture: unknown, keep: ReadonlySet<THREE.Texture>) {
  if (texture instanceof THREE.Texture && !keep.has(texture)) {
    texture.dispose()
  }
}

function disposeUniformValue(value: unknown, keep: ReadonlySet<THREE.Texture>) {
  if (Array.isArray(value)) {
    value.forEach((item) => disposeTexture(item, keep))
    return
  }
  disposeTexture(value, keep)
}

function disposeMaterial(material: THREE.Material, keep: ReadonlySet<THREE.Texture>) {
  for (const slot of MATERIAL_TEXTURE_SLOTS) {
    disposeTexture((material as unknown as Record<string, unknown>)[slot], keep)
  }
  const uniforms = (material as THREE.ShaderMaterial).uniforms
  if (uniforms) {
    for (const entry of Object.values(uniforms)) {
      if (!entry || typeof entry !== 'object') continue
      disposeUniformValue((entry as { value?: unknown }).value, keep)
    }
  }
  material.dispose()
}

function disposeMaterialValue(
  material: THREE.Material | THREE.Material[],
  keep: ReadonlySet<THREE.Texture>,
) {
  if (Array.isArray(material)) material.forEach((item) => disposeMaterial(item, keep))
  else disposeMaterial(material, keep)
}

/**
 * 场景卸载兜底：递归销毁临时 Geometry / Material / CanvasTexture，
 * 并回收 Reflector 等对象持有的 RenderTarget；共享纹理通过 keepTextures 保护。
 */
export function disposeSceneTree(root: THREE.Object3D, options: SceneDisposeOptions = {}) {
  const keep = options.keepTextures ?? new Set<THREE.Texture>()
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Points || obj instanceof THREE.Line) {
      obj.geometry.dispose()
      disposeMaterialValue(obj.material, keep)
    } else if (obj instanceof THREE.Sprite) {
      disposeMaterialValue(obj.material, keep)
    }
    const getRenderTarget = (obj as unknown as {
      getRenderTarget?: () => THREE.WebGLRenderTarget | null
    }).getRenderTarget
    if (typeof getRenderTarget === 'function') {
      getRenderTarget.call(obj)?.dispose()
    }
  })
}
