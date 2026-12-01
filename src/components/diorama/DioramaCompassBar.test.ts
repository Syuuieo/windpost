import { describe, expect, it } from 'vitest'
import { computeRelativeBearing, normalizeAngleDiff } from './compassMath'

describe('DioramaCompassBar math', () => {
  it('normalizes angle differences into [-180, 180]', () => {
    expect(normalizeAngleDiff(370)).toBe(10)
    expect(normalizeAngleDiff(-190)).toBe(170)
    expect(normalizeAngleDiff(180)).toBe(-180)
  })

  it('computes 0 relative bearing when target is straight ahead along yaw=0 (+Z)', () => {
    const res = computeRelativeBearing(0, 0, 0, 0, 10)
    expect(res.bearingDeg).toBeCloseTo(0, 3)
    expect(res.distance).toBeCloseTo(10, 3)
  })

  it('computes +90 bearing when target is to +X and player faces +Z', () => {
    const res = computeRelativeBearing(0, 0, 0, 8, 0)
    expect(res.bearingDeg).toBeCloseTo(90, 3)
    expect(res.distance).toBeCloseTo(8, 3)
  })
})
