import { afterEach, describe, expect, it, vi } from 'vitest'
import { createNoiseBuffer, audioBus } from './audioBus'
import { getSharedAudioContext, resetSharedAudioForTest } from './audioContext'

function createMockAudioContext(initialState: AudioContextState = 'running') {
  const createdGains: { gain: { value: number; setTargetAtTime: ReturnType<typeof vi.fn> }; connect: ReturnType<typeof vi.fn> }[] = []
  return class MockAudioContext {
    state = initialState
    currentTime = 0
    sampleRate = 48000
    destination = {}
    createGain() {
      const node = {
        gain: { value: 1, setTargetAtTime: vi.fn<(...args: unknown[]) => void>() },
        connect: vi.fn<(...args: unknown[]) => void>(),
        disconnect: vi.fn<() => void>(),
      }
      createdGains.push(node)
      return node
    }
    createBuffer(_ch: number, len: number) {
      const data = new Float32Array(len)
      return { getChannelData: () => data }
    }
    close() {
      this.state = 'closed'
      return Promise.resolve()
    }
    static gains = createdGains
  }
}

describe('audioContext & audioBus', () => {
  afterEach(() => {
    resetSharedAudioForTest()
    audioBus.resetForTest()
    vi.unstubAllGlobals()
  })

  it('recreates AudioContext when previous context is closed', () => {
    const MockCtx = createMockAudioContext('running')
    vi.stubGlobal('window', { AudioContext: MockCtx, addEventListener: vi.fn<(...args: unknown[]) => void>() })

    const first = getSharedAudioContext()
    expect(first).not.toBeNull()
    expect(getSharedAudioContext()).toBe(first)

    void first!.close()
    const second = getSharedAudioContext()
    expect(second).not.toBeNull()
    expect(second).not.toBe(first)
  })

  it('routes 4 bus channels and creates finite noise buffers', () => {
    const MockCtx = createMockAudioContext('running')
    vi.stubGlobal('window', { AudioContext: MockCtx, addEventListener: vi.fn<(...args: unknown[]) => void>() })

    const master = audioBus.getBusNode('master')
    const ambience = audioBus.getBusNode('ambience')
    const sfx = audioBus.getBusNode('sfx')
    const voice = audioBus.getBusNode('voice')
    expect(master).not.toBeNull()
    expect(ambience).not.toBeNull()
    expect(sfx).not.toBeNull()
    expect(voice).not.toBeNull()

    const ctx = getSharedAudioContext()!
    for (const kind of ['white', 'pink', 'brown'] as const) {
      const buf = createNoiseBuffer(ctx, kind, 0.1)
      const data = buf.getChannelData(0)
      expect(data.length).toBe(4800)
      expect(data.every(Number.isFinite)).toBe(true)
    }
  })

  it('returns bounded bus volumes and applies mute attenuation cleanly', () => {
    const MockCtx = createMockAudioContext('running')
    vi.stubGlobal('window', { AudioContext: MockCtx, addEventListener: vi.fn<(...args: unknown[]) => void>() })

    const vols = audioBus.getVolumes()
    expect(vols.master).toBeGreaterThanOrEqual(0)
    expect(vols.master).toBeLessThanOrEqual(1)

    const master = audioBus.getBusNode('master') as unknown as {
      gain: { setTargetAtTime: ReturnType<typeof vi.fn<(...args: unknown[]) => void>> }
    }
    audioBus.setBusMuted(true)
    const calls = master.gain.setTargetAtTime.mock.calls
    expect(calls[calls.length - 1][0]).toBeCloseTo(0.0001, 4)

    audioBus.setBusMuted(false)
    expect(calls[calls.length - 1][0]).toBeGreaterThan(0.01)
  })
})
