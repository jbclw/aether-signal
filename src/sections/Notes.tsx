import { AnimatePresence, motion } from 'framer-motion'
import {
  Check,
  Download,
  Eye,
  EyeOff,
  Inbox,
  Mic,
  Pencil,
  Pin,
  Plus,
  RotateCcw,
  Search,
  Tag,
  Trash2,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNotes, type Note } from '../store/notes'
import { useSound } from '../store/sound'
import { useI18n, useT } from '../store/i18n'
import { useLocalStorage } from '../hooks/useLocalStorage'
import { renderMarkdown } from '../lib/markdown'
import {
  countChars,
  countWords,
  extractTags,
  filterNotes,
  notesToMarkdown,
  splitHighlight,
} from '../lib/notes'
import GlassPanel from '../components/GlassPanel'
import SectionHeader from '../components/SectionHeader'
import ScrollReveal from '../components/ScrollReveal'

interface SpeechRecognitionResultLike {
  readonly length: number
  [index: number]: { [index: number]: { transcript: string } }
}

interface SpeechRecognitionLike {
  lang: string
  interimResults: boolean
  continuous: boolean
  start: () => void
  stop: () => void
  onresult: ((e: { results: SpeechRecognitionResultLike }) => void) | null
  onend: (() => void) | null
  onerror: (() => void) | null
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike

function getSpeechRecognition(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor
    webkitSpeechRecognition?: SpeechRecognitionCtor
  }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

function relTime(ts: number, t: (k: string) => string): string {
  const diff = Date.now() - ts
  const m = Math.floor(diff / 60000)
  if (m < 1) return t('notes.justNow')
  if (m < 60) return `${m} ${t('notes.minutesAgo')}`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h} ${t('notes.hoursAgo')}`
  const d = Math.floor(h / 24)
  return `${d} ${t('notes.daysAgo')}`
}

export default function Notes() {
  const {
    notes,
    trash,
    addNote,
    updateNote,
    removeNote,
    restoreNote,
    deleteNoteForever,
    emptyTrash,
    clearNotes,
    togglePin,
  } = useNotes()
  const [rawDraft, setDraft, resetDraft] = useLocalStorage<string>('aether.notes.draft', '')
  // 旧数据 / 手工修改可能让草稿不是字符串：统一转成字符串，避免 textarea 崩溃
  const draft = typeof rawDraft === 'string' ? rawDraft : ''
  const [query, setQuery] = useState('')
  const [selectedTag, setSelectedTag] = useState<string | null>(null)
  const [preview, setPreview] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editText, setEditText] = useState('')
  const [listening, setListening] = useState(false)
  const [showTrash, setShowTrash] = useState(false)
  const [undoId, setUndoId] = useState<string | null>(null)
  const [status, setStatus] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const sound = useSound()
  const t = useT()
  const { lang } = useI18n()

  // 每分钟触发一次重渲染，让相对时间保持新鲜
  const [, setTick] = useState(0)
  useEffect(() => {
    const id = window.setInterval(() => setTick((n) => n + 1), 60000)
    return () => window.clearInterval(id)
  }, [])

  // 全局事件：命令面板/终端/底部栏请求聚焦输入框
  useEffect(() => {
    const onFocus = () => textareaRef.current?.focus()
    window.addEventListener('aether:focus-note', onFocus)
    return () => window.removeEventListener('aether:focus-note', onFocus)
  }, [])

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop()
      } catch {
        /* ignore */
      }
    }
  }, [])

  // 撤销删除提示 8 秒后自动消失
  useEffect(() => {
    if (!undoId) return
    const id = window.setTimeout(() => setUndoId(null), 8000)
    return () => window.clearTimeout(id)
  }, [undoId])

  const tagStats = useMemo(() => {
    const counts = new Map<string, { label: string; count: number }>()
    for (const n of notes) {
      for (const tag of extractTags(n.text)) {
        const key = tag.toLowerCase()
        const cur = counts.get(key)
        if (cur) cur.count++
        else counts.set(key, { label: tag, count: 1 })
      }
    }
    return [...counts.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
  }, [notes])

  const visible = useMemo(() => {
    if (showTrash) return filterNotes(trash, query, null, true)
    return filterNotes(notes, query, selectedTag).sort(
      (a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.ts - a.ts,
    )
  }, [notes, trash, query, selectedTag, showTrash])

  const add = () => {
    const text = draft.trim()
    if (!text) return
    const id = addNote(text)
    if (!id) {
      // 保存失败或达到 200 条上限：保留草稿并提示，不清空输入
      setStatus(
        notes.length >= 200 ? t('notes.limitReached') : t('notes.saveFailed'),
      )
      sound.play('close')
      return
    }
    setStatus('')
    resetDraft()
    sound.play('click')
  }

  const clearAll = () => {
    if (window.confirm(t('notes.confirmClear'))) {
      clearNotes()
      setUndoId(null)
      sound.play('click')
    }
  }

  const startEdit = (n: Note) => {
    setEditingId(n.id)
    setEditText(n.text)
    sound.play('click')
  }
  const saveEdit = () => {
    if (!editingId) return
    if (!editText.trim()) return
    updateNote(editingId, editText)
    setEditingId(null)
    setEditText('')
    sound.play('click')
  }

  const deleteToTrash = (id: string) => {
    removeNote(id)
    setUndoId(id)
    setStatus('')
    sound.play('close')
  }

  const exportMarkdown = () => {
    try {
      const md = notesToMarkdown(notes)
      const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `aether-notes-${new Date().toISOString().slice(0, 10)}.md`
      document.body.appendChild(a)
      a.click()
      a.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      setStatus(t('notes.exported'))
      sound.play('success')
    } catch {
      setStatus(t('notes.exportError'))
      sound.play('close')
    }
  }

  const speechSupported = !!getSpeechRecognition()
  const toggleVoice = () => {
    if (listening) {
      try {
        recognitionRef.current?.stop()
      } catch {
        /* ignore */
      }
      setListening(false)
      return
    }
    const Ctor = getSpeechRecognition()
    if (!Ctor) return
    try {
      const rec = new Ctor()
      rec.lang = lang === 'zh' ? 'zh-CN' : 'en-US'
      rec.interimResults = false
      rec.continuous = false
      rec.onresult = (e) => {
        let text = ''
        for (let i = 0; i < e.results.length; i++) {
          text += e.results[i][0]?.transcript ?? ''
        }
        const trimmed = text.trim()
        if (trimmed) setDraft((prev) => (prev ? `${prev} ${trimmed}` : trimmed))
      }
      rec.onend = () => setListening(false)
      rec.onerror = () => setListening(false)
      recognitionRef.current = rec
      rec.start()
      setListening(true)
    } catch {
      setListening(false)
    }
  }

  const renderText = (text: string) => {
    if (!query.trim()) return text
    return splitHighlight(text, query).map((seg, i) =>
      seg.match ? (
        <mark
          key={i}
          className="rounded bg-[var(--accent-soft)] px-0.5 accent-text"
        >
          {seg.text}
        </mark>
      ) : (
        <span key={i}>{seg.text}</span>
      ),
    )
  }

  return (
    <section id="notes" className="px-6 py-24 md:px-12 md:py-32">
      <div className="mx-auto max-w-6xl">
        <SectionHeader
          index="03 / NOTES"
          en="QUICK · CAPTURE"
          title={t('notes.title')}
          desc={t('notes.desc')}
        />

        <ScrollReveal delay={0.05}>
          <GlassPanel index="// NOTES_BUF" label={`${notes.length} / 200`}>
            <div className="grid grid-cols-1 gap-0 md:grid-cols-[1fr_1.2fr]">
              {/* 输入区 */}
              <div className="border-b border-white/5 p-6 md:border-b-0 md:border-r">
                <textarea
                  ref={textareaRef}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') add()
                  }}
                  placeholder={t('notes.placeholder')}
                  rows={6}
                  aria-label={t('notes.placeholder')}
                  className="w-full resize-none bg-transparent text-sm leading-relaxed text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]"
                />
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="mono-label">
                      {countChars(draft)} {t('notes.chars')} · {countWords(draft)} {t('notes.words')}
                    </span>
                    {draft.trim() && (
                      <span className="mono-label hidden text-[10px] opacity-70 sm:inline">
                        · {t('notes.draftSaved')}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {speechSupported && (
                      <button
                        onClick={toggleVoice}
                        className={cnBtn(listening)}
                        data-cursor="hover"
                        aria-label={listening ? t('notes.voiceStop') : t('notes.voiceStart')}
                        title={listening ? t('notes.voiceStop') : t('notes.voiceStart')}
                      >
                        <Mic size={13} />
                      </button>
                    )}
                    {notes.length > 0 && (
                      <button onClick={clearAll} className="btn !px-5 !py-3 text-xs" data-cursor="hover">
                        <Trash2 size={13} /> {t('notes.clear')}
                      </button>
                    )}
                    <button
                      onClick={add}
                      disabled={!draft.trim()}
                      className="btn btn-primary !px-5 !py-3 text-xs disabled:opacity-40"
                    >
                      <Plus size={13} /> {t('notes.send')}
                    </button>
                  </div>
                </div>
              </div>

              {/* 列表区 */}
              <div className="flex min-h-0 flex-col">
                <div className="flex flex-wrap items-center gap-2 border-b border-white/5 p-3">
                  <div className="flex min-h-[40px] min-w-[140px] flex-1 items-center gap-2 rounded-lg border border-white/10 bg-white/[0.02] px-3">
                    <Search size={13} className="shrink-0 text-[var(--text-muted)]" />
                    <input
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder={t('notes.search')}
                      className="min-w-0 flex-1 bg-transparent text-xs text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]"
                      aria-label={t('notes.search')}
                    />
                    {query && (
                      <button
                        onClick={() => setQuery('')}
                        aria-label={t('notes.cancel')}
                        className="text-[var(--text-muted)] transition hover:text-[var(--text-primary)]"
                      >
                        <X size={12} />
                      </button>
                    )}
                  </div>
                  <button
                    onClick={() => setPreview((v) => !v)}
                    className={`flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 font-mono text-[11px] transition ${
                      preview
                        ? 'border-[var(--accent-line)] accent-text bg-[var(--accent-soft)]'
                        : 'border-white/10 text-[var(--text-secondary)] hover:border-white/20'
                    }`}
                    data-cursor="hover"
                    aria-pressed={preview}
                    aria-label={t('notes.preview')}
                    title={t('notes.preview')}
                  >
                    {preview ? <Eye size={13} /> : <EyeOff size={13} />}
                    <span className="hidden sm:inline">{t('notes.preview')}</span>
                  </button>
                  <button
                    onClick={() => {
                      setShowTrash((v) => !v)
                      setEditingId(null)
                      setUndoId(null)
                      sound.play('click')
                    }}
                    className={`flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 font-mono text-[11px] transition ${
                      showTrash
                        ? 'border-[var(--accent-line)] accent-text bg-[var(--accent-soft)]'
                        : 'border-white/10 text-[var(--text-secondary)] hover:border-white/20'
                    }`}
                    data-cursor="hover"
                    aria-pressed={showTrash}
                    aria-label={t('notes.trash')}
                    title={t('notes.trash')}
                  >
                    <Trash2 size={12} /> {trash.length}
                  </button>
                </div>

                {/* 标签筛选 */}
                {!showTrash && tagStats.length > 0 && (
                  <div className="no-scrollbar flex gap-1.5 overflow-x-auto border-b border-white/5 px-3 py-2">
                    <button
                      onClick={() => setSelectedTag(null)}
                      className={`shrink-0 rounded-full border px-2.5 py-1 font-mono text-[10px] transition ${
                        selectedTag === null
                          ? 'border-[var(--accent-line)] accent-text bg-[var(--accent-soft)]'
                          : 'border-white/10 text-[var(--text-muted)] hover:border-white/20'
                      }`}
                      data-cursor="hover"
                    >
                      {t('notes.tagsAll')}
                    </button>
                    {tagStats.map(({ label, count }) => {
                      const active = selectedTag?.toLowerCase() === label.toLowerCase()
                      return (
                        <button
                          key={label}
                          onClick={() => setSelectedTag(active ? null : label)}
                          className={`flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 font-mono text-[10px] transition ${
                            active
                              ? 'border-[var(--accent-line)] accent-text bg-[var(--accent-soft)]'
                              : 'border-white/10 text-[var(--text-muted)] hover:border-white/20'
                          }`}
                          data-cursor="hover"
                        >
                          <Tag size={9} /> {label} · {count}
                        </button>
                      )
                    })}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/5 px-3 py-2">
                  <span className="mono-label text-[10px]">
                    {showTrash ? t('notes.trashHint') : t('notes.listHint')}
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {showTrash ? (
                      <button
                        onClick={() => {
                          if (!window.confirm(t('notes.emptyTrashConfirm'))) return
                          emptyTrash()
                          sound.play('close')
                        }}
                        disabled={trash.length === 0}
                        className="mono-label rounded-md border border-white/10 px-2 py-1 text-[10px] transition hover:border-[var(--signal-red)] hover:text-[var(--signal-red)] disabled:opacity-30"
                        data-cursor="hover"
                      >
                        {t('notes.emptyTrash')}
                      </button>
                    ) : (
                      <button
                        onClick={exportMarkdown}
                        disabled={notes.length === 0}
                        className="mono-label flex items-center gap-1 rounded-md border border-white/10 px-2 py-1 text-[10px] transition hover:border-[var(--accent-line)] hover:accent-text disabled:opacity-30"
                        data-cursor="hover"
                      >
                        <Download size={10} /> {t('notes.exportMd')}
                      </button>
                    )}
                  </div>
                </div>

                {!showTrash && undoId && trash.some((n) => n.id === undoId) && (
                  <div className="mx-3 mt-3 flex items-center justify-between gap-2 rounded-xl border border-[var(--accent-line)] bg-[var(--accent-soft)] px-3 py-2 text-xs">
                    <span className="text-[var(--text-secondary)]">{t('notes.movedToTrash')}</span>
                    <button
                      onClick={() => {
                        restoreNote(undoId)
                        setUndoId(null)
                        sound.play('click')
                      }}
                      className="flex items-center gap-1 rounded-md border border-[var(--accent-line)] px-2 py-1 font-mono text-[10px] accent-text"
                      data-cursor="hover"
                    >
                      <RotateCcw size={10} /> {t('notes.undo')}
                    </button>
                  </div>
                )}
                {status && <div className="px-3 pt-2 text-[11px] accent-text">{status}</div>}

                <div className="max-h-[440px] min-h-[240px] overflow-y-auto p-3 no-scrollbar">
                  <AnimatePresence initial={false} mode="popLayout">
                    {visible.length === 0 ? (
                      <motion.div
                        key="empty"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="flex h-full min-h-[200px] flex-col items-center justify-center gap-3 text-center"
                      >
                        <Inbox size={28} className="text-[var(--text-muted)]" />
                        <p className="text-sm text-[var(--text-muted)]">
                          {showTrash
                            ? t('notes.trashEmpty')
                            : query.trim() || selectedTag
                              ? t('notes.noMatch')
                              : t('notes.empty')}
                        </p>
                      </motion.div>
                    ) : (
                      visible.map((n) => {
                        const editing = editingId === n.id
                        const tags = extractTags(n.text)
                        return (
                          <motion.div
                            key={n.id}
                            layout
                            initial={{ opacity: 0, x: -12 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 12, height: 0 }}
                            transition={{ duration: 0.3 }}
                            className="group mb-2 flex items-start gap-2 rounded-xl border border-white/5 bg-white/[0.02] p-3 transition hover:border-white/10 hover:bg-white/[0.04]"
                          >
                            <span
                              className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                                n.pinned && !showTrash ? 'bg-[var(--accent)]' : 'bg-white/30'
                              }`}
                            />
                            <div className="min-w-0 flex-1">
                              {editing ? (
                                <div>
                                  <textarea
                                    value={editText}
                                    onChange={(e) => setEditText(e.target.value)}
                                    onKeyDown={(e) => {
                                      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') saveEdit()
                                      if (e.key === 'Escape') setEditingId(null)
                                    }}
                                    rows={4}
                                    className="w-full resize-none rounded-lg border border-[var(--accent-line)] bg-black/20 p-2 text-sm leading-relaxed text-[var(--text-primary)] outline-none"
                                    autoFocus
                                  />
                                  <div className="mt-2 flex gap-2">
                                    <button onClick={saveEdit} className="btn !px-3 !py-2 text-xs" data-cursor="hover">
                                      <Check size={12} /> {t('notes.save')}
                                    </button>
                                    <button
                                      onClick={() => setEditingId(null)}
                                      className="btn !px-3 !py-2 text-xs"
                                      data-cursor="hover"
                                    >
                                      <X size={12} /> {t('notes.cancel')}
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <>
                                  {preview && !showTrash ? (
                                    <div
                                      className="md-body break-words text-sm leading-relaxed text-[var(--text-primary)]"
                                      dangerouslySetInnerHTML={{ __html: renderMarkdown(n.text) }}
                                    />
                                  ) : (
                                    <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-[var(--text-primary)]">
                                      {showTrash ? n.text : renderText(n.text)}
                                    </p>
                                  )}
                                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                    {tags.map((tag) => (
                                      <button
                                        key={tag}
                                        onClick={() => {
                                          if (showTrash) return
                                          setSelectedTag(tag)
                                          sound.play('click')
                                        }}
                                        className="flex items-center gap-0.5 rounded border border-white/8 px-1 py-0.5 font-mono text-[9px] text-[var(--text-muted)] transition hover:border-[var(--accent-line)] hover:accent-text"
                                        data-cursor="hover"
                                      >
                                        #{tag}
                                      </button>
                                    ))}
                                    <span className="mono-label">
                                      {showTrash
                                        ? `${t('notes.inTrash')} · ${relTime(n.deletedAt ?? n.ts, t)}`
                                        : relTime(n.ts, t)}
                                    </span>
                                  </div>
                                </>
                              )}
                            </div>
                            <div className="flex shrink-0 items-center gap-0.5">
                              {showTrash ? (
                                <>
                                  <button
                                    onClick={() => {
                                      restoreNote(n.id)
                                      sound.play('click')
                                    }}
                                    className="rounded-lg p-2 text-[var(--text-muted)] opacity-60 transition hover:accent-text hover:opacity-100"
                                    aria-label={t('notes.restore')}
                                    title={t('notes.restore')}
                                    data-cursor="hover"
                                  >
                                    <RotateCcw size={13} />
                                  </button>
                                  <button
                                    onClick={() => {
                                      deleteNoteForever(n.id)
                                      sound.play('close')
                                    }}
                                    className="rounded-lg p-2 text-[var(--text-muted)] opacity-60 transition hover:text-[var(--signal-red)] hover:opacity-100"
                                    aria-label={t('notes.deleteForever')}
                                    title={t('notes.deleteForever')}
                                    data-cursor="hover"
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    onClick={() => togglePin(n.id)}
                                    className={`rounded-lg p-2 transition hover:text-[var(--accent)] ${
                                      n.pinned ? 'accent-text' : 'text-[var(--text-muted)] opacity-60'
                                    }`}
                                    aria-label={n.pinned ? t('notes.unpin') : t('notes.pin')}
                                    title={n.pinned ? t('notes.unpin') : t('notes.pin')}
                                    data-cursor="hover"
                                  >
                                    <Pin size={13} />
                                  </button>
                                  <button
                                    onClick={() => startEdit(n)}
                                    className="rounded-lg p-2 text-[var(--text-muted)] opacity-60 transition hover:text-[var(--text-primary)] hover:opacity-100"
                                    aria-label={t('notes.edit')}
                                    title={t('notes.edit')}
                                    data-cursor="hover"
                                  >
                                    <Pencil size={13} />
                                  </button>
                                  <button
                                    onClick={() => deleteToTrash(n.id)}
                                    className="rounded-lg p-2 opacity-60 transition hover:opacity-100"
                                    aria-label={t('notes.delete')}
                                    title={t('notes.delete')}
                                    data-cursor="hover"
                                  >
                                    <Trash2
                                      size={13}
                                      className="text-[var(--text-muted)] hover:text-[var(--signal-red)]"
                                    />
                                  </button>
                                </>
                              )}
                            </div>
                          </motion.div>
                        )
                      })
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </GlassPanel>
        </ScrollReveal>
      </div>
    </section>
  )
}

function cnBtn(listening: boolean) {
  return `min-h-[44px] rounded-full border px-4 py-3 text-xs transition ${
    listening
      ? 'border-[var(--accent-line)] accent-text bg-[var(--accent-soft)]'
      : 'border-white/10 text-[var(--text-secondary)] hover:border-[var(--accent-line)] hover:accent-text'
  }`
}
