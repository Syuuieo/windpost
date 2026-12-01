import { describe, expect, it } from 'vitest'
import { echoAnchorsFor } from './echoTokens'
import type { DioramaSceneId } from '../../services/albumStorage'

const ALL_SCENES: DioramaSceneId[] = [
  'agra',
  'rapanui',
  'griffith',
  'giza',
  'harbin',
  'georgia',
  'iceland',
  'kyoto',
  'core',
  'rome',
  'paris',
  'dali',
]

describe('echoAnchorsFor', () => {
  it('provides 3 curated walkable anchors for every 3D world', () => {
    for (const id of ALL_SCENES) {
      const anchors = echoAnchorsFor(id, [0, 1.8, 12])
      expect(anchors).toHaveLength(3)
      for (const anchor of anchors) {
        expect(Number.isFinite(anchor.x)).toBe(true)
        expect(Number.isFinite(anchor.z)).toBe(true)
      }
    }
  })
})
