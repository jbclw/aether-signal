import { Fragment, useEffect, useState } from 'react'
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'framer-motion'
import { AmbientProvider, useAmbient } from './store/ambient'
import { SoundProvider } from './store/sound'
import { MusicProvider, useMusic } from './store/music'
import { I18nProvider, useI18n, useT } from './store/i18n'
import { LayoutProvider, useLayout } from './store/layout'
import { FocusProvider, useFocus } from './store/focus'
import { NotesProvider, useNotes } from './store/notes'
import { TasksProvider } from './store/tasks'
import { SynthProvider } from './store/synth'
import { OrbitProvider } from './store/orbit'
import ParticleField from './components/ParticleField'
import FluidField from './components/FluidField'
import AuroraField from './components/AuroraField'
import CursorGlow from './components/CursorGlow'
import Nav from './components/Nav'
import Footer from './components/Footer'
import CommandPalette from './components/CommandPalette'
import AboutDialog from './components/AboutDialog'
import PWAPrompt from './components/PWAPrompt'
import MusicDeck from './components/MusicDeck'
import MobileBar from './components/MobileBar'
import PerformanceHud from './components/PerformanceHud'
import ShortcutHelp from './components/ShortcutHelp'
import Hero from './sections/Hero'
import Chronos from './sections/Chronos'
import Pulse from './sections/Pulse'
import Notes from './sections/Notes'
import Focus from './sections/Focus'
import Ambient from './sections/Ambient'
import Tasks from './sections/Tasks'
import Synth from './sections/Synth'
import Orbit from './sections/Orbit'
import Prism from './sections/Prism'
import { DEFAULT_SECTION_ORDER, type SectionId } from './lib/sections'
import { formatDuration } from './lib/utils'
import { extractCoverAccent } from './lib/coverColor'

export default function App() {
  return (
    <I18nProvider>
      <LayoutProvider>
        <AmbientProvider>
          <SoundProvider>
            <SynthProvider>
              <MusicProvider>
                <TasksProvider>
                  <FocusProvider>
                    <OrbitProvider>
                      <NotesProvider>
                        <MotionConfig reducedMotion="user">
                          <Shell />
                        </MotionConfig>
                      </NotesProvider>
                    </OrbitProvider>
                  </FocusProvider>
                </TasksProvider>
              </MusicProvider>
            </SynthProvider>
          </SoundProvider>
        </AmbientProvider>
      </LayoutProvider>
    </I18nProvider>
  )
}

const SECTION_COMPONENTS: Record<SectionId, () => JSX.Element> = {
  chronos: Chronos,
  pulse: Pulse,
  notes: Notes,
  focus: Focus,
  ambient: Ambient,
  tasks: Tasks,
  synth: Synth,
  orbit: Orbit,
  prism: Prism,
}

function isEditableTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null
  return !!el?.closest('input, textarea, select, [contenteditable="true"], [contenteditable=""]')
}

function scrollToId(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function Shell() {
  const {
    density,
    showGrid,
    scanline,
    backgroundMode,
    quality,
    audioReactive,
    useCoverColor,
    setCoverAccent,
  } = useAmbient()
  const layout = useLayout()
  const { toggleLang } = useI18n()
  const t = useT()
  const music = useMusic()
  const focus = useFocus()
  const { addNote } = useNotes()
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [aboutOpen, setAboutOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const reduceMotion = useReducedMotion()

  // 封面取色：当前曲目封面变化时提取强调色；无封面/灰阶封面回退预设色
  const currentTrack = music.currentTrack
  const coverUrl = currentTrack?.coverUrl
  const hasCurrentTrack = !!currentTrack
  const coverMetaLoaded = currentTrack?.metaLoaded ?? false
  useEffect(() => {
    if (!useCoverColor) return
    if (!coverUrl) {
      // 切歌时元数据可能尚未加载，等 metaLoaded 后再决定是否清除旧色，避免闪烁
      if (!hasCurrentTrack || coverMetaLoaded) setCoverAccent(null)
      return
    }
    let cancelled = false
    extractCoverAccent(coverUrl)
      .then((hex) => {
        if (!cancelled) setCoverAccent(hex)
      })
      .catch(() => {
        if (!cancelled) setCoverAccent(null)
      })
    return () => {
      cancelled = true
    }
  }, [useCoverColor, coverUrl, hasCurrentTrack, coverMetaLoaded, setCoverAccent])

  // 全局快捷键：⌘K 命令面板，⌘I 关于，⌘L 切换语言，? 快捷键帮助
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.isComposing) return
      if (isEditableTarget(e.target)) return
      const mod = e.metaKey || e.ctrlKey
      if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((v) => !v)
      } else if (mod && e.key.toLowerCase() === 'i') {
        e.preventDefault()
        setAboutOpen((v) => !v)
      } else if (mod && e.key.toLowerCase() === 'l') {
        e.preventDefault()
        toggleLang()
      } else if (!mod && !e.altKey && e.key === '?') {
        e.preventDefault()
        setHelpOpen((v) => !v)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [toggleLang])

  // PWA 快捷方式与系统分享目标（manifest shortcuts / share_target）
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const action = params.get('action')
    const sharedText = params.get('text') ?? ''
    const sharedTitle = params.get('title') ?? ''
    const sharedUrl = params.get('url') ?? ''
    const noteParam = params.get('note') ?? ''
    const shareBody = [sharedTitle, sharedText, sharedUrl].filter(Boolean).join('\n').trim()
    const toNote = noteParam || shareBody
    let timeoutId = 0
    const goNote = () => {
      scrollToId('notes')
      timeoutId = window.setTimeout(() => window.dispatchEvent(new Event('aether:focus-note')), 350)
    }
    if (toNote) {
      addNote(toNote)
      goNote()
    } else if (action === 'note') {
      goNote()
    } else if (action === 'focus') {
      focus.startWithMinutes(25)
      scrollToId('focus')
    } else if (action === 'music') {
      music.setDeckOpen(true)
    } else if (action === 'new-task') {
      scrollToId('tasks')
      timeoutId = window.setTimeout(() => window.dispatchEvent(new Event('aether:focus-task')), 350)
    } else if (action && (DEFAULT_SECTION_ORDER as string[]).includes(action)) {
      scrollToId(action)
    }
    if (action || toNote) {
      try {
        window.history.replaceState(null, '', window.location.pathname + window.location.hash)
      } catch {
        /* ignore */
      }
    }
    return () => window.clearTimeout(timeoutId)
    // 仅在首次挂载处理一次
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="relative min-h-screen overflow-x-clip">
      {/* 背景层：粒子网络 / WebGL 流体光场 / 极光幕 可切换，支持音频律动与淡入淡出过渡 */}
      <div className="fixed inset-0 z-0">
        <AnimatePresence initial={false} mode="sync">
          <motion.div
            key={backgroundMode}
            className="absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.55, ease: 'easeInOut' }}
          >
            {backgroundMode === 'fluid' ? (
              <FluidField
                density={density}
                quality={quality}
                analyser={music.analyser}
                playing={music.playing}
                audioReactive={audioReactive}
              />
            ) : backgroundMode === 'aurora' ? (
              <AuroraField
                density={density}
                quality={quality}
                analyser={music.analyser}
                playing={music.playing}
                audioReactive={audioReactive}
              />
            ) : (
              <ParticleField
                density={density}
                interactive
                quality={quality}
                analyser={music.analyser}
                playing={music.playing}
                audioReactive={audioReactive}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {showGrid && (
        <div className="grid-bg pointer-events-none fixed inset-0 z-[1] opacity-60" />
      )}

      <div className="pointer-events-none fixed inset-x-0 top-0 z-[2] h-32 bg-gradient-to-b from-[var(--ink-950)] to-transparent" />

      {scanline && (
        <div className="pointer-events-none fixed inset-0 z-[3] overflow-hidden">
          <div
            className="absolute inset-x-0 h-24 animate-scanline"
            style={{
              background: 'linear-gradient(to bottom, transparent, var(--accent-dim), transparent)',
              opacity: 0.18,
              mixBlendMode: 'screen',
            }}
          />
        </div>
      )}

      <div
        className="pointer-events-none fixed inset-0 z-[4] opacity-[0.04]"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />

      <CursorGlow />

      {/* 前景（手机端底部为快捷栏预留空间） */}
      <div className="relative z-10 pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
        <a
          href="#main-content"
          className="skip-link"
          onClick={(e) => {
            e.preventDefault()
            const main = document.getElementById('main-content')
            main?.scrollIntoView({ block: 'start' })
            main?.focus({ preventScroll: true })
          }}
        >
          {t('nav.skip')}
        </a>
        <Nav
          onOpenPalette={() => setPaletteOpen(true)}
          onOpenAbout={() => setAboutOpen(true)}
        />
        <main id="main-content" tabIndex={-1} className="outline-none">
          <Hero onOpenPalette={() => setPaletteOpen(true)} />
          {layout.visibleOrder.map((id) => {
            const Section = SECTION_COMPONENTS[id]
            return (
              <Fragment key={id}>
                <Section />
              </Fragment>
            )
          })}
        </main>
        <Footer />
      </div>

      <MobileBar onOpenPalette={() => setPaletteOpen(true)} />
      <PerformanceHud />
      {/* 桌面端悬浮迷你专注计时器（运行时显示） */}
      {focus.running && !focus.fullscreen && (
        <button
          onClick={() => scrollToId('focus')}
          className="glass fixed bottom-6 right-6 z-[130] hidden items-center gap-2 rounded-full border border-white/10 px-4 py-2 font-mono text-xs text-[var(--text-primary)] transition hover:border-[var(--accent-line)] md:flex"
          data-cursor="hover"
          aria-label={t('focus.title')}
          title={t('focus.title')}
        >
          <span className="chip-dot animate-pulseSoft" />
          {formatDuration(focus.remaining)}
          <span className="mono-label">
            {focus.mode === 'focus' ? t('focus.modeFocus') : t('focus.modeBreak')}
          </span>
        </button>
      )}
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onOpenAbout={() => setAboutOpen(true)}
        onOpenMusic={() => music.setDeckOpen(true)}
        onOpenHelp={() => setHelpOpen(true)}
      />
      <AboutDialog open={aboutOpen} onClose={() => setAboutOpen(false)} />
      <ShortcutHelp open={helpOpen} onClose={() => setHelpOpen(false)} />
      <PWAPrompt />
      <MusicDeck />
    </div>
  )
}
