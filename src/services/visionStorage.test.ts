import { afterEach, describe, expect, it, vi } from 'vitest'
import { deleteMyVision, fitLocalBudget, getRadioSignal, sendRadioHeartbeat } from './visionApi'
import type { StoredVision, VisionPacket } from '../types/vision'

function packetOf(code: string, imageSize: number): VisionPacket {
  return {
    id: code,
    title: code,
    sender: '我',
    city: '南京',
    image: 'data:image/png;base64,' + 'A'.repeat(imageSize),
    particles: 'none',
    ambience: 'none',
    voice: null,
    tempC: 12,
    windLevel: 1,
    scentTag: '',
    focus: [],
    createdAt: 0,
  }
}

function entryOf(code: string, imageSize: number, savedAt: number): StoredVision {
  return { code, packet: packetOf(code, imageSize), savedAt, visibility: 'public', hearts: 0, echoes: [] }
}

const budgetOf = (list: StoredVision[]) => JSON.stringify(list).length

describe('fitLocalBudget', () => {
  it('keeps a small list untouched', () => {
    const list = [entryOf('A', 200, 3), entryOf('B', 200, 2), entryOf('C', 200, 1)]
    expect(fitLocalBudget(list)).toEqual(list)
  })

  it('drops the oldest entries until the list fits the budget', () => {
    const list = Array.from({ length: 6 }, (_, index) => entryOf(`K${index}`, 1_000_000, 6 - index))
    const fitted = fitLocalBudget(list)
    expect(fitted.length).toBeLessThan(list.length)
    expect(fitted.length).toBeGreaterThan(0)
    expect(budgetOf(fitted)).toBeLessThanOrEqual(3_600_000)
    expect(fitted[0].code).toBe('K0')
    expect(list[fitted.length].code).toBe(`K${fitted.length}`)
  })

  it('keeps a lone oversized entry by swapping in a placeholder image', () => {
    const list = [entryOf('BIG', 4_600_000, 1)]
    const fitted = fitLocalBudget(list)
    expect(fitted).toHaveLength(1)
    expect(fitted[0].code).toBe('BIG')
    expect(fitted[0].packet.image.length).toBeLessThan(200)
    expect(budgetOf(fitted)).toBeLessThan(2000)
  })

  it('never exceeds the local cap of 24 entries', () => {
    const list = Array.from({ length: 40 }, (_, index) => entryOf(`S${index}`, 10, 40 - index))
    expect(fitLocalBudget(list)).toHaveLength(24)
  })
})

function createMemoryStorage() {
  const store = new Map<string, string>()
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value)
    },
    removeItem: (key: string) => {
      store.delete(key)
    },
    clear: () => {
      store.clear()
    },
  }
}

describe('deleteMyVision', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('keeps the local entry and owner token when the cloud delete fails', async () => {
    const localStorage = createMemoryStorage()
    Object.defineProperty(globalThis, 'window', {
      value: { localStorage },
      configurable: true,
    })
    Object.defineProperty(globalThis, 'localStorage', {
      value: localStorage,
      configurable: true,
    })
    const ownerToken = 'a'.repeat(48)
    const entry: StoredVision = {
      ...entryOf('ABC234', 200, 1),
      origin: 'cloud',
      ownerToken,
    }
    localStorage.setItem('vision6371:packets:v1', JSON.stringify([entry]))
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
    vi.stubGlobal('document', {
      createElement: () => ({
        width: 0,
        height: 0,
        getContext: () => null,
        toDataURL: () => 'data:image/png;base64,AA==',
      }),
    })

    await expect(deleteMyVision('ABC234')).resolves.toBe('cloud-failed')

    const stored = JSON.parse(localStorage.getItem('vision6371:packets:v1') ?? '[]') as StoredVision[]
    expect(stored).toHaveLength(1)
    expect(stored[0].code).toBe('ABC234')
    expect(stored[0].ownerToken).toBe(ownerToken)
  })

  it('preserves base seed echoes and local boosts when heartbeating offline', async () => {
    const localStorage = createMemoryStorage()
    Object.defineProperty(globalThis, 'window', {
      value: { localStorage },
      configurable: true,
    })
    Object.defineProperty(globalThis, 'localStorage', {
      value: localStorage,
      configurable: true,
    })
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
    vi.stubGlobal('document', {
      createElement: () => ({
        width: 0,
        height: 0,
        getContext: () => null,
        toDataURL: () => 'data:image/png;base64,AA==',
      }),
    })

    const initial = await getRadioSignal('VRAG06')
    expect(initial).not.toBeNull()
    const baseEchoCount = initial!.echoes.length
    expect(baseEchoCount).toBeGreaterThan(0)

    const beatOnly = await sendRadioHeartbeat('VRAG06', undefined, initial!.hearts)
    expect(beatOnly.hearts).toBe(initial!.hearts + 1)
    expect(beatOnly.echoes.length).toBeGreaterThanOrEqual(baseEchoCount)

    const withMsg = await sendRadioHeartbeat('VRAG06', '离线测试回声', beatOnly.hearts)
    expect(withMsg.echoes.some((e) => e.message === '离线测试回声')).toBe(true)
    expect(withMsg.echoes.length).toBeGreaterThanOrEqual(baseEchoCount + 1)

    const reloaded = await getRadioSignal('VRAG06')
    expect(reloaded!.hearts).toBe(initial!.hearts + 2)
    expect(reloaded!.echoes.some((e) => e.message === '离线测试回声')).toBe(true)
  })

  it('sanitizes unsafe image and audio URLs when decoding local or cloud signals', async () => {
    const localStorage = createMemoryStorage()
    Object.defineProperty(globalThis, 'window', {
      value: { localStorage },
      configurable: true,
    })
    Object.defineProperty(globalThis, 'localStorage', {
      value: localStorage,
      configurable: true,
    })
    const unsafe: StoredVision = {
      ...entryOf('BAD123', 100, 1),
      packet: {
        ...entryOf('BAD123', 100, 1).packet,
        image: 'javascript:alert(1)',
        voice: 'data:text/html,<script>alert(1)</script>',
      },
    }
    localStorage.setItem('vision6371:packets:v1', JSON.stringify([unsafe]))
    const loaded = await getRadioSignal('BAD123')
    expect(loaded).not.toBeNull()
    expect(loaded!.packet.image.startsWith('data:image/svg+xml')).toBe(true)
    expect(loaded!.packet.voice).toBeNull()
  })
})
