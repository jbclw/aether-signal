import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useSound } from './sound'
import { fetchTrackMeta, parseFileMeta } from '../lib/tags'
import { parseLrc, findLrcIndex, type LrcLine } from '../lib/lrc'
import { files } from 'virtual:music-manifest'

/**
 * 音乐播放器状态
 * 支持：自动扫描音乐目录、标签解析（封面/艺人/标题）、
 *       内嵌+外置歌词、Web Audio API 可视化、无损格式播放
 */

export interface Track {
  /** 用文件名作为 id（同一目录下唯一） */
  id: string
  /** 文件名（含扩展名，用于拼 URL） */
  file: string
  /** 标题：来自标签，否则用文件名 */
  title: string
  artist?: string
  album?: string
  coverUrl?: string
  /** 原始内嵌歌词（未解析） */
  rawLyrics?: string
  /** 解析后的歌词行 */
  lrcLines: LrcLine[]
  /** 是否含可用歌词时间轴 */
  hasLrc: boolean
  duration?: number
  /** 标签是否已解析（懒加载） */
  metaLoaded: boolean
  /** 标签解析错误 */
  metaError?: string
  /** 来源：扫描目录 / 用户本地选择 */
  source: 'scan' | 'local'
  /** 本地文件对象（source==='local' 时存在） */
  fileObj?: File
  /** 本地文件 object URL（source==='local' 时存在，需在移除时 revoke） */
  objectUrl?: string
  /** 同名 .lrc 文件对象（本地选择时可能附带，loadTrackMeta 时读取） */
  lrcFileObj?: File
}

interface MusicState {
  tracks: Track[]
  loading: boolean
  error: string | null
  currentTrackId: string | null
  playing: boolean
  /** 音乐音量 0~1，独立于音效音量 */
  volume: number
  loop: boolean
  currentTime: number
  duration: number
  /** 当前歌词索引（-1 = 无匹配） */
  lrcIndex: number
  /** 已解析的歌词行（当前曲） */
  currentLrc: LrcLine[]
  /** 是否有歌词 */
  hasLrc: boolean
  /** AnalyserNode（用于可视化），未连接时为 null */
  analyser: AnalyserNode | null
  /** 浮层面板是否打开 */
  deckOpen: boolean
  /** 可视化模式 */
  vizMode: VizMode
  /** 是否显示翻译行 */
  showTranslation: boolean
  /** Hero 背景：是否启用音频驱动可视化层 */
  heroViz: boolean
  /** Hero 背景：是否启用标题光晕呼吸 */
  heroGlow: boolean
  selectTrack: (id: string) => void
  togglePlay: () => void
  next: () => void
  prev: () => void
  setVolume: (v: number) => void
  toggleLoop: () => void
  seek: (time: number) => void
  refreshTracks: () => Promise<void>
  setDeckOpen: (open: boolean) => void
  toggleDeck: () => void
  setVizMode: (m: VizMode) => void
  setShowTranslation: (v: boolean) => void
  toggleTranslation: () => void
  toggleHeroViz: () => void
  toggleHeroGlow: () => void
  /** 从本地文件夹/文件添加曲目（可多选，自动匹配同名 .lrc） */
  addLocalFiles: (files: File[]) => void
  /** 清除所有本地添加的曲目（释放 object URL） */
  clearLocal: () => void
}

export type VizMode = 'bars' | 'wave' | 'circular'

/** 统一获取曲目的播放 URL（本地文件用 objectURL，扫描文件用 ambient-music 路径） */
function getTrackUrl(track: Track): string {
  if (track.objectUrl) return track.objectUrl
  return `${import.meta.env.BASE_URL}ambient-music/${encodeURIComponent(track.file)}`
}

const Ctx = createContext<MusicState | null>(null)

const STORAGE_KEY = 'aether.music.v2'
const SUPPORTED_EXT = /\.(mp3|flac|wav|ogg|oga|m4a|aac|ape|opus|webm)$/i

interface Stored {
  currentTrackId: string | null
  volume: number
  loop: boolean
  vizMode: VizMode
  showTranslation: boolean
  heroViz: boolean
  heroGlow: boolean
}

function readStored(): Stored {
  const fallback: Stored = {
    currentTrackId: null,
    volume: 0.5,
    loop: true,
    vizMode: 'bars',
    showTranslation: true,
    heroViz: true,
    heroGlow: true,
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return fallback
    return { ...fallback, ...JSON.parse(raw) }
  } catch {
    return fallback
  }
}

/** 从文件名生成可读标题 */
function fileToTitle(file: string): string {
  return file
    .replace(/\.[^.]+$/, '')
    .replace(/^\d+[\s._-]+/, '')
    .replace(/\s*-\s*/g, ' · ')
    .replace(/[_]/g, ' ')
    .trim()
}

/** 用虚拟模块内置列表 + 运行时 fetch 端点合并扫描结果 */
async function scanMusicDir(
  builtIn: string[],
): Promise<string[]> {
  // 优先用运行时端点（dev/preview server 提供，支持手动刷新）
  try {
    const res = await fetch('/__music_list.json', { cache: 'no-store' })
    if (res.ok) {
      const data = (await res.json()) as { files?: string[] }
      if (Array.isArray(data.files)) return data.files
    }
  } catch {
    /* 静态部署没有此端点，回退到构建时烘焙的列表 */
  }
  return builtIn
}

export function MusicProvider({ children }: { children: ReactNode }) {
  const sound = useSound()
  const initial = useMemo(readStored, [])

  const [tracks, setTracks] = useState<Track[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [currentTrackId, setCurrentTrackId] = useState<string | null>(
    initial.currentTrackId,
  )
  const [playing, setPlaying] = useState(false)
  const [volume, setVolumeState] = useState<number>(initial.volume)
  const [loop, setLoop] = useState<boolean>(initial.loop)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [lrcIndex, setLrcIndex] = useState(-1)
  const [deckOpen, setDeckOpen] = useState(false)
  const [vizMode, setVizMode] = useState<VizMode>(initial.vizMode)
  const [showTranslation, setShowTranslation] = useState<boolean>(initial.showTranslation)
  const [heroViz, setHeroViz] = useState<boolean>(initial.heroViz)
  const [heroGlow, setHeroGlow] = useState<boolean>(initial.heroGlow)

  // 音频元素 + Web Audio API 节点
  // 注：同源访问不需要 crossOrigin='anonymous'；设置后浏览器会做 CORS 预检，
  // vite dev server 默认不返回 Access-Control-Allow-Origin，导致 ERR_ABORTED。
  const audioRef = useRef<HTMLAudioElement | null>(null)
  if (audioRef.current === null && typeof window !== 'undefined') {
    audioRef.current = new Audio()
    audioRef.current.preload = 'metadata'
  }
  const audioCtxRef = useRef<AudioContext | null>(null)
  const sourceNodeRef = useRef<MediaElementAudioSourceNode | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null)

  const wasPlayingBeforeMute = useRef(false)
  const metaLoadingRef = useRef<Set<string>>(new Set())
  // 用 ref 跟踪当前音频 src，避免 audio.src（绝对 URL）与相对 URL 比较永远不等
  const currentSrcRef = useRef<string>('')
  // 用 ref 跟踪当前曲目，让 seek/事件处理器无需依赖 currentTrack 对象引用
  const currentTrackRef = useRef<Track | null>(null)
  // 标记选曲后是否应自动播放
  const shouldPlayRef = useRef(false)
  // 用 ref 跟踪音效开关，避免 useEffect 依赖 sound.enabled 导致重新执行
  const soundEnabledRef = useRef(sound.enabled)

  const currentTrack = useMemo(
    () => tracks.find((t) => t.id === currentTrackId) ?? null,
    [tracks, currentTrackId],
  )

  // 同步 ref，让回调中的闭包始终拿到最新值
  useEffect(() => {
    currentTrackRef.current = currentTrack
  }, [currentTrack])
  useEffect(() => {
    soundEnabledRef.current = sound.enabled
  }, [sound.enabled])

  const currentLrc = currentTrack?.lrcLines ?? []
  const hasLrc = currentTrack?.hasLrc ?? false

  /** 初始化 Web Audio 节点（用户首次交互时调用，遵守浏览器自动播放策略） */
  const ensureAudioGraph = useCallback(() => {
    const audio = audioRef.current
    if (!audio || audioCtxRef.current) return
    try {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext
      const ctx = new Ctor()
      const source = ctx.createMediaElementSource(audio)
      const an = ctx.createAnalyser()
      an.fftSize = 2048
      an.smoothingTimeConstant = 0.78
      source.connect(an)
      an.connect(ctx.destination)
      audioCtxRef.current = ctx
      sourceNodeRef.current = source
      analyserRef.current = an
      setAnalyser(an)
    } catch {
      /* 跨域或上下文不可用时静默降级：仍可播放，只是无可视化 */
    }
  }, [])

  /** 解析一首歌的标签 + 歌词（外置 .lrc 优先；否则用内嵌） */
  const loadTrackMeta = useCallback(async (track: Track) => {
    if (track.metaLoaded || metaLoadingRef.current.has(track.id)) return
    metaLoadingRef.current.add(track.id)

    // 本地文件用 File 对象解析，扫描文件用 URL fetch
    const isLocal = track.source === 'local' && !!track.fileObj

    const metaPromise = isLocal
      ? parseFileMeta(track.fileObj!, track.id).catch((e: unknown) => {
          const msg = e instanceof Error ? e.message : '解析失败'
          return { metaError: msg } as { metaError?: string }
        })
      : fetchTrackMeta(getTrackUrl(track), track.id).catch((e: unknown) => {
          const msg = e instanceof Error ? e.message : '解析失败'
          return { metaError: msg } as { metaError?: string }
        })

    let externalLrc: string | undefined
    if (isLocal && track.lrcFileObj) {
      // 本地：从 .lrc File 对象读取文本
      try {
        externalLrc = await track.lrcFileObj.text()
      } catch {
        /* 读取失败 */
      }
    } else if (!isLocal) {
      // 扫描：fetch 同名 .lrc
      try {
        const lrcUrl = `${import.meta.env.BASE_URL}ambient-music/${encodeURIComponent(
          track.file.replace(/\.[^.]+$/, '.lrc'),
        )}`
        const lrcRes = await fetch(lrcUrl)
        if (lrcRes.ok) externalLrc = await lrcRes.text()
      } catch {
        /* 无外置歌词 */
      }
    }

    const metaResult = await metaPromise
    const embedded = (metaResult as { lyrics?: string }).lyrics

    // 优先级：内嵌歌词 > 外置 .lrc
    // 但内嵌歌词若为「纯音乐」之类的占位文字（无可解析时间标签），降级用外置 LRC
    let rawLrc: string | undefined
    const embeddedParsed = embedded ? parseLrc(embedded) : null
    if (embeddedParsed && embeddedParsed.hasTime) {
      // 内嵌歌词含有效时间标签，直接使用
      rawLrc = embedded
    } else if (externalLrc) {
      // 内嵌缺失/无效，回退外置 LRC
      rawLrc = externalLrc
    } else if (embedded) {
      // 内嵌有但无时间标签（纯音乐/纯文本），保留原始文本作为无时间轴歌词
      rawLrc = embedded
    }
    const parsed = rawLrc ? parseLrc(rawLrc) : null

    setTracks((prev) =>
      prev.map((t) =>
        t.id === track.id
          ? {
              ...t,
              title: (metaResult as { title?: string }).title ?? t.title,
              artist: (metaResult as { artist?: string }).artist,
              album: (metaResult as { album?: string }).album,
              coverUrl: (metaResult as { coverUrl?: string }).coverUrl,
              duration: (metaResult as { duration?: number }).duration ?? t.duration,
              rawLyrics: rawLrc,
              lrcLines: parsed?.lines ?? [],
              hasLrc: parsed?.hasTime ?? false,
              metaLoaded: true,
              metaError: (metaResult as { metaError?: string }).metaError,
            }
          : t,
      ),
    )
    metaLoadingRef.current.delete(track.id)
  }, [])

  /** 拉取曲目清单（支持手动刷新） */
  const refreshTracks = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const filesList = await scanMusicDir(files)
      const list: Track[] = filesList
        .filter((f) => SUPPORTED_EXT.test(f))
        .map((file) => ({
          id: file,
          file,
          title: fileToTitle(file),
          lrcLines: [],
          hasLrc: false,
          metaLoaded: false,
          source: 'scan' as const,
        }))

      // 保留本地添加的曲目，只替换扫描的
      setTracks((prev) => {
        const localTracks = prev.filter((t) => t.source === 'local')
        return [...list, ...localTracks]
      })
      // 校正持久化的 currentTrackId
      setCurrentTrackId((prev) => {
        const all = [...list, ...tracks.filter((t) => t.source === 'local')]
        if (prev && all.some((t) => t.id === prev)) return prev
        return list[0]?.id ?? prev ?? null
      })
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : '加载失败')
      setTracks([])
    } finally {
      setLoading(false)
    }
  }, [])

  // 首次挂载拉取
  useEffect(() => {
    void refreshTracks()
  }, [refreshTracks])

  // 同步 audio 元素属性
  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    audio.volume = volume
    audio.loop = loop
  }, [volume, loop])

  // 切换曲目时更新 src
  // 关键修复：
  // 1. 用 currentSrcRef 跟踪当前 src，而非 audio.src（后者返回绝对 URL，与相对 URL 比较永远不等 → 反复重置 src → 重放）
  // 2. 依赖 currentTrack?.id 而非 currentTrack 对象引用（后者在 loadTrackMeta 调用 setTracks 后变化 → 触发本 effect → 重放）
  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    if (currentTrack) {
      const url = getTrackUrl(currentTrack)
      if (currentSrcRef.current !== url) {
        currentSrcRef.current = url
        audio.src = url
        setCurrentTime(0)
        setLrcIndex(-1)
        if (currentTrack.duration) setDuration(currentTrack.duration)
        else setDuration(0)
      }
      // 懒加载标签 + 歌词
      void loadTrackMeta(currentTrack)
      // selectTrack 标记的自动播放
      if (shouldPlayRef.current && soundEnabledRef.current) {
        shouldPlayRef.current = false
        void audio.play().catch(() => {})
      }
    } else {
      currentSrcRef.current = ''
      audio.removeAttribute('src')
      audio.load()
      setCurrentTime(0)
      setDuration(0)
      setLrcIndex(-1)
    }
  }, [currentTrack?.id, loadTrackMeta])

  // 持久化
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ currentTrackId, volume, loop, vizMode, showTranslation, heroViz, heroGlow }),
      )
    } catch {
      /* ignore */
    }
  }, [currentTrackId, volume, loop, vizMode, showTranslation, heroViz, heroGlow])

  // 与音效总开关联动
  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    if (!sound.enabled) {
      if (playing) {
        wasPlayingBeforeMute.current = true
        audio.pause()
        setPlaying(false)
      }
    } else {
      if (wasPlayingBeforeMute.current) {
        wasPlayingBeforeMute.current = false
        void audio.play().then(() => setPlaying(true)).catch(() => {})
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sound.enabled])

  // 绑定 audio 事件
  // 用 currentTrackRef 而非闭包捕获 currentTrack，避免元数据加载后重新绑定
  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    const onTime = () => {
      const t = audio.currentTime
      setCurrentTime(t)
      const track = currentTrackRef.current
      if (track && track.hasLrc) {
        setLrcIndex(findLrcIndex(track.lrcLines, t))
      }
    }
    const onDur = () => {
      if (!Number.isNaN(audio.duration)) setDuration(audio.duration)
    }
    const onEnd = () => {
      if (!audio.loop) setPlaying(false)
    }
    const onPlay = () => setPlaying(true)
    const onPause = () => setPlaying(false)
    const onError = () => {
      setError(`无法播放：${currentTrackRef.current?.file ?? ''}`)
      setPlaying(false)
    }
    audio.addEventListener('timeupdate', onTime)
    audio.addEventListener('loadedmetadata', onDur)
    audio.addEventListener('durationchange', onDur)
    audio.addEventListener('ended', onEnd)
    audio.addEventListener('play', onPlay)
    audio.addEventListener('pause', onPause)
    audio.addEventListener('error', onError)
    return () => {
      audio.removeEventListener('timeupdate', onTime)
      audio.removeEventListener('loadedmetadata', onDur)
      audio.removeEventListener('durationchange', onDur)
      audio.removeEventListener('ended', onEnd)
      audio.removeEventListener('play', onPlay)
      audio.removeEventListener('pause', onPause)
      audio.removeEventListener('error', onError)
    }
  }, [currentTrack?.id])

  const selectTrack = useCallback(
    (id: string) => {
      const track = tracks.find((t) => t.id === id)
      if (!track) return
      ensureAudioGraph()
      // 若选的是同一首曲目，只切换播放/暂停，不重置 src
      if (id === currentTrackId) {
        const audio = audioRef.current
        if (audio && soundEnabledRef.current) {
          if (audio.paused) void audio.play().catch(() => {})
          else audio.pause()
        }
        return
      }
      // 标记需要播放，src 更新 useEffect 会读取此 ref 并在设好 src 后播放
      shouldPlayRef.current = true
      setCurrentTrackId(id)
    },
    [tracks, currentTrackId, ensureAudioGraph],
  )

  const togglePlay = useCallback(() => {
    const audio = audioRef.current
    if (!audio || !currentTrackRef.current) return
    if (!soundEnabledRef.current) return
    ensureAudioGraph()
    if (audioCtxRef.current?.state === 'suspended') {
      void audioCtxRef.current.resume()
    }
    if (audio.paused) {
      void audio.play().catch(() => {})
    } else {
      audio.pause()
    }
  }, [ensureAudioGraph])

  const next = useCallback(() => {
    if (tracks.length === 0) return
    const idx = tracks.findIndex((t) => t.id === currentTrackId)
    const nextTrack = tracks[(idx + 1) % tracks.length]
    selectTrack(nextTrack.id)
  }, [tracks, currentTrackId, selectTrack])

  const prev = useCallback(() => {
    if (tracks.length === 0) return
    const idx = tracks.findIndex((t) => t.id === currentTrackId)
    const prevTrack = tracks[(idx - 1 + tracks.length) % tracks.length]
    selectTrack(prevTrack.id)
  }, [tracks, currentTrackId, selectTrack])

  const setVolume = useCallback((v: number) => setVolumeState(v), [])
  const toggleLoop = useCallback(() => setLoop((v) => !v), [])

  // seek 用 ref 读取当前曲目，无依赖 → 函数引用稳定，不会因元数据加载而失效
  const seek = useCallback((time: number) => {
    const audio = audioRef.current
    if (!audio) return
    audio.currentTime = time
    setCurrentTime(time)
    const track = currentTrackRef.current
    if (track && track.hasLrc) {
      setLrcIndex(findLrcIndex(track.lrcLines, time))
    }
  }, [])

  const toggleDeck = useCallback(() => setDeckOpen((v) => !v), [])
  const toggleTranslation = useCallback(() => setShowTranslation((v) => !v), [])
  const toggleHeroViz = useCallback(() => setHeroViz((v) => !v), [])
  const toggleHeroGlow = useCallback(() => setHeroGlow((v) => !v), [])

  /** 从本地文件添加曲目：自动区分音频/歌词，匹配同名 .lrc */
  const addLocalFiles = useCallback((fileList: File[]) => {
    const audioFiles = fileList.filter((f) => SUPPORTED_EXT.test(f.name))
    const lrcFiles = fileList.filter((f) => /\.lrc$/i.test(f.name))
    if (audioFiles.length === 0) return

    setTracks((prev) => {
      // 去重：已存在的 id 不重复添加
      const existingIds = new Set(prev.map((t) => t.id))
      const newTracks: Track[] = []
      for (const file of audioFiles) {
        const id = `local:${file.name}:${file.size}`
        if (existingIds.has(id)) continue
        existingIds.add(id)

        const baseName = file.name.replace(/\.[^.]+$/, '')
        const lrcFile = lrcFiles.find(
          (lf) => lf.name.replace(/\.lrc$/i, '') === baseName,
        )
        const objectUrl = URL.createObjectURL(file)

        newTracks.push({
          id,
          file: file.name,
          title: fileToTitle(file.name),
          lrcLines: [],
          hasLrc: false,
          metaLoaded: false,
          source: 'local',
          fileObj: file,
          objectUrl,
          lrcFileObj: lrcFile,
        })
      }
      if (newTracks.length === 0) return prev
      return [...prev, ...newTracks]
    })
  }, [])

  /** 清除所有本地添加的曲目，释放 object URL */
  const clearLocal = useCallback(() => {
    setTracks((prev) => {
      for (const t of prev) {
        if (t.objectUrl) URL.revokeObjectURL(t.objectUrl)
      }
      const scanTracks = prev.filter((t) => t.source === 'scan')
      return scanTracks
    })
    // 若当前播放的是本地曲目，切到第一首扫描曲目
    setCurrentTrackId((prevId) => {
      const track = tracks.find((t) => t.id === prevId)
      if (track?.source === 'local') {
        return tracks.find((t) => t.source === 'scan')?.id ?? null
      }
      return prevId
    })
  }, [tracks])

  // 卸载时释放所有本地 object URL
  useEffect(() => {
    return () => {
      for (const t of tracks) {
        if (t.objectUrl) URL.revokeObjectURL(t.objectUrl)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const value: MusicState = {
    tracks,
    loading,
    error,
    currentTrackId,
    playing,
    volume,
    loop,
    currentTime,
    duration,
    lrcIndex,
    currentLrc,
    hasLrc,
    analyser,
    deckOpen,
    vizMode,
    showTranslation,
    heroViz,
    heroGlow,
    selectTrack,
    togglePlay,
    next,
    prev,
    setVolume,
    toggleLoop,
    seek,
    refreshTracks,
    setDeckOpen,
    toggleDeck,
    setVizMode,
    setShowTranslation,
    toggleTranslation,
    toggleHeroViz,
    toggleHeroGlow,
    addLocalFiles,
    clearLocal,
  }

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useMusic(): MusicState {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useMusic must be used within MusicProvider')
  return ctx
}
