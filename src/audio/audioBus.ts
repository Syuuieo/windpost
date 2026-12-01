import { getSettings, subscribeSettings } from '../services/settings'
import { getSharedAudioContext, getSharedAudioOutput } from './audioContext'

export type AudioBusChannel = 'master' | 'ambience' | 'sfx' | 'voice'
export type NoiseBufferKind = 'white' | 'pink' | 'brown'

export interface AudioBusVolumes {
  master: number
  ambience: number
  sfx: number
  voice: number
}

function clamp(v: number, min: number, max: number) {
  return Math.min(max, Math.max(min, v))
}

function readVolumesFromSettings(): AudioBusVolumes {
  const s = getSettings()
  return {
    master: Number.isFinite(s.masterVolume) ? clamp(s.masterVolume, 0, 1) : 1,
    ambience: Number.isFinite(s.ambienceVolume) ? clamp(s.ambienceVolume, 0, 1) : 1,
    sfx: Number.isFinite(s.sfxVolume) ? clamp(s.sfxVolume, 0, 1) : 1,
    voice: Number.isFinite(s.voiceVolume) ? clamp(s.voiceVolume, 0, 1) : 1,
  }
}

/** 共享噪声缓冲区工厂，统一白/粉红/布朗噪声生成。 */
export function createNoiseBuffer(
  ctx: AudioContext,
  kind: NoiseBufferKind = 'pink',
  seconds = 3,
): AudioBuffer {
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds))
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)

  if (kind === 'white') {
    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1
    }
    return buffer
  }

  if (kind === 'brown') {
    let last = 0
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1
      last = (last + 0.03 * white) / 1.03
      data[i] = last * 3.2
    }
    return buffer
  }

  let b0 = 0
  let b1 = 0
  let b2 = 0
  let b3 = 0
  let b4 = 0
  let b5 = 0
  let b6 = 0
  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1
    b0 = 0.99886 * b0 + white * 0.0555179
    b1 = 0.99332 * b1 + white * 0.0750759
    b2 = 0.96900 * b2 + white * 0.1538520
    b3 = 0.86650 * b3 + white * 0.3104856
    b4 = 0.55000 * b4 + white * 0.5329522
    b5 = -0.7616 * b5 - white * 0.0168980
    data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11
    b6 = white * 0.115926
  }
  return buffer
}

/** 共享心跳脉冲合成函数，供 Soundscape 与 AmbientMixer 共用。 */
export function triggerHeartbeatThump(
  ctx: AudioContext,
  destination: AudioNode,
  when: number,
  freq: number,
  level: number,
  reverbSend?: AudioNode | null,
): void {
  const osc = ctx.createOscillator()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(freq, when)
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq * 0.55), when + 0.26)

  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.0001, when)
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, level), when + 0.02)
  gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.34)

  const lowpass = ctx.createBiquadFilter()
  lowpass.type = 'lowpass'
  lowpass.frequency.value = 240

  osc.connect(gain).connect(lowpass)
  lowpass.connect(destination)
  if (reverbSend) lowpass.connect(reverbSend)
  osc.onended = () => {
    try {
      osc.disconnect()
      gain.disconnect()
      lowpass.disconnect()
    } catch {
      /* already disconnected */
    }
  }
  osc.start(when)
  osc.stop(when + 0.4)
}

class AudioBusManager {
  private ctx: AudioContext | null = null
  private nodes: Record<AudioBusChannel, GainNode> | null = null
  private volumes: AudioBusVolumes = readVolumesFromSettings()
  private muted = false
  private settingsUnsub: (() => void) | null = null

  private ensureSubscription() {
    if (this.settingsUnsub || typeof window === 'undefined') return
    this.volumes = readVolumesFromSettings()
    this.settingsUnsub = subscribeSettings(() => {
      this.volumes = readVolumesFromSettings()
      this.applyGains(0.12)
    })
  }

  private ensureNodes(): Record<AudioBusChannel, GainNode> | null {
    this.ensureSubscription()
    const ctx = getSharedAudioContext()
    const out = getSharedAudioOutput()
    if (!ctx || !out) return null

    if (this.ctx !== ctx || !this.nodes) {
      const master = ctx.createGain()
      const ambience = ctx.createGain()
      const sfx = ctx.createGain()
      const voice = ctx.createGain()
      ambience.connect(master)
      sfx.connect(master)
      voice.connect(master)
      master.connect(out)
      this.ctx = ctx
      this.nodes = { master, ambience, sfx, voice }
      this.applyGains(0.01)
    }
    return this.nodes
  }

  private applyGains(smoothing = 0.08) {
    if (!this.ctx || !this.nodes || this.ctx.state === 'closed') return
    const t = this.ctx.currentTime
    const masterGain = this.muted ? 0.0001 : Math.max(0.0001, this.volumes.master)
    this.nodes.master.gain.setTargetAtTime(masterGain, t, smoothing)
    this.nodes.ambience.gain.setTargetAtTime(Math.max(0.0001, this.volumes.ambience), t, smoothing)
    this.nodes.sfx.gain.setTargetAtTime(Math.max(0.0001, this.volumes.sfx), t, smoothing)
    this.nodes.voice.gain.setTargetAtTime(Math.max(0.0001, this.volumes.voice), t, smoothing)
  }

  getBusNode(channel: AudioBusChannel): GainNode | null {
    const nodes = this.ensureNodes()
    return nodes ? nodes[channel] : null
  }

  getVolumes(): AudioBusVolumes {
    this.ensureSubscription()
    return { ...this.volumes }
  }

  setBusMuted(muted: boolean) {
    this.muted = muted
    this.applyGains(0.06)
  }

  resetForTest() {
    this.ctx = null
    this.nodes = null
    this.muted = false
    this.volumes = readVolumesFromSettings()
  }
}

export const audioBus = new AudioBusManager()
