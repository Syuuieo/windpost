import { spawn } from 'node:child_process'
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
  })
}

async function sampleCanvasNonBlank(page) {
  return page.evaluate(() => {
    const canvas = document.querySelector('canvas')
    if (!canvas) return { ok: false, reason: 'no canvas found' }
    const rect = canvas.getBoundingClientRect()
    if (rect.width < 400 || rect.height < 300) {
      return { ok: false, reason: `canvas too small: ${rect.width}x${rect.height}` }
    }
    return { ok: true, width: Math.round(rect.width), height: Math.round(rect.height) }
  })
}

async function run() {
  mkdirSync(OUT_DIR, { recursive: true })
  const ownedServer = process.env.QA_BASE_URL ? null : startPreviewServer()

  const consoleErrors = []
  const pageErrors = []
  const failedAssets = []
  const abortedVisionRequests = []

  let browser
  try {
    await waitForServer(BASE_URL)

    browser = await chromium.launch({
      channel: 'msedge',
      headless: true,
      args: [
        '--use-gl=angle',
        '--use-angle=swiftshader-webgl',
        '--enable-webgl',
        '--ignore-gpu-blocklist',
      ],
    })

    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      deviceScaleFactor: 1,
    })
    const page = await context.newPage()

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const text = msg.text()
        const locUrl = msg.location()?.url ?? ''
        if (!text.includes('/functions/v1/app/api/visions') && !locUrl.includes('/functions/v1/app/api/visions')) {
          consoleErrors.push(`${text}${locUrl ? ` (${locUrl})` : ''}`)
        }
      }
    })
    page.on('pageerror', (err) => {
      pageErrors.push(err.message)
    })
    page.on('requestfailed', (req) => {
      const url = req.url()
      const errText = req.failure()?.errorText ?? ''
      if (url.includes('/functions/v1/app/api/visions')) {
        if (errText.includes('ERR_ABORTED')) abortedVisionRequests.push(url)
        return
      }
      failedAssets.push(`${req.method()} ${url} (${errText})`)
    })
    page.on('response', (res) => {
      const url = res.url()
      if (url.includes('/functions/v1/app/api/visions')) return
      if (res.status() >= 400) {
        failedAssets.push(`HTTP ${res.status()} ${url}`)
      }
    })

    console.log(`\n[qa:worlds] Opening ${BASE_URL}/#/radio ...`)
    await page.goto(`${BASE_URL}/#/radio`, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2200)
    await page.screenshot({ path: path.join(OUT_DIR, '00-radio-globe.png') })

    const results = []

    for (let i = 0; i < CURATED_WORLDS.length; i += 1) {
      const city = CURATED_WORLDS[i]
      const errStart = consoleErrors.length + pageErrors.length + failedAssets.length

      // Select curated world pill in bottom bar, then click "走进奇境 →"
      const pill = page.locator('button', { hasText: city.match }).first()
      await pill.scrollIntoViewIfNeeded()
      await pill.waitFor({ state: 'visible', timeout: 8000 })
      await pill.click()

      const diveBtn = page.locator('button', { hasText: '走进奇境' }).first()
      await diveBtn.waitFor({ state: 'visible', timeout: 6000 })
      await diveBtn.click()

      // Wait for CloudDiveOverlay to finish and DioramaExperience HUD to mount
      const backBtn = page.locator('button', { hasText: '返回地球' }).first()
      await backBtn.waitFor({ state: 'visible', timeout: 14000 })
      await page.waitForTimeout(2400)

      const canvasCheck = await sampleCanvasNonBlank(page)
      const shotName = `${String(i + 1).padStart(2, '0')}-${city.id}.png`
      await page.screenshot({ path: path.join(OUT_DIR, shotName) })

      const newErrors = consoleErrors.length + pageErrors.length + failedAssets.length - errStart
      results.push({
        city: city.id,
        canvas: canvasCheck.ok ? `${canvasCheck.width}x${canvasCheck.height}` : canvasCheck.reason,
        ok: canvasCheck.ok && newErrors === 0,
      })

      console.log(
        `  [${String(i + 1).padStart(2, '0')}/12] ${city.id.padEnd(10)} -> ${
          canvasCheck.ok ? `${canvasCheck.width}x${canvasCheck.height}` : 'FAIL'
        } (errors: ${newErrors})`,
      )

      await backBtn.click()
      await page.waitForTimeout(900)
    }

    console.log('\n[qa:worlds] Summary:')
    console.log(`  Worlds checked: ${results.length}/12`)
    console.log(`  Aborted /api/visions requests: ${abortedVisionRequests.length}`)
    console.log(`  Console errors: ${consoleErrors.length}`)
    console.log(`  Page errors: ${pageErrors.length}`)
    console.log(`  Failed static assets: ${failedAssets.length}`)
    console.log(`  Screenshots saved to: ${OUT_DIR}`)

    if (consoleErrors.length || pageErrors.length || failedAssets.length || results.some((r) => !r.ok)) {
      if (consoleErrors.length) console.error('Console Errors:', consoleErrors)
      if (pageErrors.length) console.error('Page Errors:', pageErrors)
      if (failedAssets.length) console.error('Failed Assets:', failedAssets)
      process.exitCode = 1
    }
  } finally {
    if (browser) await browser.close()
    if (ownedServer) ownedServer.kill()
  }
}

run().catch((err) => {
  console.error('[qa:worlds] Fatal error:', err)
  process.exit(1)
})
