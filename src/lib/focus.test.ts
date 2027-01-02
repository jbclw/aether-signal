import { describe, expect, it } from 'vitest'
import {
  allocateFocusByTask,
  calcStreak,
  clampFocusDuration,
  dateKey,
  recentDays,
  sanitizeFocusHistory,
  sanitizeFocusRounds,
  todaySeconds,
} from './focus'

describe('focus helpers', () => {
  const now = new Date(2026, 11, 20, 10, 0, 0)

  it('clamps stored focus settings', () => {
    expect(clampFocusDuration(10)).toBe(60)
    expect(clampFocusDuration(99999)).toBe(10800)
    expect(clampFocusDuration('x')).toBe(1500)
    expect(clampFocusDuration(1500.6)).toBe(1501)
    expect(sanitizeFocusRounds(-3)).toBe(0)
    expect(sanitizeFocusRounds(4.9)).toBe(4)
    expect(sanitizeFocusRounds('bad')).toBe(0)
  })

  it('sanitizes stored focus history', () => {
    expect(sanitizeFocusHistory(null)).toEqual({})
    expect(sanitizeFocusHistory([])).toEqual({})
    expect(
      sanitizeFocusHistory({
        '2026-12-20': 300,
        '2026-12-21': -5,
        '2026-12-22': 'abc',
        'not-a-date': 100,
        '2026-12-23': 999999,
      }),
    ).toEqual({ '2026-12-20': 300, '2026-12-23': 86400 })
  })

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

  it('allocates focus seconds across tasks switched mid-session', () => {
    expect(
      allocateFocusByTask(
        [
          { taskId: 'a', ms: 30_000 },
          { taskId: 'b', ms: 30_000 },
        ],
        60,
      ),
    ).toEqual({ a: 30, b: 30 })
    expect(
      allocateFocusByTask(
        [
          { taskId: 'a', ms: 20_000 },
          { taskId: 'b', ms: 10_000 },
        ],
        60,
      ),
    ).toEqual({ a: 40, b: 20 })
    // 余数补给投入最长的任务，总和仍等于总秒数
    expect(
      allocateFocusByTask(
        [
          { taskId: 'a', ms: 1000 },
          { taskId: 'b', ms: 2000 },
          { taskId: 'c', ms: 1000 },
        ],
        10,
      ),
    ).toEqual({ a: 2, b: 6, c: 2 })
  })

  it('ignores time without a linked task and handles empty segments', () => {
    expect(
      allocateFocusByTask(
        [
          { taskId: null, ms: 15_000 },
          { taskId: 'a', ms: 45_000 },
        ],
        60,
      ),
    ).toEqual({ a: 45 })
    expect(allocateFocusByTask([{ taskId: null, ms: 60_000 }], 60)).toEqual({})
    expect(allocateFocusByTask([], 60)).toEqual({})
  })
})
