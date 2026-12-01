import { describe, expect, it } from 'vitest'
import { wrapCanvasLines } from './canvasExport'
import { formatGeoCoords, visionCode, visionCoordinates } from './postcardExport'

function makeFakeCtx() {
  return {
    font: '20px sans-serif',
    measureText: (text: string) => ({ width: Array.from(text).length * 10 }),
  } as unknown as CanvasRenderingContext2D
}

describe('postcardExport coordinates & wrapping', () => {
  it('formats real N/S and E/W hemispheres instead of hardcoded China coords', () => {
    expect(formatGeoCoords(-27.1127, -109.3497)).toBe('27.1°S / 109.3°W')
    expect(visionCoordinates('复活节岛')).toContain('°S')
    expect(visionCoordinates('复活节岛')).toContain('°W')
    expect(visionCoordinates('洛杉矶')).toContain('°N')
    expect(visionCoordinates('洛杉矶')).toContain('°W')
    expect(visionCoordinates('吉萨')).toContain('°N')
    expect(visionCoordinates('吉萨')).toContain('°E')
  })

  it('respects explicit newlines and truncates overflow with ellipsis', () => {
    const ctx = makeFakeCtx()
    expect(wrapCanvasLines(ctx, '第一行\n第二行', 200, 3)).toEqual(['第一行', '第二行'])

    const wrapped = wrapCanvasLines(ctx, '一二三四五六七八九十甲乙丙丁', 50, 2)
    expect(wrapped).toHaveLength(2)
    expect(wrapped[1].endsWith('…')).toBe(true)
  })

  it('derives deterministic visionCode and falls back cleanly for unknown cities', () => {
    const code1 = visionCode('test-packet-id')
    const code2 = visionCode('test-packet-id')
    expect(code1).toBe(code2)
    expect(code1).toMatch(/^VE-[0-9A-Z]+$/)
    expect(visionCoordinates('未知之城')).toContain('°')
  })
})
