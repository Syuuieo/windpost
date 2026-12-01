export type OpticalMoodId =
  | 'warm_dusk'
  | 'blue_sky'
  | 'lush_foliage'
  | 'night_lamp'
  | 'cool_rain'
  | 'crisp_daylight'

export interface OpticalSpectrum {
  colorTempK: number
  luminancePct: number
  warmRatio: number
  skyBlueRatio: number
  foliageGreenRatio: number
  nightLampContrast: number
  dominantRgb: [number, number, number]
  moodId: OpticalMoodId
  variantIndex: number
}

export const ANALYSIS_WIDTH = 48
export const ANALYSIS_HEIGHT = 36

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min
  if (value < min) return min
  if (value > max) return max
  return value
}

export function analyzePixelBuffer(
  data: Uint8ClampedArray,
  width = ANALYSIS_WIDTH,
  height = ANALYSIS_HEIGHT,
): OpticalSpectrum | null {
  const pixelCount = width * height
  if (pixelCount <= 0 || data.length < pixelCount * 4) return null

  let sumR = 0
  let sumG = 0
  let sumB = 0
  let sumLuma = 0
  let sumLumaSq = 0
  let warmPixels = 0
  let skyBluePixels = 0
  let foliagePixels = 0
  let darkPixels = 0
  let brightPixels = 0

  for (let i = 0; i < pixelCount * 4; i += 4) {
    const r = data[i]
    const g = data[i + 1]
    const b = data[i + 2]

    sumR += r
    sumG += g
    sumB += b

    const luma = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
    sumLuma += luma
    sumLumaSq += luma * luma

    if (luma < 0.24) darkPixels += 1
    if (luma > 0.7) brightPixels += 1

    if (r > b + 24 && r > 105 && g >= b * 0.85) {
      warmPixels += 1
    }
    if (b > r + 18 && b > 92 && b >= g * 0.92) {
      skyBluePixels += 1
    }
    if (g > r + 10 && g > b + 12 && g > 52) {
      foliagePixels += 1
    }
  }

  const meanR = sumR / pixelCount
  const meanG = sumG / pixelCount
  const meanB = sumB / pixelCount
  const meanLuma = sumLuma / pixelCount
  const variance = Math.max(0, sumLumaSq / pixelCount - meanLuma * meanLuma)
  const stdDev = Math.sqrt(variance)

  const warmRatio = warmPixels / pixelCount
  const skyBlueRatio = skyBluePixels / pixelCount
  const foliageGreenRatio = foliagePixels / pixelCount
  const darkRatio = darkPixels / pixelCount
  const brightRatio = brightPixels / pixelCount

  // Night lamp contrast peaks when a dark scene contains distinct glowing pools or high local contrast.
  const lampContrastRaw =
    darkRatio * 0.52 +
    clamp(stdDev * 1.65, 0, 0.65) * 0.55 +
    (darkRatio > 0.35 && brightRatio > 0.015 ? 0.24 : 0)
  const nightLampContrast = clamp(lampContrastRaw, 0, 1)

  // Estimate perceptual color temperature in Kelvin (2600K – 8200K)
  const chromaSum = meanR + meanG + meanB + 1
  const blueRedBalance = (meanB - meanR) / chromaSum
  const rawKelvin = 5200 + blueRedBalance * 9400 + (skyBlueRatio - warmRatio) * 1400
  const colorTempK = Math.round(clamp(rawKelvin, 2600, 8200) / 20) * 20
  const luminancePct = Math.round(clamp(meanLuma, 0, 1) * 100)

  let moodId: OpticalMoodId
  if (luminancePct < 30 && (nightLampContrast >= 0.32 || darkRatio >= 0.58)) {
    moodId = 'night_lamp'
  } else if (foliageGreenRatio >= 0.18 && foliageGreenRatio >= warmRatio * 0.72 && luminancePct >= 20) {
    moodId = 'lush_foliage'
  } else if (skyBlueRatio >= 0.2 && colorTempK >= 5500 && luminancePct >= 28) {
    moodId = 'blue_sky'
  } else if ((warmRatio >= 0.24 || colorTempK <= 4150) && luminancePct >= 22) {
    moodId = 'warm_dusk'
  } else if (colorTempK >= 5950 || (luminancePct >= 24 && luminancePct <= 56 && warmRatio < 0.14)) {
    moodId = 'cool_rain'
  } else {
    moodId = 'crisp_daylight'
  }

  const variantIndex = Math.floor((Math.round(meanR) + Math.round(meanG) + Math.round(meanB)) / 36) % 2

  return {
    colorTempK,
    luminancePct,
    warmRatio,
    skyBlueRatio,
    foliageGreenRatio,
    nightLampContrast,
    dominantRgb: [Math.round(meanR), Math.round(meanG), Math.round(meanB)],
    moodId,
    variantIndex,
  }
}

export function analyzeCanvasPixels(ctx: CanvasRenderingContext2D): OpticalSpectrum | null {
  let imageData: ImageData
  try {
    imageData = ctx.getImageData(0, 0, ANALYSIS_WIDTH, ANALYSIS_HEIGHT)
  } catch {
    return null
  }
  return analyzePixelBuffer(imageData.data, ANALYSIS_WIDTH, ANALYSIS_HEIGHT)
}
