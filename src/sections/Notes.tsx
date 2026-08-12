import { AnimatePresence, motion } from 'framer-motion'
import { Plus, Trash2, Inbox } from 'lucide-react'
import { nanoid } from '../lib/nanoid'
import { useLocalStorage } from '../hooks/useLocalStorage'
import { useSound } from '../store/sound'
import { useT } from '../store/i18n'
import GlassPanel from '../components/GlassPanel'
import SectionHeader from '../components/SectionHeader'
import ScrollReveal from '../components/ScrollReveal'
import { useState } from 'react'

interface Note {
  id: string
  text: string
  ts: number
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
  const [notes, setNotes] = useLocalStorage<Note[]>('aether.notes', [])
  const [draft, setDraft] = useState('')
  const sound = useSound()
  const t = useT()

  const add = () => {
    const text = draft.trim()
    if (!text) return
    setNotes((prev) => [{ id: nanoid(), text, ts: Date.now() }, ...prev].slice(0, 50))
    setDraft('')
    sound.play('click')
  }
  const remove = (id: string) =>
    setNotes((prev) => prev.filter((n) => n.id !== id))
  const clearAll = () => {
    setNotes([])
    sound.play('click')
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
          <GlassPanel index="// NOTES_BUF" label={`${notes.length} / 50`}>
            <div className="grid grid-cols-1 gap-0 md:grid-cols-[1fr_1.2fr]">
              {/* 输入区 */}
              <div className="border-b border-white/5 p-6 md:border-b-0 md:border-r">
                <textarea
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') add()
                  }}
                  placeholder={t('notes.placeholder')}
                  rows={6}
                  className="w-full resize-none bg-transparent text-sm leading-relaxed text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]"
                />
                <div className="mt-4 flex items-center justify-between">
                  <span className="mono-label">{draft.length} CHARS</span>
                  <div className="flex gap-2">
                    {notes.length > 0 && (
                      <button
                        onClick={clearAll}
                        className="btn !px-5 !py-3 text-xs"
                        data-cursor="hover"
                      >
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
              <div className="max-h-[420px] overflow-y-auto p-3 no-scrollbar">
                <AnimatePresence initial={false}>
                  {notes.length === 0 ? (
                    <motion.div
                      key="empty"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="flex h-full min-h-[240px] flex-col items-center justify-center gap-3 text-center"
                    >
                      <Inbox size={28} className="text-[var(--text-muted)]" />
                      <p className="text-sm text-[var(--text-muted)]">
                        {t('notes.empty')}
                      </p>
                    </motion.div>
                  ) : (
                    notes.map((n) => (
                      <motion.div
                        key={n.id}
                        layout
                        initial={{ opacity: 0, x: -12 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 12, height: 0 }}
                        transition={{ duration: 0.3 }}
                        className="group mb-2 flex items-start gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-3 transition hover:border-white/10 hover:bg-white/[0.04]"
                      >
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" />
                        <div className="min-w-0 flex-1">
                          <p className="break-words text-sm leading-relaxed text-[var(--text-primary)]">
                            {n.text}
                          </p>
                          <span className="mono-label mt-1.5 block">
                            {relTime(n.ts, t)}
                          </span>
                        </div>
                        <button
                          onClick={() => remove(n.id)}
                          className="rounded-lg p-2 opacity-40 transition hover:opacity-100 group-hover:opacity-100 touch:opacity-100"
                          aria-label="删除"
                          data-cursor="hover"
                        >
                          <Trash2
                            size={14}
                            className="text-[var(--text-muted)] hover:text-[var(--signal-red)]"
                          />
                        </button>
                      </motion.div>
                    ))
                  )}
                </AnimatePresence>
              </div>
            </div>
          </GlassPanel>
        </ScrollReveal>
      </div>
    </section>
  )
}
