import * as THREE from 'three'

export type PbrSetName =
  | 'cobble'
  | 'limestone'
  | 'snow'
  | 'slate'
  | 'grass'
  | 'marble'
  | 'basalt'
  | 'sand'

interface CachedPbrSet {
  map: THREE.Texture
  normalMap: THREE.Texture
  roughnessMap: THREE.Texture
}

interface TrackedPbrMaterial {
  ref: WeakRef<THREE.MeshStandardMaterial>
  baseRoughness: number
  baseNormalScale: number
  baseEnvMapIntensity: number
}

const cache = new Map<PbrSetName, CachedPbrSet>()
const trackedMaterials = new Map<THREE.MeshStandardMaterial, TrackedPbrMaterial>()
let loader: THREE.TextureLoader | null = null
let maxAnisotropy = 1
let currentWetness = 0

function applyAnisotropyToTex(tex: THREE.Texture | null | undefined) {
  if (!tex) return
  tex.anisotropy = maxAnisotropy
  tex.needsUpdate = true
}

function applyWetnessToMaterial(
  material: THREE.MeshStandardMaterial,
  record: TrackedPbrMaterial,
  wetness: number,
) {
  material.roughness = Math.max(0.14, record.baseRoughness * (1 - 0.55 * wetness))
  material.envMapIntensity = record.baseEnvMapIntensity * (1 + 0.5 * wetness)
  material.normalScale.setScalar(record.baseNormalScale * (1 + 0.12 * wetness))
}

/**
 * Sets maximum anisotropic filtering (clamped to <= 8) on all cached and active PBR textures.
 */
export function setPbrMaxAnisotropy(max: number) {
  const clamped = Math.max(1, Math.min(8, Number.isFinite(max) ? max : 1))
  maxAnisotropy = clamped
  for (const entry of cache.values()) {
    applyAnisotropyToTex(entry.map)
    applyAnisotropyToTex(entry.normalMap)
    applyAnisotropyToTex(entry.roughnessMap)
  }
  for (const [mat, rec] of trackedMaterials.entries()) {
    const live = rec.ref.deref()
    if (!live) {
      trackedMaterials.delete(mat)
      continue
    }
    applyAnisotropyToTex(live.map)
    applyAnisotropyToTex(live.normalMap)
    applyAnisotropyToTex(live.roughnessMap)
  }
}

/**
 * Dynamically modulates roughness, envMapIntensity, and normalScale across all active PBR materials.
 */
export function applyPbrRainWetness(wetness: number) {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(wetness) ? wetness : 0))
  currentWetness = clamped
  for (const [mat, rec] of trackedMaterials.entries()) {
    const live = rec.ref.deref()
    if (!live) {
      trackedMaterials.delete(mat)
      continue
    }
    applyWetnessToMaterial(live, rec, clamped)
  }
}

function getSet(name: PbrSetName): CachedPbrSet | null {
  if (typeof window === 'undefined') return null
  const existing = cache.get(name)
  if (existing) return existing
  if (!loader) loader = new THREE.TextureLoader()

  const loadTex = (file: string, srgb: boolean) => {
    const tex = loader!.load(`/textures/pbr/${name}/${file}.webp`)
    tex.wrapS = THREE.RepeatWrapping
    tex.wrapT = THREE.RepeatWrapping
    tex.anisotropy = maxAnisotropy
    if (srgb) tex.colorSpace = THREE.SRGBColorSpace
    return tex
  }

  const entry: CachedPbrSet = {
    map: loadTex('diffuse', true),
    normalMap: loadTex('nor_gl', false),
    roughnessMap: loadTex('rough', false),
  }
  cache.set(name, entry)
  return entry
}

/**
 * Applies a cached PolyHaven 1K CC0 PBR texture set (diffuse + normal + roughness)
 * onto a MeshStandardMaterial with custom tiling. Preserves existing custom material.map
 * unless options.useDiffuse is explicitly true. Safe no-op in Node/Vitest.
 */
export function applyPbrSet(
  material: THREE.MeshStandardMaterial,
  setName: PbrSetName,
  repeatX = 1,
  repeatY = 1,
  options: { useDiffuse?: boolean; normalScale?: number } = {},
) {
  const set = getSet(setName)
  if (!set) return material

  const cloneWithRepeat = (base: THREE.Texture, srgb: boolean) => {
    const t = base.clone()
    t.repeat.set(repeatX, repeatY)
    t.wrapS = THREE.RepeatWrapping
    t.wrapT = THREE.RepeatWrapping
    t.anisotropy = maxAnisotropy
    if (srgb) t.colorSpace = THREE.SRGBColorSpace
    t.needsUpdate = true
    return t
  }

  const shouldApplyDiffuse =
    options.useDiffuse === true || (options.useDiffuse !== false && !material.map)
  if (shouldApplyDiffuse) {
    material.map = cloneWithRepeat(set.map, true)
  }
  const normalScale = options.normalScale ?? 0.65
  material.normalMap = cloneWithRepeat(set.normalMap, false)
  material.normalScale.setScalar(normalScale)
  material.roughnessMap = cloneWithRepeat(set.roughnessMap, false)
  material.bumpMap = null
  material.needsUpdate = true

  const record: TrackedPbrMaterial = {
    ref: new WeakRef(material),
    baseRoughness: material.roughness,
    baseNormalScale: normalScale,
    baseEnvMapIntensity: material.envMapIntensity,
  }
  trackedMaterials.set(material, record)
  if (currentWetness > 0) {
    applyWetnessToMaterial(material, record, currentWetness)
  }

  return material
}

export function disposePbrCache() {
  for (const entry of cache.values()) {
    entry.map.dispose()
    entry.normalMap.dispose()
    entry.roughnessMap.dispose()
  }
  cache.clear()
  trackedMaterials.clear()
  currentWetness = 0
}
