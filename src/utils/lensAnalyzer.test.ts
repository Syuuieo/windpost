import { describe, expect, it } from 'vitest'
import { ANALYSIS_HEIGHT, ANALYSIS_WIDTH, analyzePixelBuffer } from './lensAnalyzer'

function makeSolidBuffer(r: number, g: number, b: number): Uint8ClampedArray {
  const count = ANALYSIS_WIDTH * ANALYSIS_HEIGHT
  const data = new Uint8ClampedArray(count * 4)
  for (let i = 0; i < count * 4; i += 4) {
    data[i] = r
    data[i + 1] = g
    data[i + 2] = b
    data[i + 3] = 255
  }
  return data
}

describe('lensAnalyzer', () => {
  it('classifies warm sunset pixels as warm_dusk with low colorTempK', () => {
    const data = makeSolidBuffer(235, 130, 60)
    const result = analyzePixelBuffer(data)
    expect(result).not.toBeNull()
    expect(result?.moodId).toBe('warm_dusk')
    expect(result?.colorTempK).toBeLessThanOrEqual(4200)
    expect(result?.warmRatio).toBeGreaterThan(0.9)
  })

  it('classifies dark night-lamp pixels as night_lamp', () => {
    const data = makeSolidBuffer(14, 18, 34)
    // Inject a few warm glowing lamp pixels for local contrast
    for (let i = 0; i < 40 * 4; i += 4) {
      data[i] = 245
      data[i + 1] = 200
      data[i + 2] = 110
    }
    const result = analyzePixelBuffer(data)
    expect(result).not.toBeNull()
    expect(result?.moodId).toBe('night_lamp')
    expect(result?.luminancePct).toBeLessThan(30)
  })

  it('returns null when buffer is smaller than expected', () => {
    const result = analyzePixelBuffer(new Uint8ClampedArray(16))
    expect(result).toBeNull()
  })

  it('classifies green foliage, blue sky, and crisp daylight scenes', () => {
    const foliage = analyzePixelBuffer(makeSolidBuffer(50, 170, 60))
    expect(foliage?.moodId).toBe('lush_foliage')

    const sky = analyzePixelBuffer(makeSolidBuffer(70, 130, 230))
    expect(sky?.moodId).toBe('blue_sky')

    const daylight = analyzePixelBuffer(makeSolidBuffer(180, 180, 180))
    expect(daylight?.moodId).toBe('crisp_daylight')
  })
})
