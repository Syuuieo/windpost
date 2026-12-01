import { spawn, spawnSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'

const ROOT = process.cwd()
const OUT_DIR = path.join(ROOT, '.qa-screenshots')
const PORT = 4173
const BASE_URL = process.env.QA_BASE_URL || `http://127.0.0.1:${PORT}`

const CURATED_WORLDS = [
  { id: 'agra', match: '泰姬陵' },
  { id: 'georgia', match: '圣剑山' },
  { id: 'rapanui', match: '复活节岛' },
  { id: 'griffith', match: '格里菲斯天文台' },
  { id: 'giza', match: '吉萨金字塔' },
  { id: 'rome', match: '罗马斗兽场' },
  { id: 'kyoto', match: '京都樱寺' },
  { id: 'paris', match: '巴黎塞纳' },
  { id: 'iceland', match: '极光峡湾' },
  { id: 'dali', match: '大理洱海' },
  { id: 'harbin', match: '哈尔滨初雪' },
  { id: 'core', match: '落日六号' },
]

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url)
      if (res.ok) return
    } catch {
      /* waiting */
    }
    await new Promise((r) => setTimeout(r, 250))
  }
  throw new Error(`Preview server did not respond within ${timeoutMs}ms at ${url}`)
}

function startPreviewServer() {
  const isWin = process.platform === 'win32'
  const cmd = isWin ? 'npm.cmd' : 'npm'
  return spawn(cmd, ['run', 'preview', '--', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'], {
    cwd: ROOT,
    stdio: 'ignore',
    shell: isWin,
    detached: !isWin,
    windowsHide: true,
  })
}

function stopPreviewServer(proc) {
  if (!proc?.pid) return
  if (process.platform === 'win32') {
    spawnSync('taskkill', ['/pid', String(proc.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true })
    return
  }
  try {
    process.kill(-proc.pid, 'SIGTERM')
  } catch {
    try {
      proc.kill('SIGTERM')
    } catch {
      /* already exited */
    }
  }
}

async function launchBrowser() {
  const launchArgs = [
    '--use-gl=angle',
    '--use-angle=swiftshader-webgl',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
  ]
  const requestedChannel = process.env.QA_BROWSER_CHANNEL
  const preferredChannel = requestedChannel || (process.platform === 'win32' ? 'msedge' : '')
  if (preferredChannel) {
    try {
      return await chromium.launch({ channel: preferredChannel, headless: true, args: launchArgs })
    } catch {
      if (requestedChannel) throw new Error(`Failed to launch browser channel: ${requestedChannel}`)
    }
  }
  return chromium.launch({ headless: true, args: launchArgs })
}

async function sampleCanvasNonBlank(page, minWidth = 300, minHeight = 300) {
  return page.evaluate(
    ({ minW, minH }) => {
      const canvas = document.querySelector('canvas')
      if (!canvas) return { ok: false, reason: 'no canvas found' }
      const rect = canvas.getBoundingClientRect()
      if (rect.width < minW || rect.height < minH) {
        return { ok: false, reason: `canvas too small: ${rect.width}x${rect.height}` }
      }
      return { ok: true, width: Math.round(rect.width), height: Math.round(rect.height) }
    },
    { minW: minWidth, minH: minHeight },
  )
}

async function measureScreenshotVariance(page, pngBuffer) {
  const base64 = pngBuffer.toString('base64')
  return page.evaluate(async (b64) => {
    const raw = atob(b64)
    const bytes = new Uint8Array(raw.length)
    for (let i = 0; i < raw.length; i += 1) bytes[i] = raw.charCodeAt(i)
    const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }))
    const w = 64
    const h = 40
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) return { ok: false, reason: 'no 2d ctx', meanLuma: 0, stdDev: 0 }
    ctx.drawImage(bitmap, 0, 0, w, h)
    bitmap.close()
    const data = ctx.getImageData(0, 0, w, h).data
    const count = w * h
    let sum = 0
    let sumSq = 0
    for (let i = 0; i < data.length; i += 4) {
      const luma = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]
      sum += luma
      sumSq += luma * luma
    }
    const meanLuma = sum / count
    const stdDev = Math.sqrt(Math.max(0, sumSq / count - meanLuma * meanLuma))
    return {
      ok: meanLuma >= 4 && stdDev >= 6,
      meanLuma: Number(meanLuma.toFixed(1)),
      stdDev: Number(stdDev.toFixed(1)),
    }
  }, base64)
}

function attachListeners(page, buckets) {
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const text = msg.text()
      const locUrl = msg.location()?.url ?? ''
      if (!text.includes('/functions/v1/app/api/visions') && !locUrl.includes('/functions/v1/app/api/visions')) {
        buckets.consoleErrors.push(`${text}${locUrl ? ` (${locUrl})` : ''}`)
      }
    }
  })
  page.on('pageerror', (err) => {
    buckets.pageErrors.push(err.message)
  })
  page.on('requestfailed', (req) => {
    const url = req.url()
    const errText = req.failure()?.errorText ?? ''
    if (url.includes('/functions/v1/app/api/visions')) {
      if (errText.includes('ERR_ABORTED')) buckets.abortedVisionRequests.push(url)
      return
    }
    buckets.failedAssets.push(`${req.method()} ${url} (${errText})`)
  })
  page.on('response', (res) => {
    const url = res.url()
    if (url.includes('/functions/v1/app/api/visions')) return
    if (res.status() >= 400) {
      buckets.failedAssets.push(`HTTP ${res.status()} ${url}`)
    }
  })
}

async function run() {
  mkdirSync(OUT_DIR, { recursive: true })
  const ownedServer = process.env.QA_BASE_URL ? null : startPreviewServer()

  const buckets = {
    consoleErrors: [],
    pageErrors: [],
    failedAssets: [],
    abortedVisionRequests: [],
  }

  let browser
  try {
    await waitForServer(BASE_URL)
    browser = await launchBrowser()

    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      deviceScaleFactor: 1,
    })
    const page = await context.newPage()
    attachListeners(page, buckets)

    console.log(`\n[qa:worlds] Opening ${BASE_URL}/#/radio ...`)
    await page.goto(`${BASE_URL}/#/radio`, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2200)
    await page.screenshot({ path: path.join(OUT_DIR, '00-radio-globe.png') })

    // Verify GlobalAlbumDrawer opens cleanly without mounting 3D diorama
    const albumBtn = page.locator('button', { hasText: '纪念册' }).first()
    await albumBtn.waitFor({ state: 'visible', timeout: 6000 })
    await albumBtn.click()
    const albumDialog = page.locator('dialog[aria-label*="纪念册"]').first()
    await albumDialog.waitFor({ state: 'visible', timeout: 4000 })
    const coldStartCount = await page.locator('button', { hasText: '返回地球' }).count()
    if (coldStartCount !== 0) {
      throw new Error(`Expected 0 diorama cold-start buttons inside GlobalAlbumDrawer, found ${coldStartCount}`)
    }
    await page.keyboard.press('Escape')
    await albumDialog.waitFor({ state: 'hidden', timeout: 4000 })

    const results = []

    for (let i = 0; i < CURATED_WORLDS.length; i += 1) {
      const city = CURATED_WORLDS[i]
      const errStart = buckets.consoleErrors.length + buckets.pageErrors.length + buckets.failedAssets.length

      const pill = page.locator('button', { hasText: city.match }).first()
      await pill.scrollIntoViewIfNeeded()
      await pill.waitFor({ state: 'visible', timeout: 8000 })
      await pill.click()

      const diveBtn = page.locator('button', { hasText: '走进奇境' }).first()
      await diveBtn.waitFor({ state: 'visible', timeout: 6000 })
      await diveBtn.click()

      const backBtn = page.locator('button', { hasText: '返回地球' }).first()
      await backBtn.waitFor({ state: 'visible', timeout: 14000 })
      await page.waitForTimeout(2400)

      if (i === 0) {
        await page.mouse.move(640, 400)
        await page.mouse.down()
        await page.mouse.move(760, 360, { steps: 6 })
        await page.mouse.up()
        await page.waitForTimeout(250)
      }

      const canvasCheck = await sampleCanvasNonBlank(page, 400, 300)
      const shotName = `${String(i + 1).padStart(2, '0')}-${city.id}.png`
      const shotBuf = await page.screenshot({ path: path.join(OUT_DIR, shotName) })
      const pixelCheck = await measureScreenshotVariance(page, shotBuf)

      const newErrors =
        buckets.consoleErrors.length + buckets.pageErrors.length + buckets.failedAssets.length - errStart
      const ok = canvasCheck.ok && pixelCheck.ok && newErrors === 0
      results.push({ city: city.id, ok })

      console.log(
        `  [${String(i + 1).padStart(2, '0')}/12] ${city.id.padEnd(10)} -> ${
          canvasCheck.ok ? `${canvasCheck.width}x${canvasCheck.height}` : 'FAIL'
        } | luma=${pixelCheck.meanLuma} std=${pixelCheck.stdDev} (errors: ${newErrors})`,
      )

      if (i === 0) {
        await page.goBack({ waitUntil: 'domcontentloaded' })
        await page.locator('button', { hasText: city.match }).first().waitFor({ state: 'visible', timeout: 8000 })
      } else {
        await backBtn.click()
      }
      await page.waitForTimeout(900)
    }

    // Prologue smoke check
    const prologueErrStart =
      buckets.consoleErrors.length + buckets.pageErrors.length + buckets.failedAssets.length
    await page.goto(`${BASE_URL}/#/prologue`, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1500)
    const prologueErrors =
      buckets.consoleErrors.length + buckets.pageErrors.length + buckets.failedAssets.length - prologueErrStart
    console.log(`  [prologue] desktop 1280x800 (errors: ${prologueErrors})`)

    // Mobile deep-link check (390x844)
    const mobileCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1,
      hasTouch: true,
      isMobile: true,
    })
    const mobilePage = await mobileCtx.newPage()
    attachListeners(mobilePage, buckets)
    const mobileErrStart =
      buckets.consoleErrors.length + buckets.pageErrors.length + buckets.failedAssets.length
    await mobilePage.goto(`${BASE_URL}/#/world/paris`, { waitUntil: 'domcontentloaded' })
    const mobileBack = mobilePage.locator('button', { hasText: '返回地球' }).first()
    await mobileBack.waitFor({ state: 'visible', timeout: 14000 })
    const mobileFlight = mobilePage.locator('button', { hasText: '飞行' }).first()
    await mobileFlight.waitFor({ state: 'visible', timeout: 6000 })
    await mobilePage.waitForTimeout(2200)
    const mobileCanvas = await sampleCanvasNonBlank(mobilePage, 300, 300)
    const mobileBuf = await mobilePage.screenshot({ path: path.join(OUT_DIR, '13-mobile-paris.png') })
    const mobilePixel = await measureScreenshotVariance(mobilePage, mobileBuf)
    const mobileErrors =
      buckets.consoleErrors.length + buckets.pageErrors.length + buckets.failedAssets.length - mobileErrStart
    const mobileOk = mobileCanvas.ok && mobilePixel.ok && mobileErrors === 0
    console.log(
      `  [mobile] paris 390x844 -> ${
        mobileCanvas.ok ? `${mobileCanvas.width}x${mobileCanvas.height}` : 'FAIL'
      } | luma=${mobilePixel.meanLuma} std=${mobilePixel.stdDev} (errors: ${mobileErrors})`,
    )
    await mobileCtx.close()

    console.log('\n[qa:worlds] Summary:')
    console.log(`  Worlds checked: ${results.length}/12`)
    console.log(`  Aborted /api/visions requests: ${buckets.abortedVisionRequests.length}`)
    console.log(`  Console errors: ${buckets.consoleErrors.length}`)
    console.log(`  Page errors: ${buckets.pageErrors.length}`)
    console.log(`  Failed static assets: ${buckets.failedAssets.length}`)
    console.log(`  Screenshots saved to: ${OUT_DIR}`)

    if (
      buckets.consoleErrors.length ||
      buckets.pageErrors.length ||
      buckets.failedAssets.length ||
      results.some((r) => !r.ok) ||
      prologueErrors > 0 ||
      !mobileOk
    ) {
      if (buckets.consoleErrors.length) console.error('Console Errors:', buckets.consoleErrors)
      if (buckets.pageErrors.length) console.error('Page Errors:', buckets.pageErrors)
      if (buckets.failedAssets.length) console.error('Failed Assets:', buckets.failedAssets)
      process.exitCode = 1
    }
  } finally {
    if (browser) await browser.close()
    stopPreviewServer(ownedServer)
  }
}

run().catch((err) => {
  console.error('[qa:worlds] Fatal error:', err)
  process.exit(1)
})
