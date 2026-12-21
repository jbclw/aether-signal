import { describe, expect, it } from 'vitest'
import { extractCoverAccentFromRgba } from './coverColor'

function solid(rgba: [number, number, number, number], count = 16): number[] {
  const out: number[] = []
  for (let i = 0; i < count; i++) out.push(...rgba)
  return out
}

describe('cover color extraction', () => {
  it('returns a valid accent hex for a vivid cover', () => {
    const color = extractCoverAccentFromRgba(solid([220, 40, 60, 255]))
    expect(color).toMatch(/^#[0-9A-F]{6}$/)
  })

  it('ignores transparent pixels and returns null for empty input', () => {
    expect(extractCoverAccentFromRgba(solid([220, 40, 60, 0]))).toBeNull()
    expect(extractCoverAccentFromRgba([])).toBeNull()
  })

  it('falls back to null for grayscale covers', () => {
    expect(extractCoverAccentFromRgba(solid([120, 120, 120, 255]))).toBeNull()
    expect(extractCoverAccentFromRgba(solid([245, 245, 245, 255]))).toBeNull()
  })
})
