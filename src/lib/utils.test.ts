import { describe, expect, it } from 'vitest'
import { clamp, formatDuration, pad2 } from './utils'

describe('formatDuration', () => {
  it('formats seconds as mm:ss', () => {
    expect(formatDuration(0)).toBe('00:00')
    expect(formatDuration(59.9)).toBe('00:59')
    expect(formatDuration(60)).toBe('01:00')
    expect(formatDuration(3661)).toBe('61:01')
  })
})

describe('utils helpers', () => {
  it('pads numbers and clamps values', () => {
    expect(pad2(3)).toBe('03')
    expect(pad2(12)).toBe('12')
    expect(clamp(5, 0, 3)).toBe(3)
    expect(clamp(-1, 0, 3)).toBe(0)
  })
})
