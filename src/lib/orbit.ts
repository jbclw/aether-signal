import { dateKey, recentDays } from './focus'

export interface Habit {
  id: string
  name: string
  /** 单个 emoji 或短符号 */
  icon: string
  /** 每周目标天数 1-7 */
  targetDaysPerWeek: number
  /** 每日专注达到该分钟数自动打卡；0 表示关闭 */
  autoFocusMinutes: number
  createdAt: number
}

export type CheckinMap = Record<string, Record<string, true>>

export interface OrbitData {
  habits: Habit[]
  checkins: CheckinMap
}

export const ORBIT_ICONS = ['💧', '📖', '🏃', '🧘', '✍️', '💤', '🥗', '🎯']
export const DEFAULT_ORBIT_DATA: OrbitData = { habits: [], checkins: {} }

export function isChecked(checkins: CheckinMap, habitId: string, day: string): boolean {
  return checkins[habitId]?.[day] === true
}

/** 周一为一周的开始，返回本地日期键数组 */
export function weekDateKeys(now: Date = new Date()): string[] {
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const dow = (day.getDay() + 6) % 7 // 0 = Monday
  day.setDate(day.getDate() - dow)
  const out: string[] = []
  for (let i = 0; i < 7; i++) {
    out.push(dateKey(day))
    day.setDate(day.getDate() + 1)
  }
  return out
}

export function weeklyCount(habitId: string, checkins: CheckinMap, now: Date = new Date()): number {
  return weekDateKeys(now).filter((d) => isChecked(checkins, habitId, d)).length
}

export function weeklyCompletionRate(
  habitId: string,
  targetDaysPerWeek: number,
  checkins: CheckinMap,
  now: Date = new Date(),
): number {
  if (targetDaysPerWeek <= 0) return 0
  return Math.min(100, Math.round((weeklyCount(habitId, checkins, now) / targetDaysPerWeek) * 100))
}

/** 连续打卡天数：从今天（或昨天）向前，每天都有打卡 */
export function calcHabitStreak(
  habitId: string,
  checkins: CheckinMap,
  now: Date = new Date(),
): number {
  let streak = 0
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  if (!isChecked(checkins, habitId, dateKey(cursor))) cursor.setDate(cursor.getDate() - 1)
  while (isChecked(checkins, habitId, dateKey(cursor))) {
    streak++
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
}

export function totalCheckins(habitId: string, checkins: CheckinMap): number {
  const map = checkins[habitId]
  return map ? Object.keys(map).length : 0
}

/** 最近 12 周（84 天，含今天）的日期键 */
export function heatmapDays(now: Date = new Date()): string[] {
  return recentDays(84, now)
}

/** 根据专注历史自动为达到阈值的习惯打卡 */
export function applyAutoFocusCheckins(
  habits: Habit[],
  checkins: CheckinMap,
  focusHistory: Record<string, number>,
  now: Date = new Date(),
): { checkins: CheckinMap; changed: boolean } {
  const today = dateKey(now)
  const todaySec = focusHistory[today] ?? 0
  let next: CheckinMap | null = null
  for (const habit of habits) {
    if (habit.autoFocusMinutes <= 0) continue
    if (todaySec < habit.autoFocusMinutes * 60) continue
    if (isChecked(checkins, habit.id, today)) continue
    if (!next) next = { ...checkins }
    next[habit.id] = { ...(next[habit.id] ?? {}), [today]: true }
  }
  return next ? { checkins: next, changed: true } : { checkins, changed: false }
}

export function sanitizeOrbitData(input: unknown): OrbitData {
  if (!input || typeof input !== 'object') return { habits: [], checkins: {} }
  const o = input as Record<string, unknown>
  const habits: Habit[] = []
  const seen = new Set<string>()
  if (Array.isArray(o.habits)) {
    for (const raw of o.habits) {
      if (!raw || typeof raw !== 'object') continue
      const h = raw as Record<string, unknown>
      if (typeof h.id !== 'string' || !h.id || typeof h.name !== 'string' || !h.name.trim()) continue
      if (seen.has(h.id)) continue
      seen.add(h.id)
      const target = typeof h.targetDaysPerWeek === 'number' && Number.isFinite(h.targetDaysPerWeek)
        ? Math.min(7, Math.max(1, Math.round(h.targetDaysPerWeek)))
        : 3
      const auto = typeof h.autoFocusMinutes === 'number' && Number.isFinite(h.autoFocusMinutes)
        ? Math.min(600, Math.max(0, Math.round(h.autoFocusMinutes)))
        : 0
      habits.push({
        id: h.id,
        name: h.name.trim(),
        icon: typeof h.icon === 'string' && h.icon.trim() ? Array.from(h.icon.trim()).slice(0, 2).join('') : '🎯',
        targetDaysPerWeek: target,
        autoFocusMinutes: auto,
        createdAt: typeof h.createdAt === 'number' && Number.isFinite(h.createdAt) ? h.createdAt : Date.now(),
      })
    }
  }
  const checkins: CheckinMap = {}
  if (o.checkins && typeof o.checkins === 'object') {
    const rawMaps = o.checkins as Record<string, unknown>
    for (const habit of habits) {
      const map = rawMaps[habit.id]
      if (!map || typeof map !== 'object') continue
      const out: Record<string, true> = {}
      for (const [day, value] of Object.entries(map as Record<string, unknown>)) {
        if (value === true && /^\d{4}-\d{2}-\d{2}$/.test(day)) out[day] = true
      }
      if (Object.keys(out).length > 0) checkins[habit.id] = out
    }
  }
  return { habits, checkins }
}
