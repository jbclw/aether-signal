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
  Download,
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Keyboard,
  Maximize2,
  ListTodo,
  AudioLines,
  Orbit as OrbitIcon,
  Sparkles,
  LayoutGrid,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ACCENTS, useAmbient, type AccentName } from '../store/ambient'
import { useSound } from '../store/sound'
import { useT, useI18n } from '../store/i18n'
import { useMusic } from '../store/music'
import { useFocus } from '../store/focus'
import { useLayout } from '../store/layout'
import { useSynth } from '../store/synth'
import { useViewTransition } from '../hooks/useViewTransition'
import { useDialogA11y } from '../hooks/useDialogA11y'
import { SECTION_DEFS, type SectionId } from '../lib/sections'
import { downloadBackup } from '../lib/backup'
import { matchesCommandPinyin } from '../lib/pinyin'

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
  onOpenHelp?: () => void
}

const RECENT_KEY = 'aether.cmd.recent'
const SEARCH_HISTORY_KEY = 'aether.cmd.searchHistory'

function readSearchHistory(): string[] {
  try {
    const raw = localStorage.getItem(SEARCH_HISTORY_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string' && x.trim().length > 0).slice(0, 8)
      : []
  } catch {
    return []
  }
}

const NAV_ICONS: Record<SectionId, typeof Clock> = {
  chronos: Clock,
  pulse: Activity,
  notes: StickyNote,
  focus: Timer,
  ambient: SlidersHorizontal,
  tasks: ListTodo,
  synth: AudioLines,
  orbit: OrbitIcon,
  prism: Sparkles,
}

function readRecent(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string').slice(0, 4) : []
  } catch {
    return []
  }
}

export default function CommandPalette({
  open,
  onClose,
  onOpenAbout,
  onOpenMusic,
  onOpenHelp,
}: CommandPaletteProps) {
  const ambient = useAmbient()
  const layout = useLayout()
  const { togglePlay: toggleMusicPlay, next: musicNext, prev: musicPrev } = useMusic()
  const { toggle: toggleFocus, startWithMinutes } = useFocus()
  const synth = useSynth()
  const sound = useSound()
  const t = useT()
  const { lang, toggleLang } = useI18n()
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const [recent, setRecent] = useState<string[]>(readRecent)
  const [searchHistory, setSearchHistory] = useState<string[]>(readSearchHistory)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const transition = useViewTransition()
  const dialogRef = useDialogA11y<HTMLDivElement>(open, onClose)

  const scrollTo = (id: string) => transition(id, { variant: 'palette' })

  const commands = useMemo<Command[]>(() => {
    const nav: Command[] = [
      { id: 'n-hero-anchor', label: `${t('cmd.nav')} · ${t('nav.top')}`, hint: 'NAV', icon: CommandIcon, keywords: 'top hero home 顶部', run: () => scrollTo('hero-anchor') },
      ...layout.visibleOrder.map((id, i) => {
        const def = SECTION_DEFS.find((s) => s.id === id)
        return {
          id: `n-${id}`,
          label: `${t('cmd.nav')} · ${t(def?.labelKey ?? id)}`,
          hint: String(i + 1).padStart(2, '0'),
          icon: NAV_ICONS[id],
          keywords: `${id} ${t(def?.labelKey ?? id)}`, // 中英文关键词均保留
          run: () => scrollTo(id),
        }
      }),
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
        label:
          ambient.backgroundMode === 'particles'
            ? t('cmd.bgToFluid')
            : ambient.backgroundMode === 'fluid'
              ? t('cmd.bgToAurora')
              : t('cmd.bgToParticles'),
        hint: 'BG',
        icon: SlidersHorizontal,
        keywords: 'background render webgl fluid particles aurora 背景 渲染 极光',
        run: ambient.toggleBackgroundMode,
      },
      {
        id: 't-hud',
        label: ambient.hud ? t('cmd.hudOff') : t('cmd.hudOn'),
        hint: 'HUD',
        icon: SlidersHorizontal,
        keywords: 'hud fps performance 性能 帧率',
        run: ambient.toggleHud,
      },
      {
        id: 't-reactive',
        label: ambient.audioReactive ? t('cmd.reactiveOff') : t('cmd.reactiveOn'),
        hint: 'AUDIO',
        icon: SlidersHorizontal,
        keywords: 'audio reactive music 律动 音乐',
        run: ambient.toggleAudioReactive,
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
    const actions: Command[] = [
      {
        id: 'act-focus-25',
        label: t('cmd.focus25'),
        hint: 'FOCUS',
        icon: Timer,
        keywords: 'focus pomodoro start 25 专注 番茄钟',
        run: () => {
          startWithMinutes(25)
          scrollTo('focus')
        },
      },
      {
        id: 'act-focus-toggle',
        label: t('cmd.focusToggle'),
        hint: 'FOCUS',
        icon: Timer,
        keywords: 'focus pause resume toggle 专注 暂停 继续',
        run: toggleFocus,
      },
      {
        id: 'act-focus-fullscreen',
        label: t('focus.fullscreen'),
        hint: 'FOCUS',
        icon: Maximize2,
        keywords: 'focus fullscreen 专注 全屏',
        run: () => {
          document.getElementById('focus')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
          window.setTimeout(() => window.dispatchEvent(new Event('aether:focus-fullscreen')), 200)
        },
      },
      {
        id: 'act-note',
        label: t('cmd.newNote'),
        hint: 'NOTE',
        icon: StickyNote,
        keywords: 'note new capture 速记 新建',
        run: () => {
          scrollTo('notes')
          window.setTimeout(() => window.dispatchEvent(new Event('aether:focus-note')), 300)
        },
      },
      { id: 'act-music-toggle', label: t('cmd.musicToggle'), hint: 'PLAY', icon: Play, keywords: 'music play pause 音乐 播放 暂停', run: toggleMusicPlay },
      { id: 'act-music-next', label: t('cmd.musicNext'), hint: 'PLAY', icon: SkipForward, keywords: 'music next 下一首', run: musicNext },
      { id: 'act-music-prev', label: t('cmd.musicPrev'), hint: 'PLAY', icon: SkipBack, keywords: 'music prev 上一首', run: musicPrev },
      { id: 'act-export', label: t('cmd.exportData'), hint: 'DATA', icon: Download, keywords: 'export backup data json 导出 备份 数据', run: () => { downloadBackup() } },
      {
        id: 'act-reset-layout',
        label: t('cmd.resetLayout'),
        hint: 'LAYOUT',
        icon: LayoutGrid,
        keywords: 'layout reset show all modules 布局 恢复 显示 模块',
        run: () => {
          layout.resetLayout()
          scrollTo('hero-anchor')
        },
      },
      {
        id: 'act-synth-toggle',
        label: synth.playing ? t('cmd.synthOff') : t('cmd.synthOn'),
        hint: 'SYNTH',
        icon: AudioLines,
        keywords: 'synth sound pad metronome binaural 合成 声场 音频',
        run: () => {
          if (!sound.enabled) {
            sound.setEnabled(true)
            window.setTimeout(() => synth.start(), 100)
          } else if (synth.playing) {
            synth.stop()
          } else {
            synth.start()
          }
        },
      },
      {
        id: 'act-task-new',
        label: t('cmd.newTask'),
        hint: 'TASK',
        icon: ListTodo,
        keywords: 'task new add 任务 新建 添加',
        run: () => {
          scrollTo('tasks')
          window.setTimeout(() => window.dispatchEvent(new Event('aether:focus-task')), 300)
        },
      },
    ]
    const about: Command[] = onOpenAbout
      ? [{ id: 'about', label: t('cmd.about'), hint: 'INFO', icon: User, keywords: 'about me author contact 关于', run: onOpenAbout }]
      : []
    const music: Command[] = onOpenMusic
      ? [{ id: 'music', label: t('cmd.music'), hint: 'PLAY', icon: Music2, keywords: 'music player deck 歌曲 音乐 播放器', run: onOpenMusic }]
      : []
    const help: Command[] = onOpenHelp
      ? [{ id: 'help', label: t('cmd.help'), hint: 'KEYS', icon: Keyboard, keywords: 'help shortcuts keys 帮助 快捷键', run: onOpenHelp }]
      : []
    return [...nav, ...actions, ...accents, ...toggles, ...about, ...music, ...help]
  }, [ambient, layout, onOpenAbout, onOpenMusic, onOpenHelp, t, lang, toggleLang, startWithMinutes, toggleFocus, toggleMusicPlay, musicNext, musicPrev, transition, synth, sound])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const ordered = q || recent.length === 0
      ? commands
      : [...commands].sort((a, b) => {
          const ai = recent.indexOf(a.id)
          const bi = recent.indexOf(b.id)
          return (ai < 0 ? 999 : ai) - (bi < 0 ? 999 : bi)
        })
    if (!q) return ordered
    return ordered.filter(
      (c) =>
        (c.label + ' ' + c.keywords).toLowerCase().includes(q) ||
        matchesCommandPinyin(c.id, q),
    )
  }, [query, commands, recent])

  const mountedRef = useRef(false)

  useEffect(() => {
    if (open) {
      setQuery('')
      setActive(0)
      setRecent(readRecent())
      setSearchHistory(readSearchHistory())
      setTimeout(() => inputRef.current?.focus(), 60)
      sound.play('open')
    } else if (mountedRef.current) {
      sound.play('close')
    }
    mountedRef.current = true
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
      const next = [cmd.id, ...recent.filter((id) => id !== cmd.id)].slice(0, 4)
      try {
        localStorage.setItem(RECENT_KEY, JSON.stringify(next))
      } catch {
        /* ignore */
      }
      setRecent(next)
      const q = query.trim()
      if (q) {
        setSearchHistory((prev) => {
          const nextHistory = [q, ...prev.filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(0, 8)
          try {
            localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(nextHistory))
          } catch {
            /* ignore */
          }
          return nextHistory
        })
      }
      cmd.run()
      onClose()
    },
    [filtered, active, onClose, sound, recent, query],
  )

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      // Esc 由 useDialogA11y 统一处理
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setActive((a) => (filtered.length ? (a + 1) % filtered.length : 0))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setActive((a) => (filtered.length ? (a - 1 + filtered.length) % filtered.length : 0))
      } else if (e.key === 'Enter') {
        e.preventDefault()
        run()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, filtered.length, run])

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
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={`${t('nav.cmd')} · AETHER`}
            tabIndex={-1}
            initial={{ opacity: 0, y: -16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="glass-strong relative w-full max-w-xl overflow-hidden rounded-2xl"
          >
            <div className="flex items-center gap-3 border-b border-white/8 px-5 py-4">
              <Search size={16} className="text-[var(--text-muted)]" />
              <input
                ref={inputRef}
                data-autofocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('cmd.placeholder')}
                className="flex-1 bg-transparent text-sm outline-none placeholder:text-[var(--text-muted)]"
              />
              <kbd className="mono-label rounded border border-white/10 px-1.5 py-0.5">ESC</kbd>
            </div>
            {!query.trim() && searchHistory.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 border-b border-white/8 px-5 py-2.5">
                <span className="mono-label text-[10px]">{t('cmd.searchHistory')}</span>
                {searchHistory.map((item) => (
                  <button
                    key={item}
                    onClick={() => {
                      setQuery(item)
                      inputRef.current?.focus()
                    }}
                    className="flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.02] px-2 py-1 font-mono text-[10px] text-[var(--text-secondary)] transition hover:border-[var(--accent-line)] hover:accent-text"
                    data-cursor="hover"
                  >
                    <Search size={9} /> {item}
                  </button>
                ))}
              </div>
            )}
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
                      i === active ? 'bg-[var(--accent-soft)]' : 'hover:bg-white/[0.04]'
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
                    <span className="flex-1 text-sm text-[var(--text-primary)]">{c.label}</span>
                    <span className="mono-label">{c.hint}</span>
                    {i === active && <CornerDownLeft size={13} className="accent-text" />}
                  </button>
                ))
              )}
            </div>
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
