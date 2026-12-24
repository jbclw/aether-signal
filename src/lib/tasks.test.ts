import { describe, expect, it } from 'vitest'
import { filterTasks, isTaskOverdue, moveTask, nextRepeatDue, reorderTask, sanitizeTasks, taskStats, type Task } from './tasks'

function task(id: string, extra: Partial<Task> = {}): Task {
  return {
    id,
    title: `Task ${id}`,
    priority: 'medium',
    done: false,
    createdAt: 1,
    focusSeconds: 0,
    ...extra,
  }
}

describe('tasks helpers', () => {
  it('moves and reorders tasks', () => {
    const list = [task('a'), task('b'), task('c')]
    expect(moveTask(list, 'b', -1).map((t) => t.id)).toEqual(['b', 'a', 'c'])
    expect(moveTask(list, 'c', 1).map((t) => t.id)).toEqual(['a', 'b', 'c'])
    expect(reorderTask(list, 'c', 'a').map((t) => t.id)).toEqual(['c', 'a', 'b'])
    expect(reorderTask(list, 'a', 'c').map((t) => t.id)).toEqual(['b', 'a', 'c'])
  })

  it('summarizes tasks and detects overdue dates', () => {
    const list = [
      task('a', { focusSeconds: 300, dueDate: '2026-01-01' }),
      task('b', { done: true, focusSeconds: 120, dueDate: '2026-01-01' }),
    ]
    expect(taskStats(list)).toEqual({ total: 2, open: 1, done: 1, focusSeconds: 420 })
    const now = new Date(2026, 0, 2)
    expect(isTaskOverdue(list[0], now)).toBe(true)
    expect(isTaskOverdue(list[0], new Date(2026, 0, 1))).toBe(false)
    expect(isTaskOverdue(list[1], now)).toBe(false)
  })

  it('calculates next repeat dates and advances past overdue dates', () => {
    const now = new Date(2026, 0, 10)
    expect(nextRepeatDue({ repeat: 'daily', dueDate: '2026-01-10' }, now)).toBe('2026-01-11')
    expect(nextRepeatDue({ repeat: 'daily', dueDate: '2026-01-07' }, now)).toBe('2026-01-11')
    expect(nextRepeatDue({ repeat: 'weekly', dueDate: '2026-01-05' }, now)).toBe('2026-01-12')
    expect(nextRepeatDue({ repeat: 'weekly', dueDate: '2025-12-29' }, now)).toBe('2026-01-12')
    expect(nextRepeatDue({ repeat: 'monthly', dueDate: '2026-01-31' }, now)).toBe('2026-02-28')
    expect(nextRepeatDue({ repeat: 'daily' }, now)).toBe('2026-01-11')
    expect(nextRepeatDue({ repeat: 'none', dueDate: '2026-01-01' }, now)).toBe('2026-01-01')
  })

  it('filters tasks by status and keyword', () => {
    const list = [
      task('a', { title: 'Write report', notes: 'Q4 numbers' }),
      task('b', { title: 'Buy milk', done: true }),
      task('c', { title: 'Read paper' }),
    ]
    expect(filterTasks(list, '', 'all').map((t) => t.id)).toEqual(['a', 'b', 'c'])
    expect(filterTasks(list, '', 'open').map((t) => t.id)).toEqual(['a', 'c'])
    expect(filterTasks(list, '', 'done').map((t) => t.id)).toEqual(['b'])
    expect(filterTasks(list, 'report', 'all').map((t) => t.id)).toEqual(['a'])
    expect(filterTasks(list, 'q4', 'all').map((t) => t.id)).toEqual(['a'])
    expect(filterTasks(list, 'MILK', 'open').map((t) => t.id)).toEqual([])
    expect(filterTasks(list, '  ', 'open').map((t) => t.id)).toEqual(['a', 'c'])
  })

  it('sanitizes stored tasks', () => {
    const list = sanitizeTasks([
      { id: 'x', title: '  Hello ', priority: 'bad', done: true, focusSeconds: -5, dueDate: 'bad', repeat: 'weekly' },
      { id: 'x', title: 'duplicate' },
      { id: 1, title: 'invalid' },
      null,
    ])
    expect(list).toHaveLength(1)
    expect(list[0]).toMatchObject({
      id: 'x',
      title: 'Hello',
      priority: 'medium',
      done: true,
      focusSeconds: 0,
      repeat: 'weekly',
    })
    expect(list[0].dueDate).toBeUndefined()
    expect(sanitizeTasks('nope')).toEqual([])
  })
})
