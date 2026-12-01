import type { DioramaSceneId } from '../services/albumStorage'
import type { RadioSignalPreview } from '../types/vision'
import { RADIO_WORLD_SCENES } from '../worlds/scenes'

/** 电台种子码与城景 ID 显式映射，优先按 code 精准命中。 */
export const RADIO_CODE_SCENE: Record<string, DioramaSceneId> = Object.fromEntries(
  RADIO_WORLD_SCENES.filter((scene) => scene.radio?.code).map((scene) => [
    scene.radio!.code.toUpperCase(),
    scene.id,
  ]),
)

/** 旧版电台以中文城市名输入，此表由 manifest 的城市字段显式派生。 */
export const WALKABLE_CITY_SCENE: Record<string, DioramaSceneId> = Object.fromEntries(
  RADIO_WORLD_SCENES.map((scene) => [scene.city, scene.id]),
)

export type RadioEntry = { kind: 'world'; sceneId: DioramaSceneId } | { kind: 'signal' }

export function resolveRadioEntry(preview: RadioSignalPreview, forceSignal = false): RadioEntry {
  const byCode = preview.code ? RADIO_CODE_SCENE[preview.code.toUpperCase()] : undefined
  const sceneId = byCode ?? WALKABLE_CITY_SCENE[preview.city]
  if (!forceSignal && preview.origin === 'seed' && sceneId) return { kind: 'world', sceneId }
  return { kind: 'signal' }
}
