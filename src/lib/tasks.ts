import { dateKey } from './focus'

export type TaskPriority = 'low' | 'medium' | 'high'
export const TASK_PRIORITIES: TaskPriority[] = ['low', 'medium', 'high']

export interface Task {
  id: string
  title: string
  notes?: string
  priority: TaskPriority
  /** YYYY-MM-DD，可选 */
  dueDate?: string
  done: boolean
  createdAt: number
  completedAt?: number
  /** 已累计专注秒数 */
  focusSeconds: number
}

export interface TaskStats {
  total: number
  open: number
  done: number
  focusSeconds: number
}

export function taskStats(tasks: Task[]): TaskStats {
  let open = 0
  let done = 0
  let focusSeconds = 0
  for (const task of tasks) {
    if (task.done) done++
    else open++
    focusSeconds += task.focusSeconds
  }
  return { total: tasks.length, open, done, focusSeconds }
}

/** 在数组中上移/下移一个任务（-1 上移，1 下移）；越界时原样返回 */
export function moveTask(tasks: Task[], id: string, dir: -1 | 1): Task[] {
  const idx = tasks.findIndex((t) => t.id === id)
  const next = idx + dir
  if (idx < 0 || next < 0 || next >= tasks.length) return tasks
  const copy = [...tasks]
  ;[copy[idx], copy[next]] = [copy[next], copy[idx]]
  return copy
}

/** 把 fromId 拖到 toId 之前；找不到时原样返回 */
export function reorderTask(tasks: Task[], fromId: string, toId: string): Task[] {
  if (fromId === toId) return tasks
  const fromIdx = tasks.findIndex((t) => t.id === fromId)
  const toIdx = tasks.findIndex((t) => t.id === toId)
  if (fromIdx < 0 || toIdx < 0) return tasks
  const copy = [...tasks]
  const [moved] = copy.splice(fromIdx, 1)
  const insertAt = copy.findIndex((t) => t.id === toId)
  copy.splice(insertAt < 0 ? copy.length : insertAt, 0, moved)
  return copy
}

/** 截止日期是否已过期（截止日当天不算过期） */
export function isTaskOverdue(task: Task, now: Date = new Date()): boolean {
  if (task.done || !task.dueDate) return false
  return task.dueDate < dateKey(now)
}

/** 规范化从 localStorage 读取的任务数组 */
export function sanitizeTasks(input: unknown): Task[] {
  if (!Array.isArray(input)) return []
  const out: Task[] = []
  const seen = new Set<string>()
  for (const raw of input) {
    if (!raw || typeof raw !== 'object') continue
    const t = raw as Record<string, unknown>
    if (typeof t.id !== 'string' || typeof t.title !== 'string' || !t.title.trim()) continue
    if (seen.has(t.id)) continue
    seen.add(t.id)
    const priority = TASK_PRIORITIES.includes(t.priority as TaskPriority)
      ? (t.priority as TaskPriority)
      : 'medium'
    out.push({
      id: t.id,
      title: t.title.trim(),
      notes: typeof t.notes === 'string' ? t.notes : undefined,
      priority,
      dueDate:
        typeof t.dueDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t.dueDate)
          ? t.dueDate
          : undefined,
      done: t.done === true,
      createdAt: typeof t.createdAt === 'number' && Number.isFinite(t.createdAt) ? t.createdAt : Date.now(),
      completedAt:
        typeof t.completedAt === 'number' && Number.isFinite(t.completedAt) ? t.completedAt : undefined,
      focusSeconds:
        typeof t.focusSeconds === 'number' && Number.isFinite(t.focusSeconds)
          ? Math.max(0, Math.round(t.focusSeconds))
          : 0,
    })
  }
  return out
}
