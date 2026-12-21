import { describe, expect, it } from 'vitest'
import {
  VIZ_MODE_LIST,
  drawIdleVisualization,
  drawVisualization,
  isVizMode,
  type VizColors,
} from './visualizers'

const colors: VizColors = { accent: '#c6ff3d', glow: '#c6ff3d59', primary: '#ffffff' }

function mockContext(): CanvasRenderingContext2D {
  const target: Record<string, unknown> = {
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
  }
  return new Proxy(target, {
    get(obj, key) {
      if (!(key in obj)) obj[String(key)] = () => {}
      return obj[String(key)]
    },
    set(obj, key, value) {
      obj[String(key)] = value
      return true
    },
  }) as unknown as CanvasRenderingContext2D
}

describe('visualizers', () => {
  it('recognizes the seven modes and rejects unknown values', () => {
    expect(VIZ_MODE_LIST).toHaveLength(7)
    for (const mode of VIZ_MODE_LIST) expect(isVizMode(mode)).toBe(true)
    expect(isVizMode('spectrum')).toBe(false)
    expect(isVizMode(null)).toBe(false)
  })

  it('draws every mode and the idle state without throwing', () => {
    const ctx = mockContext()
    const freq = new Uint8Array(128).map((_, i) => (i * 7) % 256)
    const time = new Uint8Array(256).map((_, i) => 128 + ((i * 3) % 64))
    for (const mode of VIZ_MODE_LIST) {
      expect(() => drawVisualization(ctx, mode, 640, 360, { freq, time }, colors)).not.toThrow()
      expect(() => drawVisualization(ctx, mode, 320, 180, { freq: null, time: null }, colors)).not.toThrow()
    }
    expect(() => drawIdleVisualization(ctx, 640, 360, colors)).not.toThrow()
  })
})
