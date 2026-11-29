import type { DioramaSceneId } from '../services/albumStorage'
import type { RadioSignalPreview } from '../types/vision'
import { RADIO_WORLD_SCENES } from '../worlds/scenes'

/** 旧版电台以中文城市名输入，此表由 manifest 的城市字段显式派生，不参与场景查找。 */
export const WALKABLE_CITY_SCENE: Record<string, DioramaSceneId> = Object.fromEntries(
  RADIO_WORLD_SCENES.map((scene) => [scene.city, scene.id]),
)

export type RadioEntry = { kind: 'world'; sceneId: DioramaSceneId } | { kind: 'signal' }

export function resolveRadioEntry(preview: RadioSignalPreview, forceSignal = false): RadioEntry {
  const sceneId = WALKABLE_CITY_SCENE[preview.city]
  if (!forceSignal && preview.origin === 'seed' && sceneId) return { kind: 'world', sceneId }
  return { kind: 'signal' }
}
