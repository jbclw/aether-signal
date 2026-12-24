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
import { dateKey } from '../lib/focus'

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
  const [duration, setDurationStored] = useLocalStorage<number>('aether.focus.dur', 25 * 60)
  const [remaining, setRemaining] = useState<number>(() => duration)
  const remainingRef = useRef(remaining)
  remainingRef.current = remaining
  const [running, setRunning] = useState(false)
  const [rounds, setRounds] = useLocalStorage<number>('aether.focus.rounds', 0)
  const [history, setHistory] = useLocalStorage<Record<string, number>>(
    'aether.focus.history',
    {},
  )
  const [fullscreen, setFullscreen] = useState(false)
  const [goalStored, setGoalStored] = useLocalStorage<number>('aether.focus.goal', 60)
  const goalMinutes = Number.isFinite(goalStored)
    ? Math.max(15, Math.min(480, Math.round(goalStored)))
    : 60
  const [autoCycle, setAutoCycleStored] = useLocalStorage<boolean>('aether.focus.auto', false)
  const [summaryOpen, setSummaryOpen] = useState(false)
  const endRef = useRef(0)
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
      const left = Math.max(0, Math.round((endRef.current - Date.now()) / 1000))
      setRemaining(left)
      if (left <= 0) {
        setRunning(false)
        if (mode === 'focus') {
          setRounds((r) => r + 1)
          setHistory((prev) => {
            const key = dateKey(new Date())
            return { ...prev, [key]: (prev[key] ?? 0) + Math.max(1, Math.round(duration)) }
          })
          const taskId = tasksRef.current.activeTaskId
          if (taskId) tasksRef.current.addFocusSeconds(taskId, Math.max(1, Math.round(duration)))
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
      timer = window.setTimeout(tick, 250)
    }
    let timer = window.setTimeout(tick, 250)
    return () => window.clearTimeout(timer)
  }, [running, mode, duration, lang, setRounds, setHistory, notifyFinished, setStoredMode, setDurationStored])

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

  const begin = useCallback((seconds: number) => {
    clearAutoTimer()
    setSummaryOpen(false)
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
    setRemaining(left)
    setRunning(false)
    playRef.current('click')
  }, [running, clearAutoTimer])

  const toggle = useCallback(() => {
    if (running) pause()
    else start()
  }, [running, pause, start])

  const reset = useCallback(() => {
    clearAutoTimer()
    setSummaryOpen(false)
    setRunning(false)
    setRemaining(duration)
    playRef.current('click')
  }, [duration, clearAutoTimer])

  const setDuration = useCallback((seconds: number) => {
    clearAutoTimer()
    const secs = clampSeconds(seconds)
    setDurationStored(secs)
    setRunning(false)
    setRemaining(secs)
  }, [setDurationStored, clearAutoTimer])

  const setMode = useCallback((m: FocusMode) => {
    clearAutoTimer()
    const nextMode: FocusMode = m === 'break' ? 'break' : 'focus'
    const secs = (nextMode === 'focus' ? 25 : 5) * 60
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
    begin(secs)
    return true
  }, [setStoredMode, setDurationStored, begin, clearAutoTimer])

  const startForTask = useCallback((taskId: string) => {
    tasksRef.current.setActiveTaskId(taskId)
    const secs = mode === 'focus' && duration >= 60 ? duration : 25 * 60
    clearAutoTimer()
    setStoredMode('focus')
    setDurationStored(secs)
    begin(secs)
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
