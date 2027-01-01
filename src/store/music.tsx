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
import { fetchTrackMeta, parseFileMeta, revokeCoverUrl, revokeCoverUrls } from '../lib/tags'
import { parseLrc, type LrcLine, type ParsedLrc } from '../lib/lrc'
import { files } from 'virtual:music-manifest'
import {
  clearLocalTracks,
  deleteLocalTrack,
  loadLocalTracks,
  saveLocalTrack,
  type StoredLocalTrack,
} from '../lib/localLibrary'
import {
  reconcileCurrentTrackAfterLocalRestore,
  reconcileQueue,
} from '../lib/musicQueue'
import { isVizMode, type VizMode } from '../lib/visualizers'

export type { VizMode } from '../lib/visualizers'
export type RepeatMode = 'off' | 'all' | 'one'

export interface Track {
  id: string
  file: string
  title: string
  artist?: string
  album?: string
  coverUrl?: string
  rawLyrics?: string
  lrcLines: LrcLine[]
  /** 是否有可显示的歌词（时间轴或纯文本） */
  hasLrc: boolean
  /** 是否含可用歌词时间轴 */
  lrcHasTime: boolean
  duration?: number
  metaLoaded: boolean
  metaError?: string
  source: 'scan' | 'local'
  fileObj?: File
  objectUrl?: string
  lrcFileObj?: File
}

interface MusicState {
  tracks: Track[]
  currentTrack: Track | null
  queueIds: string[]
  queue: Track[]
  loading: boolean
  error: string | null
  currentTrackId: string | null
  playing: boolean
  volume: number
  repeat: RepeatMode
  shuffle: boolean
  duration: number
  currentLrc: LrcLine[]
  hasLrc: boolean
  hasTimedLrc: boolean
  analyser: AnalyserNode | null
  deckOpen: boolean
  vizMode: VizMode
  showTranslation: boolean
  heroViz: boolean
  heroGlow: boolean
  /** 读取音频元素的实时播放位置（用于逐字歌词高帧率同步） */
  getPosition: () => number
  /** 三频段均衡器增益（dB，-12..12） */
  eq: { low: number; mid: number; high: number }
  setEqBand: (band: 'low' | 'mid' | 'high', db: number) => void
  resetEq: () => void
  /** 播放速度（0.5..2.0，保持音高） */
  playbackRate: number
  setPlaybackRate: (rate: number) => void
  /** 歌词偏移（秒，正值表示歌词延后显示） */
  lyricOffset: number
  setLyricOffset: (offset: number) => void
  /** A-B 循环点（秒） */
  abLoop: { a: number | null; b: number | null }
  setABLoopPoint: (point: 'a' | 'b') => void
  clearABLoop: () => void
  /** 收藏曲目 id 列表 */
  favorites: string[]
  toggleFavorite: (id: string) => void
  /** 仅播放收藏曲目 */
  onlyFavorites: boolean
  toggleOnlyFavorites: () => void
  selectTrack: (id: string) => void
  togglePlay: () => void
  next: () => void
  prev: () => void
  setVolume: (v: number) => void
  setRepeat: (mode: RepeatMode) => void
  cycleRepeat: () => void
  toggleShuffle: () => void
  seek: (time: number) => void
  refreshTracks: () => Promise<void>
  setDeckOpen: (open: boolean) => void
  toggleDeck: () => void
  setVizMode: (m: VizMode) => void
  setShowTranslation: (v: boolean) => void
  toggleTranslation: () => void
  toggleHeroViz: () => void
  toggleHeroGlow: () => void
  addLocalFiles: (files: File[]) => void
  clearLocal: () => void
  removeLocalTrack: (id: string) => void
  addToQueue: (id: string) => void
  removeFromQueue: (id: string) => void
  setSleepTimer: (minutes: number | null) => void
}

interface MusicTimeState {
  currentTime: number
  sleepRemaining: number | null
}

function getTrackUrl(track: Track): string {
  if (track.objectUrl) return track.objectUrl
  return `${import.meta.env.BASE_URL}ambient-music/${encodeURIComponent(track.file)}`
}

const Ctx = createContext<MusicState | null>(null)
const TimeCtx = createContext<MusicTimeState | null>(null)
const STORAGE_KEY = 'aether.music.v2'
const SUPPORTED_EXT = /\.(mp3|flac|wav|ogg|oga|m4a|aac|ape|opus|webm)$/i

interface Stored {
  currentTrackId: string | null
  volume: number
  repeat: RepeatMode
  shuffle: boolean
  vizMode: VizMode
  showTranslation: boolean
  heroViz: boolean
  heroGlow: boolean
  queue: string[]
  eq: { low: number; mid: number; high: number }
  playbackRate: number
  lyricOffset: number
  favorites: string[]
  onlyFavorites: boolean
  loop?: boolean
}

interface InitialStored extends Stored {
  /** 存储里是否存在 queue 字段（用于区分全新安装与旧版本保存过队列） */
  hasStoredQueue: boolean
  /** 曾经出现在曲库中的曲目 id（用于区分新曲目与用户手动移出队列的曲目） */
  knownTracks: string[] | null
}

function readStored(): InitialStored {
  const fallback: InitialStored = {
    currentTrackId: null,
    volume: 0.5,
    repeat: 'all',
    shuffle: false,
    vizMode: 'bars',
    showTranslation: true,
    heroViz: true,
    heroGlow: true,
    queue: [],
    eq: { low: 0, mid: 0, high: 0 },
    playbackRate: 1,
    lyricOffset: 0,
    favorites: [],
    onlyFavorites: false,
    hasStoredQueue: false,
    knownTracks: null,
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return fallback
    const parsed = JSON.parse(raw) as Partial<Stored> & { knownTracks?: unknown }
    const repeat: RepeatMode =
      parsed.repeat === 'off' || parsed.repeat === 'all' || parsed.repeat === 'one'
        ? parsed.repeat
        : typeof parsed.loop === 'boolean'
          ? parsed.loop
            ? 'one'
            : 'off'
          : fallback.repeat
    const clamp = (value: unknown, min: number, max: number, fb: number) =>
      typeof value === 'number' && Number.isFinite(value)
        ? Math.min(max, Math.max(min, value))
        : fb
    const eqSource = parsed.eq && typeof parsed.eq === 'object' ? (parsed.eq as Record<string, unknown>) : {}
    return {
      ...fallback,
      ...parsed,
      volume: typeof parsed.volume === 'number' && Number.isFinite(parsed.volume) ? parsed.volume : fallback.volume,
      repeat,
      shuffle: typeof parsed.shuffle === 'boolean' ? parsed.shuffle : fallback.shuffle,
      vizMode: isVizMode(parsed.vizMode) ? parsed.vizMode : fallback.vizMode,
      queue: Array.isArray(parsed.queue) ? parsed.queue.filter((x): x is string => typeof x === 'string') : [],
      eq: {
        low: clamp(eqSource.low, -12, 12, 0),
        mid: clamp(eqSource.mid, -12, 12, 0),
        high: clamp(eqSource.high, -12, 12, 0),
      },
      playbackRate: clamp(parsed.playbackRate, 0.5, 2, 1),
      lyricOffset: clamp(parsed.lyricOffset, -5, 5, 0),
      favorites: Array.isArray(parsed.favorites)
        ? parsed.favorites.filter((x): x is string => typeof x === 'string')
        : [],
      onlyFavorites: typeof parsed.onlyFavorites === 'boolean' ? parsed.onlyFavorites : false,
      hasStoredQueue: Array.isArray(parsed.queue),
      knownTracks: Array.isArray(parsed.knownTracks)
        ? parsed.knownTracks.filter((x): x is string => typeof x === 'string')
        : null,
    }
  } catch {
    return fallback
  }
}

function fileToTitle(file: string): string {
  return file
    .replace(/\.[^.]+$/, '')
    .replace(/^\d+[\s._-]+/, '')
    .replace(/\s*-\s*/g, ' · ')
    .replace(/[_]/g, ' ')
    .trim()
}

async function scanMusicDir(builtIn: string[]): Promise<string[]> {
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

function updateMediaPosition(duration: number, position: number, rate = 1) {
  if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return
  if (!Number.isFinite(duration) || duration <= 0) return
  try {
    navigator.mediaSession.setPositionState({
      duration,
      playbackRate: Number.isFinite(rate) && rate > 0 ? rate : 1,
      position: Math.max(0, Math.min(position, duration)),
    })
  } catch {
    /* ignore */
  }
}

export function MusicProvider({ children }: { children: ReactNode }) {
  const sound = useSound()
  const initial = useMemo(readStored, [])

  const [tracks, setTracks] = useState<Track[]>([])
  const tracksRef = useRef<Track[]>([])
  const updateTracks = useCallback((updater: (prev: Track[]) => Track[]) => {
    const next = updater(tracksRef.current)
    tracksRef.current = next
    setTracks(next)
  }, [])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [currentTrackId, setCurrentTrackId] = useState<string | null>(initial.currentTrackId)
  const currentTrackIdRef = useRef<string | null>(initial.currentTrackId)
  const [queueIds, setQueueIds] = useState<string[]>(initial.queue)
  const queueIdsRef = useRef<string[]>(initial.queue)
  const knownIdsRef = useRef<Set<string> | null>(
    initial.knownTracks !== null ? new Set(initial.knownTracks) : null,
  )
  const [knownTrackIds, setKnownTrackIds] = useState<string[]>(() => initial.knownTracks ?? [])
  const [playing, setPlaying] = useState(false)
  const [volume, setVolumeState] = useState<number>(initial.volume)
  const volumeRef = useRef(volume)
  const [repeat, setRepeatState] = useState<RepeatMode>(initial.repeat)
  const repeatRef = useRef(repeat)
  const [shuffle, setShuffle] = useState<boolean>(initial.shuffle)
  const shuffleRef = useRef(shuffle)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [deckOpen, setDeckOpen] = useState(false)
  const [vizMode, setVizMode] = useState<VizMode>(initial.vizMode)
  const [eq, setEqState] = useState(initial.eq)
  const eqRef = useRef(eq)
  const eqNodesRef = useRef<{ low: BiquadFilterNode; mid: BiquadFilterNode; high: BiquadFilterNode } | null>(null)
  const [playbackRate, setPlaybackRateState] = useState<number>(initial.playbackRate)
  const playbackRateRef = useRef(playbackRate)
  const [lyricOffset, setLyricOffsetState] = useState<number>(initial.lyricOffset)
  const lyricOffsetRef = useRef(lyricOffset)
  const [abLoop, setAbLoop] = useState<{ a: number | null; b: number | null }>({ a: null, b: null })
  const abLoopRef = useRef(abLoop)
  const [favorites, setFavorites] = useState<string[]>(initial.favorites)
  const favoritesRef = useRef(favorites)
  const [onlyFavorites, setOnlyFavorites] = useState<boolean>(initial.onlyFavorites)
  const onlyFavoritesRef = useRef(onlyFavorites)
  const [showTranslation, setShowTranslation] = useState<boolean>(initial.showTranslation)
  const [heroViz, setHeroViz] = useState<boolean>(initial.heroViz)
  const [heroGlow, setHeroGlow] = useState<boolean>(initial.heroGlow)
  const [sleepEndsAt, setSleepEndsAt] = useState<number | null>(null)
  const [sleepRemaining, setSleepRemaining] = useState<number | null>(null)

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
  const currentSrcRef = useRef<string>('')
  const currentTrackRef = useRef<Track | null>(null)
  const shouldPlayRef = useRef(false)
  const soundEnabledRef = useRef(sound.enabled)
  const fadeRafRef = useRef(0)

  const currentTrack = useMemo(
    () => tracks.find((t) => t.id === currentTrackId) ?? null,
    [tracks, currentTrackId],
  )
  const queue = useMemo(
    () => queueIds.map((id) => tracks.find((t) => t.id === id)).filter((t): t is Track => !!t),
    [queueIds, tracks],
  )

  useEffect(() => {
    currentTrackRef.current = currentTrack
  }, [currentTrack])
  useEffect(() => {
    currentTrackIdRef.current = currentTrackId
  }, [currentTrackId])
  useEffect(() => {
    queueIdsRef.current = queueIds
  }, [queueIds])
  useEffect(() => {
    soundEnabledRef.current = sound.enabled
  }, [sound.enabled])
  useEffect(() => {
    volumeRef.current = volume
  }, [volume])
  useEffect(() => {
    repeatRef.current = repeat
  }, [repeat])
  useEffect(() => {
    shuffleRef.current = shuffle
  }, [shuffle])
  useEffect(() => {
    eqRef.current = eq
    const nodes = eqNodesRef.current
    if (nodes) {
      nodes.low.gain.value = eq.low
      nodes.mid.gain.value = eq.mid
      nodes.high.gain.value = eq.high
    }
  }, [eq])
  useEffect(() => {
    playbackRateRef.current = playbackRate
    const audio = audioRef.current
    if (!audio) return
    audio.playbackRate = playbackRate
    try {
      audio.preservesPitch = true
      ;(audio as HTMLAudioElement & { webkitPreservesPitch?: boolean }).webkitPreservesPitch = true
    } catch {
      /* ignore */
    }
  }, [playbackRate])
  useEffect(() => {
    lyricOffsetRef.current = lyricOffset
  }, [lyricOffset])
  useEffect(() => {
    abLoopRef.current = abLoop
  }, [abLoop])
  useEffect(() => {
    favoritesRef.current = favorites
  }, [favorites])
  useEffect(() => {
    onlyFavoritesRef.current = onlyFavorites
  }, [onlyFavorites])

  const currentLrc = currentTrack?.lrcLines ?? []
  const hasLrc = currentTrack?.hasLrc ?? false
  const hasTimedLrc = currentTrack?.lrcHasTime ?? false

  const cancelFade = useCallback(() => {
    if (fadeRafRef.current) {
      cancelAnimationFrame(fadeRafRef.current)
      fadeRafRef.current = 0
    }
    const audio = audioRef.current
    if (audio) audio.volume = volumeRef.current
  }, [])

  const ensureAudioGraph = useCallback(() => {
    const audio = audioRef.current
    if (!audio || audioCtxRef.current) return
    try {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      const ctx = new Ctor()
      const source = ctx.createMediaElementSource(audio)
      const an = ctx.createAnalyser()
      an.fftSize = 2048
      an.smoothingTimeConstant = 0.78
      const low = ctx.createBiquadFilter()
      low.type = 'lowshelf'
      low.frequency.value = 200
      low.gain.value = eqRef.current.low
      const mid = ctx.createBiquadFilter()
      mid.type = 'peaking'
      mid.frequency.value = 1000
      mid.Q.value = 0.8
      mid.gain.value = eqRef.current.mid
      const high = ctx.createBiquadFilter()
      high.type = 'highshelf'
      high.frequency.value = 4000
      high.gain.value = eqRef.current.high
      source.connect(low)
      low.connect(mid)
      mid.connect(high)
      high.connect(an)
      an.connect(ctx.destination)
      audioCtxRef.current = ctx
      sourceNodeRef.current = source
      eqNodesRef.current = { low, mid, high }
      analyserRef.current = an
      setAnalyser(an)
    } catch {
      /* 跨域或上下文不可用时静默降级 */
    }
  }, [])

  const loadTrackMeta = useCallback(async (track: Track) => {
    if (track.metaLoaded || metaLoadingRef.current.has(track.id)) return
    metaLoadingRef.current.add(track.id)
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
      try {
        externalLrc = await track.lrcFileObj.text()
      } catch {
        /* 读取失败 */
      }
    } else if (!isLocal) {
      try {
        const lrcUrl = `${import.meta.env.BASE_URL}ambient-music/${encodeURIComponent(
          track.file.replace(/\.[^.]+$/, '.lrc'),
        )}`
        const lrcRes = await fetch(lrcUrl)
        if (lrcRes.ok) {
          const contentType = lrcRes.headers.get('content-type') ?? ''
          const text = await lrcRes.text()
          // 静态目录缺少 .lrc 时，开发/预览服务器可能回退返回 index.html（200 text/html），
          // 必须识别并丢弃，否则网页源码会被当成歌词显示
          const looksHtml =
            /text\/html/i.test(contentType) || /^\s*(<!doctype html|<html[\s>])/i.test(text)
          if (!looksHtml) externalLrc = text
        }
      } catch {
        /* 无外置歌词 */
      }
    }

    const metaResult = await metaPromise
    const embedded = (metaResult as { lyrics?: string }).lyrics
    const externalParsed = externalLrc?.trim() ? parseLrc(externalLrc) : null
    const embeddedParsed = embedded?.trim() ? parseLrc(embedded) : null
    let rawLrc: string | undefined
    let parsed: ParsedLrc | null = null
    if (externalParsed && externalParsed.lines.length > 0) {
      rawLrc = externalLrc
      parsed = externalParsed
    } else if (embeddedParsed && embeddedParsed.lines.length > 0) {
      rawLrc = embedded
      parsed = embeddedParsed
    }

    if (!tracksRef.current.some((t) => t.id === track.id)) {
      revokeCoverUrl((metaResult as { coverUrl?: string }).coverUrl)
      metaLoadingRef.current.delete(track.id)
      return
    }

    const lrcLines = parsed?.lines ?? []
    updateTracks((prev) =>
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
              lrcLines,
              hasLrc: lrcLines.length > 0,
              lrcHasTime: parsed?.hasTime ?? false,
              metaLoaded: true,
              metaError: (metaResult as { metaError?: string }).metaError,
            }
          : t,
      ),
    )
    metaLoadingRef.current.delete(track.id)
  }, [updateTracks])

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
          lrcHasTime: false,
          metaLoaded: false,
          source: 'scan' as const,
        }))
      const prevTracks = tracksRef.current
      const nextIds = new Set(list.map((t) => t.id))
      for (const t of prevTracks) {
        if (t.source === 'scan' && !nextIds.has(t.id) && t.coverUrl) {
          revokeCoverUrl(t.coverUrl)
        }
      }
      const localTracks = prevTracks.filter((t) => t.source === 'local')
      const nextTracks = [...list, ...localTracks]
      updateTracks(() => nextTracks)
      setCurrentTrackId((prev) => {
        if (prev && (nextTracks.some((t) => t.id === prev) || prev.startsWith('local:'))) {
          // 本地曲目稍后由 IndexedDB 恢复，先保留 id，避免刷新时丢失当前本地曲目
          return prev
        }
        return nextTracks[0]?.id ?? null
      })
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : '加载失败')
    } finally {
      setLoading(false)
    }
  }, [updateTracks])

  // 首次挂载拉取扫描曲目
  useEffect(() => {
    void refreshTracks()
  }, [refreshTracks])

  // 恢复 IndexedDB 中的本地曲库（刷新后保留），并校正当前曲目：
  // 即使本地曲库为空（例如换了设备后同步了播放器设置）或读取失败，
  // 也要把其他设备遗留的 local:* id 回退到当前可用的曲目。
  useEffect(() => {
    let cancelled = false
    const reconcile = (records: StoredLocalTrack[]) => {
      if (cancelled) return
      setCurrentTrackId((prev) =>
        reconcileCurrentTrackAfterLocalRestore(
          prev,
          tracksRef.current.map((t) => t.id),
          records.map((r) => r.id),
        ),
      )
    }
    void loadLocalTracks()
      .then((records) => {
        if (cancelled) return
        const existingIds = new Set(tracksRef.current.map((t) => t.id))
        const restored: Track[] = []
        for (const rec of records) {
          if (!rec.file || existingIds.has(rec.id)) continue
          const file = new File([rec.file], rec.name, { type: rec.type || 'audio/mpeg' })
          const lrcFile =
            rec.lrcBlob && rec.lrcName
              ? new File([rec.lrcBlob], rec.lrcName, { type: rec.lrcType || 'text/plain' })
              : undefined
          restored.push({
            id: rec.id,
            file: rec.name,
            title: fileToTitle(rec.name),
            lrcLines: [],
            hasLrc: false,
            lrcHasTime: false,
            metaLoaded: false,
            source: 'local',
            fileObj: file,
            objectUrl: URL.createObjectURL(file),
            lrcFileObj: lrcFile,
          })
          existingIds.add(rec.id)
        }
        if (restored.length > 0) {
          const nextTracks = [...tracksRef.current, ...restored]
          updateTracks(() => nextTracks)
        }
        reconcile(records)
      })
      .catch(() => {
        /* IndexedDB 不可用或读取失败时静默降级，但仍校正当前曲目 */
        reconcile([])
      })
    return () => {
      cancelled = true
    }
  }, [updateTracks])

  // 曲库变化时校正播放队列：保留合法顺序，仅追加首次出现的新曲目；
  // 被用户手动移出队列的曲目不会因元数据更新或刷新而自行返回。
  useEffect(() => {
    if (tracks.length === 0) return
    const libraryIds = tracks.map((t) => t.id)
    const result = reconcileQueue(
      queueIdsRef.current,
      libraryIds,
      knownIdsRef.current,
      initial.hasStoredQueue,
    )
    knownIdsRef.current = result.known
    if (result.changed) {
      queueIdsRef.current = result.queue
      setQueueIds(result.queue)
    }
    const nextKnown = [...result.known]
    if (nextKnown.length !== knownTrackIds.length) setKnownTrackIds(nextKnown)
  }, [tracks, knownTrackIds, initial.hasStoredQueue])

  // 同步 audio 元素属性
  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    audio.volume = volume
    audio.loop = repeat === 'one'
  }, [volume, repeat])

  // 切换曲目时更新 src
  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    if (currentTrack) {
      const url = getTrackUrl(currentTrack)
      if (currentSrcRef.current !== url) {
        currentSrcRef.current = url
        audio.src = url
        audio.playbackRate = playbackRateRef.current
        setCurrentTime(0)
        if (currentTrack.duration) setDuration(currentTrack.duration)
        else setDuration(0)
      }
      void loadTrackMeta(currentTrack)
      if (shouldPlayRef.current) {
        shouldPlayRef.current = false
        if (soundEnabledRef.current) {
          cancelFade()
          if (audioCtxRef.current?.state === 'suspended') {
            void audioCtxRef.current.resume().catch(() => {})
          }
          void audio.play().catch(() => {})
        }
      }
    } else {
      shouldPlayRef.current = false
      currentSrcRef.current = ''
      audio.removeAttribute('src')
      audio.load()
      setCurrentTime(0)
      setDuration(0)
    }
  }, [currentTrack, loadTrackMeta, cancelFade])

  // 持久化播放器设置与队列
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          currentTrackId,
          volume,
          repeat,
          shuffle,
          vizMode,
          showTranslation,
          heroViz,
          heroGlow,
          queue: queueIds,
          eq,
          playbackRate,
          lyricOffset,
          favorites,
          onlyFavorites,
          knownTracks: knownTrackIds,
        }),
      )
    } catch {
      /* ignore */
    }
  }, [currentTrackId, volume, repeat, shuffle, vizMode, showTranslation, heroViz, heroGlow, queueIds, eq, playbackRate, lyricOffset, favorites, onlyFavorites, knownTrackIds])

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
    } else if (wasPlayingBeforeMute.current) {
      wasPlayingBeforeMute.current = false
      cancelFade()
      if (audioCtxRef.current?.state === 'suspended') {
        void audioCtxRef.current.resume().catch(() => {})
      }
      void audio.play().then(() => setPlaying(true)).catch(() => {})
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sound.enabled])

  const playableQueue = useCallback(() => {
    const all = tracksRef.current
    const byId = new Map(all.map((t) => [t.id, t] as const))
    const validQueue = queueIdsRef.current.filter((id) => byId.has(id))
    const baseAll = validQueue.length > 0 ? validQueue : all.map((t) => t.id)
    if (onlyFavoritesRef.current) {
      const favSet = new Set(favoritesRef.current)
      if (favSet.size > 0) {
        const filtered = baseAll.filter((id) => favSet.has(id))
        if (filtered.length > 0) return filtered
      }
    }
    return baseAll
  }, [])

  const nextInQueue = useCallback((fromId: string | null, auto: boolean): Track | null => {
    const all = tracksRef.current
    if (all.length === 0) return null
    const byId = new Map(all.map((t) => [t.id, t] as const))
    const base = playableQueue()
    if (base.length === 0) return null
    if (shuffleRef.current) {
      const candidates = base.filter((id) => id !== fromId)
      if (candidates.length === 0) return byId.get(base[0]) ?? null
      const pick = candidates[Math.floor(Math.random() * candidates.length)]
      return byId.get(pick) ?? null
    }
    const idx = fromId ? base.indexOf(fromId) : -1
    if (auto) {
      if (idx >= 0 && idx < base.length - 1) return byId.get(base[idx + 1]) ?? null
      if (repeatRef.current === 'all') return byId.get(base[0]) ?? null
      return null
    }
    if (idx >= 0 && idx < base.length - 1) return byId.get(base[idx + 1]) ?? null
    return byId.get(base[0]) ?? null
  }, [playableQueue])

  // 绑定 audio 事件
  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    const onTime = () => {
      let t = audio.currentTime
      const loop = abLoopRef.current
      if (loop.a !== null && loop.b !== null && t >= loop.b) {
        audio.currentTime = loop.a
        t = loop.a
      }
      setCurrentTime(t)
      updateMediaPosition(audio.duration, t, audio.playbackRate)
    }
    const onDur = () => {
      if (!Number.isNaN(audio.duration)) {
        setDuration(audio.duration)
        updateMediaPosition(audio.duration, audio.currentTime, audio.playbackRate)
      }
    }
    const onEnd = () => {
      if (audio.loop) return
      const cur = currentTrackRef.current
      const nextTrack = nextInQueue(cur?.id ?? null, true)
      if (!nextTrack) {
        setPlaying(false)
        return
      }
      if (nextTrack.id === cur?.id) {
        audio.currentTime = 0
        if (soundEnabledRef.current) {
          if (audioCtxRef.current?.state === 'suspended') {
            void audioCtxRef.current.resume().catch(() => {})
          }
          void audio.play().catch(() => {})
        }
        return
      }
      shouldPlayRef.current = true
      if (audioCtxRef.current?.state === 'suspended') {
        void audioCtxRef.current.resume().catch(() => {})
      }
      setCurrentTrackId(nextTrack.id)
    }
    const onPlay = () => {
      cancelFade()
      setPlaying(true)
    }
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
  }, [currentTrack?.id, nextInQueue, cancelFade])

  const selectTrack = useCallback((id: string) => {
    const track = tracksRef.current.find((t) => t.id === id)
    if (!track) return
    ensureAudioGraph()
    if (id === currentTrackIdRef.current) {
      const audio = audioRef.current
      if (audio && soundEnabledRef.current) {
        if (audioCtxRef.current?.state === 'suspended') {
          void audioCtxRef.current.resume().catch(() => {})
        }
        if (audio.paused) {
          cancelFade()
          void audio.play().catch(() => {})
        } else audio.pause()
      }
      return
    }
    if (audioCtxRef.current?.state === 'suspended') {
      void audioCtxRef.current.resume().catch(() => {})
    }
    shouldPlayRef.current = true
    setCurrentTrackId(id)
    setQueueIds((prev) => (prev.includes(id) ? prev : [...prev, id]))
  }, [ensureAudioGraph, cancelFade])

  const playTrackId = useCallback((id: string) => {
    if (id === currentTrackIdRef.current) {
      const audio = audioRef.current
      if (!audio) return
      if (audio.paused && soundEnabledRef.current) {
        ensureAudioGraph()
        if (audioCtxRef.current?.state === 'suspended') {
          void audioCtxRef.current.resume().catch(() => {})
        }
        cancelFade()
        void audio.play().catch(() => {})
      } else {
        audio.currentTime = 0
      }
      return
    }
    ensureAudioGraph()
    if (audioCtxRef.current?.state === 'suspended') {
      void audioCtxRef.current.resume().catch(() => {})
    }
    shouldPlayRef.current = true
    setCurrentTrackId(id)
  }, [ensureAudioGraph, cancelFade])

  const togglePlay = useCallback(() => {
    const audio = audioRef.current
    if (!audio || !currentTrackRef.current) return
    if (!soundEnabledRef.current) return
    ensureAudioGraph()
    if (audioCtxRef.current?.state === 'suspended') {
      void audioCtxRef.current.resume().catch(() => {})
    }
    if (audio.paused) {
      cancelFade()
      void audio.play().catch(() => {})
    } else {
      audio.pause()
    }
  }, [ensureAudioGraph, cancelFade])

  const next = useCallback(() => {
    const t = nextInQueue(currentTrackIdRef.current, false)
    if (t) playTrackId(t.id)
  }, [nextInQueue, playTrackId])

  const prev = useCallback(() => {
    const all = tracksRef.current
    if (all.length === 0) return
    const byId = new Map(all.map((t) => [t.id, t] as const))
    const base = playableQueue()
    if (base.length === 0) return
    const cur = currentTrackIdRef.current
    let target: Track | null
    if (shuffleRef.current) {
      const candidates = base.filter((id) => id !== cur)
      const pick = candidates.length > 0 ? candidates[Math.floor(Math.random() * candidates.length)] : base[0]
      target = byId.get(pick) ?? null
    } else {
      const idx = cur ? base.indexOf(cur) : -1
      const targetId = idx > 0 ? base[idx - 1] : base[base.length - 1]
      target = byId.get(targetId) ?? null
    }
    if (target) playTrackId(target.id)
  }, [playTrackId, playableQueue])

  const setVolume = useCallback((v: number) => {
    cancelFade()
    setVolumeState(Math.min(1, Math.max(0, v)))
  }, [cancelFade])
  const setRepeat = useCallback((mode: RepeatMode) => setRepeatState(mode), [])
  const cycleRepeat = useCallback(() => {
    setRepeatState((prev) => (prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off'))
  }, [])
  const toggleShuffle = useCallback(() => setShuffle((v) => !v), [])

  const setEqBand = useCallback((band: 'low' | 'mid' | 'high', db: number) => {
    const value = Math.max(-12, Math.min(12, Math.round(db * 10) / 10))
    setEqState((prev) => {
      if (prev[band] === value) return prev
      return { ...prev, [band]: value }
    })
  }, [])
  const resetEq = useCallback(() => {
    setEqState({ low: 0, mid: 0, high: 0 })
  }, [])
  const setPlaybackRate = useCallback((rate: number) => {
    if (!Number.isFinite(rate)) return
    setPlaybackRateState(Math.max(0.5, Math.min(2, Math.round(rate * 100) / 100)))
  }, [])
  const setLyricOffset = useCallback((offset: number) => {
    if (!Number.isFinite(offset)) return
    setLyricOffsetState(Math.max(-5, Math.min(5, Math.round(offset * 10) / 10)))
  }, [])
  // 切换曲目时清空 A-B 循环点，避免旧循环范围作用到新曲目
  useEffect(() => {
    setAbLoop({ a: null, b: null })
    abLoopRef.current = { a: null, b: null }
  }, [currentTrackId])

  const setABLoopPoint = useCallback((point: 'a' | 'b') => {
    const audio = audioRef.current
    if (!audio) return
    const t = Number.isFinite(audio.currentTime) ? audio.currentTime : 0
    const prev = abLoopRef.current
    let next = prev
    if (point === 'a') {
      next = { a: t, b: prev.b !== null && prev.b > t ? prev.b : null }
    } else if (prev.a !== null && t > prev.a) {
      next = { a: prev.a, b: t }
    }
    if (next !== prev) {
      abLoopRef.current = next
      setAbLoop(next)
    }
  }, [])
  const clearABLoop = useCallback(() => {
    const next = { a: null, b: null }
    abLoopRef.current = next
    setAbLoop(next)
  }, [])
  const toggleFavorite = useCallback((id: string) => {
    if (!tracksRef.current.some((t) => t.id === id)) return
    setFavorites((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }, [])
  const toggleOnlyFavorites = useCallback(() => {
    const next = !onlyFavoritesRef.current
    onlyFavoritesRef.current = next
    setOnlyFavorites(next)
    if (next) {
      const favSet = new Set(favoritesRef.current)
      const currentId = currentTrackIdRef.current
      if (favSet.size > 0 && currentId && !favSet.has(currentId)) {
        const all = tracksRef.current
        const validQueue = queueIdsRef.current.filter((id) => all.some((t) => t.id === id))
        const base = validQueue.length > 0 ? validQueue : all.map((t) => t.id)
        const first = base.find((id) => favSet.has(id))
        if (first) {
          shouldPlayRef.current = !!audioRef.current && !audioRef.current.paused
          setCurrentTrackId(first)
        }
      }
    }
  }, [])

  const seek = useCallback((time: number) => {
    const audio = audioRef.current
    if (!audio) return
    audio.currentTime = time
    setCurrentTime(time)
  }, [])

  const getPosition = useCallback(() => audioRef.current?.currentTime ?? 0, [])

  const toggleDeck = useCallback(() => setDeckOpen((v) => !v), [])
  const toggleTranslation = useCallback(() => setShowTranslation((v) => !v), [])
  const toggleHeroViz = useCallback(() => setHeroViz((v) => !v), [])
  const toggleHeroGlow = useCallback(() => setHeroGlow((v) => !v), [])

  const addLocalFiles = useCallback((fileList: File[]) => {
    const audioFiles = fileList.filter((f) => SUPPORTED_EXT.test(f.name))
    const lrcFiles = fileList.filter((f) => /\.lrc$/i.test(f.name))
    if (audioFiles.length === 0) return
    const prevTracks = tracksRef.current
    const existingIds = new Set(prevTracks.map((t) => t.id))
    const newTracks: Track[] = []
    for (const file of audioFiles) {
      const id = `local:${file.name}:${file.size}`
      if (existingIds.has(id)) continue
      existingIds.add(id)
      const baseName = file.name.replace(/\.[^.]+$/, '')
      const lrcFile = lrcFiles.find((lf) => lf.name.replace(/\.lrc$/i, '') === baseName)
      newTracks.push({
        id,
        file: file.name,
        title: fileToTitle(file.name),
        lrcLines: [],
        hasLrc: false,
        lrcHasTime: false,
        metaLoaded: false,
        source: 'local',
        fileObj: file,
        objectUrl: URL.createObjectURL(file),
        lrcFileObj: lrcFile,
      })
      void saveLocalTrack({
        id,
        name: file.name,
        size: file.size,
        type: file.type,
        file,
        lrcName: lrcFile?.name,
        lrcType: lrcFile?.type,
        lrcBlob: lrcFile,
      }).catch((e: unknown) => {
        console.warn('[aether] 本地曲库保存失败（可能是浏览器配额不足）', e)
      })
    }
    if (newTracks.length === 0) return
    const nextTracks = [...prevTracks, ...newTracks]
    updateTracks(() => nextTracks)
    setCurrentTrackId((prev) => {
      if (prev && nextTracks.some((t) => t.id === prev)) return prev
      return newTracks[0].id
    })
  }, [updateTracks])

  const clearLocal = useCallback(() => {
    const prevTracks = tracksRef.current
    if (!prevTracks.some((t) => t.source === 'local')) return
    const currentId = currentTrackIdRef.current
    const currentIsLocal = prevTracks.some((t) => t.id === currentId && t.source === 'local')
    for (const t of prevTracks) {
      if (t.source !== 'local') continue
      if (t.objectUrl) URL.revokeObjectURL(t.objectUrl)
      if (t.coverUrl) revokeCoverUrl(t.coverUrl)
    }
    const scanTracks = prevTracks.filter((t) => t.source === 'scan')
    const removeIds = prevTracks.filter((t) => t.source === 'local').map((t) => t.id)
    updateTracks(() => scanTracks)
    setQueueIds((prev) => prev.filter((id) => !removeIds.includes(id)))
    void clearLocalTracks().catch(() => {})
    if (currentIsLocal) {
      shouldPlayRef.current = false
      audioRef.current?.pause()
      setCurrentTrackId(scanTracks[0]?.id ?? null)
    }
  }, [updateTracks])

  const removeLocalTrack = useCallback((id: string) => {
    const prevTracks = tracksRef.current
    const track = prevTracks.find((t) => t.id === id && t.source === 'local')
    if (!track) return
    if (track.objectUrl) URL.revokeObjectURL(track.objectUrl)
    if (track.coverUrl) revokeCoverUrl(track.coverUrl)
    const remaining = prevTracks.filter((t) => t.id !== id)
    updateTracks(() => remaining)
    setQueueIds((prev) => prev.filter((x) => x !== id))
    setFavorites((prev) => prev.filter((x) => x !== id))
    void deleteLocalTrack(id).catch(() => {})
    if (currentTrackIdRef.current === id) {
      shouldPlayRef.current = false
      audioRef.current?.pause()
      setCurrentTrackId(remaining.find((t) => t.source === 'scan')?.id ?? remaining[0]?.id ?? null)
    }
  }, [updateTracks])

  const addToQueue = useCallback((id: string) => {
    if (!tracksRef.current.some((t) => t.id === id)) return
    setQueueIds((prev) => (prev.includes(id) ? prev : [...prev, id]))
  }, [])

  const removeFromQueue = useCallback((id: string) => {
    setQueueIds((prev) => prev.filter((x) => x !== id))
  }, [])

  const setSleepTimer = useCallback((minutes: number | null) => {
    if (minutes === null || minutes <= 0) {
      setSleepEndsAt(null)
      setSleepRemaining(null)
      return
    }
    setSleepEndsAt(Date.now() + Math.round(minutes * 60 * 1000))
    setSleepRemaining(Math.round(minutes * 60))
  }, [])

  // 睡眠定时器：到点淡出并暂停
  useEffect(() => {
    if (sleepEndsAt === null) {
      setSleepRemaining(null)
      return
    }
    let finished = false
    const finish = () => {
      setSleepEndsAt(null)
      setSleepRemaining(null)
      const audio = audioRef.current
      if (!audio || audio.paused) return
      cancelFade()
      // 页面隐藏时 requestAnimationFrame 会被暂停，淡出永远走不完：
      // 此时直接暂停，保证锁屏 / 切后台时睡眠定时器仍然生效
      if (document.hidden) {
        audio.pause()
        return
      }
      const startVol = audio.volume
      const startAt = performance.now()
      const step = (now: number) => {
        const p = Math.min(1, (now - startAt) / 2500)
        audio.volume = Math.max(0, startVol * (1 - p))
        if (p < 1) {
          fadeRafRef.current = requestAnimationFrame(step)
        } else {
          fadeRafRef.current = 0
          audio.pause()
          audio.volume = volumeRef.current
        }
      }
      fadeRafRef.current = requestAnimationFrame(step)
    }
    const update = () => {
      const left = Math.max(0, Math.ceil((sleepEndsAt - Date.now()) / 1000))
      setSleepRemaining(left)
      if (left <= 0 && !finished) {
        finished = true
        finish()
      }
    }
    update()
    // 后台定时器可能被节流，回到前台时立刻校正剩余时间 / 到点暂停
    const onVisible = () => {
      if (!document.hidden) update()
    }
    document.addEventListener('visibilitychange', onVisible)
    const id = window.setInterval(update, 1000)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [sleepEndsAt, cancelFade])

  // 卸载时释放本地 object URL 与封面
  useEffect(() => {
    return () => {
      for (const t of tracksRef.current) {
        if (t.objectUrl) URL.revokeObjectURL(t.objectUrl)
      }
      revokeCoverUrls()
      cancelFade()
      audioRef.current?.pause()
    }
  }, [cancelFade])

  // ===== MediaSession：锁屏/通知栏/系统媒体控制 =====
  const currentCover = currentTrack?.coverUrl
  const currentTitle = currentTrack?.title ?? ''
  const currentArtist = currentTrack?.artist ?? ''
  const currentAlbum = currentTrack?.album ?? ''
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return
    try {
      if (!currentTrack || typeof MediaMetadata === 'undefined') {
        navigator.mediaSession.metadata = null
        return
      }
      const fallbackIcon = new URL(`${import.meta.env.BASE_URL}icon-512.png`, window.location.href).href
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentTitle || 'AETHER',
        artist: currentArtist || 'AETHER · 信号台',
        album: currentAlbum || '',
        artwork: [
          {
            src: currentCover || fallbackIcon,
            sizes: '512x512',
            type: currentCover ? 'image/jpeg' : 'image/png',
          },
        ],
      })
    } catch {
      /* ignore */
    }
  }, [currentTrack, currentTitle, currentArtist, currentAlbum, currentCover])

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return
    try {
      navigator.mediaSession.playbackState = playing ? 'playing' : 'paused'
    } catch {
      /* ignore */
    }
  }, [playing])

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return
    const ms = navigator.mediaSession
    const safeSet = (action: MediaSessionAction, handler: MediaSessionActionHandler | null) => {
      try {
        ms.setActionHandler(action, handler)
      } catch {
        /* 某些浏览器不支持个别 action */
      }
    }
    safeSet('play', () => {
      if (audioRef.current?.paused) togglePlay()
    })
    safeSet('pause', () => {
      if (audioRef.current && !audioRef.current.paused) togglePlay()
    })
    safeSet('nexttrack', next)
    safeSet('previoustrack', prev)
    safeSet('seekto', (details) => {
      if (typeof details.seekTime === 'number') seek(details.seekTime)
    })
    safeSet('seekbackward', (details) => {
      const audio = audioRef.current
      if (audio) seek(Math.max(0, audio.currentTime - (details.seekOffset ?? 10)))
    })
    safeSet('seekforward', (details) => {
      const audio = audioRef.current
      if (audio) seek(Math.min(audio.duration || Infinity, audio.currentTime + (details.seekOffset ?? 10)))
    })
    return () => {
      safeSet('play', null)
      safeSet('pause', null)
      safeSet('nexttrack', null)
      safeSet('previoustrack', null)
      safeSet('seekto', null)
      safeSet('seekbackward', null)
      safeSet('seekforward', null)
    }
  }, [togglePlay, next, prev, seek])

  // 主 Context 不包含每秒 / timeupdate 更新的 currentTime 与 sleepRemaining，
  // 通过依赖列表缓存引用，让播放进度更新只重渲染真正读取时间的组件。
  const value = useMemo<MusicState>(
    () => ({
      tracks,
      currentTrack,
      queueIds,
      queue,
      loading,
      error,
      currentTrackId,
      playing,
      volume,
      repeat,
      shuffle,
      duration,
      currentLrc,
      hasLrc,
      hasTimedLrc,
      analyser,
      deckOpen,
      vizMode,
      showTranslation,
      heroViz,
      heroGlow,
      getPosition,
      eq,
      setEqBand,
      resetEq,
      playbackRate,
      setPlaybackRate,
      lyricOffset,
      setLyricOffset,
      abLoop,
      setABLoopPoint,
      clearABLoop,
      favorites,
      toggleFavorite,
      onlyFavorites,
      toggleOnlyFavorites,
      selectTrack,
      togglePlay,
      next,
      prev,
      setVolume,
      setRepeat,
      cycleRepeat,
      toggleShuffle,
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
      removeLocalTrack,
      addToQueue,
      removeFromQueue,
      setSleepTimer,
    }),
    [
      tracks,
      currentTrack,
      queueIds,
      queue,
      loading,
      error,
      currentTrackId,
      playing,
      volume,
      repeat,
      shuffle,
      duration,
      currentLrc,
      hasLrc,
      hasTimedLrc,
      analyser,
      deckOpen,
      vizMode,
      showTranslation,
      heroViz,
      heroGlow,
      getPosition,
      eq,
      setEqBand,
      resetEq,
      playbackRate,
      setPlaybackRate,
      lyricOffset,
      setLyricOffset,
      abLoop,
      setABLoopPoint,
      clearABLoop,
      favorites,
      toggleFavorite,
      onlyFavorites,
      toggleOnlyFavorites,
      selectTrack,
      togglePlay,
      next,
      prev,
      setVolume,
      setRepeat,
      cycleRepeat,
      toggleShuffle,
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
      removeLocalTrack,
      addToQueue,
      removeFromQueue,
      setSleepTimer,
    ],
  )
  const timeValue = useMemo<MusicTimeState>(
    () => ({ currentTime, sleepRemaining }),
    [currentTime, sleepRemaining],
  )
  return (
    <Ctx.Provider value={value}>
      <TimeCtx.Provider value={timeValue}>{children}</TimeCtx.Provider>
    </Ctx.Provider>
  )
}

export function useMusic(): MusicState {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useMusic must be used within MusicProvider')
  return ctx
}

export function useMusicTime(): MusicTimeState {
  const ctx = useContext(TimeCtx)
  if (!ctx) throw new Error('useMusicTime must be used within MusicProvider')
  return ctx
}
