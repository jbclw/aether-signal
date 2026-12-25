import { useEffect, useRef, useState } from 'react'
import {
  CalendarDays,
  Check,
  ChevronDown,
  ChevronUp,
  Circle,
  GripVertical,
  Pencil,
  Play,
  Plus,
  Repeat,
  Search,
  Target,
  Trash2,
  X,
} from 'lucide-react'
import GlassPanel from '../components/GlassPanel'
import SectionHeader from '../components/SectionHeader'
import ScrollReveal from '../components/ScrollReveal'
import { useTasks } from '../store/tasks'
import { useFocus } from '../store/focus'
import { useSound } from '../store/sound'
import { useT } from '../store/i18n'
import {
  TASK_FILTERS,
  TASK_PRIORITIES,
  TASK_REPEATS,
  filterTasks,
  isTaskOverdue,
  taskStats,
  type Task,
  type TaskFilter,
  type TaskPriority,
  type TaskRepeat,
} from '../lib/tasks'
import { cn, formatDuration } from '../lib/utils'

function repeatLabelKey(repeat: TaskRepeat): string {
  return 'tasks.repeat' + repeat[0].toUpperCase() + repeat.slice(1)
}

const PRIORITY_CLASS: Record<TaskPriority, string> = {
  high: 'border-[var(--signal-red)]/50 text-[var(--signal-red)]',
  medium: 'border-[var(--accent-line)] accent-text',
  low: 'border-white/10 text-[var(--text-muted)]',
}

export default function Tasks() {
  const tasks = useTasks()
  const focus = useFocus()
  const sound = useSound()
  const t = useT()
  const [title, setTitle] = useState('')
  const [priority, setPriority] = useState<TaskPriority>('medium')
  const [dueDate, setDueDate] = useState('')
  const [repeat, setRepeat] = useState<TaskRepeat>('none')
  const [notes, setNotes] = useState('')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<TaskFilter>('all')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editPriority, setEditPriority] = useState<TaskPriority>('medium')
  const [editDue, setEditDue] = useState('')
  const [editRepeat, setEditRepeat] = useState<TaskRepeat>('none')
  const [editNotes, setEditNotes] = useState('')
  const [dragId, setDragId] = useState<string | null>(null)
  const titleInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const onFocus = () => {
      titleInputRef.current?.focus()
      titleInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
    window.addEventListener('aether:focus-task', onFocus)
    return () => window.removeEventListener('aether:focus-task', onFocus)
  }, [])

  const stats = taskStats(tasks.tasks)
  const activeTask = tasks.activeTask
  const queryNorm = query.trim()
  const visibleTasks = filterTasks(tasks.tasks, query, filter)
  const isFiltered = filter !== 'all' || queryNorm.length > 0
  const reorderLocked = isFiltered

  const addTask = () => {
    if (!title.trim()) return
    tasks.addTask({ title, priority, dueDate: dueDate || undefined, repeat, notes })
    setTitle('')
    setDueDate('')
    setRepeat('none')
    setNotes('')
    setPriority('medium')
    sound.play('click')
  }

  const beginEdit = (task: Task) => {
    setEditingId(task.id)
    setEditTitle(task.title)
    setEditPriority(task.priority)
    setEditDue(task.dueDate ?? '')
    setEditRepeat(task.repeat ?? 'none')
    setEditNotes(task.notes ?? '')
  }

  const saveEdit = (id: string) => {
    if (!editTitle.trim()) return
    tasks.updateTask(id, {
      title: editTitle,
      priority: editPriority,
      dueDate: editDue,
      repeat: editRepeat,
      notes: editNotes,
    })
    setEditingId(null)
    sound.play('success')
  }

  const startTaskFocus = (task: Task) => {
    tasks.setActiveTaskId(task.id)
    focus.startForTask(task.id)
    sound.play('click')
    document.getElementById('focus')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <section id="tasks" className="px-6 py-24 md:px-12 md:py-32">
      <div className="mx-auto max-w-6xl">
        <SectionHeader
          index="06 / TASKS"
          en="TASKS · PRIORITY"
          title={t('tasks.title')}
          desc={t('tasks.desc')}
        />
        <ScrollReveal delay={0.05}>
          <GlassPanel index="// TASK_CORE" label="TASKS">
            <div className="p-6 md:p-8">
              {/* 统计 */}
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                {[
                  { label: t('tasks.total'), value: stats.total },
                  { label: t('tasks.open'), value: stats.open },
                  { label: t('tasks.done'), value: stats.done },
                  { label: t('tasks.focusTotal'), value: formatDuration(stats.focusSeconds) },
                ].map((item) => (
                  <div key={item.label} className="rounded-xl border border-white/5 bg-white/[0.02] p-4">
                    <div className="mono-label">{item.label}</div>
                    <div className="mt-1 font-mono text-2xl accent-text">{item.value}</div>
                  </div>
                ))}
              </div>

              {/* 当前关联任务 */}
              {activeTask && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--accent-line)] bg-[var(--accent-soft)] px-4 py-3">
                  <div className="flex min-w-0 items-center gap-2 text-xs">
                    <Target size={14} className="shrink-0 accent-text" />
                    <span className="mono-label shrink-0">{t('tasks.active')}</span>
                    <span className="truncate text-[var(--text-primary)]">{activeTask.title}</span>
                    <span className="mono-label shrink-0">
                      {formatDuration(activeTask.focusSeconds)}
                    </span>
                  </div>
                  <button
                    onClick={() => tasks.setActiveTaskId(null)}
                    className="mono-label flex items-center gap-1 transition hover:accent-text"
                    data-cursor="hover"
                  >
                    <X size={11} /> {t('tasks.clearActive')}
                  </button>
                </div>
              )}

              {/* 新建任务 */}
              <div className="mt-5 flex flex-col gap-2 rounded-xl border border-white/8 bg-white/[0.02] p-3">
                <div className="flex flex-col gap-2 md:flex-row md:items-center">
                <input
                  ref={titleInputRef}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') addTask()
                  }}
                  placeholder={t('tasks.placeholder')}
                  aria-label={t('tasks.placeholder')}
                  className="min-h-[44px] min-w-0 flex-1 rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-[var(--text-primary)] outline-none transition placeholder:text-[var(--text-muted)] focus:border-[var(--accent-line)]"
                  data-cursor="hover"
                />
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as TaskPriority)}
                  aria-label={t('tasks.priority')}
                  className="min-h-[44px] rounded-lg border border-white/10 bg-[var(--ink-900)] px-3 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-line)]"
                >
                  {TASK_PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {t(`tasks.priority${p[0].toUpperCase()}${p.slice(1)}`)}
                    </option>
                  ))}
                </select>
                <select
                  value={repeat}
                  onChange={(e) => setRepeat(e.target.value as TaskRepeat)}
                  aria-label={t('tasks.repeat')}
                  className="min-h-[44px] rounded-lg border border-white/10 bg-[var(--ink-900)] px-3 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-line)]"
                >
                  {TASK_REPEATS.map((r) => (
                    <option key={r} value={r}>
                      {t(repeatLabelKey(r))}
                    </option>
                  ))}
                </select>
                <label className="flex min-h-[44px] items-center gap-2 rounded-lg border border-white/10 bg-white/[0.02] px-3 text-xs text-[var(--text-muted)]">
                  <CalendarDays size={13} />
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    aria-label={t('tasks.due')}
                    className="bg-transparent font-mono text-xs text-[var(--text-primary)] outline-none"
                  />
                </label>
                <button
                  onClick={addTask}
                  disabled={!title.trim()}
                  className="btn btn-primary min-h-[44px] !px-5 disabled:opacity-40"
                  data-cursor="hover"
                >
                  <Plus size={15} /> {t('tasks.add')}
                </button>
                </div>
                <input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={t('tasks.notesPlaceholder')}
                  aria-label={t('tasks.notes')}
                  className="min-h-[40px] w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 text-xs text-[var(--text-primary)] outline-none transition placeholder:text-[var(--text-muted)] focus:border-[var(--accent-line)]"
                  data-cursor="hover"
                />
              </div>

              {/* 任务列表 */}
              <div className="mt-4 flex items-center justify-between gap-2">
                <span className="mono-label">{t('tasks.list')}</span>
                <button
                  onClick={() => {
                    tasks.clearDone()
                    sound.play('click')
                  }}
                  disabled={stats.done === 0}
                  className="mono-label transition hover:accent-text disabled:opacity-30"
                  data-cursor="hover"
                >
                  {t('tasks.clearDone')}
                </button>
              </div>
              <div className="mt-3 flex flex-col gap-2 md:flex-row md:items-center">
                <div className="flex flex-wrap gap-1.5" role="group" aria-label={t('tasks.filter')}>
                  {TASK_FILTERS.map((item) => {
                    const count =
                      item === 'all' ? stats.total : item === 'open' ? stats.open : stats.done
                    const active = filter === item
                    return (
                      <button
                        key={item}
                        onClick={() => {
                          setFilter(item)
                          sound.play('toggle')
                        }}
                        aria-pressed={active}
                        className={cn(
                          'min-h-[36px] rounded-lg border px-2.5 font-mono text-[11px] transition',
                          active
                            ? 'border-[var(--accent-line)] accent-text bg-[var(--accent-soft)]'
                            : 'border-white/10 text-[var(--text-secondary)] hover:border-[var(--accent-line)]',
                        )}
                        data-cursor="hover"
                      >
                        {t('tasks.filter' + item[0].toUpperCase() + item.slice(1))}
                        <span className="ml-1 opacity-60">{count}</span>
                      </button>
                    )
                  })}
                </div>
                <div className="flex min-h-[40px] flex-1 items-center gap-2 rounded-lg border border-white/10 bg-white/[0.02] px-3">
                  <Search size={13} className="shrink-0 text-[var(--text-muted)]" aria-hidden />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={t('tasks.searchPlaceholder')}
                    aria-label={t('tasks.searchPlaceholder')}
                    className="min-h-[40px] min-w-0 flex-1 bg-transparent text-xs text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]"
                    data-cursor="hover"
                  />
                  {query && (
                    <button
                      onClick={() => {
                        setQuery('')
                        sound.play('click')
                      }}
                      aria-label={t('tasks.clearSearch')}
                      title={t('tasks.clearSearch')}
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] transition hover:bg-white/5 hover:text-[var(--text-primary)]"
                      data-cursor="hover"
                    >
                      <X size={12} />
                    </button>
                  )}
                </div>
              </div>
              {tasks.tasks.length === 0 ? (
                <p className="mt-3 rounded-xl border border-dashed border-white/8 px-4 py-8 text-center text-xs text-[var(--text-muted)]">
                  {t('tasks.empty')}
                </p>
              ) : visibleTasks.length === 0 ? (
                <p className="mt-3 rounded-xl border border-dashed border-white/8 px-4 py-8 text-center text-xs text-[var(--text-muted)]">
                  {t('tasks.searchEmpty')}
                </p>
              ) : (
                <div className="mt-3 flex flex-col gap-2">
                  {visibleTasks.map((task, idx) => {
                    const editing = editingId === task.id
                    const overdue = isTaskOverdue(task)
                    return (
                      <div
                        key={task.id}
                        draggable={!editing && !reorderLocked}
                        onDragStart={(e) => {
                          if (editing || reorderLocked) return
                          setDragId(task.id)
                          e.dataTransfer.effectAllowed = 'move'
                          e.dataTransfer.setData('text/plain', task.id)
                        }}
                        onDragEnd={() => setDragId(null)}
                        onDragOver={(e) => {
                          if (dragId && dragId !== task.id) {
                            e.preventDefault()
                            e.dataTransfer.dropEffect = 'move'
                          }
                        }}
                        onDrop={(e) => {
                          e.preventDefault()
                          if (dragId && dragId !== task.id) tasks.reorderTask(dragId, task.id)
                          setDragId(null)
                        }}
                        className={cn(
                          'rounded-xl border bg-white/[0.02] p-3 transition',
                          task.done
                            ? 'border-white/5 opacity-65'
                            : task.id === tasks.activeTaskId
                              ? 'border-[var(--accent-line)] bg-[var(--accent-soft)]'
                              : 'border-white/8 hover:border-white/15',
                          dragId === task.id && 'opacity-40',
                        )}
                      >
                        {editing ? (
                          <div className="flex flex-col gap-2">
                            <div className="flex flex-col gap-2 md:flex-row md:items-center">
                            <input
                              value={editTitle}
                              onChange={(e) => setEditTitle(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') saveEdit(task.id)
                                if (e.key === 'Escape') setEditingId(null)
                              }}
                              aria-label={t('tasks.edit')}
                              className="min-h-[44px] min-w-0 flex-1 rounded-lg border border-white/10 bg-white/[0.02] px-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent-line)]"
                              autoFocus
                            />
                            <select
                              value={editPriority}
                              onChange={(e) => setEditPriority(e.target.value as TaskPriority)}
                              aria-label={t('tasks.priority')}
                              className="min-h-[44px] rounded-lg border border-white/10 bg-[var(--ink-900)] px-3 text-xs text-[var(--text-primary)] outline-none"
                            >
                              {TASK_PRIORITIES.map((p) => (
                                <option key={p} value={p}>
                                  {t(`tasks.priority${p[0].toUpperCase()}${p.slice(1)}`)}
                                </option>
                              ))}
                            </select>
                            <select
                              value={editRepeat}
                              onChange={(e) => setEditRepeat(e.target.value as TaskRepeat)}
                              aria-label={t('tasks.repeat')}
                              className="min-h-[44px] rounded-lg border border-white/10 bg-[var(--ink-900)] px-3 text-xs text-[var(--text-primary)] outline-none"
                            >
                              {TASK_REPEATS.map((r) => (
                                <option key={r} value={r}>
                                  {t(repeatLabelKey(r))}
                                </option>
                              ))}
                            </select>
                            <input
                              type="date"
                              value={editDue}
                              onChange={(e) => setEditDue(e.target.value)}
                              aria-label={t('tasks.due')}
                              className="min-h-[44px] rounded-lg border border-white/10 bg-white/[0.02] px-3 font-mono text-xs text-[var(--text-primary)] outline-none"
                            />
                            <div className="flex gap-1.5">
                              <button
                                onClick={() => saveEdit(task.id)}
                                disabled={!editTitle.trim()}
                                className="btn btn-primary min-h-[44px] !px-4"
                                data-cursor="hover"
                              >
                                {t('tasks.save')}
                              </button>
                              <button
                                onClick={() => setEditingId(null)}
                                className="btn min-h-[44px] !px-4"
                                data-cursor="hover"
                              >
                                {t('tasks.cancel')}
                              </button>
                            </div>
                            </div>
                            <input
                              value={editNotes}
                              onChange={(e) => setEditNotes(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') saveEdit(task.id)
                                if (e.key === 'Escape') setEditingId(null)
                              }}
                              placeholder={t('tasks.notesPlaceholder')}
                              aria-label={t('tasks.notes')}
                              className="min-h-[40px] w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 text-xs text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] focus:border-[var(--accent-line)]"
                            />
                          </div>
                        ) : (
                          <>
                            <div className="flex items-start gap-3">
                              <button
                                onClick={() => {
                                  tasks.toggleDone(task.id)
                                  sound.play('toggle')
                                }}
                                aria-label={task.done ? t('tasks.markOpen') : t('tasks.markDone')}
                                aria-pressed={task.done}
                                className={cn(
                                  'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition',
                                  task.done
                                    ? 'border-[var(--accent-line)] bg-[var(--accent)] text-[var(--ink-950)]'
                                    : 'border-white/20 text-transparent hover:border-[var(--accent-line)] hover:accent-text',
                                )}
                                data-cursor="hover"
                              >
                                {task.done ? <Check size={14} /> : <Circle size={14} />}
                              </button>
                              <div className="min-w-0 flex-1">
                                <div
                                  className={cn(
                                    'break-words text-sm',
                                    task.done && 'line-through',
                                    task.done ? 'text-[var(--text-muted)]' : 'text-[var(--text-primary)]',
                                  )}
                                >
                                  {task.title}
                                </div>
                                {task.notes && (
                                  <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-relaxed text-[var(--text-muted)]">
                                    {task.notes}
                                  </p>
                                )}
                                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                                  <span
                                    className={cn(
                                      'rounded border px-1.5 py-0.5 font-mono text-[9px] uppercase',
                                      PRIORITY_CLASS[task.priority],
                                    )}
                                  >
                                    {t(`tasks.priority${task.priority[0].toUpperCase()}${task.priority.slice(1)}`)}
                                  </span>
                                  {task.dueDate && (
                                    <span
                                      className={cn(
                                        'flex items-center gap-1 font-mono text-[10px]',
                                        overdue ? 'text-[var(--signal-red)]' : 'text-[var(--text-muted)]',
                                      )}
                                    >
                                      <CalendarDays size={10} /> {task.dueDate}
                                      {overdue && ` · ${t('tasks.overdue')}`}
                                    </span>
                                  )}
                                  {task.repeat && (
                                    <span className="flex items-center gap-1 font-mono text-[10px] text-[var(--text-muted)]">
                                      <Repeat size={10} /> {t(repeatLabelKey(task.repeat))}
                                    </span>
                                  )}
                                  <span className="font-mono text-[10px] text-[var(--text-muted)]">
                                    {t('tasks.focusTime')} {formatDuration(task.focusSeconds)}
                                  </span>
                                </div>
                              </div>
                              {!reorderLocked && (
                                <GripVertical
                                  size={15}
                                  className="hidden shrink-0 cursor-grab text-[var(--text-muted)] md:block"
                                  aria-hidden
                                />
                              )}
                            </div>
                            <div className="mt-2.5 flex flex-wrap items-center justify-end gap-1.5">
                              <button
                                onClick={() => tasks.moveTask(task.id, -1)}
                                disabled={idx === 0 || reorderLocked}
                                aria-label={t('tasks.moveUp')}
                                title={reorderLocked ? t('tasks.reorderHint') : t('tasks.moveUp')}
                                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-[var(--text-muted)] transition hover:border-[var(--accent-line)] disabled:opacity-25"
                                data-cursor="hover"
                              >
                                <ChevronUp size={14} />
                              </button>
                              <button
                                onClick={() => tasks.moveTask(task.id, 1)}
                                disabled={idx === visibleTasks.length - 1 || reorderLocked}
                                aria-label={t('tasks.moveDown')}
                                title={reorderLocked ? t('tasks.reorderHint') : t('tasks.moveDown')}
                                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-[var(--text-muted)] transition hover:border-[var(--accent-line)] disabled:opacity-25"
                                data-cursor="hover"
                              >
                                <ChevronDown size={14} />
                              </button>
                              <button
                                onClick={() => startTaskFocus(task)}
                                disabled={task.done}
                                className={cn(
                                  'flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 text-[11px] transition disabled:cursor-not-allowed disabled:opacity-35',
                                  task.id === tasks.activeTaskId
                                    ? 'border-[var(--accent-line)] accent-text bg-[var(--accent-soft)]'
                                    : 'border-white/10 text-[var(--text-secondary)] hover:border-[var(--accent-line)] hover:accent-text',
                                )}
                                data-cursor="hover"
                              >
                                <Play size={12} /> {t('tasks.startFocus')}
                              </button>
                              <button
                                onClick={() => beginEdit(task)}
                                aria-label={t('tasks.edit')}
                                title={t('tasks.edit')}
                                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-[var(--text-muted)] transition hover:border-[var(--accent-line)] hover:accent-text"
                                data-cursor="hover"
                              >
                                <Pencil size={13} />
                              </button>
                              <button
                                onClick={() => {
                                  if (!window.confirm(t('tasks.deleteConfirm'))) return
                                  tasks.removeTask(task.id)
                                  sound.play('close')
                                }}
                                aria-label={t('tasks.delete')}
                                title={t('tasks.delete')}
                                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-[var(--text-muted)] transition hover:border-[var(--signal-red)] hover:text-[var(--signal-red)]"
                                data-cursor="hover"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </GlassPanel>
        </ScrollReveal>
      </div>
    </section>
  )
}
