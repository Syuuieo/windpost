import type * as THREE from 'three'
import type { DioramaSceneId } from '../../services/albumStorage'
import type { AmbientKind } from '../../types/vision'

export type DioramaMood = 'dawn' | 'dusk' | 'night'
export type DioramaWeather = 'clear' | 'rain' | 'snow'
export type DioramaFilter = 'none' | 'warm' | 'cinema'
export type DioramaZoomPreset = 'wide' | 'standard' | 'macro'
export type DioramaSfx = 'lamp' | 'star' | 'ripple' | 'snow' | 'horn' | 'celebrate'
export type DioramaHorizonStyle =
  | 'skyline'
  | 'mountains'
  | 'islands'
  | 'snowhills'
  | 'courtyard_trees'
  | 'cavern'

/** 「场景奇遇」：漫步世界里可被点亮的一场奇观演出 */
export interface DioramaEncounterMeta {
  id: string
  title: string
  hint: string
  /** 奇遇点亮时浮现的诗意字幕 */
  verse: string
}

export interface DioramaEncounterState extends DioramaEncounterMeta {
  done: boolean
}

export interface DioramaWalkView {
  /** 直接使用世界坐标，不再按 WORLD_SCALE 换算。 */
  pos: [number, number, number]
  look: [number, number, number]
  fov: number
}

export interface DioramaSceneMeta {
  id: DioramaSceneId
  title: string
  short: string
  city: string
  region: string
  ambience: AmbientKind
  tempDusk: string
  accent: string
  interactHint: string
  loreNote: string
  stampTitle: string
  stampSubtitle: string
  walkView: DioramaWalkView
  horizonStyle: DioramaHorizonStyle
  defaultHour?: number
  encounters: readonly DioramaEncounterMeta[]
}

export {
  CURATED_DIORAMA_SCENES,
  CURATED_SCENE_IDS,
  DIORAMA_SCENES,
} from '../../worlds/scenes'

export interface DioramaInteractEvent {
  label: string
  sfx: DioramaSfx
  count: number
  awakened?: boolean
}

export interface DioramaProgressSnapshot {
  sceneId: DioramaSceneId
  encounters: DioramaEncounterState[]
  discovered: number
  total: number
  awakened: boolean
}

export interface DioramaTextures {
  plasterBump: THREE.CanvasTexture
  brickTex: THREE.CanvasTexture
  brickBump: THREE.CanvasTexture
  glowHalo: THREE.CanvasTexture
  weatheredWoodTex: THREE.CanvasTexture
  darkStoneTex: THREE.CanvasTexture
  skyscraperFacadeTex: THREE.CanvasTexture
  skyscraperEmissiveTex: THREE.CanvasTexture
}

export interface InteractiveRegistration {
  encounterId?: string
  focusPoint?: THREE.Vector3
  onClick: (point?: THREE.Vector3) => { label: string; sfx: DioramaSfx }
}

export interface DioramaBuilderCtx {
  readonly group: THREE.Group
  readonly textures: DioramaTextures
  readonly lowQuality?: boolean
  getMood(): DioramaMood
  registerInteractive(mesh: THREE.Object3D, opts: InteractiveRegistration): void
  discoverEncounter(encounterId: string): void
  isEncounterDone(encounterId: string): boolean
  bindWater(
    setRipple: (x: number, z: number) => void,
    setBio: (bio: number) => void,
    setWaterMood?: (fogHex: string, sunHex?: string, sunDir?: [number, number, number]) => void,
  ): void
  triggerRipple(x: number, z: number): void
  setWaterBio(bio: number): void
  setFinaleTrigger(fn: () => void): void
  addTick(fn: (elapsed: number, dt: number) => void): void
  addMoodHook(fn: (mood: DioramaMood) => void): void
  setWalkHeightSampler?: (fn: (x: number, z: number) => number | null) => void
  setRideAnchor?: (fn: () => { pos: THREE.Vector3; yawOffset?: number } | null) => void
  setVantageAnchor?: (vantage: { label: string; pos: [number, number, number]; yaw: number; pitch: number }) => void
  addTimeHook?: (fn: (hour: number, nightFactor: number) => void) => void
  addWeatherHook?: (fn: (weather: DioramaWeather, rainIntensity: number) => void) => void
  setWishTrigger?: (fn: () => { label: string; sfx: DioramaSfx }) => void
  addDisposeHook?: (fn: () => void) => void
  setFramingView?: (view: { pos: [number, number, number]; look: [number, number, number]; fov: number }) => void
}
