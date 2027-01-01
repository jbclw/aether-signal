import { allocateFocusByTask, type FocusSegment } from './focus'

export const FOCUS_SESSION_KEY = 'aether.focus.session.v1'

export interface FocusSessionRecord {
  v: 1
  mode: 'focus' | 'break'
  duration: number
  running: boolean
  endsAt: number | null
  remaining: number
  taskId: string | null
  since: number | null
  segments: FocusSegment[]
}

export interface RestoredFocusSession {
  mode: 'focus' | 'break'
  duration: number
  running: boolean
  remaining: number
  endsAt: number | null
  taskId: string | null
  since: number | null
  segments: FocusSegment[]
  /** 运行中但在页面关闭期间已到点：恢复时需要补记完成的一轮 */
  completed: boolean
  completedAt: number | null
  allocations: Record<string, number>
}

function clampDuration(value: unknown): number {
  const n = typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : 25 * 60
  return Math.max(60, Math.min(180 * 60, n))
}

function finiteNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

/** 清洗持久化的专注会话，结构非法时返回 null */
export function sanitizeFocusSession(raw: unknown): FocusSessionRecord | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const r = raw as Record<string, unknown>
  if (r.v !== 1) return null
  if (r.mode !== 'focus' && r.mode !== 'break') return null
  const segments: FocusSegment[] = []
  if (Array.isArray(r.segments)) {
    for (const item of r.segments.slice(0, 500)) {
      if (!item || typeof item !== 'object') continue
      const seg = item as Record<string, unknown>
      const ms = finiteNumber(seg.ms)
      if (ms === null || ms <= 0) continue
      const taskId = typeof seg.taskId === 'string' && seg.taskId ? seg.taskId : null
      segments.push({ taskId, ms })
    }
  }
  const duration = clampDuration(r.duration)
  const remainingRaw = finiteNumber(r.remaining)
  const remaining = Math.max(0, Math.min(duration, Math.round(remainingRaw ?? duration)))
  let running = r.running === true
  const endsAt = finiteNumber(r.endsAt)
  // 运行中却没有结束时间戳：按暂停状态降级，避免恢复后永远走不完
  if (running && endsAt === null) running = false
  const since = running ? finiteNumber(r.since) : null
  const taskId = typeof r.taskId === 'string' && r.taskId ? r.taskId : null
  return {
    v: 1,
    mode: r.mode,
    duration,
    running,
    endsAt: running ? endsAt : null,
    remaining,
    taskId,
    since,
    segments,
  }
}

export function readFocusSession(): FocusSessionRecord | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(FOCUS_SESSION_KEY)
    if (!raw) return null
    return sanitizeFocusSession(JSON.parse(raw))
  } catch {
    return null
  }
}

/** 写入或清除持久化的专注会话；写入失败静默忽略（不影响计时） */
export function writeFocusSession(record: FocusSessionRecord | null): void {
  if (typeof window === 'undefined') return
  try {
    if (record === null) window.localStorage.removeItem(FOCUS_SESSION_KEY)
    else window.localStorage.setItem(FOCUS_SESSION_KEY, JSON.stringify(record))
  } catch {
    /* 配额或隐私模式下忽略 */
  }
}

/**
 * 刷新 / 重开 PWA 后恢复专注会话：
 * - 运行中且未到点：返回剩余时间、结束时间戳、已累积的任务分段与当前分段起点
 * - 运行中但在离线期间到点：completed=true，并按分段计算各任务归属秒数
 * - 暂停：恢复暂停时的剩余时间
 */
export function restoreFocusSession(
  record: FocusSessionRecord | null,
  now: number,
): RestoredFocusSession | null {
  if (!record) return null
  const { mode, duration } = record
  const segments = record.segments.map((s) => ({ ...s }))
  if (record.running && record.endsAt !== null) {
    const leftMs = record.endsAt - now
    if (leftMs > 0) {
      // 时钟回拨保护：剩余时间不会超过设定总时长
      const remaining = Math.max(1, Math.min(duration, Math.round(leftMs / 1000)))
      const since =
        record.since !== null
          ? record.since
          : Math.max(now, record.endsAt - duration * 1000)
      return {
        mode,
        duration,
        running: true,
        remaining,
        endsAt: record.endsAt,
        taskId: record.taskId,
        since,
        segments,
        completed: false,
        completedAt: null,
        allocations: {},
      }
    }
    // 到点的最后一小段（上次保存的 since → endsAt）归到当时关联的任务
    const earliest = record.endsAt - duration * 1000
    const tailStart = Math.max(record.since ?? record.endsAt, earliest)
    if (record.endsAt > tailStart) {
      segments.push({ taskId: record.taskId, ms: record.endsAt - tailStart })
    }
    const allocations = mode === 'focus' ? allocateFocusByTask(segments, duration) : {}
    return {
      mode,
      duration,
      running: false,
      remaining: 0,
      endsAt: null,
      taskId: record.taskId,
      since: null,
      segments,
      completed: mode === 'focus',
      completedAt: mode === 'focus' ? record.endsAt : null,
      allocations,
    }
  }
  const remaining = Math.max(0, Math.min(duration, Math.round(record.remaining)))
  return {
    mode,
    duration,
    running: false,
    remaining,
    endsAt: null,
    taskId: record.taskId,
    since: null,
    segments,
    completed: false,
    completedAt: null,
    allocations: {},
  }
}
