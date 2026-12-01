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
  it('covers all 12 curated worlds with valid finite configs', () => {
    const ids = [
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
    ] as const
    for (const id of ids) {
      const sources = SPATIAL_SOURCES[id]
      expect(sources?.length).toBeGreaterThan(0)
      for (const s of sources ?? []) {
        expect(Number.isFinite(s.x)).toBe(true)
        expect(Number.isFinite(s.z)).toBe(true)
        expect(s.radius).toBeGreaterThan(0)
        expect(s.gain).toBeGreaterThan(0)
      }
    }
    expect(SPATIAL_SOURCES.griffith?.some((source) => source.kind === 'jazz')).toBe(true)
    expect(SPATIAL_SOURCES.giza?.some((source) => source.kind === 'water')).toBe(true)
    expect(SPATIAL_SOURCES.giza?.some((source) => source.kind === 'embers')).toBe(true)
    expect(SPATIAL_SOURCES.kyoto?.some((source) => source.kind === 'water')).toBe(true)
    expect(SPATIAL_SOURCES.kyoto?.some((source) => source.kind === 'bell')).toBe(true)
  })

  it('clamps spatialPan within [-1, 1] and handles invalid inputs safely', () => {
    expect(spatialPan(Number.NaN, 0, 0)).toBe(0)
    expect(spatialPan(100, 0, 0)).toBeGreaterThanOrEqual(-1)
    expect(spatialPan(100, 0, 0)).toBeLessThanOrEqual(1)
    expect(spatialPan(-100, 0, 0)).toBeGreaterThanOrEqual(-1)
    expect(spatialPan(-100, 0, 0)).toBeLessThanOrEqual(1)
  })

  it('gives zero distanceGain beyond radius or at negative radius', () => {
    expect(distanceGain(12, 10)).toBe(0)
    expect(distanceGain(5, -2)).toBe(0)
    expect(distanceGain(0, 5)).toBe(1)
  })
})
