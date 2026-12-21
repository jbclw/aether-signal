import { describe, expect, it } from 'vitest'
import { isTaskOverdue, moveTask, reorderTask, sanitizeTasks, taskStats, type Task } from './tasks'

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

  it('sanitizes stored tasks', () => {
    const list = sanitizeTasks([
      { id: 'x', title: '  Hello ', priority: 'bad', done: true, focusSeconds: -5, dueDate: 'bad' },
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
    })
    expect(list[0].dueDate).toBeUndefined()
    expect(sanitizeTasks('nope')).toEqual([])
  })
})
