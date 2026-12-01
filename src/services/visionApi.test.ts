import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { StoredVision, VisionPacket } from '../types/vision'
import {
  buildShareLink,
  deleteMyVision,
  fitLocalBudget,
  getRadioSignal,
  listMyVisions,
  listRadioSignals,
  ownsLocalVision,
  previewLocalSignals,
  publishRadioSignal,
  sendRadioHeartbeat,
} from './visionApi'

function createStorageMock() {
  const store = new Map<string, string>()
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value)
    },
    removeItem: (key: string) => {
      store.delete(key)
    },
  }
}

const SAMPLE_PACKET: VisionPacket = {
  id: 'pkt-1',
  title: '苏州河晚风',
  sender: '旅人',
  city: '上海',
  image: 'data:image/png;base64,' + 'A'.repeat(40),
  particles: 'rain',
  ambience: 'rain',
  voice: null,
  tempC: 18,
  windLevel: 2,
  scentTag: '桂花',
  focus: [],
  createdAt: 1700000000000,
}

describe('visionApi', () => {
  beforeEach(() => {
    const localStorage = createStorageMock()
    vi.stubGlobal('localStorage', localStorage)
    vi.stubGlobal('window', {
      localStorage,
      location: { href: 'https://windpost.test/', origin: 'https://windpost.test', pathname: '/' },
      setTimeout: globalThis.setTimeout,
      clearTimeout: globalThis.clearTimeout,
    })
    vi.stubGlobal('navigator', { onLine: true })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('builds a shareable signal URL with ?signal=', () => {
    expect(buildShareLink('ABC234')).toBe('https://windpost.test/?signal=ABC234')
  })

  it('falls back to local publish when offline and lists the published vision', async () => {
    vi.stubGlobal('navigator', { onLine: false })
    const res = await publishRadioSignal(SAMPLE_PACKET, 'public')
    expect(res.source).toBe('local')
    expect(res.code).toMatch(/^[A-Z2-9]{6}$/)
    expect(ownsLocalVision(res.code)).toBe(false)
    expect(listMyVisions().some((item) => item.code === res.code)).toBe(true)
  })

  it('deletes a locally stored vision cleanly', async () => {
    vi.stubGlobal('navigator', { onLine: false })
    const res = await publishRadioSignal(SAMPLE_PACKET, 'private')
    const del = await deleteMyVision(res.code)
    expect(del).toBe('local')
    expect(listMyVisions().some((item) => item.code === res.code)).toBe(false)
  })

  it('publishes to cloud when fetch succeeds and stores ownerToken', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ code: 'CLD234', ownerToken: 'f'.repeat(48) }), {
        status: 201,
        headers: { 'content-type': 'application/json' },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)

    const res = await publishRadioSignal(SAMPLE_PACKET, 'public')
    expect(res.source).toBe('cloud')
    expect(res.code).toBe('CLD234')
    expect(ownsLocalVision('CLD234')).toBe(true)
  })

  it('returns cloud-failed if cloud DELETE fails and preserves local entry', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ code: 'CLD345', ownerToken: 'e'.repeat(48) }), {
          status: 201,
          headers: { 'content-type': 'application/json' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: 'server_error' }), {
          status: 500,
          headers: { 'content-type': 'application/json' },
        }),
      )
    vi.stubGlobal('fetch', fetchMock)

    await publishRadioSignal(SAMPLE_PACKET, 'public')
    const del = await deleteMyVision('CLD345')
    expect(del).toBe('cloud-failed')
    expect(ownsLocalVision('CLD345')).toBe(true)
  })

  it('falls back to local feed when listRadioSignals fetch fails', async () => {
    vi.stubGlobal('fetch', vi.fn<typeof fetch>().mockRejectedValue(new Error('network')))
    const feed = await listRadioSignals('new')
    expect(feed.source).toBe('local')
    expect(feed.items.length).toBeGreaterThan(0)
  })

  it('returns null for empty signal codes and loads local signal when offline', async () => {
    expect(await getRadioSignal('   ')).toBeNull()
    vi.stubGlobal('navigator', { onLine: false })
    const res = await publishRadioSignal(SAMPLE_PACKET, 'public')
    const loaded = await getRadioSignal(res.code)
    expect(loaded?.packet.title).toBe('苏州河晚风')
  })

  it('records local heartbeat and echo when offline', async () => {
    vi.stubGlobal('navigator', { onLine: false })
    const res = await publishRadioSignal(SAMPLE_PACKET, 'public')
    const hb = await sendRadioHeartbeat(res.code, '晚风很柔', 0)
    expect(hb.source).toBe('local')
    expect(hb.hearts).toBe(1)
    expect(hb.echoes[0]?.message).toBe('晚风很柔')
  })

  it('evicts entries in fitLocalBudget when total serialized size exceeds budget', () => {
    const bigPacket = { ...SAMPLE_PACKET, image: 'data:image/png;base64,' + 'A'.repeat(450_000) }
    const entries: StoredVision[] = Array.from({ length: 12 }, (_, idx) => ({
      code: `C${String(idx).padStart(5, '0')}`,
      packet: bigPacket,
      thumbnail: SAMPLE_PACKET.image,
      hearts: 0,
      echoes: [],
      visibility: 'public',
      origin: 'local',
      publishedAt: 1000 + idx,
      savedAt: 1000 + idx,
    }))
    const kept = fitLocalBudget(entries)
    expect(kept.length).toBeLessThan(entries.length)
    expect(kept.length).toBeGreaterThan(0)
  })

  it('sorts previewLocalSignals by new and hot without errors', () => {
    const newest = previewLocalSignals('new')
    const hottest = previewLocalSignals('hot')
    expect(newest.length).toBeGreaterThan(0)
    expect(hottest[0].hearts).toBeGreaterThanOrEqual(hottest[hottest.length - 1].hearts)
  })

  it('merges cloud items with seeds and deduplicates codes in listRadioSignals', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          items: [
            {
              code: 'CLOUD2',
              title: '云端来信',
              sender: '小舟',
              city: '南京',
              thumbnail: SAMPLE_PACKET.image,
              tempC: 20,
              windLevel: 1,
              scentTag: '',
              particles: 'none',
              ambience: 'wind',
              hasVoice: false,
              hearts: 999,
              visibility: 'public',
              origin: 'cloud',
              publishedAt: Date.now(),
            },
          ],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    )
    vi.stubGlobal('fetch', fetchMock)

    const feed = await listRadioSignals('hot')
    expect(feed.source).toBe('cloud')
    expect(feed.items.some((item) => item.code === 'CLOUD2')).toBe(true)
  })
})
