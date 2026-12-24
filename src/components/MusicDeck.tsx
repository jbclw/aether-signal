import { AnimatePresence, motion } from 'framer-motion'
import {
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  ListPlus,
  ListMusic,
  Timer,
  FlipVertical2,
  Radar,
  Sparkles,
  Grid3x3,
  SkipBack,
  SkipForward,
  Music2,
  AlertCircle,
  Disc3,
  X,
  RefreshCw,
  ChevronRight,
  AudioLines,
  Activity,
  Circle,
  Languages,
  FolderOpen,
  FilePlus,
  Trash2,
  SlidersHorizontal,
  Star,
  Search,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useMusic, type VizMode } from '../store/music'
import { useSound } from '../store/sound'
import { useT } from '../store/i18n'
import { useDialogA11y } from '../hooks/useDialogA11y'
import { cn, formatDuration } from '../lib/utils'
import { findLrcIndex, type LrcLine } from '../lib/lrc'
import MusicVisualizer from './MusicVisualizer'
import MusicTools from './MusicTools'

const VIZ_MODES: { mode: VizMode; key: string; icon: typeof AudioLines }[] = [
  { mode: 'bars', key: 'music.vizBars', icon: AudioLines },
  { mode: 'wave', key: 'music.vizWave', icon: Activity },
  { mode: 'circular', key: 'music.vizCircular', icon: Circle },
  { mode: 'mirror', key: 'music.vizMirror', icon: FlipVertical2 },
  { mode: 'rings', key: 'music.vizRings', icon: Radar },
  { mode: 'aurora', key: 'music.vizAurora', icon: Sparkles },
  { mode: 'dots', key: 'music.vizDots', icon: Grid3x3 },
]

export default function MusicDeck() {
  const music = useMusic()
  const sound = useSound()
  const t = useT()
  const dialogRef = useDialogA11y(music.deckOpen, () => music.setDeckOpen(false))
  const [refreshing, setRefreshing] = useState(false)
  const [queueOpen, setQueueOpen] = useState(false)
  const [toolsOpen, setToolsOpen] = useState(false)
  const swipeRef = useRef<{ y: number; active: boolean } | null>(null)
  // 拖动进度条时的本地值，避免受控组件与 audio timeupdate 冲突
  const [dragTime, setDragTime] = useState<number | null>(null)
  const [trackQuery, setTrackQuery] = useState('')
  const dragTimeRef = useRef<number | null>(null)
  const setDragValue = (v: number | null) => {
    dragTimeRef.current = v
    setDragTime(v)
  }
  const commitSeek = () => {
    const v = dragTimeRef.current
    if (v === null) return
    dragTimeRef.current = null
    setDragTime(null)
    music.seek(v)
  }
  useEffect(() => {
    dragTimeRef.current = null
    setDragTime(null)
  }, [music.currentTrackId])
  useEffect(() => {
    const onOpen = () => music.setDeckOpen(true)
    window.addEventListener('aether:open-deck', onOpen)
    return () => window.removeEventListener('aether:open-deck', onOpen)
  }, [music.setDeckOpen])

  const trackQueryNorm = trackQuery.trim().toLowerCase()
  const baseTracks = music.onlyFavorites
    ? music.tracks.filter((t) => music.favorites.includes(t.id))
    : music.tracks
  const visibleTracks = trackQueryNorm
    ? baseTracks.filter((track) =>
        [track.title, track.artist, track.album, track.file]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .includes(trackQueryNorm),
      )
    : baseTracks

  // === 可拖动 + 贴边按钮 ===
  // pos = null：未拖动过，用默认右中位置；否则用 left/top 绝对定位
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null)
  const posRef = useRef(pos)
  const [side, setSide] = useState<'left' | 'right'>('right')
  const [dragging, setDragging] = useState(false)
  const btnRef = useRef<HTMLButtonElement>(null)
  const dragRef = useRef<{
    startX: number; startY: number  // 指针起点
    btnX: number; btnY: number      // 按钮左上角起点
    btnW: number; btnH: number      // 按钮实测尺寸
    moved: boolean
  } | null>(null)
  // 标记本次交互是否产生过拖动，click 事件在 pointerup 之后触发，需单独保留
  const movedRef = useRef(false)

  // 从 localStorage 恢复位置
  useEffect(() => {
    try {
      const raw = localStorage.getItem('aether.music.btn.pos')
      if (raw) {
        const saved = JSON.parse(raw) as { x: number; y: number; side: 'left' | 'right' }
        if (typeof saved.x === 'number' && typeof saved.y === 'number') {
          setPos({ x: saved.x, y: saved.y })
          setSide(saved.side)
        }
      }
    } catch {
      /* ignore */
    }
  }, [])

  // 按钮实测尺寸（用于边界约束 + 贴边计算）
  const FALLBACK_W = 40
  const FALLBACK_H = 88

  const onPointerDown = (e: React.PointerEvent) => {
    if (music.deckOpen) return
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      btnX: rect.left,
      btnY: rect.top,
      btnW: rect.width || FALLBACK_W,
      btnH: rect.height || FALLBACK_H,
      moved: false,
    }
    setDragging(false)
    movedRef.current = false
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }

  const onPointerMove = (e: React.PointerEvent) => {
    const d = dragRef.current
    if (!d) return
    const dx = e.clientX - d.startX
    const dy = e.clientY - d.startY
    if (!d.moved && Math.abs(dx) < 5 && Math.abs(dy) < 5) return
    if (!d.moved) {
      d.moved = true
      movedRef.current = true
      setDragging(true)
    }
    const vw = window.innerWidth
    const vh = window.innerHeight
    const x = Math.max(0, Math.min(vw - d.btnW, d.btnX + dx))
    const y = Math.max(0, Math.min(vh - d.btnH, d.btnY + dy))
    setPos({ x, y })
  }

  const onPointerUp = (e: React.PointerEvent) => {
    const d = dragRef.current
    dragRef.current = null
    setDragging(false)
    if (!d || !d.moved) return // 未移动 → 视为点击，交给 onClick 处理
    // 贴边：取按钮中心点，吸附到最近的左/右边
    const vw = window.innerWidth
    const vh = window.innerHeight
    setPos((p) => {
      if (!p) return p
      const centerX = p.x + d.btnW / 2
      const snapLeft = centerX < vw / 2
      const newX = snapLeft ? 0 : Math.max(0, vw - d.btnW)
      const newY = Math.max(0, Math.min(vh - d.btnH, p.y))
      const newSide = snapLeft ? 'left' : 'right'
      setSide(newSide)
      try {
        localStorage.setItem(
          'aether.music.btn.pos',
          JSON.stringify({ x: newX, y: newY, side: newSide }),
        )
      } catch {
        /* ignore */
      }
      return { x: newX, y: newY }
    })
  }

  // 保持 posRef 最新，供窗口尺寸变化时读取（避免拖动过程中反复重绑监听）
  useEffect(() => {
    posRef.current = pos
  }, [pos])

  // 窗口尺寸 / 方向变化后，把已保存的位置重新钳制在视口内
  useEffect(() => {
    const clampPos = () => {
      const p = posRef.current
      if (!p) return
      const el = btnRef.current
      const w = el?.offsetWidth || FALLBACK_W
      const h = el?.offsetHeight || FALLBACK_H
      const vw = window.innerWidth
      const vh = window.innerHeight
      const x = Math.max(0, Math.min(vw - w, p.x))
      const y = Math.max(0, Math.min(vh - h, p.y))
      const nextSide = x + w / 2 < vw / 2 ? 'left' : 'right'
      if (x === p.x && y === p.y && nextSide === side) return
      setPos({ x, y })
      setSide(nextSide)
      try {
        localStorage.setItem(
          'aether.music.btn.pos',
          JSON.stringify({ x, y, side: nextSide }),
        )
      } catch {
        /* ignore */
      }
    }
    clampPos()
    window.addEventListener('resize', clampPos)
    window.addEventListener('orientationchange', clampPos)
    return () => {
      window.removeEventListener('resize', clampPos)
      window.removeEventListener('orientationchange', clampPos)
    }
  }, [side, pos === null])

  // 拖动时禁用 click（防止拖动结束误触打开浮层）
  const onClick = () => {
    if (movedRef.current) {
      movedRef.current = false
      return
    }
    music.toggleDeck()
  }

  // 手机端：在浮层头部向下滑动关闭（桌面上不启用）
  const onHeaderPointerDown = (e: React.PointerEvent) => {
    // 避免在按钮上触发下滑手势时抢占点击
    if ((e.target as HTMLElement).closest('button')) return
    if (window.matchMedia('(max-width: 767px)').matches && e.pointerType !== 'mouse') {
      swipeRef.current = { y: e.clientY, active: true }
      try {
        ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
      } catch {
        /* ignore */
      }
    }
  }
  const onHeaderPointerMove = (e: React.PointerEvent) => {
    const s = swipeRef.current
    if (!s?.active) return
    if (e.clientY - s.y > 80) {
      s.active = false
      music.setDeckOpen(false)
    }
  }
  const onHeaderPointerUp = () => {
    swipeRef.current = null
  }

  const muted = !sound.enabled
  const volPct = Math.round(music.volume * 100)
  const displayTime = dragTime ?? music.currentTime
  const progress = music.duration > 0 ? displayTime / music.duration : 0
  const currentTrack = music.tracks.find((tr) => tr.id === music.currentTrackId) ?? null

  const volStyle = { '--val': `${volPct}%` } as React.CSSProperties
  const progStyle = { '--val': `${Math.round(progress * 100)}%` } as React.CSSProperties

  // 本地文件选择 refs
  const folderInputRef = useRef<HTMLInputElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const hasLocal = music.tracks.some((t) => t.source === 'local')

  const handleFolderPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = Array.from(e.target.files ?? [])
    if (fileList.length > 0) {
      music.addLocalFiles(fileList)
      sound.play('toggle')
    }
    // 重置 input.value 允许重复选择同一文件夹
    e.target.value = ''
  }

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = Array.from(e.target.files ?? [])
    if (fileList.length > 0) {
      music.addLocalFiles(fileList)
      sound.play('toggle')
    }
    e.target.value = ''
  }

  const onRefresh = async () => {
    setRefreshing(true)
    try {
      await music.refreshTracks()
    } finally {
      setRefreshing(false)
    }
  }

  return (
    <>
      {/* 侧边触发按钮（可拖动 + 自动贴边） */}
      <button
        ref={btnRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onClick={onClick}
        style={
          pos
            ? {
                left: pos.x,
                top: pos.y,
                transition: dragging ? 'none' : 'left 0.32s cubic-bezier(0.16,1,0.3,1)',
                cursor: dragging ? 'grabbing' : 'grab',
              }
            : undefined
        }
        className={cn(
          'group fixed z-[160] flex items-center gap-2 border bg-[var(--ink-900)]/80 px-3 py-4 backdrop-blur-md touch-none select-none',
          // 未拖动过 → 默认右中位置；拖动后 → 由 inline style 定位
          !pos && 'right-0 top-1/2 -translate-y-1/2',
          // 贴边样式：右侧用左圆角+无边右框，左侧用右圆角+无边左框
          side === 'right'
            ? 'rounded-l-2xl border-r-0 border-white/10 hover:border-[var(--accent-line)] hover:pl-4'
            : 'rounded-r-2xl border-l-0 border-white/10 hover:border-[var(--accent-line)] hover:pl-4',
          !dragging && 'transition-colors',
          music.deckOpen && 'pointer-events-none opacity-0',
        )}
        data-cursor="hover"
        aria-label={t('music.openDeck')}
        title={t('music.openDeck')}
      >
        <Disc3
          size={18}
          className={cn(
            'transition',
            music.playing ? 'accent-text animate-spinSlow' : 'text-[var(--text-secondary)] group-hover:accent-text',
          )}
        />
        <span
          className="mono-label select-none text-[10px] tracking-[0.3em] text-[var(--text-secondary)] group-hover:accent-text"
          style={{ writingMode: 'vertical-rl' }}
        >
          MUSIC
        </span>
        {music.playing && (
          <span
            className={cn(
              'eq-bars absolute top-1/2 -translate-y-1/2',
              side === 'right' ? '-left-1' : '-right-1',
            )}
            aria-hidden
          >
            <span /><span /><span /><span />
          </span>
        )}
      </button>

      {/* 浮层面板 */}
      <AnimatePresence>
        {music.deckOpen && (
          <>
            {/* 背板遮罩（移动端） */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => music.setDeckOpen(false)}
              className="fixed inset-0 z-[170] bg-black/40 backdrop-blur-sm md:hidden"
            />
            <motion.aside
              ref={dialogRef}
              role="dialog"
              aria-modal="true"
              aria-label={t('music.label')}
              tabIndex={-1}
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 36 }}
              className="glass-strong fixed right-0 top-0 z-[180] flex h-[100dvh] w-full max-w-[440px] flex-col border-l border-white/8"
            >
              {/* 背景层：封面模糊 + 可视化 */}
              <div className="pointer-events-none absolute inset-0 overflow-hidden">
                {currentTrack?.coverUrl ? (
                  <img
                    src={currentTrack.coverUrl}
                    alt=""
                    className="h-full w-full scale-125 object-cover opacity-25 blur-3xl"
                  />
                ) : (
                  <div className="h-full w-full bg-gradient-to-br from-[var(--accent)]/10 via-transparent to-transparent" />
                )}
                <div className="absolute inset-0 bg-[var(--ink-950)]/55" />
              </div>

              {/* 头部（手机端可下滑关闭） */}
              <div
                className="relative border-b border-white/8 px-5 pb-4"
                style={{ paddingTop: 'max(1rem, env(safe-area-inset-top))' }}
                onPointerDown={onHeaderPointerDown}
                onPointerMove={onHeaderPointerMove}
                onPointerUp={onHeaderPointerUp}
                onPointerCancel={onHeaderPointerUp}
              >
                <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-white/20 md:hidden" aria-hidden />
                <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Disc3 size={15} className={cn(music.playing && 'accent-text animate-spinSlow')} />
                  <span className="mono-label">MUSIC · {t('music.label')}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={onRefresh}
                    disabled={refreshing || music.loading}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-[var(--text-secondary)] transition hover:border-[var(--accent-line)] hover:accent-text disabled:opacity-50"
                    data-cursor="hover"
                    aria-label={t('music.refresh')}
                    title={t('music.refresh')}
                  >
                    <RefreshCw size={13} className={cn(refreshing && 'animate-spin')} />
                  </button>
                  {/* 打开文件夹：选择其他目录里的音乐 */}
                  <button
                    onClick={() => folderInputRef.current?.click()}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-[var(--text-secondary)] transition hover:border-[var(--accent-line)] hover:accent-text"
                    data-cursor="hover"
                    aria-label={t('music.openFolder')}
                    title={t('music.openFolder')}
                  >
                    <FolderOpen size={14} />
                  </button>
                  {/* 添加文件：多选音频文件 */}
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-[var(--text-secondary)] transition hover:border-[var(--accent-line)] hover:accent-text"
                    data-cursor="hover"
                    aria-label={t('music.addFiles')}
                    title={t('music.addFiles')}
                  >
                    <FilePlus size={14} />
                  </button>
                  {/* 清除本地：移除所有本地添加的曲目 */}
                  {hasLocal && (
                    <button
                      onClick={() => {
                        music.clearLocal()
                        sound.play('click')
                      }}
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-[var(--text-secondary)] transition hover:border-[var(--signal-red)] hover:text-[var(--signal-red)]"
                      data-cursor="hover"
                      aria-label={t('music.clearLocal')}
                      title={t('music.clearLocal')}
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                  <button
                    data-autofocus
                    onClick={() => music.setDeckOpen(false)}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-[var(--text-secondary)] transition hover:border-[var(--accent-line)] hover:accent-text"
                    data-cursor="hover"
                    aria-label={t('music.closeDeck')}
                  >
                    <X size={14} />
                  </button>
                </div>
                </div>
              </div>
              {/* 隐藏的文件选择 input */}
              <input
                ref={folderInputRef}
                type="file"
                // @ts-expect-error webkitdirectory 是非标准属性，TS 类型未声明
                webkitdirectory=""
                directory=""
                multiple
                accept="audio/*,.lrc"
                onChange={handleFolderPick}
                className="hidden"
              />
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="audio/*,.lrc"
                onChange={handleFilePick}
                className="hidden"
              />

              {/* 主体 */}
              <div
                className="relative flex-1 overflow-y-auto no-scrollbar"
                style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
              >
                {muted ? (
                  <MutedHint t={t} />
                ) : music.loading ? (
                  <p className="px-5 py-12 text-center text-sm text-[var(--text-muted)]">
                    {t('music.loading')}
                  </p>
                ) : music.tracks.length === 0 ? (
                  <EmptyState t={t} error={music.error} />
                ) : !currentTrack ? (
                  <p className="px-5 py-12 text-center text-sm text-[var(--text-muted)]">
                    {t('music.noTrack')}
                  </p>
                ) : (
                  <div className="flex flex-col">
                    {/* 可视化区 */}
                    <div className="relative aspect-[16/10] w-full overflow-hidden">
                      <MusicVisualizer mode={music.vizMode} />
                      {/* 封面浮层 */}
                      {currentTrack.coverUrl && (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="relative h-28 w-28 overflow-hidden rounded-xl border border-white/10 shadow-2xl">
                            <img
                              src={currentTrack.coverUrl}
                              alt={currentTrack.title}
                              className="h-full w-full object-cover"
                            />
                          </div>
                        </div>
                      )}
                      {/* 可视化模式切换 */}
                      <div className="absolute bottom-2 right-2 flex gap-1">
                        {VIZ_MODES.map((v) => {
                          const Icon = v.icon
                          const active = music.vizMode === v.mode
                          return (
                            <button
                              key={v.mode}
                              onClick={() => music.setVizMode(v.mode)}
                              className={cn(
                                'flex h-7 w-7 items-center justify-center rounded-md border backdrop-blur-sm transition',
                                active
                                  ? 'border-[var(--accent-line)] accent-text bg-[var(--accent-soft)]'
                                  : 'border-white/10 bg-black/30 text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
                              )}
                              data-cursor="hover"
                              aria-label={t(v.key)}
                              title={t(v.key)}
                            >
                              <Icon size={13} />
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    {/* Now Playing 信息 */}
                    <div className="px-5 pt-5">
                      <div className="mono-label mb-1.5">{t('music.nowPlaying')}</div>
                      <div className="truncate text-xl font-medium text-grad">
                        {currentTrack.title}
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-xs text-[var(--text-muted)]">
                        {currentTrack.artist ? (
                          <span className="truncate">{currentTrack.artist}</span>
                        ) : currentTrack.metaLoaded ? (
                          <span className="opacity-60">—</span>
                        ) : (
                          <span className="animate-pulse">{t('music.metaLoading')}</span>
                        )}
                        {currentTrack.album && (
                          <>
                            <span className="opacity-40">·</span>
                            <span className="truncate">{currentTrack.album}</span>
                          </>
                        )}
                      </div>
                      {currentTrack.metaError && (
                        <p className="mt-1 flex items-center gap-1 text-[10px] text-[var(--signal-amber)]">
                          <AlertCircle size={10} /> {t('music.metaError')} · {currentTrack.metaError}
                        </p>
                      )}
                    </div>

                    {/* 进度条 */}
                    <div className="px-5 pt-4">
                      <input
                        type="range"
                        min={0}
                        max={music.duration || 0}
                        step={0.1}
                        value={displayTime}
                        onChange={(e) => setDragValue(parseFloat(e.target.value))}
                        onPointerUp={commitSeek}
                        onPointerCancel={() => setDragValue(null)}
                        onKeyUp={commitSeek}
                        onBlur={commitSeek}
                        style={progStyle}
                        className="aether-range w-full"
                        data-cursor="hover"
                        aria-label={t('music.seek')}
                      />
                      <div className="mt-1 flex justify-between font-mono text-[11px] text-[var(--text-muted)]">
                        <span>{formatDuration(displayTime)}</span>
                        <span>{music.duration > 0 ? formatDuration(music.duration) : '--:--'}</span>
                      </div>
                    </div>

                    {/* 控制行 */}
                    <div className="flex items-center justify-between gap-4 px-5 pt-3">
                      <div className="flex items-center gap-1.5">
                        <CtrlButton onClick={music.prev} aria-label={t('music.prev')}>
                          <SkipBack size={15} />
                        </CtrlButton>
                        <button
                          onClick={() => {
                            music.togglePlay()
                            sound.play('click')
                          }}
                          className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--ink-950)] shadow-glow transition hover:brightness-110 touch:scale-95"
                          data-cursor="hover"
                          aria-label={music.playing ? t('music.pause') : t('music.play')}
                        >
                          {music.playing ? <Pause size={18} /> : <Play size={18} className="ml-0.5" />}
                        </button>
                        <CtrlButton onClick={music.next} aria-label={t('music.next')}>
                          <SkipForward size={15} />
                        </CtrlButton>
                        <CtrlButton
                          onClick={() => {
                            music.toggleShuffle()
                            sound.play('toggle')
                          }}
                          active={music.shuffle}
                          aria-label={t('music.shuffle')}
                          title={t('music.shuffle')}
                        >
                          <Shuffle size={14} />
                        </CtrlButton>
                        <CtrlButton
                          onClick={() => {
                            music.cycleRepeat()
                            sound.play('toggle')
                          }}
                          active={music.repeat !== 'off'}
                          aria-label={t('music.repeat')}
                          title={music.repeat === 'one' ? t('music.repeatOne') : music.repeat === 'all' ? t('music.repeatAll') : t('music.repeatOff')}
                        >
                          {music.repeat === 'one' ? <Repeat1 size={14} /> : <Repeat size={14} />}
                        </CtrlButton>
                        <CtrlButton
                          onClick={() => setQueueOpen((v) => !v)}
                          active={queueOpen}
                          aria-label={t('music.queue')}
                          title={t('music.queue')}
                        >
                          <ListMusic size={14} />
                        </CtrlButton>
                        <CtrlButton
                          onClick={() => setToolsOpen((v) => !v)}
                          active={toolsOpen}
                          aria-label={t('music.tools')}
                          title={t('music.tools')}
                        >
                          <SlidersHorizontal size={14} />
                        </CtrlButton>
                      </div>
                    </div>

                    {/* 音量 */}
                    <div className="flex items-center gap-3 px-5 pt-5">
                      <span className="mono-label shrink-0">VOL</span>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={music.volume}
                        onChange={(e) => music.setVolume(parseFloat(e.target.value))}
                        style={volStyle}
                        className="aether-range flex-1"
                        data-cursor="hover"
                        aria-label={t('music.volume')}
                      />
                      <span className="mono-label w-8 text-right accent-text">{volPct}%</span>
                    </div>

                    {/* 睡眠定时器 */}
                    <div className="px-5 pt-4">
                      <div className="mono-label mb-2 flex items-center justify-between">
                        <span className="flex items-center gap-1.5">
                          <Timer size={11} /> {t('music.sleepTimer')}
                        </span>
                        {music.sleepRemaining !== null && (
                          <span className="accent-text">{formatDuration(music.sleepRemaining)}</span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {[null, 15, 30, 45, 60].map((min) => (
                          <button
                            key={String(min)}
                            onClick={() => {
                              music.setSleepTimer(min)
                              sound.play('toggle')
                            }}
                            className="min-h-[36px] rounded-lg border border-white/10 px-3 font-mono text-[11px] text-[var(--text-secondary)] transition hover:border-[var(--accent-line)] hover:accent-text"
                            data-cursor="hover"
                          >
                            {min === null ? t('music.sleepOff') : `${min}m`}
                          </button>
                        ))}
                      </div>
                    </div>

                    {toolsOpen && <MusicTools />}
                    {queueOpen && <QueuePanel />}

                    {/* HERO FX：控制 Hero 背景音频驱动效果（仅播放时生效） */}
                    <div className="px-5 pt-5">
                      <div className="mono-label mb-2 flex items-center justify-between">
                        <span>{t('music.heroFx')}</span>
                        <span className="text-[10px] text-[var(--text-muted)]">{t('music.heroFxHint')}</span>
                      </div>
                      <div className="flex flex-col gap-2">
                        <label className="flex items-center justify-between rounded-lg border border-white/8 bg-white/[0.02] px-3 py-2">
                          <span className="text-xs text-[var(--text-secondary)]">{t('music.heroViz')}</span>
                          <FxBadge on={music.heroViz} onClick={music.toggleHeroViz} label={t('music.heroViz')} />
                        </label>
                        <label className="flex items-center justify-between rounded-lg border border-white/8 bg-white/[0.02] px-3 py-2">
                          <span className="text-xs text-[var(--text-secondary)]">{t('music.heroGlow')}</span>
                          <FxBadge on={music.heroGlow} onClick={music.toggleHeroGlow} label={t('music.heroGlow')} />
                        </label>
                      </div>
                    </div>

                    {/* 歌词 */}
                    <LyricsPanel />

                    {/* 曲目列表 */}
                    <div className="px-5 pb-6 pt-6">
                      <div className="mono-label mb-3 flex items-center justify-between gap-2">
                        <span>{t('music.tracks')}</span>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              music.toggleOnlyFavorites()
                              sound.play('toggle')
                            }}
                            className={cn(
                              'flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] transition',
                              music.onlyFavorites
                                ? 'border-[var(--accent-line)] accent-text bg-[var(--accent-soft)]'
                                : 'border-white/10 text-[var(--text-muted)] hover:border-[var(--accent-line)]',
                            )}
                            data-cursor="hover"
                            aria-pressed={music.onlyFavorites}
                            title={t('music.onlyFavorites')}
                          >
                            <Star size={10} className={cn(music.onlyFavorites && 'fill-current')} />
                            {t('music.onlyFavorites')}
                          </button>
                          <span className="accent-text">{visibleTracks.length}</span>
                        </div>
                      </div>
                      <div className="mb-3 flex items-center gap-2 rounded-xl border border-white/8 bg-white/[0.02] px-3">
                        <Search size={13} className="shrink-0 text-[var(--text-muted)]" aria-hidden />
                        <input
                          value={trackQuery}
                          onChange={(e) => setTrackQuery(e.target.value)}
                          placeholder={t('music.searchPlaceholder')}
                          aria-label={t('music.searchPlaceholder')}
                          title={t('music.searchHint')}
                          className="min-h-[40px] min-w-0 flex-1 bg-transparent text-xs text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]"
                          data-cursor="hover"
                        />
                        {trackQuery && (
                          <button
                            onClick={() => {
                              setTrackQuery('')
                              sound.play('click')
                            }}
                            aria-label={t('music.clearSearch')}
                            title={t('music.clearSearch')}
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] transition hover:bg-white/5 hover:text-[var(--text-primary)]"
                            data-cursor="hover"
                          >
                            <X size={12} />
                          </button>
                        )}
                      </div>
                      <div className="flex flex-col gap-1">
                        {visibleTracks.length === 0 && (
                          <p className="rounded-xl border border-dashed border-white/8 px-3 py-4 text-center text-xs text-[var(--text-muted)]">
                            {trackQueryNorm
                              ? t('music.searchEmpty')
                              : music.onlyFavorites
                                ? t('music.favoritesEmpty')
                                : t('music.empty')}
                          </p>
                        )}
                        {visibleTracks.map((track) => {
                          const active = track.id === music.currentTrackId
                          const favorite = music.favorites.includes(track.id)
                          return (
                            <div
                              key={track.id}
                              className={cn(
                                'group flex items-center gap-1 rounded-xl border transition',
                                active
                                  ? 'border-[var(--accent-line)] bg-[var(--accent-soft)]'
                                  : 'border-transparent hover:bg-white/[0.04]',
                              )}
                            >
                              <button
                                onClick={() => {
                                  music.selectTrack(track.id)
                                  sound.play('click')
                                }}
                                className="flex min-w-0 flex-1 items-center gap-3 px-3 py-2.5 text-left"
                                data-cursor="hover"
                              >
                                <span
                                  className={cn(
                                    'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border',
                                    active
                                      ? 'border-[var(--accent-line)] accent-text'
                                      : 'border-white/8 text-[var(--text-muted)] group-hover:text-[var(--text-primary)]',
                                  )}
                                >
                                  {active && music.playing ? (
                                    <span className="eq-bars" aria-hidden>
                                      <span /><span /><span /><span />
                                    </span>
                                  ) : (
                                    <Music2 size={13} />
                                  )}
                                </span>
                                <div className="min-w-0 flex-1">
                                  <div
                                    className={cn(
                                      'truncate text-sm font-mono',
                                      active ? 'accent-text' : 'text-[var(--text-primary)]',
                                    )}
                                  >
                                    {track.title}
                                  </div>
                                  <div className="truncate text-[11px] text-[var(--text-muted)]">
                                    {track.artist ?? (track.metaLoaded ? '—' : t('music.metaLoading'))}
                                  </div>
                                </div>
                                {track.hasLrc && (
                                  <span className="mono-label shrink-0 accent-text">LRC</span>
                                )}
                                {track.source === 'local' && (
                                  <span className="mono-label shrink-0 rounded border border-[var(--accent-line)] px-1 py-0.5 text-[8px] text-[var(--accent)]">
                                    {t('music.localBadge')}
                                  </span>
                                )}
                                <ChevronRight
                                  size={14}
                                  className="hidden shrink-0 text-[var(--text-muted)] opacity-0 transition group-hover:opacity-100 md:block"
                                />
                              </button>
                              <button
                                onClick={() => {
                                  music.toggleFavorite(track.id)
                                  sound.play('toggle')
                                }}
                                className={cn(
                                  'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition hover:bg-white/5',
                                  favorite
                                    ? 'accent-text'
                                    : 'text-[var(--text-muted)] hover:text-[var(--accent)]',
                                )}
                                data-cursor="hover"
                                aria-label={favorite ? t('music.unfavorite') : t('music.favorite')}
                                aria-pressed={favorite}
                                title={favorite ? t('music.unfavorite') : t('music.favorite')}
                              >
                                <Star size={14} className={cn(favorite && 'fill-current')} />
                              </button>
                              <button
                                onClick={() => {
                                  music.addToQueue(track.id)
                                  sound.play('toggle')
                                }}
                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] transition hover:bg-white/5 hover:text-[var(--accent)]"
                                data-cursor="hover"
                                aria-label={t('music.addQueue')}
                                title={t('music.addQueue')}
                              >
                                <ListPlus size={14} />
                              </button>
                              {track.source === 'local' && (
                                <button
                                  onClick={() => {
                                    if (!window.confirm(t('music.deleteLocalConfirm'))) return
                                    music.removeLocalTrack(track.id)
                                    sound.play('close')
                                  }}
                                  className="mr-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] transition hover:bg-white/5 hover:text-[var(--signal-red)]"
                                  data-cursor="hover"
                                  aria-label={t('music.deleteLocal')}
                                  title={t('music.deleteLocal')}
                                >
                                  <Trash2 size={13} />
                                </button>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  )
}

function QueuePanel() {
  const music = useMusic()
  const t = useT()
  const sound = useSound()
  return (
    <div className="px-5 pt-5">
      <div className="mono-label mb-2 flex items-center justify-between">
        <span>{t('music.queue')}</span>
        <span className="accent-text">{music.queue.length}</span>
      </div>
      {music.queue.length === 0 ? (
        <p className="rounded-xl border border-dashed border-white/8 px-3 py-4 text-center text-xs text-[var(--text-muted)]">
          {t('music.queueEmpty')}
        </p>
      ) : (
        <div className="no-scrollbar flex max-h-56 flex-col gap-1 overflow-y-auto rounded-xl border border-white/8 bg-white/[0.02] p-1.5">
          {music.queue.map((track, idx) => {
            const active = track.id === music.currentTrackId
            return (
              <div
                key={track.id}
                className={cn(
                  'flex items-center gap-2 rounded-lg px-2 py-1.5',
                  active ? 'bg-[var(--accent-soft)]' : 'hover:bg-white/[0.04]',
                )}
              >
                <button
                  onClick={() => {
                    music.selectTrack(track.id)
                    sound.play('click')
                  }}
                  className="flex min-w-0 flex-1 items-center gap-2 text-left"
                >
                  <span className="mono-label w-5 shrink-0">{String(idx + 1).padStart(2, '0')}</span>
                  <span
                    className={cn(
                      'truncate font-mono text-xs',
                      active ? 'accent-text' : 'text-[var(--text-primary)]',
                    )}
                  >
                    {track.title}
                  </span>
                </button>
                <button
                  onClick={() => music.removeFromQueue(track.id)}
                  aria-label={t('music.removeQueue')}
                  title={t('music.removeQueue')}
                  className="rounded p-1.5 text-[var(--text-muted)] transition hover:text-[var(--signal-red)]"
                  data-cursor="hover"
                >
                  <X size={12} />
                </button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

function LyricsPanel() {
  const music = useMusic()
  const t = useT()
  const containerRef = useRef<HTMLDivElement>(null)
  const activeRef = useRef<HTMLDivElement>(null)
  const [liveTime, setLiveTime] = useState(music.currentTime)

  // 检测是否含翻译行 / 逐字时间轴
  const hasTranslation = music.currentLrc.some((l) => l.isTranslation)
  const hasWords = music.currentLrc.some((l) => !!l.words && l.words.length > 0)

  // 播放且存在逐字歌词时，用 rAF 读取音频实时位置（比 timeupdate 4Hz 更细腻）
  useEffect(() => {
    if (!music.playing || !hasWords || !music.hasTimedLrc) return
    let raf = 0
    const tick = () => {
      setLiveTime(music.getPosition())
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [music.playing, hasWords, music.hasTimedLrc, music.getPosition])

  // 暂停 / 拖动 / 切歌时回落到 store 的 currentTime
  useEffect(() => {
    setLiveTime(music.currentTime)
  }, [music.currentTime, music.currentTrackId])

  const timeNow = music.playing && hasWords ? liveTime : music.currentTime
  const effectiveTime = timeNow - music.lyricOffset
  const activeIndex = music.hasTimedLrc
    ? findLrcIndex(music.currentLrc, effectiveTime)
    : -1

  // 每行结束时间 = 下一行（时间戳更大）的起点，用于最后一个词的填充进度
  const nextTimes = useMemo(() => {
    const lines = music.currentLrc
    return lines.map((line, i) => {
      for (let j = i + 1; j < lines.length; j++) {
        if (lines[j].time > line.time) return lines[j].time
      }
      return music.duration > line.time ? music.duration : line.time + 1
    })
  }, [music.currentLrc, music.duration])

  useEffect(() => {
    const c = containerRef.current
    const a = activeRef.current
    if (!c || !a) return
    const cRect = c.getBoundingClientRect()
    const aRect = a.getBoundingClientRect()
    const delta = aRect.top - cRect.top - cRect.height / 2 + aRect.height / 2
    c.scrollTo({ top: c.scrollTop + delta, behavior: 'smooth' })
  }, [activeIndex])

  if (!music.hasLrc || music.currentLrc.length === 0) {
    return (
      <div className="mx-5 mt-6 rounded-xl border border-dashed border-white/8 px-4 py-6 text-center">
        <p className="text-xs text-[var(--text-muted)]">{t('music.noLyrics')}</p>
      </div>
    )
  }
  const hasTimed = music.hasTimedLrc

  const renderWords = (line: LrcLine, lineEnd: number) => {
    const words = line.words
    if (!words) return line.text || '·'
    return words.map((word, wi) => {
      const start = Math.max(line.time, word.time)
      const next = wi < words.length - 1 ? words[wi + 1].time : lineEnd
      const end = Math.max(start + 0.05, next)
      const progress = Math.min(1, Math.max(0, (effectiveTime - start) / (end - start)))
      if (progress <= 0) {
        return (
          <span key={wi} className="whitespace-pre-wrap text-[var(--text-muted)]">
            {word.text}
          </span>
        )
      }
      if (progress >= 1) {
        return (
          <span key={wi} className="whitespace-pre-wrap accent-text">
            {word.text}
          </span>
        )
      }
      return (
        <span
          key={wi}
          className="whitespace-pre-wrap"
          style={{
            backgroundImage: `linear-gradient(90deg, var(--accent) ${progress * 100}%, var(--text-muted) ${progress * 100}%)`,
            WebkitBackgroundClip: 'text',
            backgroundClip: 'text',
            color: 'transparent',
            WebkitTextFillColor: 'transparent',
          }}
        >
          {word.text}
        </span>
      )
    })
  }

  return (
    <div className="mx-5 mt-6">
      <div className="mono-label mb-2 flex items-center justify-between gap-2">
        <span className="flex items-center gap-2">
          {t('music.lyrics')}
          {hasWords && (
            <span className="rounded border border-[var(--accent-line)] px-1 py-0.5 text-[9px] accent-text">
              {t('music.wordLyrics')}
            </span>
          )}
        </span>
        {hasTranslation && (
          <button
            onClick={music.toggleTranslation}
            className={cn(
              'flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] transition',
              music.showTranslation
                ? 'border-[var(--accent-line)] accent-text bg-[var(--accent-soft)]'
                : 'border-white/10 text-[var(--text-muted)] hover:text-[var(--text-primary)]',
            )}
            data-cursor="hover"
            aria-label={music.showTranslation ? t('music.hideTranslation') : t('music.showTranslation')}
            title={music.showTranslation ? t('music.hideTranslation') : t('music.showTranslation')}
          >
            <Languages size={10} />
            {t('music.translation')}
          </button>
        )}
      </div>
      <div
        ref={containerRef}
        className="relative max-h-[180px] overflow-y-auto no-scrollbar mask-fade-y"
      >
        <div className="flex flex-col gap-1 py-[80px]">
          {music.currentLrc.map((line, i) => {
            // 隐藏翻译时跳过翻译行
            if (line.isTranslation && !music.showTranslation) return null
            const active = hasTimed && i === activeIndex
            const wordLine = active && !!line.words && line.words.length > 0
            return (
              <div
                key={`${i}-${line.time}`}
                ref={active ? activeRef : undefined}
                onDoubleClick={() => {
                  if (hasTimed) music.seek(Math.max(0, line.time + music.lyricOffset))
                }}
                className={cn(
                  'rounded px-2 py-1 text-center text-sm leading-relaxed transition-all',
                  hasTimed && 'cursor-pointer select-none',
                  wordLine
                    ? 'scale-[1.03] font-medium'
                    : active
                      ? 'scale-105 font-medium accent-text'
                      : line.isTranslation
                        ? 'text-[var(--text-muted)] opacity-70'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]',
                )}
                title={
                  hasTimed
                    ? `${formatDuration(line.time)} · ${t('music.lyrics')}`
                    : t('music.lyrics')
                }
              >
                {wordLine ? renderWords(line, nextTimes[i]) : line.text || '·'}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function CtrlButton({
  children,
  onClick,
  active,
  ...rest
}: {
  children: React.ReactNode
  onClick: () => void
  active?: boolean
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      onClick={onClick}
      data-cursor="hover"
      className={cn(
        'flex h-9 w-9 items-center justify-center rounded-full border transition touch:scale-95',
        active
          ? 'border-[var(--accent-line)] accent-text bg-[var(--accent-soft)]'
          : 'border-white/10 text-[var(--text-secondary)] hover:border-white/20 hover:text-[var(--text-primary)]',
      )}
      {...rest}
    >
      {children}
    </button>
  )
}

/** HERO FX 开关：小型拨片式切换 */
function FxBadge({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-cursor="hover"
      role="switch"
      aria-checked={on}
      aria-label={label}
      className={cn(
        'relative h-5 w-9 rounded-full border transition touch:scale-105',
        on ? 'border-[var(--accent-line)] bg-[var(--accent-soft)]' : 'border-white/10 bg-white/5',
      )}
    >
      <motion.span
        animate={{ x: on ? 16 : 0 }}
        transition={{ type: 'spring', stiffness: 500, damping: 32 }}
        className={cn(
          'absolute left-0.5 top-0.5 h-3.5 w-3.5 rounded-full',
          on ? 'bg-[var(--accent)]' : 'bg-white/40',
        )}
      />
    </button>
  )
}

function MutedHint({ t }: { t: (k: string) => string }) {
  return (
    <div className="flex items-center gap-3 px-5 py-12">
      <Music2 size={18} className="text-[var(--text-muted)]" />
      <span className="text-sm text-[var(--text-muted)]">{t('music.mutedHint')}</span>
    </div>
  )
}

function EmptyState({ t, error }: { t: (k: string) => string; error: string | null }) {
  return (
    <div className="px-5 py-12 text-center">
      <Music2 size={22} className="mx-auto text-[var(--text-muted)]" />
      <p className="mt-3 text-sm text-[var(--text-secondary)]">{t('music.empty')}</p>
      <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
        {t('music.emptyHint')}
      </p>
      {error && (
        <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-[var(--signal-amber)]">
          <AlertCircle size={12} /> {error} · {t('music.errorHint')}
        </p>
      )}
    </div>
  )
}
