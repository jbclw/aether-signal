/** 将任意输入钳制为合法的专注时长（秒）：60 秒 ~ 180 分钟 */
export function clampFocusDuration(value: unknown, fallback = 25 * 60): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback
  return Math.max(60, Math.min(180 * 60, Math.round(value)))
}

/** 清洗专注轮次：非负整数 */
export function sanitizeFocusRounds(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0
  return Math.max(0, Math.min(999999, Math.floor(value)))
}

export interface FocusHistoryRecord {
  [date: string]: number
}

/** 清洗专注历史：只保留 `YYYY-MM-DD` 键与有限非负秒数 */
export function sanitizeFocusHistory(input: unknown): FocusHistoryRecord {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return {}
  const out: Record<string, number> = {}
  let count = 0
  for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
    if (count >= 3660) break
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) continue
    const seconds = typeof value === 'number' && Number.isFinite(value) ? Math.floor(value) : 0
    if (seconds <= 0) continue
    out[key] = Math.min(seconds, 24 * 60 * 60)
    count++
  }
  return out
}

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

export interface FocusSegment {
  taskId: string | null
  ms: number
}

/**
 * 把一轮专注的总秒数按各任务实际投入的毫秒占比分配。
 * - 未关联任务（taskId 为 null）的时间不分配给任何任务
 * - 每个任务向下取整，剩余秒数补给投入时间最长的任务，保证总和不丢
 * - 没有有效任务段时返回 {}
 */
export function allocateFocusByTask(
  segments: FocusSegment[],
  totalSeconds: number,
): Record<string, number> {
  const grouped = new Map<string, number>()
  let totalMs = 0
  let taskMs = 0
  for (const seg of segments) {
    if (!(seg.ms > 0)) continue
    totalMs += seg.ms
    if (!seg.taskId) continue
    taskMs += seg.ms
    grouped.set(seg.taskId, (grouped.get(seg.taskId) ?? 0) + seg.ms)
  }
  if (grouped.size === 0 || totalMs <= 0 || !(totalSeconds > 0)) return {}
  const target = Math.max(1, Math.round(totalSeconds * (taskMs / totalMs)))
  const entries = [...grouped.entries()].sort((a, b) => b[1] - a[1])
  const out: Record<string, number> = {}
  let allocated = 0
  for (const [id, ms] of entries) {
    const seconds = Math.floor((target * ms) / taskMs)
    out[id] = seconds
    allocated += seconds
  }
  out[entries[0][0]] += target - allocated
  for (const key of Object.keys(out)) {
    if (out[key] <= 0) delete out[key]
  }
  return out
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
