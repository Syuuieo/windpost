import { describe, expect, it } from 'vitest'
import { application } from '../../functions/routes.mjs'

class BackendError extends Error {
  constructor(code, status) {
    super(code)
    this.code = code
    this.status = status
  }
}

class FakeDb {
  constructor(tables = {}) {
    this.tables = { visions: [], vision_echoes: [], ...tables }
  }

  from(name) {
    const rows = (this.tables[name] ??= [])
    const query = {
      inserted: undefined,
      filters: [],
      orderBy: null,
      max: null,
      op: 'select',
      patch: null,
      columns: null,
      select(cols) {
        if (typeof cols === 'string' && this.op === 'select' && this.inserted === undefined) {
          this.columns = cols.split(',').map((c) => c.trim()).filter(Boolean)
        }
        return this
      },
      project(row) {
        if (!this.columns) return { ...row }
        const out = {}
        for (const col of this.columns) {
          const jsonMatch = col.match(/^([^:]+):([a-zA-Z0-9_]+)->>([a-zA-Z0-9_]+)$/)
          if (jsonMatch) {
            const [, alias, src, key] = jsonMatch
            const obj = row[src]
            out[alias] = obj && typeof obj === 'object' && key in obj ? obj[key] : null
          } else {
            out[col] = row[col]
          }
        }
        return out
      },
      eq(column, value) {
        this.filters.push([column, value])
        return this
      },
      order(column, options = {}) {
        this.orderBy = [column, options.ascending !== false]
        return this
      },
      limit(count) {
        this.max = count
        return this
      },
      insert(row) {
        rows.push({ ...row })
        this.inserted = [{ ...row }]
        return this
      },
      insertIfAbsent(row) {
        if (rows.some((entry) => entry.code === row.code)) {
          this.inserted = []
          return this
        }
        rows.push({ ...row })
        this.inserted = [{ ...row }]
        return this
      },
      update(patch) {
        this.op = 'update'
        this.patch = patch
        return this
      },
      delete() {
        this.op = 'delete'
        return this
      },
      matches(row) {
        return this.filters.every(([column, value]) => row[column] === value)
      },
      run() {
        if (this.inserted !== undefined) return this.inserted
        let matched = rows.filter((row) => this.matches(row))
        if (this.op === 'update') {
          matched.forEach((row) => Object.assign(row, this.patch))
          return matched.map((row) => ({ ...row }))
        }
        if (this.op === 'delete') {
          matched.forEach((row) => rows.splice(rows.indexOf(row), 1))
          return matched.map((row) => ({ ...row }))
        }
        if (this.orderBy) {
          const [column, ascending] = this.orderBy
          matched = [...matched].sort((a, b) => (a[column] < b[column] ? -1 : a[column] > b[column] ? 1 : 0) * (ascending ? 1 : -1))
        }
        return (this.max == null ? matched : matched.slice(0, this.max)).map((row) => this.project(row))
      },
      then(resolve, reject) {
        try {
          resolve({ data: this.run() })
        } catch (error) {
          reject(error)
        }
      },
    }
    return query
  }
}

const VALID_TOKEN = 'a'.repeat(48)
const IMAGE = 'data:image/png;base64,' + 'A'.repeat(40)

function visionRow(overrides = {}) {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    code: 'ABC234',
    packet: { title: '测试', sender: '我', city: '南京' },
    hearts: 0,
    visibility: 'public',
    created_at: new Date().toISOString(),
    owner_token: VALID_TOKEN,
    ...overrides,
  }
}

function setup(tables, adminToken = 'secret-admin-key-2026') {
  const db = new FakeDb(tables)
  const app = application({ db, BackendError, adminToken })
  return { app, db }
}

function call(app, path, init, extra = {}) {
  return app({ request: new Request(`https://site.test/functions/v1/app${path}`, init), ...extra })
}

function deletion(app, code, token) {
  return call(app, `/api/visions/${code}`, {
    method: 'DELETE',
    headers: token === undefined ? {} : { 'x-owner-token': token },
  })
}

describe('DELETE /api/visions/:code', () => {
  it('rejects a missing or malformed ownership token', async () => {
    const { app } = setup({ visions: [visionRow()] })
    await expect(deletion(app, 'ABC234')).rejects.toMatchObject({ code: 'invalid_input', status: 400 })
    await expect(deletion(app, 'ABC234', 'abc')).rejects.toMatchObject({ code: 'invalid_input', status: 400 })
  })

  it('refuses a mismatched token', async () => {
    const { app } = setup({ visions: [visionRow()] })
    await expect(deletion(app, 'ABC234', 'b'.repeat(48))).rejects.toMatchObject({ code: 'forbidden', status: 403 })
  })

  it('refuses legacy rows that never had a token', async () => {
    const { app } = setup({ visions: [visionRow({ owner_token: null })] })
    await expect(deletion(app, 'ABC234', VALID_TOKEN)).rejects.toMatchObject({ code: 'forbidden', status: 403 })
  })

  it('deletes the vision and its echoes for the owner', async () => {
    const { app, db } = setup({
      visions: [visionRow()],
      vision_echoes: [
        { id: 'e1', vision_id: '11111111-1111-4111-8111-111111111111', message: '留一句', created_at: new Date().toISOString() },
        { id: 'e2', vision_id: 'other', message: '别人的', created_at: new Date().toISOString() },
      ],
    })
    const response = await deletion(app, 'ABC234', VALID_TOKEN)
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ deleted: true, code: 'ABC234' })
    expect(db.tables.visions).toHaveLength(0)
    expect(db.tables.vision_echoes).toHaveLength(1)
    expect(db.tables.vision_echoes[0].id).toBe('e2')
  })

  it('is idempotent for codes that are already gone', async () => {
    const { app } = setup()
    const response = await deletion(app, 'ABC234', VALID_TOKEN)
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ deleted: true, code: 'ABC234' })
  })
})

describe('POST + GET ownership handling', () => {
  const packet = {
    title: '测试风景',
    sender: '我',
    city: '南京',
    image: IMAGE,
    particles: 'none',
    ambience: 'none',
    tempC: 12,
    windLevel: 1,
    scentTag: '',
    focus: [],
  }

  it('returns an owner token once and never exposes it on reads', async () => {
    const { app } = setup()
    const created = await call(app, '/api/visions', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ packet, thumbnail: IMAGE, visibility: 'public' }),
    })
    expect(created.status).toBe(201)
    const payload = await created.json()
    expect(payload.ownerToken).toMatch(/^[0-9a-f]{48}$/)

    const read = await call(app, `/api/visions/${payload.code}`, { method: 'GET' })
    expect(read.status).toBe(200)
    expect(JSON.stringify(await read.json())).not.toContain('owner')
  })

  it('preserves optional postcard fields when supplied', async () => {
    const { app } = setup()
    const postcardPacket = {
      ...packet,
      stampId: 'tibet-snow',
      frameId: 'navy-gold',
      sticker: '🔭 仰望星河',
      weather: '晴空微风',
      letter: '把高原清冽的晚风分你一半。',
    }
    const created = await call(app, '/api/visions', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ packet: postcardPacket, thumbnail: IMAGE, visibility: 'public' }),
    })
    expect(created.status).toBe(201)
    const { code } = await created.json()

    const read = await call(app, `/api/visions/${code}`, { method: 'GET' })
    expect(read.status).toBe(200)
    const data = await read.json()
    expect(data.packet.stampId).toBe('tibet-snow')
    expect(data.packet.frameId).toBe('navy-gold')
    expect(data.packet.sticker).toBe('🔭 仰望星河')
    expect(data.packet.weather).toBe('晴空微风')
    expect(data.packet.letter).toBe('把高原清冽的晚风分你一半。')
  })

  it('throttles when the public burst window is full', async () => {
    const rows = Array.from({ length: 40 }, (_, index) =>
      visionRow({ code: `B${String(index).padStart(5, '0')}`, created_at: new Date().toISOString() }),
    )
    const { app } = setup({ visions: rows })
    await expect(
      call(app, '/api/visions', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ packet, thumbnail: IMAGE, visibility: 'public' }),
      }),
    ).rejects.toMatchObject({ code: 'rate_limited', status: 429 })
  })

  it('lets the same request through once the window has passed', async () => {
    const old = new Date(Date.now() - 60 * 60 * 1000).toISOString()
    const rows = Array.from({ length: 40 }, (_, index) =>
      visionRow({ code: `C${String(index).padStart(5, '0')}`, created_at: old }),
    )
    const { app } = setup({ visions: rows })
    const response = await call(app, '/api/visions', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ packet, thumbnail: IMAGE, visibility: 'public' }),
    })
    expect(response.status).toBe(201)
  })

  it('throttles duplicate or burst echo messages on heartbeat within 60 seconds', async () => {
    const { app } = setup({ visions: [visionRow()] })
    const first = await call(app, '/api/visions/ABC234/heartbeat', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ message: '晚风很轻' }),
    })
    expect(first.status).toBe(200)

    await expect(
      call(app, '/api/visions/ABC234/heartbeat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ message: '晚风很轻' }),
      }),
    ).rejects.toMatchObject({ code: 'rate_limited', status: 429 })
  })

  it('creates private links with 24-char high-entropy codes and keeps them readable', async () => {
    const { app } = setup()
    const created = await call(app, '/api/visions', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ packet, thumbnail: IMAGE, visibility: 'private' }),
    })
    expect(created.status).toBe(201)
    const { code } = await created.json()
    expect(code).toMatch(/^[A-Z2-9]{24}$/)

    const read = await call(app, `/api/visions/${code}`, { method: 'GET' })
    expect(read.status).toBe(200)
    expect((await read.json()).visibility).toBe('private')
  })

  it('rate limits writes per client ip without blocking other visitors', async () => {
    const { app } = setup()
    const headers = { 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.9' }
    for (let index = 0; index < 8; index += 1) {
      const response = await call(app, '/api/visions', {
        method: 'POST',
        headers,
        body: JSON.stringify({ packet, thumbnail: IMAGE, visibility: 'private' }),
      })
      expect(response.status).toBe(201)
    }
    await expect(
      call(app, '/api/visions', {
        method: 'POST',
        headers,
        body: JSON.stringify({ packet, thumbnail: IMAGE, visibility: 'private' }),
      }),
    ).rejects.toMatchObject({ code: 'rate_limited', status: 429 })

    const other = await call(app, '/api/visions', {
      method: 'POST',
      headers: { ...headers, 'x-forwarded-for': '203.0.113.10' },
      body: JSON.stringify({ packet, thumbnail: IMAGE, visibility: 'private' }),
    })
    expect(other.status).toBe(201)
  })
})

describe('Admin API', () => {
  const ADMIN = 'secret-admin-key-2026'

  it('fails closed when ADMIN_TOKEN is missing or too short', async () => {
    const { app } = setup({ visions: [visionRow()] }, 'short')
    await expect(
      call(app, '/api/admin/overview', {
        method: 'GET',
        headers: { 'x-admin-token': 'short' },
      }),
    ).rejects.toMatchObject({ code: 'admin_unconfigured', status: 503 })
  })

  it('rejects requests without a matching x-admin-token', async () => {
    const { app } = setup({ visions: [visionRow()] }, ADMIN)
    await expect(call(app, '/api/admin/overview', { method: 'GET' })).rejects.toMatchObject({
      code: 'unauthorized',
      status: 401,
    })
    await expect(
      call(app, '/api/admin/overview', {
        method: 'GET',
        headers: { 'x-admin-token': 'wrong-admin-key' },
      }),
    ).rejects.toMatchObject({ code: 'unauthorized', status: 401 })
  })

  it('returns stats, hides owner_token, and filters visions & echoes', async () => {
    const { app } = setup(
      {
        visions: [
          visionRow({
            id: 'v1',
            code: 'PUB123',
            title: '南京梧桐夜雨',
            sender: '林微',
            city: '南京',
            thumbnail: IMAGE,
            temp_c: 14,
            wind_level: 1,
            particles: 'rain',
            ambience: 'rain',
            has_voice: true,
            hearts: 5,
            visibility: 'public',
            packet: { title: '南京梧桐夜雨', sender: '林微', city: '南京', letter: '晚风吹过树梢' },
          }),
          visionRow({
            id: 'v2',
            code: 'PRV456',
            title: '雪夜私密信',
            sender: '阿远',
            city: '哈尔滨',
            thumbnail: IMAGE,
            temp_c: -12,
            wind_level: 2,
            particles: 'snow',
            ambience: 'snow',
            has_voice: false,
            hearts: 2,
            visibility: 'private',
            packet: { title: '雪夜私密信', sender: '阿远', city: '哈尔滨' },
          }),
        ],
        vision_echoes: [
          { id: 'e1', vision_id: 'v1', message: '听见雨声了', created_at: new Date().toISOString() },
          { id: 'e2', vision_id: 'v2', message: '真冷啊', created_at: new Date().toISOString() },
        ],
      },
      ADMIN,
    )

    const res = await call(app, '/api/admin/overview?visibility=private&q=%E5%93%88%E5%B0%94%E6%BB%A8', {
      method: 'GET',
      headers: { 'x-admin-token': ADMIN },
    })
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(JSON.stringify(body)).not.toContain('owner')
    expect(body.stats).toMatchObject({
      totalVisions: 2,
      publicVisions: 1,
      privateVisions: 1,
      totalHearts: 7,
      totalEchoes: 2,
      citiesCount: 2,
      voiceVisions: 1,
    })
    expect(body.visions).toHaveLength(1)
    expect(body.visions[0].code).toBe('PRV456')
    expect(body.recentEchoes).toHaveLength(1)
    expect(body.recentEchoes[0].id).toBe('e2')
  })

  it('toggles visibility, removes single echoes, and deletes visions as admin', async () => {
    const echoKeepId = '22222222-2222-4222-8222-222222222221'
    const echoDelId = '22222222-2222-4222-8222-222222222222'
    const { app, db } = setup(
      {
        visions: [visionRow({ id: 'v1', code: 'MOD234', visibility: 'public' })],
        vision_echoes: [
          { id: echoKeepId, vision_id: 'v1', message: '保留这句', created_at: new Date().toISOString() },
          { id: echoDelId, vision_id: 'v1', message: '违规留言', created_at: new Date().toISOString() },
        ],
      },
      ADMIN,
    )

    const patchRes = await call(app, '/api/admin/visions/MOD234', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', 'x-admin-token': ADMIN },
      body: JSON.stringify({ visibility: 'private' }),
    })
    expect(patchRes.status).toBe(200)
    expect(db.tables.visions[0].visibility).toBe('private')

    await expect(
      call(app, '/api/admin/echoes/not-a-uuid', {
        method: 'DELETE',
        headers: { 'x-admin-token': ADMIN },
      }),
    ).rejects.toMatchObject({ code: 'invalid_input', status: 400 })

    const delEchoRes = await call(app, `/api/admin/echoes/${echoDelId}`, {
      method: 'DELETE',
      headers: { 'x-admin-token': ADMIN },
    })
    expect(delEchoRes.status).toBe(200)
    expect(db.tables.vision_echoes.map((e) => e.id)).toEqual([echoKeepId])

    const delVisionRes = await call(app, '/api/admin/visions/MOD234', {
      method: 'DELETE',
      headers: { 'x-admin-token': ADMIN },
    })
    expect(delVisionRes.status).toBe(200)
    expect(db.tables.visions).toHaveLength(0)
    expect(db.tables.vision_echoes).toHaveLength(0)
  })
})

describe('Phase 6 security hardening', () => {
  const packet = {
    title: '测试风景',
    sender: '我',
    city: '南京',
    image: IMAGE,
    particles: 'none',
    ambience: 'none',
    tempC: 12,
    windLevel: 1,
    scentTag: '',
    focus: [],
  }

  it('stores sha256-hashed owner_token and allows DELETE for both hashed and legacy plaintext tokens', async () => {
    const { app, db } = setup({
      visions: [visionRow({ code: 'LEG234', owner_token: VALID_TOKEN })],
    })
    const created = await call(app, '/api/visions', {
      method: 'POST',
      headers: { 'Content-Type': 'APPLICATION/JSON; charset=utf-8' },
      body: JSON.stringify({ packet, thumbnail: IMAGE, visibility: 'public' }),
    })
    expect(created.status).toBe(201)
    expect(created.headers.get('X-Content-Type-Options')).toBe('nosniff')
    const { code, ownerToken } = await created.json()

    const storedRow = db.tables.visions.find((r) => r.code === code)
    expect(storedRow.owner_token).toMatch(/^sha256:[0-9a-f]{64}$/)
    expect(storedRow.owner_token).not.toContain(ownerToken)

    const delNew = await deletion(app, code, ownerToken)
    expect(delNew.status).toBe(200)

    const delLegacy = await deletion(app, 'LEG234', VALID_TOKEN)
    expect(delLegacy.status).toBe(200)
  })

  it('rejects invalid visibility, invalid base64 image, and disallowed audio mime', async () => {
    const { app } = setup()
    await expect(
      call(app, '/api/visions', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ packet, thumbnail: IMAGE, visibility: 'unlisted' }),
      }),
    ).rejects.toMatchObject({ code: 'invalid_input', status: 400 })

    await expect(
      call(app, '/api/visions', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          packet: { ...packet, image: 'data:image/png;base64,not*valid*base64*payload' },
          thumbnail: IMAGE,
          visibility: 'public',
        }),
      }),
    ).rejects.toMatchObject({ code: 'invalid_input', status: 400 })

    const created = await call(app, '/api/visions', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        packet: { ...packet, voice: 'data:audio/x-executable;base64,' + 'A'.repeat(40) },
        thumbnail: IMAGE,
        visibility: 'public',
      }),
    })
    expect(created.status).toBe(201)
    const { code } = await created.json()
    const read = await (await call(app, `/api/visions/${code}`, { method: 'GET' })).json()
    expect(read.packet.voice).toBeNull()
  })

  it('prefers trusted remoteIp over spoofed x-forwarded-for and fails closed without ip', async () => {
    const { app } = setup()
    for (let i = 0; i < 8; i += 1) {
      const res = await call(
        app,
        '/api/visions',
        {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-forwarded-for': `198.51.100.${i + 1}` },
          body: JSON.stringify({ packet, thumbnail: IMAGE, visibility: 'private' }),
        },
        { remoteIp: '203.0.113.55' },
      )
      expect(res.status).toBe(201)
    }
    await expect(
      call(
        app,
        '/api/visions',
        {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-forwarded-for': '198.51.100.99' },
          body: JSON.stringify({ packet, thumbnail: IMAGE, visibility: 'private' }),
        },
        { remoteIp: '203.0.113.55' },
      ),
    ).rejects.toMatchObject({ code: 'rate_limited', status: 429 })

    // Missing IP headers still rate-limit under __anonymous__
    for (let i = 0; i < 8; i += 1) {
      const res = await call(app, '/api/visions', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ packet, thumbnail: IMAGE, visibility: 'private' }),
      })
      expect(res.status).toBe(201)
    }
    await expect(
      call(app, '/api/visions', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ packet, thumbnail: IMAGE, visibility: 'private' }),
      }),
    ).rejects.toMatchObject({ code: 'rate_limited', status: 429 })
  })

  it('rate limits DELETE /api/visions/:code and GET /api/visions', async () => {
    const { app } = setup()
    for (let i = 0; i < 8; i += 1) {
      const res = await deletion(app, 'ABC234', VALID_TOKEN)
      expect(res.status).toBe(200)
    }
    await expect(deletion(app, 'ABC234', VALID_TOKEN)).rejects.toMatchObject({
      code: 'rate_limited',
      status: 429,
    })

    for (let i = 0; i < 120; i += 1) {
      const res = await call(app, '/api/visions', { method: 'GET' })
      expect(res.status).toBe(200)
    }
    await expect(call(app, '/api/visions', { method: 'GET' })).rejects.toMatchObject({
      code: 'rate_limited',
      status: 429,
    })
  })
})
