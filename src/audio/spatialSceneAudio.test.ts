import { describe, expect, it } from 'vitest'
import { SPATIAL_SOURCES, distanceGain, spatialPan } from './spatialSceneAudio'

describe('distanceGain', () => {
  it('is full at the source and silent at the radius', () => {
    expect(distanceGain(0, 10)).toBe(1)
    expect(distanceGain(5, 10)).toBeCloseTo(0.5, 5)
    expect(distanceGain(10, 10)).toBe(0)
    expect(distanceGain(20, 10)).toBe(0)
  })

  it('rejects invalid geometry', () => {
    expect(distanceGain(Number.NaN, 10)).toBe(0)
    expect(distanceGain(2, 0)).toBe(0)
  })
})

describe('spatialPan', () => {
  it('pans to the listener right and left', () => {
    expect(spatialPan(0, 0, 0)).toBe(0)
    expect(spatialPan(4, 2, Math.PI)).toBeGreaterThan(0.8)
    expect(spatialPan(-4, -2, Math.PI)).toBeLessThan(-0.8)
  })
})

describe('SPATIAL_SOURCES', () => {
  it('covers the three representative worlds', () => {
    expect(SPATIAL_SOURCES.griffith?.some((source) => source.kind === 'jazz')).toBe(true)
    expect(SPATIAL_SOURCES.giza?.some((source) => source.kind === 'water')).toBe(true)
    expect(SPATIAL_SOURCES.giza?.some((source) => source.kind === 'embers')).toBe(true)
    expect(SPATIAL_SOURCES.kyoto?.some((source) => source.kind === 'water')).toBe(true)
    expect(SPATIAL_SOURCES.kyoto?.some((source) => source.kind === 'bell')).toBe(true)
  })
})
