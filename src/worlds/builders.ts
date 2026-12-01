import type { DioramaSceneId } from '../services/albumStorage'
import type { DioramaBuilderCtx } from '../scenes/diorama/types'

export type WorldBuilder = (ctx: DioramaBuilderCtx) => void
export type WorldBuilderLoader = () => Promise<WorldBuilder>

/** 场景建造器按需懒加载入口：避免首屏或 API 层静态打包 12 座 3D 城景。 */
export const WORLD_BUILDER_LOADERS: Record<DioramaSceneId, WorldBuilderLoader> = {
  agra: () => import('../scenes/diorama/cities/agra').then((m) => m.buildAgraCity),
  rapanui: () => import('../scenes/diorama/cities/rapanui').then((m) => m.buildRapanuiCity),
  griffith: () => import('../scenes/diorama/cities/griffith').then((m) => m.buildGriffithCity),
  giza: () => import('../scenes/diorama/cities/giza').then((m) => m.buildGizaCity),
  harbin: () => import('../scenes/diorama/cities/harbin').then((m) => m.buildHarbinCity),
  georgia: () => import('../scenes/diorama/cities/georgia').then((m) => m.buildGeorgiaCity),
  iceland: () => import('../scenes/diorama/cities/iceland').then((m) => m.buildIcelandCity),
  kyoto: () => import('../scenes/diorama/cities/kyoto').then((m) => m.buildKyotoCity),
  core: () => import('../scenes/diorama/cities/core').then((m) => m.buildCore),
  rome: () => import('../scenes/diorama/cities/rome').then((m) => m.buildRome),
  paris: () => import('../scenes/diorama/cities/paris').then((m) => m.buildParisCity),
  dali: () => import('../scenes/diorama/cities/dali').then((m) => m.buildDaliCity),
}

const builderCache = new Map<DioramaSceneId, WorldBuilder>()

export async function loadWorldBuilder(id: DioramaSceneId): Promise<WorldBuilder> {
  const cached = builderCache.get(id)
  if (cached) return cached
  const builder = await WORLD_BUILDER_LOADERS[id]()
  builderCache.set(id, builder)
  return builder
}
