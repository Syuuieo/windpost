import { WORLD_SCENES } from '../worlds/scenes'
import type { CitySignature, SignatureEffect } from '../worlds/scenes'
import type { AmbientKind } from '../types/vision'

export type { CitySignature, SignatureEffect } from '../worlds/scenes'

const WORLD_SIGNATURES: Record<string, CitySignature> = Object.fromEntries(
  WORLD_SCENES.filter((scene) => scene.signature).map((scene) => [scene.city, scene.signature!]),
)

/** 仅旧版 2D 城市保留本地签名表；11 座 3D 奇境签名由 manifest 派生。 */
const LEGACY_CITY_SIGNATURES: Record<string, CitySignature> = {
  北京: {
    weather: '干冷晴',
    verb: '呵一口气',
    reply: '镜片起了雾，胡同的灯被揉成一团暖黄。她说这就是她记忆里的冬天。',
    effect: 'frost',
  },
  三亚: {
    weather: '闷热无风',
    verb: '踩一脚浪',
    reply: '海水漫过脚背。她说她从来没真正感受过浪的温度。',
    effect: 'ripple',
  },
  青岛: {
    weather: '海雾',
    verb: '踢一下防波堤',
    reply: '鞋底磕出闷响，回声被海风拖走，像很远的地方有人在回答。',
    effect: 'ripple',
  },
  成都: {
    weather: '阴天有雾',
    verb: '捧一碗热汤',
    reply: '热气模糊了镜片。她说这味道让她想起很久以前的人间。',
    effect: 'bloom',
  },
  西安: {
    weather: '落日',
    verb: '摸一下城墙',
    reply: '砖是暖的。她说地心的岩壁也热，但从不带着落日的余温。',
    effect: 'bloom',
  },
  杭州: {
    weather: '夜雨',
    verb: '抖一下伞',
    reply: '雨点弹开。她说，雨声是她最想念的声音。',
    effect: 'drizzle',
  },
  开普敦: {
    weather: '南大洋晴夏',
    verb: '迎着好望角张开手',
    reply: '云像瀑布一样从桌山边缘倾泻下来。她说风从两大洋交汇的地方吹过来真宽敞。',
    effect: 'sway',
  },
}

export const CITY_SIGNATURES: Record<string, CitySignature> = {
  ...WORLD_SIGNATURES,
  ...LEGACY_CITY_SIGNATURES,
}

const AMBIENCE_FALLBACK: Record<AmbientKind, SignatureEffect> = {
  rain: 'drizzle',
  ocean: 'ripple',
  night: 'starlight',
  cicada: 'bloom',
  wind: 'sway',
  library: 'bloom',
  snow: 'frost',
  city: 'starlight',
  none: 'sway',
}

const GENERIC_REPLY: Record<SignatureEffect, string> = {
  frost: '冷意漫上镜片。她说，原来冬天是这样贴在脸上的。',
  ripple: '水声一圈圈荡开。她说，原来声音也是有形状的。',
  starlight: '远处亮起几点光。她说，原来抬头是这样的感觉。',
  bloom: '一层暖光慢慢化开。她说，原来温度是可以被看见的。',
  drizzle: '雨点顺着画面淌下来。她说，原来雨是会走路的。',
  sway: '风从画面里穿过去。她说，原来风能带着别的东西一起走。',
}

export function citySignature(city: string): CitySignature | null {
  return CITY_SIGNATURES[city.trim()] ?? null
}

export function signatureFor(
  city: string,
  ambience: AmbientKind = 'wind',
): CitySignature {
  const known = citySignature(city)
  if (known) return known
  const effect = AMBIENCE_FALLBACK[ambience] ?? 'sway'
  return {
    weather: '',
    verb: effect === 'ripple' ? '把手伸进水里' : effect === 'starlight' ? '抬头看一会儿' : '替她深呼吸',
    reply: GENERIC_REPLY[effect],
    effect,
  }
}
