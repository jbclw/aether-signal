import { Fragment, memo, useCallback, useEffect, useState, type ComponentType } from 'react'
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'framer-motion'
import { AmbientProvider, useAmbient } from './store/ambient'
import { SoundProvider } from './store/sound'
import { MusicProvider, useMusic } from './store/music'
import { I18nProvider, useI18n, useT } from './store/i18n'
import { LayoutProvider, useLayout } from './store/layout'
import { FocusProvider, useFocus, useFocusTime } from './store/focus'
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
import ErrorBoundary from './components/ErrorBoundary'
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

// 各模块用 memo 包一层：父级 Shell 的状态变化（命令面板、环境开关）不再触发全部模块重渲染；
// 模块自身订阅的 Context 更新仍会正常触发对应模块渲染。
const SECTION_COMPONENTS: Record<SectionId, ComponentType> = {
  chronos: memo(Chronos),
  pulse: memo(Pulse),
  notes: memo(Notes),
  focus: memo(Focus),
  ambient: memo(Ambient),
  tasks: memo(Tasks),
  synth: memo(Synth),
  orbit: memo(Orbit),
  prism: memo(Prism),
}

const MemoHero = memo(Hero)
const MemoNav = memo(Nav)
const MemoFooter = memo(Footer)
const MemoMobileBar = memo(MobileBar)
const MemoCommandPalette = memo(CommandPalette)
const MemoAboutDialog = memo(AboutDialog)
const MemoShortcutHelp = memo(ShortcutHelp)
const MemoPerformanceHud = memo(PerformanceHud)
const MemoParticleField = memo(ParticleField)
const MemoFluidField = memo(FluidField)
const MemoAuroraField = memo(AuroraField)

/** 通过自定义事件解耦 Shell 与音乐 Context，避免 Shell 订阅高频播放进度 */
function openMusicDeck() {
  window.dispatchEvent(new Event('aether:open-deck'))
}

function isEditableTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null
  return !!el?.closest('input, textarea, select, [contenteditable="true"], [contenteditable=""]')
}

function scrollToId(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function Shell() {
  // Shell 只订阅低频变化的环境开关 / 布局 / 语言；高频 focus / music 状态交给独立子组件，
  // 避免计时器每次跳动或音乐 timeupdate 导致整棵页面树重渲染。
  const { showGrid, scanline } = useAmbient()
  const layout = useLayout()
  const { toggleLang } = useI18n()
  const t = useT()
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [aboutOpen, setAboutOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const openPalette = useCallback(() => setPaletteOpen(true), [])
  const closePalette = useCallback(() => setPaletteOpen(false), [])
  const togglePalette = useCallback(() => setPaletteOpen((v) => !v), [])
  const openAbout = useCallback(() => setAboutOpen(true), [])
  const closeAbout = useCallback(() => setAboutOpen(false), [])
  const toggleAbout = useCallback(() => setAboutOpen((v) => !v), [])
  const openHelp = useCallback(() => setHelpOpen(true), [])
  const closeHelp = useCallback(() => setHelpOpen(false), [])
  const toggleHelp = useCallback(() => setHelpOpen((v) => !v), [])
  const openMusic = useCallback(() => openMusicDeck(), [])

  // 全局快捷键：⌘K 命令面板，⌘I 关于，⌘L 切换语言，? 快捷键帮助
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.isComposing) return
      if (isEditableTarget(e.target)) return
      const mod = e.metaKey || e.ctrlKey
      if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        togglePalette()
      } else if (mod && e.key.toLowerCase() === 'i') {
        e.preventDefault()
        toggleAbout()
      } else if (mod && e.key.toLowerCase() === 'l') {
        e.preventDefault()
        toggleLang()
      } else if (!mod && !e.altKey && e.key === '?') {
        e.preventDefault()
        toggleHelp()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [toggleLang, togglePalette, toggleAbout, toggleHelp])

  return (
    <div className="relative min-h-screen overflow-x-clip">
      <BackgroundLayer />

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
        <MemoNav onOpenPalette={openPalette} onOpenAbout={openAbout} />
        <main id="main-content" tabIndex={-1} className="outline-none">
          <MemoHero onOpenPalette={openPalette} />
          {layout.visibleOrder.map((id) => {
            const Section = SECTION_COMPONENTS[id]
            return (
              <Fragment key={id}>
                <ErrorBoundary section={id}>
                  <Section />
                </ErrorBoundary>
              </Fragment>
            )
          })}
        </main>
        <MemoFooter />
      </div>

      <MemoMobileBar onOpenPalette={openPalette} />
      <MemoPerformanceHud />
      <FocusDock />
      <MemoCommandPalette
        open={paletteOpen}
        onClose={closePalette}
        onOpenAbout={openAbout}
        onOpenMusic={openMusic}
        onOpenHelp={openHelp}
      />
      <MemoAboutDialog open={aboutOpen} onClose={closeAbout} />
      <MemoShortcutHelp open={helpOpen} onClose={closeHelp} />
      <PWAPrompt />
      <MusicDeck />
      <CoverAccentSync />
      <DeepLinkHandler />
    </div>
  )
}

/** 背景层：仅订阅环境与音乐播放状态，独立于 Shell 的 UI 状态 */
function BackgroundLayer() {
  const { density, quality, audioReactive, backgroundMode } = useAmbient()
  const music = useMusic()
  const reduceMotion = useReducedMotion()
  return (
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
            <MemoFluidField
              density={density}
              quality={quality}
              analyser={music.analyser}
              playing={music.playing}
              audioReactive={audioReactive}
            />
          ) : backgroundMode === 'aurora' ? (
            <MemoAuroraField
              density={density}
              quality={quality}
              analyser={music.analyser}
              playing={music.playing}
              audioReactive={audioReactive}
            />
          ) : (
            <MemoParticleField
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
  )
}

/** 封面取色同步：隔离高频音乐状态，避免影响 Shell */
function CoverAccentSync() {
  const { useCoverColor, setCoverAccent } = useAmbient()
  const music = useMusic()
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
  return null
}

/** 桌面端悬浮迷你专注计时器：单独订阅 focus，避免 Shell 每秒重渲染 */
function FocusDock() {
  const focus = useFocus()
  const { remaining } = useFocusTime()
  const t = useT()
  if (!focus.running || focus.fullscreen) return null
  return (
    <button
      onClick={() => scrollToId('focus')}
      className="glass fixed bottom-6 right-6 z-[130] hidden items-center gap-2 rounded-full border border-white/10 px-4 py-2 font-mono text-xs text-[var(--text-primary)] transition hover:border-[var(--accent-line)] md:flex"
      data-cursor="hover"
      aria-label={t('focus.title')}
      title={t('focus.title')}
    >
      <span className="chip-dot animate-pulseSoft" />
      {formatDuration(remaining)}
      <span className="mono-label">
        {focus.mode === 'focus' ? t('focus.modeFocus') : t('focus.modeBreak')}
      </span>
    </button>
  )
}

/** PWA 快捷方式与系统分享目标（manifest shortcuts / share_target） */
function DeepLinkHandler() {
  const focus = useFocus()
  const { addNote } = useNotes()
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
      openMusicDeck()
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
  return null
}
