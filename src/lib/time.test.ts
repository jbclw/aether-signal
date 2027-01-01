import { describe, expect, it } from 'vitest'
import {
  FALLBACK_TIME_ZONES,
  formatStopwatch,
  formatZoneTime,
  getTimeZones,
  restoreCountdown,
} from './time'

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
describe('restoreCountdown', () => {
  const NOW = 1_800_000_000_000

  it('falls back to five minutes for invalid input', () => {
    expect(restoreCountdown(null, NOW)).toEqual({ minutes: 5, endAt: null, remaining: 300_000, finished: false })
    expect(restoreCountdown('oops', NOW)).toEqual({ minutes: 5, endAt: null, remaining: 300_000, finished: false })
    expect(restoreCountdown({}, NOW)).toEqual({ minutes: 5, endAt: null, remaining: 300_000, finished: false })
  })

  it('resumes a running countdown from its end timestamp', () => {
    const state = restoreCountdown({ minutes: 10, endAt: NOW + 90_000, remaining: 600_000 }, NOW)
    expect(state).toEqual({ minutes: 10, endAt: NOW + 90_000, remaining: 90_000, finished: false })
  })

  it('marks countdowns that expired while the page was closed as finished', () => {
    const state = restoreCountdown({ minutes: 5, endAt: NOW - 1, remaining: 123 }, NOW)
    expect(state).toEqual({ minutes: 5, endAt: null, remaining: 0, finished: true })
  })

  it('clamps paused remaining time and minutes to valid bounds', () => {
    expect(restoreCountdown({ minutes: 10, endAt: null, remaining: 42_500 }, NOW)).toEqual({
      minutes: 10,
      endAt: null,
      remaining: 42_500,
      finished: false,
    })
    expect(restoreCountdown({ minutes: 10, endAt: null, remaining: 99_999_999 }, NOW).remaining).toBe(600_000)
    expect(restoreCountdown({ minutes: 0, endAt: null, remaining: -50 }, NOW)).toEqual({
      minutes: 1,
      endAt: null,
      remaining: 0,
      finished: true,
    })
    expect(restoreCountdown({ minutes: 999, endAt: null }, NOW).minutes).toBe(180)
  })

  it('guards against system clock rollback beyond the configured duration', () => {
    const state = restoreCountdown({ minutes: 1, endAt: NOW + 3_600_000, remaining: 60_000 }, NOW)
    expect(state.remaining).toBe(60_000)
    expect(state.endAt).toBe(NOW + 60_000)
    expect(state.finished).toBe(false)
  })
})
