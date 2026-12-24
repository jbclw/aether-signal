import { describe, expect, it } from 'vitest'
import { DEFAULT_PRISM_PARAMS, PRISM_PRESETS, hslColor, randomizePrismParams, sanitizePrismParams } from './prism'

describe('prism helpers', () => {
  it('sanitizes and clamps params', () => {
    const p = sanitizePrismParams({ mode: 'fluid', count: 999, speed: 0, size: 9, hue: -20, glow: 3, trails: -1 })
    expect(p.mode).toBe('fluid')
    expect(p.count).toBe(220)
    expect(p.speed).toBe(0.1)
    expect(p.size).toBe(3)
    expect(p.hue).toBe(0)
    expect(p.glow).toBe(1)
    expect(p.trails).toBe(0)
    expect(sanitizePrismParams(null)).toEqual(DEFAULT_PRISM_PARAMS)
  })

  it('keeps built-in presets valid', () => {
    expect(new Set(PRISM_PRESETS.map((p) => p.id)).size).toBe(PRISM_PRESETS.length)
    for (const preset of PRISM_PRESETS) {
      expect(sanitizePrismParams(preset.params)).toEqual(preset.params)
    }
  })

  it('formats hsl colors and randomizes within limits', () => {
    expect(hslColor(370, 90, 60, 0.5)).toBe('hsla(10, 90%, 60%, 0.5)')
    expect(hslColor(-10, 120, -5, 2)).toBe('hsla(350, 100%, 0%, 1)')
    for (let i = 0; i < 10; i++) {
      const p = randomizePrismParams()
      expect(p.count).toBeGreaterThanOrEqual(24)
      expect(p.count).toBeLessThanOrEqual(220)
      expect(p.mode === 'particles' || p.mode === 'fluid').toBe(true)
    }
  })
})
