import { describe, expect, it } from 'vitest'
import { FALLBACK_TIME_ZONES, formatStopwatch, formatZoneTime, getTimeZones } from './time'

describe('time helpers', () => {
  it('formats stopwatch readings', () => {
    expect(formatStopwatch(0)).toBe('00:00.00')
    expect(formatStopwatch(61_230)).toBe('01:01.23')
    expect(formatStopwatch(3_661_000)).toBe('1:01:01.00')
    expect(formatStopwatch(-5)).toBe('00:00.00')
  })

  it('offers a non-empty timezone list that always includes UTC', () => {
    const list = getTimeZones()
    expect(list.length).toBeGreaterThan(0)
    expect(FALLBACK_TIME_ZONES).toContain('UTC')
    expect(list).toContain('UTC')
    expect(new Set(list).size).toBe(list.length)
  })

  it('formats a known instant in UTC', () => {
    const parts = formatZoneTime(new Date('2026-01-01T12:34:56Z'), 'UTC', {
      lang: 'en',
      hour24: true,
    })
    expect(parts.time).toContain('12:34:56')
    expect(parts.offset).not.toBe('')
  })
})
