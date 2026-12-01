import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  clearMailboxDraft,
  loadMailboxDraft,
  loadRadioSession,
  resetSessionStateForTest,
  saveMailboxDraft,
  saveRadioSession,
} from './sessionState'

function createStorageMock() {
  const map = new Map<string, string>()
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value)
    },
    removeItem: (key: string) => {
      map.delete(key)
    },
  }
}

describe('sessionState', () => {
  beforeEach(() => {
    vi.stubGlobal('window', { sessionStorage: createStorageMock() })
    resetSessionStateForTest()
  })

  afterEach(() => {
    resetSessionStateForTest()
    vi.unstubAllGlobals()
  })

  it('persists and patches RadioSessionState across reads', () => {
    const initial = loadRadioSession()
    expect(initial.sort).toBe('new')
    expect(initial.cutaway).toBe(false)

    saveRadioSession({
      sort: 'hot',
      selectedCity: '巴黎',
      cutaway: true,
      cameraQuat: [0, 0.5, 0, 0.86],
      cameraZoom: 0.9,
    })

    const reloaded = loadRadioSession()
    expect(reloaded.sort).toBe('hot')
    expect(reloaded.selectedCity).toBe('巴黎')
    expect(reloaded.cutaway).toBe(true)
    expect(reloaded.cameraQuat).toEqual([0, 0.5, 0, 0.86])
    expect(reloaded.cameraZoom).toBe(0.9)
  })

  it('persists MailboxDraftState and retains in-memory image until cleared', () => {
    saveMailboxDraft(
      {
        title: '黄昏电车',
        sender: '旅人',
        city: '京都',
        letter: '晚风很轻',
        weather: '晴',
        scentTag: '木香',
        sticker: '🌿',
        stampId: 'kyoto-autumn',
        frameId: 'warm-paper',
        particles: 'none',
        ambience: 'wind',
        tempC: 19,
        windLevel: 1,
        step: 2,
        presetId: null,
        focus: [],
      },
      'data:image/png;base64,AAAA',
    )

    const loaded = loadMailboxDraft()
    expect(loaded.draft?.title).toBe('黄昏电车')
    expect(loaded.draft?.step).toBe(2)
    expect(loaded.image).toBe('data:image/png;base64,AAAA')

    clearMailboxDraft()
    const cleared = loadMailboxDraft()
    expect(cleared.draft).toBeNull()
    expect(cleared.image).toBeNull()
  })
})
