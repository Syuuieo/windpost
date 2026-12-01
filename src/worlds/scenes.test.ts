import { describe, expect, it } from 'vitest'
import { DIORAMA_SCENES, WORLD_SCENES } from './scenes'

describe('WORLD_SCENES manifest', () => {
  it('defines 12 unique curated 3D worlds', () => {
    expect(WORLD_SCENES).toHaveLength(12)
    expect(DIORAMA_SCENES).toHaveLength(12)
    const ids = new Set(WORLD_SCENES.map((scene) => scene.id))
    expect(ids.size).toBe(12)
  })

  it.each(WORLD_SCENES)('has valid coords, encounters, and walkView for $id', (scene) => {
    const isCore = scene.id === 'core'
    expect(scene.title.length).toBeGreaterThan(0)
    expect(scene.city.length).toBeGreaterThan(0)
    expect(scene.encounters).toHaveLength(isCore ? 5 : 3)
    expect(scene.walkView.pos.every(Number.isFinite)).toBe(true)
    expect(scene.walkView.look.every(Number.isFinite)).toBe(true)
    const coordsOk = isCore
      ? scene.coords === undefined
      : Boolean(
          scene.coords &&
            scene.coords.lat >= -90 &&
            scene.coords.lat <= 90 &&
            scene.coords.lon >= -180 &&
            scene.coords.lon <= 180,
        )
    expect(coordsOk).toBe(true)
  })
})
