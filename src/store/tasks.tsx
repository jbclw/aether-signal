import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  type ReactNode,
} from 'react'
import { useLocalStorage } from '../hooks/useLocalStorage'
import { nanoid } from '../lib/nanoid'
import {
  moveTask as moveTaskInList,
  nextRepeatDue,
  reorderTask as reorderTaskInList,
  sanitizeTasks,
  type Task,
  type TaskPriority,
  type TaskRepeat,
} from '../lib/tasks'

export interface NewTaskInput {
  title: string
  priority?: TaskPriority
  dueDate?: string
  notes?: string
  repeat?: TaskRepeat
}

export interface TaskPatch {
  title?: string
  priority?: TaskPriority
  dueDate?: string
  notes?: string
  repeat?: TaskRepeat
}

interface TasksState {
  tasks: Task[]
  activeTaskId: string | null
  activeTask: Task | null
  addTask: (input: NewTaskInput) => string | null
  updateTask: (id: string, patch: TaskPatch) => void
  removeTask: (id: string) => void
  toggleDone: (id: string) => void
  clearDone: () => void
  moveTask: (id: string, dir: -1 | 1) => void
  reorderTask: (fromId: string, toId: string) => void
  addFocusSeconds: (id: string, seconds: number) => void
  setActiveTaskId: (id: string | null) => void
}

const Ctx = createContext<TasksState | null>(null)

export function TasksProvider({ children }: { children: ReactNode }) {
  const [rawTasks, setRawTasks] = useLocalStorage<Task[]>('aether.tasks.v1', [])
  const tasks = useMemo(() => sanitizeTasks(rawTasks), [rawTasks])
  const [storedActiveId, setStoredActiveId] = useLocalStorage<string | null>('aether.tasks.active', null)
  const activeTask = useMemo(
    () => tasks.find((t) => t.id === storedActiveId) ?? null,
    [tasks, storedActiveId],
  )
  const activeTaskId = activeTask?.id ?? null

  const addTask = useCallback((input: NewTaskInput) => {
    const title = input.title.trim()
    if (!title) return null
    const id = nanoid()
    const task: Task = {
      id,
      title,
      notes: input.notes?.trim() || undefined,
      priority: input.priority ?? 'medium',
      dueDate: input.dueDate || undefined,
      done: false,
      createdAt: Date.now(),
      focusSeconds: 0,
      repeat: input.repeat && input.repeat !== 'none' ? input.repeat : undefined,
    }
    setRawTasks((prev) => [task, ...sanitizeTasks(prev)])
    return id
  }, [setRawTasks])

  const updateTask = useCallback((id: string, patch: TaskPatch) => {
    setRawTasks((prev) => {
      const list = sanitizeTasks(prev)
      return list.map((t) => {
        if (t.id !== id) return t
        const nextTitle = patch.title !== undefined ? patch.title.trim() : t.title
        if (!nextTitle) return t
        return {
          ...t,
          title: nextTitle,
          priority: patch.priority ?? t.priority,
          dueDate: patch.dueDate !== undefined ? patch.dueDate || undefined : t.dueDate,
          notes: patch.notes !== undefined ? patch.notes.trim() || undefined : t.notes,
          repeat:
            patch.repeat !== undefined
              ? patch.repeat === 'none'
                ? undefined
                : patch.repeat
              : t.repeat,
        }
      })
    })
  }, [setRawTasks])

  const removeTask = useCallback((id: string) => {
    setRawTasks((prev) => sanitizeTasks(prev).filter((t) => t.id !== id))
    setStoredActiveId((prev) => (prev === id ? null : prev))
  }, [setRawTasks, setStoredActiveId])

  const toggleDone = useCallback((id: string) => {
    setRawTasks((prev) => {
      const list = sanitizeTasks(prev)
      const idx = list.findIndex((t) => t.id === id)
      if (idx < 0) return list
      const current = list[idx]
      if (current.done) {
        // 重新打开已完成任务：只恢复状态，不生成新的循环实例
        return list.map((t) =>
          t.id === id ? { ...t, done: false, completedAt: undefined } : t,
        )
      }
      const next: Task[] = list.map((t) =>
        t.id === id ? { ...t, done: true, completedAt: Date.now() } : t,
      )
      const repeat = current.repeat
      if (repeat && repeat !== 'none') {
        const nextDue = nextRepeatDue(current)
        const occurrence: Task = {
          id: nanoid(),
          title: current.title,
          notes: current.notes,
          priority: current.priority,
          dueDate: nextDue,
          repeat,
          done: false,
          createdAt: Date.now(),
          focusSeconds: 0,
        }
        // 下一次任务紧跟在本次之后，保持用户排好的顺序
        next.splice(idx + 1, 0, occurrence)
      }
      return next
    })
    // 完成或重新打开任务时都解除关联，避免把后续专注记到错误状态的任务上
    setStoredActiveId((prev) => (prev === id ? null : prev))
  }, [setRawTasks, setStoredActiveId])

  const clearDone = useCallback(() => {
    const doneIds = new Set(tasks.filter((t) => t.done).map((t) => t.id))
    if (doneIds.size === 0) return
    setRawTasks((prev) => sanitizeTasks(prev).filter((t) => !t.done))
    setStoredActiveId((a) => (a && doneIds.has(a) ? null : a))
  }, [tasks, setRawTasks, setStoredActiveId])

  const moveTask = useCallback((id: string, dir: -1 | 1) => {
    setRawTasks((prev) => moveTaskInList(sanitizeTasks(prev), id, dir))
  }, [setRawTasks])

  const reorderTask = useCallback((fromId: string, toId: string) => {
    setRawTasks((prev) => reorderTaskInList(sanitizeTasks(prev), fromId, toId))
  }, [setRawTasks])

  const addFocusSeconds = useCallback((id: string, seconds: number) => {
    const add = Math.max(0, Math.round(seconds))
    if (add <= 0) return
    setRawTasks((prev) => {
      const list = sanitizeTasks(prev)
      let changed = false
      const next = list.map((t) => {
        if (t.id !== id) return t
        changed = true
        return { ...t, focusSeconds: t.focusSeconds + add }
      })
      return changed ? next : list
    })
  }, [setRawTasks])

  const setActiveTaskId = useCallback((id: string | null) => {
    if (id === null) {
      setStoredActiveId(null)
      return
    }
    const exists = tasks.some((t) => t.id === id)
    setStoredActiveId(exists ? id : null)
  }, [tasks, setStoredActiveId])

  const value: TasksState = {
    tasks,
    activeTaskId,
    activeTask,
    addTask,
    updateTask,
    removeTask,
    toggleDone,
    clearDone,
    moveTask,
    reorderTask,
    addFocusSeconds,
    setActiveTaskId,
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useTasks(): TasksState {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useTasks must be used within TasksProvider')
  return ctx
}
