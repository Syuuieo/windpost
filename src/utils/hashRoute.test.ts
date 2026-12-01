import { describe, expect, it } from 'vitest'
import type { ModuleId } from '../types/sensor'
import {
  formatModuleHash,
  formatWorldHash,
  isAdminHash,
  isLegacyDioramaHash,
  parseModuleFromHash,
  parseWorldFromHash,
} from './hashRoute'

describe('hashRoute', () => {
  it('parses valid module hashes case-insensitively', () => {
    expect(parseModuleFromHash('#/prologue')).toBe('prologue')
    expect(parseModuleFromHash('#prologue')).toBe('prologue')
    expect(parseModuleFromHash('#/radio')).toBe('radio')
    expect(parseModuleFromHash('#/mailbox')).toBe('post')
    expect(parseModuleFromHash('#/post')).toBe('post')
    expect(parseModuleFromHash('#/diorama')).toBe('radio')
    expect(parseModuleFromHash('#/Diorama')).toBe('radio')
  })

  it('recognizes legacy diorama hashes case-insensitively', () => {
    expect(isLegacyDioramaHash('#/diorama')).toBe(true)
    expect(isLegacyDioramaHash('#Diorama')).toBe(true)
    expect(isLegacyDioramaHash('#/radio')).toBe(false)
    expect(isLegacyDioramaHash('')).toBe(false)
  })

  it('returns null for empty or unknown hashes', () => {
    expect(parseModuleFromHash('')).toBeNull()
    expect(parseModuleFromHash('#/')).toBeNull()
    expect(parseModuleFromHash('#/unknown')).toBeNull()
  })

  it('formats canonical hashes per module', () => {
    expect(formatModuleHash('prologue')).toBe('#/prologue')
    expect(formatModuleHash('radio')).toBe('#/radio')
    expect(formatModuleHash('post')).toBe('#/mailbox')
  })

  it('never formats a diorama route', () => {
    const modules: ModuleId[] = ['prologue', 'radio', 'post']
    expect(modules.map(formatModuleHash)).not.toContain('#/diorama')
  })

  it('recognizes #/admin hash routes exclusively', () => {
    expect(isAdminHash('#/admin')).toBe(true)
    expect(isAdminHash('#admin')).toBe(true)
    expect(isAdminHash('#/ADMIN')).toBe(true)
    expect(isAdminHash('#/radio')).toBe(false)
    expect(isAdminHash('')).toBe(false)
  })

  it('parses valid #/world/:sceneId hashes and maps them to radio', () => {
    expect(parseWorldFromHash('#/world/agra')).toBe('agra')
    expect(parseWorldFromHash('#/world/KYOTO')).toBe('kyoto')
    expect(parseWorldFromHash('#/world/unknown')).toBeNull()
    expect(parseWorldFromHash('#/radio')).toBeNull()
    expect(parseModuleFromHash('#/world/agra')).toBe('radio')
    expect(parseModuleFromHash('#/world/unknown')).toBeNull()
    expect(formatWorldHash('agra')).toBe('#/world/agra')
  })
})
