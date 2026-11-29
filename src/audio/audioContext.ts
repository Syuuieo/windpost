type AudioContextConstructor = typeof AudioContext

let sharedContext: AudioContext | null = null
let sharedOutput: GainNode | null = null
let globallyMuted = false

function resolveAudioContextConstructor(): AudioContextConstructor | null {
  if (typeof window === 'undefined') return null
  return (
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: AudioContextConstructor }).webkitAudioContext ??
    null
  )
}

/** 全局唯一 AudioContext：所有氛围声、语音、音效与脉冲共用，避免多份重复初始化。 */
export function getSharedAudioContext(): AudioContext | null {
  if (sharedContext) return sharedContext
  const Ctor = resolveAudioContextConstructor()
  if (!Ctor) return null
  sharedContext = new Ctor()
  sharedOutput = sharedContext.createGain()
  sharedOutput.gain.value = globallyMuted ? 0 : 1
  sharedOutput.connect(sharedContext.destination)
  return sharedContext
}

/** 所有可听声音统一接到该输出增益，全局静音只需改这一个节点。 */
export function getSharedAudioOutput(): GainNode | null {
  getSharedAudioContext()
  return sharedOutput
}

export async function resumeSharedAudio(): Promise<AudioContext | null> {
  const ctx = getSharedAudioContext()
  if (!ctx) return null
  if (ctx.state !== 'running') {
    try {
      await ctx.resume()
    } catch {
      /* 浏览器可能要求下一次用户手势再恢复 */
    }
  }
  return ctx
}

export function setGlobalAudioMuted(muted: boolean): void {
  globallyMuted = muted
  if (!sharedContext || !sharedOutput) return
  sharedOutput.gain.setTargetAtTime(muted ? 0 : 1, sharedContext.currentTime, 0.02)
}

export function isGlobalAudioMuted(): boolean {
  return globallyMuted
}
