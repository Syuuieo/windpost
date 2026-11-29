import type { DioramaSceneId } from '../services/albumStorage'
import type { DioramaBuilderCtx } from '../scenes/diorama/types'
import { buildAgraCity } from '../scenes/diorama/cities/agra'
import { buildCore } from '../scenes/diorama/cities/core'
import { buildDaliCity } from '../scenes/diorama/cities/dali'
import { buildGeorgiaCity } from '../scenes/diorama/cities/georgia'
import { buildGizaCity } from '../scenes/diorama/cities/giza'
import { buildGriffithCity } from '../scenes/diorama/cities/griffith'
import { buildHarbinCity } from '../scenes/diorama/cities/harbin'
import { buildIcelandCity } from '../scenes/diorama/cities/iceland'
import { buildKyotoCity } from '../scenes/diorama/cities/kyoto'
import { buildParisCity } from '../scenes/diorama/cities/paris'
import { buildRapanuiCity } from '../scenes/diorama/cities/rapanui'
import { buildRome } from '../scenes/diorama/cities/rome'

export type WorldBuilder = (ctx: DioramaBuilderCtx) => void

/** 场景建造器入口：与 WORLD_SCENES 的 DioramaSceneId 一一对应，编译期保证不遗漏。 */
export const WORLD_BUILDERS: Record<DioramaSceneId, WorldBuilder> = {
  agra: buildAgraCity,
  rapanui: buildRapanuiCity,
  griffith: buildGriffithCity,
  giza: buildGizaCity,
  harbin: buildHarbinCity,
  georgia: buildGeorgiaCity,
  iceland: buildIcelandCity,
  kyoto: buildKyotoCity,
  core: buildCore,
  rome: buildRome,
  paris: buildParisCity,
  dali: buildDaliCity,
}
