// 地球表面电台的公开接口：匿名可投递 / 接收，所有数据库访问都在函数内完成。
const MAX_BODY_BYTES = 9 * 1024 * 1024
const MAX_IMAGE_CHARS = 4_600_000
const MAX_VOICE_CHARS = 2_600_000
const MAX_THUMBNAIL_CHARS = 360_000
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const PUBLIC_CODE_LENGTH = 6
const PRIVATE_CODE_LENGTH = 24
const PARTICLES = new Set(['rain', 'firefly', 'snow', 'dust', 'none'])
const AMBIENCES = new Set(['wind', 'rain', 'ocean', 'cicada', 'night', 'library', 'snow', 'city', 'none'])
const FRAME_IDS = new Set(['navy-gold', 'warm-paper', 'aurora-air'])
const MAX_ECHOES = 24
const PUBLIC_BURST_WINDOW_MS = 10 * 60 * 1000
const PUBLIC_BURST_LIMIT = 40
const CLIENT_WRITE_WINDOW_MS = 10 * 60 * 1000
const CLIENT_WRITE_LIMIT = 8
const CLIENT_HEARTBEAT_WINDOW_MS = 60 * 1000
const CLIENT_HEARTBEAT_LIMIT = 60
const CLIENT_READ_WINDOW_MS = 60 * 1000
const CLIENT_READ_LIMIT = 120
const CLIENT_ADMIN_WINDOW_MS = 60 * 1000
const CLIENT_ADMIN_LIMIT = 20
const HEARTBEAT_ECHO_WINDOW_MS = 60 * 1000
const HEARTBEAT_ECHO_BURST_LIMIT = 12
const ADMIN_FETCH_LIMIT = 200
const BUCKET_CAPACITY = 4096
const BUCKET_EVICT_COUNT = 410
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const IMAGE_DATA_RE = /^data:image\/(?:webp|jpeg|png);base64,([A-Za-z0-9+/]+=*)$/i
const VOICE_DATA_RE = /^data:audio\/(?:webm|ogg|mp4|mpeg|wav|aac)(?:;codecs=[a-z0-9., -]+)?;base64,([A-Za-z0-9+/]+=*)$/i
const encoder = new TextEncoder()

async function sha256Bytes(value) {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(value))
  return new Uint8Array(digest)
}

async function sha256Hex(value) {
  const bytes = await sha256Bytes(value)
  let hex = ''
  for (const byte of bytes) hex += byte.toString(16).padStart(2, '0')
  return hex
}

async function timingSafeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length === 0 || b.length === 0) {
    return false
  }
  const [left, right] = await Promise.all([sha256Bytes(a), sha256Bytes(b)])
  let diff = 0
  for (let i = 0; i < left.length; i += 1) {
    diff |= left[i] ^ right[i]
  }
  return diff === 0
}

const json = (body, status = 200) =>
  Response.json(body, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  })

const isRecord = (value) => typeof value === 'object' && value !== null && !Array.isArray(value)
const text = (value, max, required = false) => typeof value === 'string'
  && value.length <= max
  && (!required || value.trim().length > 0)
  && !value.includes('\0')

function imageData(value, max) {
  if (typeof value !== 'string' || value.length > max) return false
  const match = value.match(IMAGE_DATA_RE)
  if (!match) return false
  const payload = match[1]
  return payload.length >= 16 && payload.length % 4 !== 1
}

function voiceData(value, max) {
  if (typeof value !== 'string' || value.length > max) return false
  const match = value.match(VOICE_DATA_RE)
  if (!match) return false
  const payload = match[1]
  return payload.length >= 16 && payload.length % 4 !== 1
}

function makeCode(length = PUBLIC_CODE_LENGTH) {
  const bytes = crypto.getRandomValues(new Uint8Array(length))
  let code = ''
  for (const byte of bytes) code += CODE_ALPHABET[byte % CODE_ALPHABET.length]
  return code
}

function makeOwnerToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(24))
  let token = ''
  for (const byte of bytes) token += byte.toString(16).padStart(2, '0')
  return token
}

function cleanFocus(value) {
  if (!Array.isArray(value)) return []
  return value.slice(0, 3).map((point, index) => {
    if (!isRecord(point)) return null
    const x = Number(point.x)
    const y = Number(point.y)
    if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || x > 1 || y < 0 || y > 1) return null
    return {
      id: text(point.id, 64) ? point.id : `focus-${index + 1}`,
      x,
      y,
      note: text(point.note, 160) ? point.note : '',
    }
  }).filter(Boolean)
}

function cleanPacket(value) {
  if (!isRecord(value)) return null
  if (!text(value.title, 80, true) || !text(value.sender, 40, true) || !text(value.city, 30, true)) return null
  if (!imageData(value.image, MAX_IMAGE_CHARS)) return null
  if (!PARTICLES.has(value.particles) || !AMBIENCES.has(value.ambience)) return null
  const tempC = Number(value.tempC)
  const windLevel = Number(value.windLevel)
  if (!Number.isFinite(tempC) || tempC < -60 || tempC > 60) return null
  if (!Number.isInteger(windLevel) || windLevel < 0 || windLevel > 3) return null
  const voice = value.voice == null
    ? null
    : voiceData(value.voice, MAX_VOICE_CHARS) ? value.voice : null
  const packet = {
    id: text(value.id, 64) ? value.id : crypto.randomUUID(),
    title: value.title.trim(),
    sender: value.sender.trim(),
    city: value.city.trim(),
    image: value.image,
    particles: value.particles,
    ambience: value.ambience,
    voice,
    tempC: Math.round(tempC),
    windLevel,
    scentTag: text(value.scentTag, 50) ? value.scentTag.trim() : '',
    focus: cleanFocus(value.focus),
    createdAt: Date.now(),
  }
  if (text(value.stampId, 32, true)) packet.stampId = value.stampId.trim()
  if (typeof value.frameId === 'string' && FRAME_IDS.has(value.frameId)) packet.frameId = value.frameId
  if (text(value.sticker, 28, true)) packet.sticker = value.sticker.trim()
  if (text(value.weather, 28, true)) packet.weather = value.weather.trim()
  if (text(value.letter, 220, true)) packet.letter = value.letter.trim()
  return packet
}

function echoOf(row) {
  return {
    id: row.id,
    message: row.message,
    createdAt: Date.parse(row.created_at),
  }
}

function previewOf(row) {
  return {
    code: row.code,
    title: row.title,
    sender: row.sender,
    city: row.city,
    thumbnail: row.thumbnail,
    tempC: row.temp_c,
    windLevel: row.wind_level,
    scentTag: row.scent_tag,
    particles: row.particles,
    ambience: row.ambience,
    hasVoice: row.has_voice === true,
    hearts: row.hearts,
    visibility: 'public',
    origin: 'cloud',
    publishedAt: Date.parse(row.created_at),
  }
}

export function application({ db, BackendError, adminToken = '' }) {
  const fail = (code, status) => { throw new BackendError(code, status) }
  const rows = (result) => {
    if (result.error) fail(result.error.code, result.error.status)
    return result.data
  }

  const clientBuckets = new Map()

  function clientKey(request, remoteIp, scope) {
    const trusted = typeof remoteIp === 'string' ? remoteIp.trim() : ''
    const direct =
      (request.headers.get('cf-connecting-ip') ?? request.headers.get('x-real-ip') ?? '').trim()
    const forwardedParts = (request.headers.get('x-forwarded-for') ?? '')
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean)
    const ip = trusted || direct || forwardedParts[forwardedParts.length - 1] || '__anonymous__'
    return `${scope}:${ip}`
  }

  function assertClientLimit(request, remoteIp, scope, limit, windowMs) {
    const key = clientKey(request, remoteIp, scope)
    const now = Date.now()
    const current = clientBuckets.get(key)
    if (!current || current.resetAt <= now) {
      if (clientBuckets.size >= BUCKET_CAPACITY) {
        for (const [bucketKey, bucket] of clientBuckets) {
          if (bucket.resetAt <= now) clientBuckets.delete(bucketKey)
        }
        if (clientBuckets.size >= BUCKET_CAPACITY) {
          let evicted = 0
          for (const bucketKey of clientBuckets.keys()) {
            clientBuckets.delete(bucketKey)
            evicted += 1
            if (evicted >= BUCKET_EVICT_COUNT) break
          }
        }
      }
      clientBuckets.set(key, { count: 1, resetAt: now + windowMs })
      return
    }
    if (current.count >= limit) fail('rate_limited', 429)
    current.count += 1
  }

  async function assertAdmin(request, remoteIp) {
    assertClientLimit(request, remoteIp, 'admin', CLIENT_ADMIN_LIMIT, CLIENT_ADMIN_WINDOW_MS)
    const expected = typeof adminToken === 'string' ? adminToken.trim() : ''
    if (expected.length < 8) fail('admin_unconfigured', 503)
    const provided = (request.headers.get('x-admin-token') ?? '').trim()
    if (!(await timingSafeEqual(provided, expected))) fail('unauthorized', 401)
  }

  async function input(request) {
    const contentType = (request.headers.get('content-type') ?? '').toLowerCase().trim()
    if (!contentType.startsWith('application/json')) fail('invalid_input', 400)
    const reader = request.body?.getReader()
    if (!reader) fail('invalid_input', 400)
    let size = 0
    const chunks = []
    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        size += value.length
        if (size > MAX_BODY_BYTES) {
          await reader.cancel()
          fail('payload_too_large', 413)
        }
        chunks.push(value)
      }
    } finally {
      reader.releaseLock()
    }
    const bytes = new Uint8Array(size)
    let offset = 0
    for (const chunk of chunks) {
      bytes.set(chunk, offset)
      offset += chunk.length
    }
    try {
      return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
    } catch {
      fail('invalid_input', 400)
    }
  }

  async function findVision(code) {
    const found = rows(await db.from('visions')
      .select('id,code,packet,hearts,visibility,created_at,owner_token')
      .eq('code', code)
      .limit(1))
    return found?.[0] ?? null
  }

  async function recentEchoes(visionId) {
    const found = rows(await db.from('vision_echoes')
      .select('id,message,created_at')
      .eq('vision_id', visionId)
      .order('created_at', { ascending: false })
      .limit(MAX_ECHOES))
    return (found ?? []).map(echoOf)
  }

  async function assertCreateQuota(visibility) {
    const recent = rows(await db.from('visions')
      .select('created_at')
      .eq('visibility', visibility)
      .order('created_at', { ascending: false })
      .limit(PUBLIC_BURST_LIMIT))
    if (!recent || recent.length < PUBLIC_BURST_LIMIT) return
    const oldest = Date.parse(recent[recent.length - 1].created_at)
    if (Number.isFinite(oldest) && Date.now() - oldest < PUBLIC_BURST_WINDOW_MS) {
      fail('rate_limited', 429)
    }
  }

  async function createVision(body) {
    if (!isRecord(body)) fail('invalid_input', 400)
    if (body.visibility !== undefined && body.visibility !== 'public' && body.visibility !== 'private') {
      fail('invalid_input', 400)
    }
    const packet = cleanPacket(body.packet)
    if (!packet) fail('invalid_input', 400)
    const visibility = body.visibility === 'private' ? 'private' : 'public'
    await assertCreateQuota(visibility)
    let thumbnail
    if (body.thumbnail != null) {
      if (!imageData(body.thumbnail, MAX_THUMBNAIL_CHARS)) fail('invalid_input', 400)
      thumbnail = body.thumbnail
    } else if (packet.image.length <= MAX_THUMBNAIL_CHARS) {
      thumbnail = packet.image
    } else {
      fail('invalid_input', 400)
    }
    const ownerToken = makeOwnerToken()
    const ownerTokenHash = `sha256:${await sha256Hex(ownerToken)}`
    const record = {
      title: packet.title,
      sender: packet.sender,
      city: packet.city,
      thumbnail,
      particles: packet.particles,
      ambience: packet.ambience,
      has_voice: packet.voice !== null,
      temp_c: packet.tempC,
      wind_level: packet.windLevel,
      scent_tag: packet.scentTag,
      visibility,
      hearts: 0,
      created_at: new Date().toISOString(),
      packet,
      owner_token: ownerTokenHash,
    }
    for (let attempt = 0; attempt < 8; attempt += 1) {
      const code = makeCode(visibility === 'private' ? PRIVATE_CODE_LENGTH : PUBLIC_CODE_LENGTH)
      const inserted = rows(await db.from('visions')
        .insertIfAbsent({ ...record, code }, { onConflict: 'code' })
        .select('code,created_at'))
      if (inserted?.length) return { code, publishedAt: Date.parse(inserted[0].created_at), ownerToken }
    }
    fail('code_unavailable', 503)
  }

  return async (ctx) => {
    const request = ctx.request
    const remoteIp = typeof ctx.remoteIp === 'string' ? ctx.remoteIp : ''
    const pathname = new URL(request.url).pathname
    const match = pathname.match(/^\/(?:functions\/v1\/)?(?:app|app-d[0-9a-f]{32})(\/.*)?$/)
    if (!match) fail('not_found', 404)
    const path = match[1] || '/'

    if (path === '/api/health' && request.method === 'GET') {
      return json({ ok: true })
    }

    if (path === '/api/admin/overview' && request.method === 'GET') {
      await assertAdmin(request, remoteIp)
      const url = new URL(request.url)
      const visibilityParam = url.searchParams.get('visibility')
      const visibilityFilter =
        visibilityParam === 'public' || visibilityParam === 'private' ? visibilityParam : 'all'
      const q = (url.searchParams.get('q') ?? '').trim().toLowerCase()
      const rawLimit = Number(url.searchParams.get('limit'))
      const rawOffset = Number(url.searchParams.get('offset'))
      const pageLimit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(100, Math.floor(rawLimit)) : 50
      const pageOffset = Number.isFinite(rawOffset) && rawOffset >= 0 ? Math.floor(rawOffset) : 0

      const visionRows = rows(await db.from('visions')
        .select('id,code,title,sender,city,thumbnail,particles,ambience,has_voice,temp_c,wind_level,scent_tag,visibility,hearts,created_at,letter:packet->>letter,weather:packet->>weather,sticker:packet->>sticker,stamp_id:packet->>stampId')
        .order('created_at', { ascending: false })
        .limit(ADMIN_FETCH_LIMIT)) ?? []

      const echoRows = rows(await db.from('vision_echoes')
        .select('id,vision_id,message,created_at')
        .order('created_at', { ascending: false })
        .limit(ADMIN_FETCH_LIMIT)) ?? []

      const visionById = new Map()
      const echoesByVision = new Map()
      for (const row of visionRows) {
        visionById.set(row.id, row)
      }
      for (const row of echoRows) {
        const list = echoesByVision.get(row.vision_id) ?? []
        list.push(echoOf(row))
        echoesByVision.set(row.vision_id, list)
      }

      const cutoff24h = Date.now() - 24 * 60 * 60 * 1000
      const cities = new Set()
      let publicVisions = 0
      let privateVisions = 0
      let totalHearts = 0
      let voiceVisions = 0
      let recent24h = 0

      const allVisions = visionRows.map((row) => {
        const vis = row.visibility === 'private' ? 'private' : 'public'
        if (vis === 'private') privateVisions += 1
        else publicVisions += 1
        totalHearts += Number(row.hearts) || 0
        if (row.has_voice === true) voiceVisions += 1
        if (row.city) cities.add(row.city)
        const publishedAt = Date.parse(row.created_at)
        if (Number.isFinite(publishedAt) && publishedAt >= cutoff24h) recent24h += 1

        const pkt = isRecord(row.packet) ? row.packet : null
        return {
          id: row.id,
          code: row.code,
          title: row.title,
          sender: row.sender,
          city: row.city,
          thumbnail: row.thumbnail,
          tempC: row.temp_c,
          windLevel: row.wind_level,
          scentTag: row.scent_tag ?? '',
          particles: row.particles,
          ambience: row.ambience,
          hasVoice: row.has_voice === true,
          hearts: Number(row.hearts) || 0,
          visibility: vis,
          publishedAt,
          letter: typeof row.letter === 'string' ? row.letter : (typeof pkt?.letter === 'string' ? pkt.letter : ''),
          weather: typeof row.weather === 'string' ? row.weather : (typeof pkt?.weather === 'string' ? pkt.weather : ''),
          sticker: typeof row.sticker === 'string' ? row.sticker : (typeof pkt?.sticker === 'string' ? pkt.sticker : ''),
          stampId: typeof row.stamp_id === 'string' ? row.stamp_id : (typeof pkt?.stampId === 'string' ? pkt.stampId : ''),
          echoes: echoesByVision.get(row.id) ?? [],
        }
      })

      const filteredVisions = allVisions.filter((item) => {
        if (visibilityFilter !== 'all' && item.visibility !== visibilityFilter) return false
        if (!q) return true
        return (
          item.code.toLowerCase().includes(q) ||
          item.title.toLowerCase().includes(q) ||
          item.sender.toLowerCase().includes(q) ||
          item.city.toLowerCase().includes(q) ||
          item.scentTag.toLowerCase().includes(q) ||
          item.letter.toLowerCase().includes(q)
        )
      })
      const pageVisions = filteredVisions.slice(pageOffset, pageOffset + pageLimit)

      const recentEchoes = echoRows
        .map((row) => {
          const parent = visionById.get(row.vision_id)
          return {
            id: row.id,
            visionId: row.vision_id,
            visionCode: parent?.code ?? '',
            visionTitle: parent?.title ?? '已移除的视野',
            city: parent?.city ?? '',
            message: row.message,
            createdAt: Date.parse(row.created_at),
          }
        })
        .filter((item) => {
          if (!q) return true
          return (
            item.message.toLowerCase().includes(q) ||
            item.visionCode.toLowerCase().includes(q) ||
            item.visionTitle.toLowerCase().includes(q) ||
            item.city.toLowerCase().includes(q)
          )
        })
        .slice(0, 80)

      return json({
        stats: {
          totalVisions: allVisions.length,
          publicVisions,
          privateVisions,
          totalHearts,
          totalEchoes: echoRows.length,
          citiesCount: cities.size,
          voiceVisions,
          recent24h,
        },
        visions: pageVisions,
        pagination: {
          limit: pageLimit,
          offset: pageOffset,
          total: filteredVisions.length,
          hasMore: pageOffset + pageVisions.length < filteredVisions.length,
        },
        recentEchoes,
      })
    }

    const adminVision = path.match(/^\/api\/admin\/visions\/([A-Za-z0-9]{6,24})$/)
    if (adminVision && /^[A-Z2-9]{6,24}$/.test(adminVision[1].toUpperCase())) {
      const code = adminVision[1].toUpperCase()
      if (request.method === 'PATCH') {
        await assertAdmin(request, remoteIp)
        const body = await input(request)
        if (!isRecord(body) || (body.visibility !== 'public' && body.visibility !== 'private')) {
          fail('invalid_input', 400)
        }
        const vision = await findVision(code)
        if (!vision) fail('not_found', 404)
        rows(await db.from('visions')
          .update({ visibility: body.visibility })
          .eq('id', vision.id)
          .select('code,visibility'))
        return json({ code, visibility: body.visibility })
      }
      if (request.method === 'DELETE') {
        await assertAdmin(request, remoteIp)
        const vision = await findVision(code)
        if (!vision) return json({ deleted: true, code })
        rows(await db.from('vision_echoes').delete().eq('vision_id', vision.id).select('id'))
        const removed = rows(await db.from('visions').delete().eq('id', vision.id).select('id'))
        if (!removed?.length) fail('write_conflict', 409)
        return json({ deleted: true, code })
      }
    }

    const adminEcho = path.match(/^\/api\/admin\/echoes\/([^/]+)$/)
    if (adminEcho && request.method === 'DELETE') {
      await assertAdmin(request, remoteIp)
      let id = ''
      try {
        id = decodeURIComponent(adminEcho[1]).trim()
      } catch {
        fail('invalid_input', 400)
      }
      if (!UUID_RE.test(id)) fail('invalid_input', 400)
      rows(await db.from('vision_echoes').delete().eq('id', id).select('id'))
      return json({ deleted: true, id })
    }

    if (path === '/api/visions' && request.method === 'GET') {
      assertClientLimit(request, remoteIp, 'list', CLIENT_READ_LIMIT, CLIENT_READ_WINDOW_MS)
      const url = new URL(request.url)
      const sort = url.searchParams.get('sort') === 'hot' ? 'hot' : 'new'
      const limit = Math.min(48, Math.max(1, Number(url.searchParams.get('limit')) || 32))
      let query = db.from('visions')
        .select('code,title,sender,city,thumbnail,particles,ambience,has_voice,temp_c,wind_level,scent_tag,hearts,created_at')
        .eq('visibility', 'public')
      query = sort === 'hot'
        ? query.order('hearts', { ascending: false }).order('created_at', { ascending: false })
        : query.order('created_at', { ascending: false })
      const found = rows(await query.limit(limit))
      return json({ items: (found ?? []).map(previewOf) })
    }

    if (path === '/api/visions' && request.method === 'POST') {
      assertClientLimit(request, remoteIp, 'write', CLIENT_WRITE_LIMIT, CLIENT_WRITE_WINDOW_MS)
      const result = await createVision(await input(request))
      return json(result, 201)
    }

    const heartbeat = path.match(/^\/api\/visions\/([A-Za-z0-9]{6,24})\/heartbeat$/)
    if (heartbeat && request.method === 'POST' && /^[A-Z2-9]{6,24}$/.test(heartbeat[1].toUpperCase())) {
      assertClientLimit(request, remoteIp, 'heartbeat', CLIENT_HEARTBEAT_LIMIT, CLIENT_HEARTBEAT_WINDOW_MS)
      const body = await input(request)
      const message = body?.message == null ? '' : body.message
      if (
        message !== '' &&
        (typeof message !== 'string' ||
          message.includes('\0') ||
          message.length > 160 ||
          !message.trim() ||
          message.trim().length > 120)
      ) {
        fail('invalid_input', 400)
      }
      const code = heartbeat[1].toUpperCase()
      const vision = await findVision(code)
      if (!vision) fail('not_found', 404)
      const trimmedMsg = message.trim()
      if (trimmedMsg) {
        const recent = await recentEchoes(vision.id)
        const cutoff = Date.now() - HEARTBEAT_ECHO_WINDOW_MS
        const inWindow = recent.filter((e) => Number.isFinite(e.createdAt) && e.createdAt >= cutoff)
        if (inWindow.length >= HEARTBEAT_ECHO_BURST_LIMIT || inWindow.some((e) => e.message === trimmedMsg)) {
          fail('rate_limited', 429)
        }
      }
      let hearts = vision.hearts
      let written = false
      for (let attempt = 0; attempt < 8; attempt += 1) {
        if (!Number.isSafeInteger(hearts) || hearts < 0 || hearts >= 2147483647) fail('write_conflict', 409)
        const updated = rows(await db.from('visions')
          .update({ hearts: hearts + 1 })
          .eq('id', vision.id)
          .eq('hearts', hearts)
          .select('hearts'))
        if (updated?.length) {
          hearts = updated[0].hearts
          written = true
          break
        }
        const again = await findVision(code)
        if (!again) fail('not_found', 404)
        hearts = again.hearts
      }
      if (!written) fail('write_conflict', 409)
      if (trimmedMsg) {
        rows(await db.from('vision_echoes').insert({
          vision_id: vision.id,
          message: trimmedMsg,
          created_at: new Date().toISOString(),
        }))
      }
      return json({ hearts, echoes: await recentEchoes(vision.id) })
    }

    const signal = path.match(/^\/api\/visions\/([A-Za-z0-9]{6,24})$/)
    if (signal && /^[A-Z2-9]{6,24}$/.test(signal[1].toUpperCase())) {
      const code = signal[1].toUpperCase()

      if (request.method === 'DELETE') {
        assertClientLimit(request, remoteIp, 'delete', CLIENT_WRITE_LIMIT, CLIENT_WRITE_WINDOW_MS)
        const token = request.headers.get('x-owner-token') ?? ''
        if (!/^[0-9a-f]{48}$/.test(token)) fail('invalid_input', 400)
        const vision = await findVision(code)
        if (!vision) return json({ deleted: true, code })
        const stored = typeof vision.owner_token === 'string' ? vision.owner_token : ''
        const ok = stored.startsWith('sha256:')
          ? await timingSafeEqual(`sha256:${await sha256Hex(token)}`, stored)
          : await timingSafeEqual(token, stored)
        if (!ok) fail('forbidden', 403)
        rows(await db.from('vision_echoes').delete().eq('vision_id', vision.id).select('id'))
        const removed = rows(await db.from('visions').delete().eq('id', vision.id).select('id'))
        if (!removed?.length) fail('write_conflict', 409)
        return json({ deleted: true, code })
      }

      if (request.method === 'GET') {
        assertClientLimit(request, remoteIp, 'signal', CLIENT_READ_LIMIT, CLIENT_READ_WINDOW_MS)
        const vision = await findVision(code)
        if (!vision) fail('not_found', 404)
        return json({
          code: vision.code,
          packet: vision.packet,
          hearts: vision.hearts,
          echoes: await recentEchoes(vision.id),
          visibility: vision.visibility === 'private' ? 'private' : 'public',
          origin: 'cloud',
          publishedAt: Date.parse(vision.created_at),
        })
      }
    }

    fail('not_found', 404)
  }
}
