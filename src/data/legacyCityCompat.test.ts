import { describe, expect, it } from 'vitest'
import { cityProfileFor, liveStoryForCity } from './legacyCityCompat'

describe('cityProfileFor', () => {
  it('reads current 3D cities from the world manifest', () => {
    expect(cityProfileFor('洛杉矶')).toEqual({ ambience: 'wind', tempC: 21 })
    expect(cityProfileFor('哈尔滨')).toEqual({ ambience: 'snow', tempC: -7 })
    expect(cityProfileFor('京都')).toEqual({ ambience: 'wind', tempC: 16 })
  })

  it('falls back to the explicit legacy compatibility table', () => {
    expect(cityProfileFor('悉尼')).toEqual({ ambience: 'ocean', tempC: 28 })
    expect(cityProfileFor('夏威夷')).toEqual({ ambience: 'ocean', tempC: 27 })
    expect(cityProfileFor('南京')).toEqual({ ambience: 'library', tempC: 18 })
    expect(cityProfileFor('图书馆')).toEqual({ ambience: 'library', tempC: 18 })
    expect(cityProfileFor('西藏')).toEqual({ ambience: 'night', tempC: 3 })
  })

  it('returns null for unknown cities', () => {
    expect(cityProfileFor('不存在的城市')).toBeNull()
    expect(cityProfileFor('')).toBeNull()
    expect(cityProfileFor('巴')).toBeNull()
  })
})

describe('liveStoryForCity', () => {
  it('prefers the manifest signature for current cities', () => {
    const story = liveStoryForCity('洛杉矶', 'star')
    expect(story).toContain('洛杉矶实况：')
    expect(story).not.toBeNull()
  })

  it('keeps legacy city live copy', () => {
    expect(liveStoryForCity('悉尼', 'ripple')).toContain('悉尼港实况')
    expect(liveStoryForCity('悉尼', 'lamp')).toContain('悉尼海港大桥实况')
    expect(liveStoryForCity('上海', 'lamp')).toContain('上海外滩实况')
    expect(liveStoryForCity('西藏', 'star')).toContain('西藏高原实况')
  })

  it('returns null when neither manifest nor legacy data exists', () => {
    expect(liveStoryForCity('不存在的城市', 'lamp')).toBeNull()
  })
})
