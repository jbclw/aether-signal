import { dateKey } from './focus'

export type TaskPriority = 'low' | 'medium' | 'high'
export const TASK_PRIORITIES: TaskPriority[] = ['low', 'medium', 'high']

export type TaskRepeat = 'none' | 'daily' | 'weekly' | 'monthly'
export const TASK_REPEATS: TaskRepeat[] = ['none', 'daily', 'weekly', 'monthly']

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
  /** 重复周期；完成时自动生成下一次 */
  repeat?: TaskRepeat
}

export type TaskFilter = 'all' | 'open' | 'done'
export const TASK_FILTERS: TaskFilter[] = ['all', 'open', 'done']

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

/** 按完成状态与关键词筛选任务；关键词匹配标题或备注，忽略大小写 */
export function filterTasks(tasks: Task[], query: string, filter: TaskFilter = 'all'): Task[] {
  const q = query.trim().toLowerCase()
  return tasks.filter((task) => {
    if (filter === 'open' && task.done) return false
    if (filter === 'done' && !task.done) return false
    if (!q) return true
    return (task.title + ' ' + (task.notes ?? '')).toLowerCase().includes(q)
  })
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

function formatDateUTC(date: Date): string {
  const y = date.getUTCFullYear()
  const m = String(date.getUTCMonth() + 1).padStart(2, '0')
  const d = String(date.getUTCDate()).padStart(2, '0')
  return y + '-' + m + '-' + d
}

function addRepeatStep(date: string, repeat: Exclude<TaskRepeat, 'none'>, months = 1): string {
  const [y, m, d] = date.split('-').map(Number)
  if (!y || !m || !d) return date
  if (repeat === 'monthly') {
    const total = y * 12 + (m - 1) + months
    const ny = Math.floor(total / 12)
    const nm = total - ny * 12
    const lastDay = new Date(Date.UTC(ny, nm + 1, 0)).getUTCDate()
    return ny + '-' + String(nm + 1).padStart(2, '0') + '-' + String(Math.min(d, lastDay)).padStart(2, '0')
  }
  const days = repeat === 'daily' ? 1 : 7
  return formatDateUTC(new Date(Date.UTC(y, m - 1, d) + days * 86400000))
}

/**
 * 计算循环任务完成后下一次的截止日期。
 * 以当前截止日期（没有则今天）为基准推进；若推进后仍不晚于今天，则继续推进到未来。
 */
export function nextRepeatDue(
  task: Pick<Task, 'repeat' | 'dueDate'>,
  now: Date = new Date(),
): string | undefined {
  if (!task.repeat || task.repeat === 'none') return task.dueDate
  const today = dateKey(now)
  const pattern = /^\d{4}-\d{2}-\d{2}$/
  let next = addRepeatStep(task.dueDate && pattern.test(task.dueDate) ? task.dueDate : today, task.repeat)
  let guard = 0
  while (next <= today && guard < 1000) {
    next = addRepeatStep(next, task.repeat)
    guard++
  }
  return next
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
    const repeat =
      TASK_REPEATS.includes(t.repeat as TaskRepeat) && t.repeat !== 'none'
        ? (t.repeat as TaskRepeat)
        : undefined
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
      repeat,
    })
  }
  return out
}
