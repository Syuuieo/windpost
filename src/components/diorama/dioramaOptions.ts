import type { DioramaFilter, DioramaMood, DioramaZoomPreset } from '../../scenes/diorama/types'

export const MOOD_OPTIONS: { id: DioramaMood; label: string }[] = [
  { id: 'dawn', label: '晨曦' },
  { id: 'dusk', label: '暮色' },
  { id: 'night', label: '星夜' },
]

export const ZOOM_OPTIONS: { id: DioramaZoomPreset; label: string }[] = [
  { id: 'wide', label: '全景' },
  { id: 'standard', label: '标准' },
  { id: 'macro', label: '特写' },
]

export const FILTER_OPTIONS: { id: DioramaFilter; label: string }[] = [
  { id: 'none', label: '原色' },
  { id: 'warm', label: '暖金' },
  { id: 'cinema', label: '青暮' },
]
