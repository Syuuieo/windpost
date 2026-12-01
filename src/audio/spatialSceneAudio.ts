import type { DioramaSceneId } from '../services/albumStorage'
import { getSharedAudioContext, getSharedAudioOutput, resumeSharedAudio } from './audioContext'

export type SpatialSourceKind = 'jazz' | 'water' | 'bell' | 'embers' | 'wind' | 'chime'

export interface SpatialSourceConfig {
  id: string
  kind: SpatialSourceKind
  x: number
  z: number
  y?: number
  radius: number
  gain: number
}

/** 覆盖全部 12 座奇境的近场空间声源；随玩家 3D 坐标与高度平滑淡入淡出。 */
export const SPATIAL_SOURCES: Record<DioramaSceneId, SpatialSourceConfig[]> = {
  agra: [
    { id: 'agra-pool', kind: 'water', x: 0, z: -2.2, y: 0.4, radius: 22, gain: 0.2 },
    { id: 'agra-chime', kind: 'chime', x: 0, z: -14.5, y: 4.5, radius: 20, gain: 0.16 },
  ],
  rapanui: [
    { id: 'rapanui-surf', kind: 'water', x: 0, z: -18, y: 0, radius: 28, gain: 0.22 },
    { id: 'rapanui-wind', kind: 'wind', x: -3.5, z: -4.2, y: 3.2, radius: 18, gain: 0.18 },
  ],
  griffith: [
    { id: 'griffith-jazz', kind: 'jazz', x: 0.2, z: 5.4, y: 1.6, radius: 16, gain: 0.3 },
  ],
  giza: [
    { id: 'giza-pool', kind: 'water', x: -14.2, z: -4.5, y: 0.5, radius: 20, gain: 0.2 },
    { id: 'giza-embers', kind: 'embers', x: -5.2, z: 8.35, y: 1.2, radius: 9, gain: 0.18 },
  ],
  harbin: [
    { id: 'harbin-wind', kind: 'wind', x: 0, z: -6, y: 2.5, radius: 22, gain: 0.2 },
    { id: 'harbin-chime', kind: 'chime', x: 4.5, z: -11.2, y: 3.5, radius: 16, gain: 0.16 },
  ],
  georgia: [
    { id: 'georgia-wind', kind: 'wind', x: 0, z: -8.5, y: 4.0, radius: 24, gain: 0.2 },
    { id: 'georgia-bell', kind: 'bell', x: 1.5, z: -13.0, y: 5.0, radius: 18, gain: 0.18 },
  ],
  iceland: [
    { id: 'iceland-fjord', kind: 'water', x: 0, z: -14, y: 0, radius: 26, gain: 0.2 },
    { id: 'iceland-chime', kind: 'chime', x: -5.5, z: -6.5, y: 3.8, radius: 18, gain: 0.15 },
  ],
  kyoto: [
    { id: 'kyoto-pond', kind: 'water', x: 0, z: -7.6, y: 0.3, radius: 24, gain: 0.18 },
    { id: 'kyoto-bell', kind: 'bell', x: -14.5, z: -28.5, y: 4.5, radius: 14, gain: 0.2 },
  ],
  core: [
    { id: 'core-embers', kind: 'embers', x: 0, z: 0, y: 1.8, radius: 26, gain: 0.22 },
    { id: 'core-bell', kind: 'bell', x: 0, z: -8, y: 3.0, radius: 22, gain: 0.16 },
  ],
  rome: [
    { id: 'rome-fountain', kind: 'water', x: 6.2, z: 4.4, y: 1.0, radius: 16, gain: 0.2 },
    { id: 'rome-chime', kind: 'chime', x: -4.8, z: -9.0, y: 4.0, radius: 20, gain: 0.16 },
  ],
  paris: [
    { id: 'paris-seine', kind: 'water', x: 0, z: -10.5, y: 0, radius: 26, gain: 0.2 },
    { id: 'paris-jazz', kind: 'jazz', x: 4.8, z: 3.2, y: 1.6, radius: 16, gain: 0.22 },
  ],
  dali: [
    { id: 'dali-erhai', kind: 'water', x: 0, z: -12, y: 0.2, radius: 26, gain: 0.2 },
    { id: 'dali-chime', kind: 'chime', x: -3.2, z: 2.5, y: 2.8, radius: 16, gain: 0.18 },
  ],
}

export function distanceGain(distance: number, radius: number): number {
  if (!Number.isFinite(distance) || !Number.isFinite(radius) || radius <= 0) return 0
  const normalized = Math.min(1, Math.max(0, 1 - distance / radius))
  return normalized * normalized * (3 - 2 * normalized)
}

export function spatialPan(dx: number, dz: number, yaw: number): number {
  if (!Number.isFinite(dx) || !Number.isFinite(dz) || !Number.isFinite(yaw)) return 0
  const distance = Math.hypot(dx, dz)
  if (distance < 0.001) return 0
  const rightX = -Math.cos(yaw)
  const rightZ = Math.sin(yaw)
  return Math.min(1, Math.max(-1, (dx * rightX + dz * rightZ) / distance))
}

interface SpatialVoice {
  config: SpatialSourceConfig
  source: AudioBufferSourceNode
  gain: GainNode
  pan: StereoPannerNode
}

const bufferCacheByCtx = new WeakMap<AudioContext, Map<SpatialSourceKind, AudioBuffer>>()

function applyLoopCrossfade(buffer: AudioBuffer, fadeSeconds = 0.06) {
  const fadeSamples = Math.min(Math.floor(buffer.length * 0.25), Math.floor(buffer.sampleRate * fadeSeconds))
  if (fadeSamples <= 1) return
  for (let ch = 0; ch < buffer.numberOfChannels; ch += 1) {
    const data = buffer.getChannelData(ch)
    for (let i = 0; i < fadeSamples; i += 1) {
      const w = 0.5 * (1 - Math.cos((Math.PI * i) / fadeSamples))
      data[i] *= w
      data[data.length - 1 - i] *= w
    }
  }
}

function getOrMakeBuffer(ctx: AudioContext, kind: SpatialSourceKind): AudioBuffer {
  let ctxMap = bufferCacheByCtx.get(ctx)
  if (!ctxMap) {
    ctxMap = new Map()
    bufferCacheByCtx.set(ctx, ctxMap)
  }
  const cached = ctxMap.get(kind)
  if (cached) return cached

  let buffer: AudioBuffer
  if (kind === 'water' || kind === 'embers' || kind === 'wind') {
    const seconds = 3.2
    buffer = ctx.createBuffer(2, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate)
    for (let channel = 0; channel < 2; channel += 1) {
      const data = buffer.getChannelData(channel)
      let last = 0
      const smoothing = kind === 'water' ? 0.015 : kind === 'wind' ? 0.008 : 0.08
      const scale = kind === 'water' ? 2.6 : kind === 'wind' ? 2.1 : 1.5
      for (let i = 0; i < data.length; i += 1) {
        const white = Math.random() * 2 - 1
        last = (last + white * smoothing) / (1 + smoothing)
        data[i] = last * scale
      }
    }
  } else {
    const seconds = kind === 'jazz' ? 5.6 : kind === 'bell' ? 10 : 6.4
    buffer = ctx.createBuffer(2, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate)
    const notes =
      kind === 'jazz'
        ? [261.63, 329.63, 392, 523.25, 392, 329.63, 293.66, 349.23]
        : kind === 'bell'
          ? [82.41, 110, 164.81]
          : [523.25, 659.25, 783.99, 1046.5]
    for (let channel = 0; channel < 2; channel += 1) {
      const data = buffer.getChannelData(channel)
      for (let noteIndex = 0; noteIndex < notes.length; noteIndex += 1) {
        const start =
          kind === 'jazz' ? noteIndex * 0.62 : kind === 'bell' ? noteIndex * 3.2 : noteIndex * 1.45
        const duration = kind === 'jazz' ? 1.25 : kind === 'bell' ? 6.2 : 2.6
        const freq = notes[noteIndex]
        const startSample = Math.floor(start * ctx.sampleRate)
        const endSample = Math.min(data.length, Math.floor((start + duration) * ctx.sampleRate))
        for (let i = startSample; i < endSample; i += 1) {
          const t = (i - startSample) / ctx.sampleRate
          const decay = kind === 'jazz' ? 3.2 : kind === 'bell' ? 0.75 : 1.65
          const env = Math.exp(-t * decay) * Math.min(1, t * 45)
          const sample =
            Math.sin(2 * Math.PI * freq * t) * 0.5 +
            Math.sin(2 * Math.PI * freq * 2.003 * t) * 0.18 +
            Math.sin(2 * Math.PI * freq * 3.014 * t) * 0.08
          data[i] += sample * env * (kind === 'jazz' ? 0.33 : kind === 'chime' ? 0.18 : 0.22)
        }
      }
    }
  }

  applyLoopCrossfade(buffer, 0.06)
  ctxMap.set(kind, buffer)
  return buffer
}

/**
 * 近场空间声场：只负责某座奇境的距离音源，不接管主环境声。
 * 输出接到共享 AudioContext 总输出，因此全局静音仍然有效。
 */
export class SpatialSceneAudio {
  private ctx: AudioContext | null = null
  private output: GainNode | null = null
  private voices: SpatialVoice[] = []
  private sceneId: DioramaSceneId | null = null
  private volume = 1
  private muted = false
  private paused = false
  private disposed = false
  private generation = 0
  private lastPoseAt = 0

  setScene(sceneId: DioramaSceneId) {
    if (this.sceneId === sceneId) return
    this.sceneId = sceneId
    this.generation += 1
    this.stopVoices()
    const configs = SPATIAL_SOURCES[sceneId]
    if (!configs?.length || this.muted || this.disposed) return
    void this.start(configs, this.generation)
  }

  setVolume(volume: number) {
    this.volume = Math.min(1, Math.max(0, volume))
    this.applyOutputGain()
  }

  setMuted(muted: boolean) {
    this.muted = muted
    this.applyOutputGain()
    if (!muted && this.voices.length === 0 && this.sceneId) {
      const configs = SPATIAL_SOURCES[this.sceneId]
      if (configs?.length) void this.start(configs, ++this.generation)
    }
  }

  setPaused(paused: boolean) {
    this.paused = paused
    this.applyOutputGain()
  }

  updatePose(x: number, z: number, yaw: number, y?: number) {
    if (this.disposed || !this.ctx || this.ctx.state === 'closed') return
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now()
    if (nowMs - this.lastPoseAt < 33) return
    this.lastPoseAt = nowMs

    for (const voice of this.voices) {
      const dx = voice.config.x - x
      const dz = voice.config.z - z
      const dy = y !== undefined && Number.isFinite(y) ? (voice.config.y ?? 1.6) - y : 0
      const distance = Math.hypot(dx, dy, dz)
      const target = distanceGain(distance, voice.config.radius) * voice.config.gain
      voice.gain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.12)
      voice.pan.pan.setTargetAtTime(spatialPan(dx, dz, yaw), this.ctx.currentTime, 0.12)
    }
  }

  dispose() {
    this.disposed = true
    this.generation += 1
    this.stopVoices()
    this.ctx = null
  }

  private async start(configs: SpatialSourceConfig[], generation: number) {
    const ctx = getSharedAudioContext()
    if (!ctx || this.disposed) return
    await resumeSharedAudio()
    if (this.disposed || generation !== this.generation) return
    this.ctx = ctx
    const output = ctx.createGain()
    output.gain.value = 0
    output.connect(getSharedAudioOutput() ?? ctx.destination)
    this.output = output
    this.applyOutputGain()

    for (const config of configs) {
      const gain = ctx.createGain()
      gain.gain.value = 0
      const pan = ctx.createStereoPanner()
      const source = ctx.createBufferSource()
      source.buffer = getOrMakeBuffer(ctx, config.kind)
      source.loop = true
      source.connect(gain).connect(pan).connect(output)
      source.start()
      this.voices.push({ config, source, gain, pan })
    }
  }

  private applyOutputGain() {
    if (!this.ctx || !this.output || this.ctx.state === 'closed') return
    const target = this.muted || this.paused || this.disposed ? 0 : this.volume
    this.output.gain.setTargetAtTime(target, this.ctx.currentTime, 0.18)
  }

  private stopVoices() {
    for (const voice of this.voices) {
      try {
        voice.source.stop()
        voice.source.disconnect()
        voice.gain.disconnect()
        voice.pan.disconnect()
      } catch {
        /* already stopped */
      }
    }
    this.voices = []
    if (this.output) {
      try {
        this.output.disconnect()
      } catch {
        /* already disconnected */
      }
      this.output = null
    }
  }
}
