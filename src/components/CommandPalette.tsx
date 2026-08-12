import { AnimatePresence, motion } from 'framer-motion'
import {
  Clock,
  Activity,
  StickyNote,
  Timer,
  SlidersHorizontal,
  CornerDownLeft,
  Search,
  Command as CommandIcon,
  User,
  Music2,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ACCENTS, useAmbient, type AccentName } from '../store/ambient'
import { useSound } from '../store/sound'
import { useT, useI18n } from '../store/i18n'
import { useViewTransition } from '../hooks/useViewTransition'

export interface Command {
  id: string
  label: string
  hint: string
  icon: typeof Clock
  keywords: string
  run: () => void
}

interface CommandPaletteProps {
  open: boolean
  onClose: () => void
  onOpenAbout?: () => void
  onOpenMusic?: () => void
}

export default function CommandPalette({ open, onClose, onOpenAbout, onOpenMusic }: CommandPaletteProps) {
  const ambient = useAmbient()
  const t = useT()
  const { lang, toggleLang } = useI18n()
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const transition = useViewTransition()

  const scrollTo = (id: string) => transition(id, { variant: 'palette' })

  const commands = useMemo<Command[]>(() => {
    const nav: Command[] = [
      { id: 'n-hero', label: `${t('cmd.nav')} · ${t('nav.top')}`, hint: 'NAV', icon: CommandIcon, keywords: 'top hero home 顶部', run: () => scrollTo('hero-anchor') },
      { id: 'n-chronos', label: `${t('cmd.nav')} · ${t('nav.chronos')}`, hint: '01', icon: Clock, keywords: 'time clock chronos 时间', run: () => scrollTo('chronos') },
      { id: 'n-pulse', label: `${t('cmd.nav')} · ${t('nav.pulse')}`, hint: '02', icon: Activity, keywords: 'system pulse device 系统', run: () => scrollTo('pulse') },
      { id: 'n-notes', label: `${t('cmd.nav')} · ${t('nav.notes')}`, hint: '03', icon: StickyNote, keywords: 'note notes quick 速记', run: () => scrollTo('notes') },
      { id: 'n-focus', label: `${t('cmd.nav')} · ${t('nav.focus')}`, hint: '04', icon: Timer, keywords: 'focus pomodoro timer 专注', run: () => scrollTo('focus') },
      { id: 'n-ambient', label: `${t('cmd.nav')} · ${t('nav.ambient')}`, hint: '05', icon: SlidersHorizontal, keywords: 'ambient env control 环境', run: () => scrollTo('ambient') },
    ]
    const accents: Command[] = ACCENTS.map((a) => ({
      id: `a-${a.name}`,
      label: `${t('cmd.accent')} · ${a.label}`,
      hint: 'COLOR',
      icon: SlidersHorizontal,
      keywords: `accent color ${a.label} ${a.name} 主题色`,
      run: () => {
        ambient.setAccent(a.name as AccentName)
        scrollTo('ambient')
      },
    }))
    const toggles: Command[] = [
      { id: 't-grid', label: ambient.showGrid ? t('cmd.gridOn') : t('cmd.gridOff'), hint: 'TOGGLE', icon: SlidersHorizontal, keywords: 'grid toggle 网格', run: ambient.toggleGrid },
      { id: 't-scan', label: ambient.scanline ? t('cmd.scanOn') : t('cmd.scanOff'), hint: 'TOGGLE', icon: SlidersHorizontal, keywords: 'scanline toggle crt 扫描线', run: ambient.toggleScanline },
      {
        id: 't-bg',
        label: ambient.backgroundMode === 'fluid' ? t('cmd.bgToParticles') : t('cmd.bgToFluid'),
        hint: 'BG',
        icon: SlidersHorizontal,
        keywords: 'background render webgl fluid particles 背景 渲染',
        run: ambient.toggleBackgroundMode,
      },
      {
        id: 't-lang',
        label: lang === 'zh' ? t('cmd.langToEn') : t('cmd.langToZh'),
        hint: 'LANG',
        icon: SlidersHorizontal,
        keywords: 'language lang i18n zh en 语言',
        run: toggleLang,
      },
    ]
    const about: Command[] = onOpenAbout
      ? [{ id: 'about', label: t('cmd.about'), hint: 'INFO', icon: User, keywords: 'about me author contact 关于', run: onOpenAbout }]
      : []
    const music: Command[] = onOpenMusic
      ? [{ id: 'music', label: t('cmd.music'), hint: 'PLAY', icon: Music2, keywords: 'music player deck 歌曲 音乐 播放器', run: onOpenMusic }]
      : []
    return [...nav, ...accents, ...toggles, ...about, ...music]
  }, [ambient, onOpenAbout, onOpenMusic, t, lang, toggleLang]) // transition 经 useCallback 稳定；scrollTo 在闭包内捕获最新引用

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return commands
    return commands.filter((c) =>
      (c.label + ' ' + c.keywords).toLowerCase().includes(q),
    )
  }, [query, commands])

  const sound = useSound()
  const mountedRef = useRef(false)

  useEffect(() => {
    if (open) {
      setQuery('')
      setActive(0)
      setTimeout(() => inputRef.current?.focus(), 60)
      sound.play('open')
    } else if (mountedRef.current) {
      // 跳过初次挂载，避免页面加载就播关闭音
      sound.play('close')
    }
    mountedRef.current = true
    // 仅在 open 变化时触发音效
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  useEffect(() => {
    setActive(0)
  }, [query])

  const run = useCallback(
    (c?: Command) => {
      const cmd = c ?? filtered[active]
      if (!cmd) return
      sound.play('click')
      cmd.run()
      onClose()
    },
    [filtered, active, onClose, sound],
  )

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      else if (e.key === 'ArrowDown') {
        e.preventDefault()
        setActive((a) => (a + 1) % filtered.length)
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setActive((a) => (a - 1 + filtered.length) % filtered.length)
      } else if (e.key === 'Enter') {
        e.preventDefault()
        run()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, filtered.length, run, onClose])

  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-idx="${active}"]`)
    el?.scrollIntoView({ block: 'nearest' })
  }, [active])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-[200] flex items-start justify-center px-4 pt-[14vh]"
        >
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, y: -16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="glass-strong relative w-full max-w-xl overflow-hidden rounded-2xl"
          >
            {/* 输入 */}
            <div className="flex items-center gap-3 border-b border-white/8 px-5 py-4">
              <Search size={16} className="text-[var(--text-muted)]" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('cmd.placeholder')}
                className="flex-1 bg-transparent text-sm outline-none placeholder:text-[var(--text-muted)]"
              />
              <kbd className="mono-label rounded border border-white/10 px-1.5 py-0.5">ESC</kbd>
            </div>

            {/* 列表 */}
            <div ref={listRef} className="max-h-[52vh] overflow-y-auto p-2 no-scrollbar">
              {filtered.length === 0 ? (
                <div className="py-10 text-center text-sm text-[var(--text-muted)]">
                  {t('cmd.noMatch')}
                </div>
              ) : (
                filtered.map((c, i) => (
                  <button
                    key={c.id}
                    data-idx={i}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => run(c)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition ${
                      i === active
                        ? 'bg-[var(--accent-soft)]'
                        : 'hover:bg-white/[0.04]'
                    }`}
                  >
                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-lg border ${
                        i === active
                          ? 'border-[var(--accent-line)] accent-text'
                          : 'border-white/8 text-[var(--text-secondary)]'
                      }`}
                    >
                      <c.icon size={15} />
                    </span>
                    <span className="flex-1 text-sm text-[var(--text-primary)]">
                      {c.label}
                    </span>
                    <span className="mono-label">{c.hint}</span>
                    {i === active && (
                      <CornerDownLeft size={13} className="accent-text" />
                    )}
                  </button>
                ))
              )}
            </div>

            {/* 底部 */}
            <div className="flex items-center justify-between border-t border-white/8 px-5 py-3">
              <div className="flex items-center gap-2 mono-label">
                <CommandIcon size={12} /> AETHER · CMD
              </div>
              <div className="flex items-center gap-3 mono-label">
                <span>↑↓ {t('cmd.navigate')}</span>
                <span>↵ {t('cmd.exec')}</span>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
