import { describe, expect, it } from 'vitest'
import {
  DEFAULT_STORY_RELAY,
  loadStoryRelay,
  saveStoryRelay,
  type StoryRelayState,
} from './storyRelay'
import type { MemoryFrame } from './memoryStripExport'

function createQuotaStorage(limit: number) {
  const store = new Map<string, string>()
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      if (value.length > limit) throw new Error('quota_exceeded')
      store.set(key, value)
    },
    removeItem: (key: string) => store.delete(key),
    clear: () => store.clear(),
  }
}

function frame(act: string, size = 2000): MemoryFrame {
  return { act, title: act, dataUrl: 'x'.repeat(size) }
}

function stateWith(memories: MemoryFrame[]): StoryRelayState {
  return {
    ...DEFAULT_STORY_RELAY,
    completedPrologue: true,
    promise: 'keep me',
    cluesFound: ['a', 'b'],
    memories,
  }
}

describe('saveStoryRelay', () => {
  it('drops the oldest memories instead of wiping the whole journal when storage is tight', () => {
    const localStorage = createQuotaStorage(5_000)
    Object.defineProperty(globalThis, 'window', {
      value: { localStorage },
      configurable: true,
    })

    saveStoryRelay(stateWith([frame('act-1'), frame('act-2'), frame('act-3')]))

    const loaded = loadStoryRelay()
    expect(loaded.promise).toBe('keep me')
    expect(loaded.cluesFound).toEqual(['a', 'b'])
    expect(loaded.memories.length).toBeLessThan(3)
    expect(loaded.memories.at(-1)?.act).toBe('act-3')
  })

  it('does not throw when storage rejects every write', () => {
    const localStorage = createQuotaStorage(0)
    Object.defineProperty(globalThis, 'window', {
      value: { localStorage },
      configurable: true,
    })

    expect(() => saveStoryRelay(stateWith([frame('act-1')]))).not.toThrow()
  })

  it('persists wish and memories across saveStoryRelay and loadStoryRelay', () => {
    const localStorage = createQuotaStorage(50_000)
    Object.defineProperty(globalThis, 'window', {
      value: { localStorage },
      configurable: true,
    })

    saveStoryRelay({
      ...DEFAULT_STORY_RELAY,
      completedPrologue: true,
      wish: '想再去一次哈尔滨的初雪',
      memories: [frame('act-1', 120), frame('act-8', 140)],
    })

    const loaded = loadStoryRelay()
    expect(loaded.wish).toBe('想再去一次哈尔滨的初雪')
    expect(loaded.memories).toHaveLength(2)
    expect(loaded.memories[1]?.act).toBe('act-8')
  })
})
