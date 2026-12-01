import { existsSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const PUBLIC_DIR = path.join(ROOT, 'public')
const DIST_ASSETS_DIR = path.join(ROOT, 'dist', 'assets')
const MAX_PUBLIC_BYTES = 10 * 1024 * 1024
const WORLD_IDS = [
  'agra',
  'georgia',
  'rapanui',
  'griffith',
  'giza',
  'rome',
  'kyoto',
  'paris',
  'iceland',
  'dali',
  'harbin',
  'core',
]

function dirBytes(dir) {
  let total = 0
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) total += dirBytes(full)
    else if (entry.isFile()) total += statSync(full).size
  }
  return total
}

const errors = []

if (!existsSync(PUBLIC_DIR)) {
  errors.push('Missing public/ directory')
} else {
  const publicBytes = dirBytes(PUBLIC_DIR)
  const publicMb = (publicBytes / (1024 * 1024)).toFixed(2)
  console.log(`[qa:budget] public/ total size: ${publicMb} MB (limit: 10.00 MB)`)
  if (publicBytes >= MAX_PUBLIC_BYTES) {
    errors.push(`public/ exceeds 10 MB budget: ${publicMb} MB`)
  }
}

if (!existsSync(DIST_ASSETS_DIR)) {
  errors.push('Missing dist/assets/ directory — run build first')
} else {
  const assetFiles = readdirSync(DIST_ASSETS_DIR)
  const missingWorlds = WORLD_IDS.filter(
    (id) => !assetFiles.some((file) => file.startsWith(`${id}-`) && file.endsWith('.js')),
  )
  console.log(`[qa:budget] world chunks found: ${WORLD_IDS.length - missingWorlds.length}/12`)
  if (missingWorlds.length) {
    errors.push(`Missing lazy world chunks: ${missingWorlds.join(', ')}`)
  }
}

for (const sqlPath of ['database/visions.sql', 'database/migrations/002_hardening.sql']) {
  const full = path.join(ROOT, sqlPath)
  if (!existsSync(full) || statSync(full).size === 0) {
    errors.push(`Missing or empty SQL file: ${sqlPath}`)
  }
}

if (errors.length) {
  for (const err of errors) console.error(`[qa:budget] ERROR: ${err}`)
  process.exit(1)
}

console.log('[qa:budget] All asset, chunk, and SQL budgets passed.')
