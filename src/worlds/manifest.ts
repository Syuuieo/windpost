import type { DioramaSceneId } from '../services/albumStorage'
import type { DioramaBuilderCtx, DioramaMood } from '../scenes/diorama/types'
import { WORLD_BUILDERS, type WorldBuilder } from './builders'
import { WORLD_PALETTES, type WorldMoodPalette } from './palettes'
import {
  CURATED_DIORAMA_SCENES,
  DIORAMA_SCENES,
  WORLD_SCENE_BY_ID,
  WORLD_SCENES,
  type WorldSceneManifest,
} from './scenes'

/**
 * 统一奇境注册中心：单一场景条目汇聚元数据、地理坐标、三时段调色板、
 * 风痕/HDRI、电台种子、声景、签名、低语、地球标签与建造器入口。
 */
export interface WorldManifest extends WorldSceneManifest {
  palettes: WorldMoodPalette
  build: WorldBuilder
}

export const WORLD_MANIFEST: readonly WorldManifest[] = WORLD_SCENES.map((scene) => ({
  ...scene,
  palettes: WORLD_PALETTES[scene.id],
  build: WORLD_BUILDERS[scene.id],
}))

const MANIFEST_BY_ID = new Map<DioramaSceneId, WorldManifest>(
  WORLD_MANIFEST.map((scene) => [scene.id, scene]),
)

export function sceneManifest(id: DioramaSceneId): WorldManifest {
  return MANIFEST_BY_ID.get(id) ?? WORLD_MANIFEST[0]
}

export function paletteFor(id: DioramaSceneId, mood: DioramaMood) {
  return sceneManifest(id).palettes[mood]
}

export function buildWorld(id: DioramaSceneId, ctx: DioramaBuilderCtx) {
  sceneManifest(id).build(ctx)
}

export {
  CURATED_DIORAMA_SCENES,
  DIORAMA_SCENES,
  WORLD_SCENE_BY_ID,
  WORLD_SCENES,
  type WorldSceneManifest,
}
