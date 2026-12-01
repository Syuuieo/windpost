import type { DioramaSceneId } from '../services/albumStorage'
import type { ModuleId } from '../types/sensor'

const VALID_WORLD_IDS = new Set<DioramaSceneId>([
  'agra',
  'rapanui',
  'griffith',
  'giza',
  'harbin',
  'georgia',
  'iceland',
  'kyoto',
  'core',
  'rome',
  'paris',
  'dali',
])

export function parseWorldFromHash(hash: string): DioramaSceneId | null {
  const clean = hash.trim().replace(/^#\/?/, '').toLowerCase()
  if (!clean.startsWith('world/')) return null
  const id = clean.slice('world/'.length).split('/')[0] as DioramaSceneId
  return VALID_WORLD_IDS.has(id) ? id : null
}

export function formatWorldHash(sceneId: DioramaSceneId): string {
  return `#/world/${sceneId}`
}

export function parseModuleFromHash(hash: string): ModuleId | null {
  const clean = hash.trim().replace(/^#\/?/, '').toLowerCase()
  if (clean === 'prologue') return 'prologue'
  if (clean === 'radio') return 'radio'
  if (clean === 'mailbox' || clean === 'post') return 'post'
  if (clean === 'diorama' || parseWorldFromHash(hash) !== null) return 'radio'
  return null
}

export function isLegacyDioramaHash(hash: string): boolean {
  return hash.trim().replace(/^#\/?/, '').toLowerCase() === 'diorama'
}

export function formatModuleHash(module: ModuleId): string {
  if (module === 'post') return '#/mailbox'
  return `#/${module}`
}

export function isAdminHash(hash: string): boolean {
  return hash.trim().replace(/^#\/?/, '').toLowerCase() === 'admin'
}

function writeHash(target: string, replace = false): void {
  if (typeof window === 'undefined') return
  if (window.location.hash === target) return
  try {
    const nextUrl = `${window.location.pathname}${window.location.search}${target}`
    if (replace) {
      window.history.replaceState({}, '', nextUrl)
    } else {
      window.history.pushState({}, '', nextUrl)
    }
  } catch {
    /* ignore in restricted environments */
  }
}

export function syncModuleHash(module: ModuleId, replace = false): void {
  writeHash(formatModuleHash(module), replace)
}

export function syncWorldHash(sceneId: DioramaSceneId, replace = false): void {
  writeHash(formatWorldHash(sceneId), replace)
}
