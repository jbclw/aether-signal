import { describe, expect, it } from 'vitest'
import {
  applyAutoFocusCheckins,
  calcHabitStreak,
  isChecked,
  sanitizeOrbitData,
  totalCheckins,
  weekDateKeys,
  weeklyCompletionRate,
  weeklyCount,
  type Habit,
} from './orbit'

const habit = (extra: Partial<Habit> = {}): Habit => ({
  id: 'h1',
  name: '喝水',
  icon: '💧',
  targetDaysPerWeek: 4,
  autoFocusMinutes: 0,
  createdAt: 1,
  ...extra,
})

describe('orbit helpers', () => {
  it('computes current week keys from Monday', () => {
    const keys = weekDateKeys(new Date(2026, 0, 7)) // Wednesday
    expect(keys[0]).toBe('2026-01-05')
    expect(keys[6]).toBe('2026-01-11')
  })

  it('computes weekly counts and completion rates', () => {
    const now = new Date(2026, 0, 7)
    const checkins = { h1: { '2026-01-05': true as const, '2026-01-06': true as const, '2026-01-04': true as const } }
    expect(weeklyCount('h1', checkins, now)).toBe(2)
    expect(weeklyCompletionRate('h1', 4, checkins, now)).toBe(50)
    expect(weeklyCompletionRate('h1', 1, checkins, now)).toBe(100)
    expect(totalCheckins('h1', checkins)).toBe(3)
  })

  it('calculates streaks ending today or yesterday', () => {
    const now = new Date(2026, 0, 7)
    const checkins = {
      h1: { '2026-01-07': true as const, '2026-01-06': true as const, '2026-01-05': true as const },
    }
    expect(calcHabitStreak('h1', checkins, now)).toBe(3)
    const noToday = { h1: { '2026-01-06': true as const, '2026-01-05': true as const } }
    expect(calcHabitStreak('h1', noToday, now)).toBe(2)
    expect(calcHabitStreak('h1', {}, now)).toBe(0)
  })

  it('auto checks in when focus minutes meet the threshold', () => {
    const now = new Date(2026, 0, 7)
    const h = habit({ autoFocusMinutes: 25 })
    const below = applyAutoFocusCheckins([h], {}, { '2026-01-07': 20 * 60 }, now)
    expect(below.changed).toBe(false)
    const result = applyAutoFocusCheckins([h], {}, { '2026-01-07': 25 * 60 }, now)
    expect(result.changed).toBe(true)
    expect(isChecked(result.checkins, 'h1', '2026-01-07')).toBe(true)
    const again = applyAutoFocusCheckins([h], result.checkins, { '2026-01-07': 30 * 60 }, now)
    expect(again.changed).toBe(false)
    const off = applyAutoFocusCheckins([habit()], {}, { '2026-01-07': 9999 }, now)
    expect(off.changed).toBe(false)
  })

  it('sanitizes stored data and drops orphan checkins', () => {
    const data = sanitizeOrbitData({
      habits: [
        { id: 'a', name: ' 阅读 ', icon: '📖', targetDaysPerWeek: 99, autoFocusMinutes: -5 },
        { id: 'a', name: 'dupe' },
        { id: 'b', name: 'invalid' },
        { id: 'c', name: '' },
      ],
      checkins: {
        a: { '2026-01-01': true, 'bad': true, '2026-01-02': 1 },
        orphan: { '2026-01-01': true },
      },
    })
    expect(data.habits).toHaveLength(2)
    expect(data.habits[0]).toMatchObject({ name: '阅读', targetDaysPerWeek: 7, autoFocusMinutes: 0 })
    expect(data.checkins.a).toEqual({ '2026-01-01': true })
    expect(data.checkins.orphan).toBeUndefined()
    expect(sanitizeOrbitData(null)).toEqual({ habits: [], checkins: {} })
  })
})
