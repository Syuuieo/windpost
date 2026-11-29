import { RADIO_WORLD_SCENES } from '../worlds/scenes'

export interface SeedRadioBrief {
  code: string
  city: string
  title: string
  sender: string
}

export const SEED_RADIO_BRIEFS: readonly SeedRadioBrief[] = RADIO_WORLD_SCENES.map((scene) => ({
  code: scene.radio.code,
  city: scene.city,
  title: scene.radio.title,
  sender: scene.radio.sender,
}))

// 旧 2D 城市仅用于已有书签兼容，不进入默认电台预设与每日信标。
const LEGACY_SEED_RADIO_BRIEFS: readonly SeedRadioBrief[] = [
  { code: 'VRHZ01', city: '杭州', title: '杭州 · 凌晨雨夜自习室', sender: '林见' },
  { code: 'VRQD02', city: '青岛', title: '青岛 · 傍晚防波堤', sender: '周岚' },
  { code: 'VRCD03', city: '成都', title: '成都 · 桂花巷口', sender: '阿澄' },
  { code: 'VRBJ09', city: '北京', title: '北京 · 胡同初冬', sender: '小满' },
  { code: 'VRXA10', city: '西安', title: '西安 · 城墙落日', sender: '阿芷' },
  { code: 'VRSY11', city: '三亚', title: '三亚 · 凌晨海边', sender: '南风' },
  { code: 'VRCT16', city: '开普敦', title: '开普敦 · 桌山云瀑与南大洋', sender: '好望角旅人' },
]

const BRIEF_BY_CODE = new Map(
  [...SEED_RADIO_BRIEFS, ...LEGACY_SEED_RADIO_BRIEFS].map((item) => [item.code, item]),
)

export function seedBrief(code: string): SeedRadioBrief | null {
  return BRIEF_BY_CODE.get(code.trim().toUpperCase()) ?? null
}

export function seedSignalCodes(): string[] {
  return SEED_RADIO_BRIEFS.map((item) => item.code)
}

export function isSeedCode(code: string): boolean {
  return BRIEF_BY_CODE.has(code.trim().toUpperCase())
}
