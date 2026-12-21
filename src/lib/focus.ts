export function dateKey(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** 连续打卡天数：从今天（或昨天）向前，历史记录中每天有专注秒数即算一天 */
export function calcStreak(history: Record<string, number>, now: Date = new Date()): number {
  let streak = 0
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  if (!(history[dateKey(cursor)] > 0)) {
    cursor.setDate(cursor.getDate() - 1)
  }
  while (history[dateKey(cursor)] > 0) {
    streak++
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
}

export function todaySeconds(history: Record<string, number>, now: Date = new Date()): number {
  return history[dateKey(now)] ?? 0
}

/** 返回最近 days 天（含今天）的日期键，按时间升序 */
export function recentDays(days: number, now: Date = new Date()): string[] {
  const out: string[] = []
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    d.setDate(d.getDate() - i)
    out.push(dateKey(d))
  }
  return out
}
