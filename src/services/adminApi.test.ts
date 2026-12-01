import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  AdminApiError,
  adminDeleteEcho,
  adminDeleteVision,
  adminSetVisionVisibility,
  clearAdminSessionToken,
  fetchAdminOverview,
  loadAdminSessionToken,
  saveAdminSessionToken,
} from './adminApi'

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

describe('adminApi', () => {
  beforeEach(() => {
    const sessionStorage = createStorageMock()
    const localStorage = createStorageMock()
    vi.stubGlobal('window', {
      sessionStorage,
      localStorage,
      setTimeout: globalThis.setTimeout,
      clearTimeout: globalThis.clearTimeout,
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('persists and clears the admin session token safely', () => {
    expect(loadAdminSessionToken()).toBe('')
    saveAdminSessionToken('token-abc')
    expect(loadAdminSessionToken()).toBe('token-abc')
    clearAdminSessionToken()
    expect(loadAdminSessionToken()).toBe('')
  })

  it('encodes filter params and sends x-admin-token header on fetchAdminOverview', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ stats: {}, visions: [], recentEchoes: [] }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)

    await fetchAdminOverview('secret-token', { visibility: 'private', q: '京都' })

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0]
    expect(String(url)).toContain('/functions/v1/app/api/admin/overview?')
    expect(String(url)).toContain('visibility=private')
    expect(String(url)).toContain('q=%E4%BA%AC%E9%83%BD')
    expect((init?.headers as Record<string, string> | undefined)?.['x-admin-token']).toBe('secret-token')
  })

  it('maps 401 and 503 responses to typed AdminApiError', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: 'unauthorized' }), {
          status: 401,
          headers: { 'content-type': 'application/json' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: 'admin_unconfigured' }), {
          status: 503,
          headers: { 'content-type': 'application/json' },
        }),
      )
    vi.stubGlobal('fetch', fetchMock)

    await expect(fetchAdminOverview('bad', {})).rejects.toMatchObject({
      name: 'Error',
      kind: 'unauthorized',
    })
    await expect(fetchAdminOverview('bad', {})).rejects.toBeInstanceOf(AdminApiError)
  })

  it('maps network failures to offline AdminApiError', async () => {
    vi.stubGlobal('fetch', vi.fn<typeof fetch>().mockRejectedValue(new Error('ECONNREFUSED')))
    await expect(fetchAdminOverview('tok', {})).rejects.toMatchObject({ kind: 'offline' })
  })

  it('sends PATCH and DELETE requests for visions and echoes', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(() =>
      Promise.resolve(
        new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      ),
    )
    vi.stubGlobal('fetch', fetchMock)

    await adminSetVisionVisibility('tok', 'abc234', 'private')
    await adminDeleteVision('tok', 'abc234')
    await adminDeleteEcho('tok', 'echo-1')

    expect(fetchMock).toHaveBeenCalledTimes(3)
    expect(String(fetchMock.mock.calls[0][0])).toContain('/visions/ABC234')
    expect(fetchMock.mock.calls[0][1]?.method).toBe('PATCH')
    expect(fetchMock.mock.calls[1][1]?.method).toBe('DELETE')
    expect(String(fetchMock.mock.calls[2][0])).toContain('/echoes/echo-1')
    expect(fetchMock.mock.calls[2][1]?.method).toBe('DELETE')
  })
})
