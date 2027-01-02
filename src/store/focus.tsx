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
import { useLocalStorage } from '../hooks/useLocalStorage'
import { useSound } from './sound'
import { useTasks } from './tasks'
import { useSynth } from './synth'
import { translate, useI18n } from './i18n'
import { formatDuration } from '../lib/utils'
import {
  allocateFocusByTask,
  clampFocusDuration,
  dateKey,
  sanitizeFocusHistory,
  sanitizeFocusRounds,
  type FocusSegment,
} from '../lib/focus'
import {
  readFocusSession,
  restoreFocusSession,
  writeFocusSession,
  type FocusSessionRecord,
} from '../lib/focusSession'

export type FocusMode = 'focus' | 'break'

interface FocusTimeState {
  remaining: number
}

interface FocusState {
  mode: FocusMode
  duration: number
  running: boolean
  rounds: number
  history: Record<string, number>
  fullscreen: boolean
  /** 每日专注目标（分钟） */
  goalMinutes: number
  setGoalMinutes: (minutes: number) => void
  /** 番茄钟自动循环：专注 → 短休 → 专注 */
  autoCycle: boolean
  toggleAutoCycle: () => void
  /** 专注结束总结弹层是否打开 */
  summaryOpen: boolean
  dismissSummary: () => void
  /** 用指定任务开始专注 */
  startForTask: (taskId: string) => void
  setMode: (m: FocusMode) => void
  setDuration: (seconds: number) => void
  start: () => void
  pause: () => void
  toggle: () => void
  reset: () => void
  startWithMinutes: (minutes: number) => boolean
  setFullscreen: (v: boolean) => void
  resetRounds: () => void
}

const Ctx = createContext<FocusState | null>(null)
const TimeCtx = createContext<FocusTimeState | null>(null)

interface WakeLockSentinelLike {
  release: () => Promise<void>
}

function getWakeLock(): { request: (type: 'screen') => Promise<WakeLockSentinelLike> } | null {
  const nav = navigator as Navigator & {
    wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinelLike> }
  }
  return nav.wakeLock ?? null
}

function requestNotifyPermission() {
  try {
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      void Notification.requestPermission().catch(() => {})
    }
  } catch {
    /* ignore */
  }
}

function clampSeconds(seconds: number): number {
  return Math.max(60, Math.min(180 * 60, Math.round(seconds)))
}

export function FocusProvider({ children }: { children: ReactNode }) {
  const [storedMode, setStoredMode] = useLocalStorage<FocusMode>('aether.focus.mode', 'focus')
  const mode: FocusMode = storedMode === 'break' ? 'break' : 'focus'
  const [storedDuration, setDurationStored] = useLocalStorage<number>('aether.focus.dur', 25 * 60)
  // 本地存储可能被旧版本或手工改为非法值：读取时统一钳制到 60 秒 ~ 180 分钟
  const duration = clampFocusDuration(storedDuration)
  // 刷新 / 重开 PWA 后恢复上次未结束的专注会话（读取一次）
  const [restored] = useState(() => restoreFocusSession(readFocusSession(), Date.now()))
  const [remaining, setRemaining] = useState<number>(() =>
    restored ? restored.remaining : duration,
  )
  const remainingRef = useRef(remaining)
  remainingRef.current = remaining
  const [running, setRunning] = useState(() => restored?.running ?? false)
  const [rawRounds, setRounds] = useLocalStorage<number>('aether.focus.rounds', 0)
  const rounds = sanitizeFocusRounds(rawRounds)
  const [rawHistory, setHistory] = useLocalStorage<Record<string, number>>(
    'aether.focus.history',
    {},
  )
  // 历史仅保留 YYYY-MM-DD 键与非负秒数，过滤异常条目
  const history = useMemo(() => sanitizeFocusHistory(rawHistory), [rawHistory])
  const [fullscreen, setFullscreen] = useState(false)
  const [goalStored, setGoalStored] = useLocalStorage<number>('aether.focus.goal', 60)
  const goalMinutes = Number.isFinite(goalStored)
    ? Math.max(15, Math.min(480, Math.round(goalStored)))
    : 60
  const [autoCycle, setAutoCycleStored] = useLocalStorage<boolean>('aether.focus.auto', false)
  const [summaryOpen, setSummaryOpen] = useState(false)
  const endRef = useRef(restored?.running && restored.endsAt ? restored.endsAt : 0)
  const sound = useSound()
  const tasks = useTasks()
  const synth = useSynth()
  const synthRef = useRef(synth)
  useEffect(() => {
    synthRef.current = synth
  }, [synth])
  const autoSynthRef = useRef(false)
  const tasksRef = useRef(tasks)
  useEffect(() => {
    tasksRef.current = tasks
  }, [tasks])
  // 本轮专注的任务时间分段：切换任务时把已过去的时长记到旧任务上，结束时按比例分配整轮时长
  const attrTaskRef = useRef<string | null>(restored ? restored.taskId : tasks.activeTaskId)
  const attrSinceRef = useRef<number | null>(
    restored && restored.running ? restored.since : null,
  )
  const attrSegmentsRef = useRef<FocusSegment[]>(restored ? restored.segments : [])
  const flushAttribution = useCallback((now = Date.now()) => {
    const since = attrSinceRef.current
    if (since === null) return
    attrSinceRef.current = now
    if (now <= since) return
    attrSegmentsRef.current.push({ taskId: attrTaskRef.current, ms: now - since })
  }, [])
  useEffect(() => {
    if (attrTaskRef.current === tasks.activeTaskId) return
    flushAttribution()
    attrTaskRef.current = tasks.activeTaskId
  }, [tasks.activeTaskId, flushAttribution])
  useEffect(() => {
    if (running && mode === 'focus') {
      // 恢复的会话沿用持久化的起点，把离线期间的时间也算回原任务
      if (attrSinceRef.current === null) {
        attrSinceRef.current = Date.now()
        attrTaskRef.current = tasksRef.current.activeTaskId
      }
    } else {
      flushAttribution()
      attrSinceRef.current = null
    }
  }, [running, mode, flushAttribution])
  const modeRef = useRef(mode)
  const durationRef = useRef(duration)
  const runningRef = useRef(running)
  useEffect(() => {
    modeRef.current = mode
    durationRef.current = duration
    runningRef.current = running
  }, [mode, duration, running])
  /** 把当前会话写入 localStorage，供刷新 / 重开 PWA 后恢复 */
  const persistSession = useCallback((overrides: Partial<FocusSessionRecord> = {}) => {
    const record: FocusSessionRecord = {
      v: 1,
      mode: overrides.mode ?? modeRef.current,
      duration: overrides.duration ?? durationRef.current,
      running: overrides.running ?? runningRef.current,
      endsAt:
        overrides.endsAt !== undefined
          ? overrides.endsAt
          : runningRef.current
            ? endRef.current
            : null,
      remaining: overrides.remaining ?? remainingRef.current,
      taskId: overrides.taskId !== undefined ? overrides.taskId : attrTaskRef.current,
      since: overrides.since !== undefined ? overrides.since : attrSinceRef.current,
      segments: overrides.segments ?? attrSegmentsRef.current,
    }
    writeFocusSession(record)
  }, [])
  const restoredAppliedRef = useRef(false)
  useEffect(() => {
    if (!restored || restoredAppliedRef.current) return
    restoredAppliedRef.current = true
    setStoredMode(restored.mode)
    if (restored.mode === 'focus' && restored.duration >= 60) {
      lastFocusDurationRef.current = restored.duration
    }
    if (restored.duration !== durationRef.current) setDurationStored(restored.duration)
    if (restored.completed) {
      // 页面关闭期间专注已结束：补记这一轮（历史 + 任务时长 + 总结弹层）
      const totalSecs = Math.max(1, Math.round(restored.duration))
      const finishedAt = restored.completedAt ?? Date.now()
      setRounds((r) => sanitizeFocusRounds(r) + 1)
      setHistory((prev) => {
        const clean = sanitizeFocusHistory(prev)
        const key = dateKey(new Date(finishedAt))
        return { ...clean, [key]: (clean[key] ?? 0) + totalSecs }
      })
      const ids = Object.keys(restored.allocations)
      for (const id of ids) tasksRef.current.addFocusSeconds(id, restored.allocations[id])
      attrSegmentsRef.current = []
      attrSinceRef.current = null
      setRunning(false)
      setRemaining(0)
      writeFocusSession(null)
      setSummaryOpen(true)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restored])
  const lastFocusDurationRef = useRef(mode === 'focus' ? duration : 25 * 60)
  const autoCycleRef = useRef(autoCycle)
  const autoTimerRef = useRef(0)
  const clearAutoTimer = useCallback(() => {
    if (autoTimerRef.current) {
      window.clearTimeout(autoTimerRef.current)
      autoTimerRef.current = 0
    }
  }, [])
  useEffect(() => {
    autoCycleRef.current = autoCycle
  }, [autoCycle])
  useEffect(() => {
    if (mode === 'focus' && duration >= 60) lastFocusDurationRef.current = duration
  }, [mode, duration])
  useEffect(() => () => clearAutoTimer(), [clearAutoTimer])
  const { lang } = useI18n()
  const playRef = useRef(sound.play)
  useEffect(() => {
    playRef.current = sound.play
  }, [sound.play])

  const baseTitleRef = useRef(document.title)

  const notifyFinished = useCallback(() => {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return
    try {
      new Notification(translate('focus.finishedTitle', lang), {
        body: translate('focus.finishedDesc', lang),
        icon: `${import.meta.env.BASE_URL}icon-192.png`,
        tag: 'aether-focus',
      })
    } catch {
      /* ignore */
    }
  }, [lang])

  // 计时器：基于时间戳，避免后台节流偏差
  useEffect(() => {
    if (!running) return
    const tick = () => {
      const now = Date.now()
      // 先把距离上次 tick 的时间记到当前关联任务上，再判断是否到点
      flushAttribution(now)
      const left = Math.max(0, Math.round((endRef.current - now) / 1000))
      setRemaining(left)
      if (left <= 0) {
        setRunning(false)
        writeFocusSession(null)
        if (mode === 'focus') {
          setRounds((r) => sanitizeFocusRounds(r) + 1)
          setHistory((prev) => {
            const clean = sanitizeFocusHistory(prev)
            const key = dateKey(new Date())
            return { ...clean, [key]: (clean[key] ?? 0) + Math.max(1, Math.round(duration)) }
          })
          const totalSecs = Math.max(1, Math.round(duration))
          const segments = attrSegmentsRef.current
          const allocations = allocateFocusByTask(segments, totalSecs)
          const ids = Object.keys(allocations)
          if (ids.length > 0) {
            for (const id of ids) tasksRef.current.addFocusSeconds(id, allocations[id])
          } else if (segments.length === 0) {
            const taskId = tasksRef.current.activeTaskId
            if (taskId) tasksRef.current.addFocusSeconds(taskId, totalSecs)
          }
          attrSegmentsRef.current = []
          attrSinceRef.current = null
          notifyFinished()
          setSummaryOpen(true)
        }
        playRef.current('success')
        if (autoCycleRef.current) {
          const nextMode: FocusMode = mode === 'focus' ? 'break' : 'focus'
          const nextSecs = nextMode === 'focus' ? Math.max(60, lastFocusDurationRef.current) : 5 * 60
          autoTimerRef.current = window.setTimeout(() => {
            autoTimerRef.current = 0
            setStoredMode(nextMode)
            setDurationStored(nextSecs)
            setRemaining(nextSecs)
            endRef.current = Date.now() + nextSecs * 1000
            setRunning(true)
          }, 1500)
        }
        return
      }
      // 每秒随 tick 持久化会话：刷新 / 重开 PWA 后可恢复剩余时间与任务分段
      persistSession({
        running: true,
        mode,
        duration,
        endsAt: endRef.current,
        remaining: left,
      })
      timer = window.setTimeout(tick, 250)
    }
    let timer = window.setTimeout(tick, 250)
    return () => window.clearTimeout(timer)
  }, [running, mode, duration, lang, setRounds, setHistory, notifyFinished, setStoredMode, setDurationStored, flushAttribution, persistSession])

  // 标题栏/标签页倒计时
  useEffect(() => {
    if (running) {
      const label = translate(mode === 'focus' ? 'focus.modeFocus' : 'focus.modeBreak', lang)
      document.title = `${formatDuration(remaining)} · ${label} · AETHER`
    } else {
      document.title = baseTitleRef.current
    }
  }, [running, remaining, mode, lang])

  useEffect(() => {
    return () => {
      document.title = baseTitleRef.current
    }
  }, [])

  // 手机专注时保持屏幕常亮（Wake Lock），暂停/隐藏页面自动释放
  useEffect(() => {
    let sentinel: WakeLockSentinelLike | null = null
    let cancelled = false
    const release = () => {
      if (sentinel) {
        void sentinel.release().catch(() => {})
        sentinel = null
      }
    }
    const request = async () => {
      if (sentinel || cancelled) return
      const wl = getWakeLock()
      if (!wl) return
      try {
        const s = await wl.request('screen')
        if (cancelled || !running || mode !== 'focus') {
          void s.release().catch(() => {})
          return
        }
        sentinel = s
      } catch {
        /* 不支持或被拒绝时静默降级 */
      }
    }
    const onVisible = () => {
      if (document.hidden) release()
      else if (running && mode === 'focus') void request()
    }
    if (running && mode === 'focus' && !document.hidden) void request()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      cancelled = true
      release()
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [running, mode])

  // 专注背景声：Synth 的 focusBackground 开启时，随专注自动开始 / 结束
  const focusBackground = synth.settings.focusBackground
  useEffect(() => {
    const api = synthRef.current
    if (!focusBackground) {
      if (autoSynthRef.current) {
        autoSynthRef.current = false
        api.stop()
      }
      return
    }
    const should = running && mode === 'focus' && sound.enabled
    if (should) {
      if (!api.playing) {
        if (api.start()) autoSynthRef.current = true
      }
    } else if (autoSynthRef.current) {
      autoSynthRef.current = false
      api.stop()
    }
  }, [focusBackground, running, mode, sound.enabled])

  const begin = useCallback((seconds: number, fresh = false) => {
    clearAutoTimer()
    setSummaryOpen(false)
    if (fresh) {
      // 新一轮专注：清空上一轮残留的任务分段
      attrSegmentsRef.current = []
      attrTaskRef.current = tasksRef.current.activeTaskId
      attrSinceRef.current = Date.now()
    }
    endRef.current = Date.now() + seconds * 1000
    setRemaining(seconds)
    setRunning(true)
    playRef.current('click')
    requestNotifyPermission()
  }, [clearAutoTimer])

  const start = useCallback(() => {
    if (running) return
    begin(remainingRef.current > 0 ? remainingRef.current : duration)
  }, [running, duration, begin])

  const pause = useCallback(() => {
    if (!running) return
    clearAutoTimer()
    const left = Math.max(0, Math.round((endRef.current - Date.now()) / 1000))
    flushAttribution()
    attrSinceRef.current = null
    setRemaining(left)
    setRunning(false)
    persistSession({
      running: false,
      endsAt: null,
      remaining: left,
      since: null,
    })
    playRef.current('click')
  }, [running, clearAutoTimer, flushAttribution, persistSession])

  const toggle = useCallback(() => {
    if (running) pause()
    else start()
  }, [running, pause, start])

  const reset = useCallback(() => {
    clearAutoTimer()
    setSummaryOpen(false)
    attrSegmentsRef.current = []
    attrSinceRef.current = null
    writeFocusSession(null)
    setRunning(false)
    setRemaining(duration)
    playRef.current('click')
  }, [duration, clearAutoTimer])

  const setDuration = useCallback((seconds: number) => {
    clearAutoTimer()
    const secs = clampSeconds(seconds)
    attrSegmentsRef.current = []
    attrSinceRef.current = null
    writeFocusSession(null)
    setDurationStored(secs)
    setRunning(false)
    setRemaining(secs)
  }, [setDurationStored, clearAutoTimer])

  const setMode = useCallback((m: FocusMode) => {
    clearAutoTimer()
    const nextMode: FocusMode = m === 'break' ? 'break' : 'focus'
    const secs = (nextMode === 'focus' ? 25 : 5) * 60
    attrSegmentsRef.current = []
    attrSinceRef.current = null
    writeFocusSession(null)
    setStoredMode(nextMode)
    setDurationStored(secs)
    setRunning(false)
    setRemaining(secs)
  }, [setStoredMode, setDurationStored, clearAutoTimer])

  const setGoalMinutes = useCallback((minutes: number) => {
    if (!Number.isFinite(minutes)) return
    setGoalStored(Math.max(15, Math.min(480, Math.round(minutes))))
  }, [setGoalStored])

  const toggleAutoCycle = useCallback(() => {
    clearAutoTimer()
    setAutoCycleStored((v) => !v)
  }, [clearAutoTimer, setAutoCycleStored])

  const dismissSummary = useCallback(() => setSummaryOpen(false), [])

  const resetRounds = useCallback(() => {
    setRounds(0)
    playRef.current('click')
  }, [setRounds])

  const startWithMinutes = useCallback((minutes: number) => {
    const m = Math.round(minutes)
    if (!Number.isFinite(m) || m < 1 || m > 180) return false
    clearAutoTimer()
    const secs = m * 60
    setStoredMode('focus')
    setDurationStored(secs)
    begin(secs, true)
    return true
  }, [setStoredMode, setDurationStored, begin, clearAutoTimer])

  const startForTask = useCallback((taskId: string) => {
    tasksRef.current.setActiveTaskId(taskId)
    const secs = mode === 'focus' && duration >= 60 ? duration : 25 * 60
    clearAutoTimer()
    setStoredMode('focus')
    setDurationStored(secs)
    begin(secs, true)
  }, [mode, duration, setStoredMode, setDurationStored, begin, clearAutoTimer])

  // 主 Context 不包含每秒变化的 remaining，保持引用稳定，避免无关模块每秒重渲染
  const value = useMemo<FocusState>(
    () => ({
      mode,
      duration,
      running,
      rounds,
      history,
      fullscreen,
      goalMinutes,
      setGoalMinutes,
      autoCycle,
      toggleAutoCycle,
      summaryOpen,
      dismissSummary,
      startForTask,
      setMode,
      setDuration,
      start,
      pause,
      toggle,
      reset,
      startWithMinutes,
      setFullscreen,
      resetRounds,
    }),
    [
      mode,
      duration,
      running,
      rounds,
      history,
      fullscreen,
      goalMinutes,
      setGoalMinutes,
      autoCycle,
      toggleAutoCycle,
      summaryOpen,
      dismissSummary,
      startForTask,
      setMode,
      setDuration,
      start,
      pause,
      toggle,
      reset,
      startWithMinutes,
      setFullscreen,
      resetRounds,
    ],
  )
  const timeValue = useMemo<FocusTimeState>(() => ({ remaining }), [remaining])
  return (
    <Ctx.Provider value={value}>
      <TimeCtx.Provider value={timeValue}>{children}</TimeCtx.Provider>
    </Ctx.Provider>
  )
}

export function useFocus(): FocusState {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useFocus must be used within FocusProvider')
  return ctx
}

export function useFocusTime(): FocusTimeState {
  const ctx = useContext(TimeCtx)
  if (!ctx) throw new Error('useFocusTime must be used within FocusProvider')
  return ctx
}
