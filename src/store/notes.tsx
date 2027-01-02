import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  type ReactNode,
} from 'react'
import { nanoid } from '../lib/nanoid'
import { sanitizeNotes } from '../lib/notes'
import { useLocalStorage } from '../hooks/useLocalStorage'

export interface Note {
  id: string
  text: string
  ts: number
  pinned?: boolean
  updatedAt?: number
  /** 软删除时间；存在时位于回收站 */
  deletedAt?: number
}

const MAX_NOTES = 200
const MAX_TRASH = 100

interface NotesState {
  /** 未删除的速记 */
  notes: Note[]
  /** 回收站 */
  trash: Note[]
  /** 最近一次写入 localStorage 是否失败 */
  storageError: 'write' | null
  addNote: (text: string) => string | null
  updateNote: (id: string, text: string) => void
  removeNote: (id: string) => void
  restoreNote: (id: string) => void
  deleteNoteForever: (id: string) => void
  emptyTrash: () => void
  clearNotes: () => void
  togglePin: (id: string) => void
}

const Ctx = createContext<NotesState | null>(null)

export function NotesProvider({ children }: { children: ReactNode }) {
  const [rawNotes, setAllNotes, , storageError] = useLocalStorage<Note[]>('aether.notes', [])
  // 本地数据可能来自旧版本 / 手工修改 / 异常同步：渲染前先清洗，避免崩溃
  const allNotes = useMemo(() => sanitizeNotes(rawNotes) as Note[], [rawNotes])
  const notes = useMemo(() => allNotes.filter((n) => !n.deletedAt), [allNotes])
  const trash = useMemo(
    () =>
      allNotes
        .filter((n) => !!n.deletedAt)
        .sort((a, b) => (b.deletedAt ?? 0) - (a.deletedAt ?? 0)),
    [allNotes],
  )

  const addNote = useCallback((text: string) => {
    const trimmed = text.trim()
    if (!trimmed) return null
    // 容量只统计未删除记录；回收站单独保留最近 MAX_TRASH 条，绝不因新增而丢弃有效速记
    const active = allNotes.filter((n) => !n.deletedAt)
    if (active.length >= MAX_NOTES) return null
    const trash = allNotes
      .filter((n) => !!n.deletedAt)
      .sort((a, b) => (b.deletedAt ?? 0) - (a.deletedAt ?? 0))
      .slice(0, MAX_TRASH)
    const id = nanoid()
    const ok = setAllNotes([
      { id, text: trimmed, ts: Date.now(), pinned: false },
      ...active,
      ...trash,
    ])
    return ok ? id : null
  }, [allNotes, setAllNotes])

  const updateNote = useCallback((id: string, text: string) => {
    const trimmed = text.trim()
    if (!trimmed) return
    setAllNotes((prev) =>
      sanitizeNotes(prev).map((n) => (n.id === id ? { ...n, text: trimmed, updatedAt: Date.now() } : n)),
    )
  }, [setAllNotes])

  // 软删除：移入回收站，可恢复
  const removeNote = useCallback((id: string) => {
    setAllNotes((prev) =>
      sanitizeNotes(prev).map((n) => (n.id === id && !n.deletedAt ? { ...n, deletedAt: Date.now() } : n)),
    )
  }, [setAllNotes])

  const restoreNote = useCallback((id: string) => {
    setAllNotes((prev) =>
      sanitizeNotes(prev).map((n) => (n.id === id ? { ...n, deletedAt: undefined } : n)),
    )
  }, [setAllNotes])

  const deleteNoteForever = useCallback((id: string) => {
    setAllNotes((prev) => sanitizeNotes(prev).filter((n) => n.id !== id))
  }, [setAllNotes])

  const emptyTrash = useCallback(() => {
    setAllNotes((prev) => sanitizeNotes(prev).filter((n) => !n.deletedAt))
  }, [setAllNotes])

  // 清空 = 把当前所有未删除记录移入回收站（仍可恢复）
  const clearNotes = useCallback(() => {
    const now = Date.now()
    setAllNotes((prev) =>
      sanitizeNotes(prev).some((n) => !n.deletedAt)
        ? sanitizeNotes(prev).map((n) => (n.deletedAt ? n : { ...n, deletedAt: now }))
        : sanitizeNotes(prev),
    )
  }, [setAllNotes])

  const togglePin = useCallback((id: string) => {
    setAllNotes((prev) => sanitizeNotes(prev).map((n) => (n.id === id ? { ...n, pinned: !n.pinned } : n)))
  }, [setAllNotes])

  const value: NotesState = {
    notes,
    trash,
    storageError,
    addNote,
    updateNote,
    removeNote,
    restoreNote,
    deleteNoteForever,
    emptyTrash,
    clearNotes,
    togglePin,
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useNotes(): NotesState {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useNotes must be used within NotesProvider')
  return ctx
}
