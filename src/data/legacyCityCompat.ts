import type { AmbientKind } from '../types/vision'
import { WORLD_SCENES, type WorldSceneManifest } from '../worlds/scenes'

export type LiveKind = 'lamp' | 'star' | 'ripple' | 'snow'

export interface CityProfile {
  ambience: AmbientKind
  tempC: number
}

interface LegacyCityProfile extends CityProfile {
  live?: Partial<Record<LiveKind, string>>
  liveEverywhere?: string
}

/** 已下线 2D 城市的显式兼容资料；不要在新城市中继续扩展这张表。 */
export const LEGACY_CITY_COMPAT: Record<string, LegacyCityProfile> = {
  上海: {
    ambience: 'city',
    tempC: 18,
    liveEverywhere: '上海外滩实况：江岸人群熙攘走过石栏杆，对岸灯光秀随海关大钟一起亮起。',
  },
  南京: {
    ambience: 'library',
    tempC: 18,
    liveEverywhere: '南京自习室实况：窗边正有人轻轻翻动书页，玻璃外滴着细密温柔的晚雨。',
  },
  武汉: {
    ambience: 'city',
    tempC: 18,
    liveEverywhere: '武汉江滩实况：江风从大桥下穿过，轮渡汽笛把暮色推得很远。',
  },
  拉萨: {
    ambience: 'night',
    tempC: 3,
    liveEverywhere: '西藏高原实况：零下几度的晴朗夜空干净透明，头顶银河正一颗接一颗点亮。',
  },
  悉尼: {
    ambience: 'ocean',
    tempC: 28,
    live: {
      ripple: '悉尼港实况：海湾正有渡轮与帆船穿过，28°C 的海风推开一层层白浪。',
      lamp: '悉尼海港大桥实况：桥上车流与霓虹依次亮起，熙熙攘攘穿过盛夏傍晚。',
    },
    liveEverywhere: '悉尼海港大桥实况：桥上车流与霓虹依次亮起，熙熙攘攘穿过盛夏傍晚。',
  },
  夏威夷: {
    ambience: 'ocean',
    tempC: 27,
    live: {
      ripple: '夏威夷椰林实况：珊瑚鱼跃出蓝绿浅海，岸边椰树摇下一阵清甜海风。',
      lamp: '夏威夷栈桥实况：晚霞把火山崖染成橘红，沙滩上的椰林灯一盏盏亮起。',
    },
    liveEverywhere: '夏威夷栈桥实况：晚霞把火山崖染成橘红，沙滩上的椰林灯一盏盏亮起。',
  },
}

const LEGACY_CITY_ALIASES: Record<string, string> = {
  图书馆: '南京',
  西藏: '拉萨',
}

function findManifest(city: string): WorldSceneManifest | null {
  const c = city.trim()
  if (!c) return null
  const exact = WORLD_SCENES.find((scene) => scene.city === c)
  if (exact) return exact
  if (c.length < 2) return null
  return WORLD_SCENES.find((scene) => c.includes(scene.city) || scene.city.includes(c)) ?? null
}

function parseTempC(tempDusk: string): number | null {
  const match = tempDusk.match(/(-?\d+(?:\.\d+)?)\s*°C/)
  return match ? Number(match[1]) : null
}

export function legacyCityProfile(city: string): LegacyCityProfile | null {
  const c = city.trim()
  if (!c) return null
  const directKey = LEGACY_CITY_ALIASES[c]
  if (directKey && LEGACY_CITY_COMPAT[directKey]) return LEGACY_CITY_COMPAT[directKey]
  if (LEGACY_CITY_COMPAT[c]) return LEGACY_CITY_COMPAT[c]
  if (c.length < 2) return null
  for (const [alias, key] of Object.entries(LEGACY_CITY_ALIASES)) {
    if (c.includes(alias)) return LEGACY_CITY_COMPAT[key] ?? null
  }
  for (const [key, profile] of Object.entries(LEGACY_CITY_COMPAT)) {
    if (c.includes(key)) return profile
  }
  return null
}

export function cityProfileFor(city: string): CityProfile | null {
  const manifest = findManifest(city)
  if (manifest) {
    const tempC = parseTempC(manifest.tempDusk)
    if (tempC !== null) return { ambience: manifest.ambience, tempC }
  }
  const legacy = legacyCityProfile(city)
  return legacy ? { ambience: legacy.ambience, tempC: legacy.tempC } : null
}

export function liveStoryForCity(city: string, kind: LiveKind): string | null {
  const manifest = findManifest(city)
  if (manifest?.signature) {
    return `${manifest.city}实况：${manifest.signature.weather}。${manifest.signature.reply}`
  }
  const legacy = legacyCityProfile(city)
  if (!legacy) return null
  return legacy.live?.[kind] ?? legacy.liveEverywhere ?? null
}
