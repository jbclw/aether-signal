import { describe, expect, it } from 'vitest'
import { calcStreak, dateKey, recentDays, todaySeconds } from './focus'

describe('focus helpers', () => {
  const now = new Date(2026, 11, 20, 10, 0, 0)

  it('formats a local date key', () => {
    expect(dateKey(now)).toBe('2026-12-20')
  })

  it('counts streaks ending today or yesterday', () => {
    expect(calcStreak({ '2026-12-20': 60, '2026-12-19': 60, '2026-12-18': 60 }, now)).toBe(3)
    expect(calcStreak({ '2026-12-19': 60, '2026-12-18': 60 }, now)).toBe(2)
    expect(calcStreak({ '2026-12-17': 60 }, now)).toBe(0)
    expect(calcStreak({}, now)).toBe(0)
  })

  it('returns today seconds and recent days', () => {
    expect(todaySeconds({ '2026-12-20': 300 }, now)).toBe(300)
    const days = recentDays(7, now)
    expect(days).toHaveLength(7)
    expect(days[6]).toBe('2026-12-20')
    expect(days[0]).toBe('2026-12-14')
  })
})
