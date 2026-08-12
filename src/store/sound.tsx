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

/**
 * 音效名称：每个对应一种合成音色
 */
export type SoundName =
  | 'click' // 按钮点击：短促 tick
  | 'toggle' // 开关切换：轻 pop
  | 'open' // 面板打开：上扬
  | 'close' // 面板关闭：下沉
  | 'success' // 计时器完成：和弦
  | 'accent' // 主题色切换：铃声

interface SoundState {
  /** 总开关，默认关闭（避免打扰） */
  enabled: boolean
  /** 0~1 音量 */
  volume: number
  setEnabled: (v: boolean) => void
  toggle: () => void
  setVolume: (v: number) => void
  /** 播放指定音效；若未启用则静默跳过 */
  play: (name: SoundName) => void
}

const Ctx = createContext<SoundState | null>(null)

const STORAGE_KEY = 'aether.sound.v1'

interface Stored {
  enabled: boolean
  volume: number
}

function readStored(): Stored {
  const fallback: Stored = { enabled: false, volume: 0.6 }
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return fallback
    return { ...fallback, ...JSON.parse(raw) }
  } catch {
    return fallback
  }
}

export function SoundProvider({ children }: { children: ReactNode }) {
  const initial = useMemo(readStored, [])
  const [enabled, setEnabledState] = useState<boolean>(initial.enabled)
  const [volume, setVolumeState] = useState<number>(initial.volume)
  const ctxRef = useRef<AudioContext | null>(null)

  // 持久化
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ enabled, volume }))
    } catch {
      /* ignore */
    }
  }, [enabled, volume])

  /** 懒加载 AudioContext，首次调用时创建（满足浏览器自动播放策略） */
  const getCtx = useCallback((): AudioContext | null => {
    if (typeof window === 'undefined') return null
    if (!ctxRef.current) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext
      if (!AC) return null
      ctxRef.current = new AC()
    }
    // Safari 会把 ctx 挂起，每次播放前尝试 resume
    if (ctxRef.current.state === 'suspended') {
      void ctxRef.current.resume().catch(() => {})
    }
    return ctxRef.current
  }, [])

  // 页面可见性恢复时，重新 resume（Safari 后台挂起）
  useEffect(() => {
    if (!enabled) return
    const onVis = () => {
      if (document.visibilityState === 'visible') {
        const ctx = ctxRef.current
        if (ctx && ctx.state === 'suspended') void ctx.resume().catch(() => {})
      }
    }
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [enabled])

  /** 合成单音：振荡器 + 增益包络 */
  const tone = useCallback(
    (
      ctx: AudioContext,
      opts: {
        freq: number
        type?: OscillatorType
        gain?: number
        attack?: number
        decay?: number
        delay?: number
      },
    ) => {
      const {
        freq,
        type = 'sine',
        gain = 0.18,
        attack = 0.005,
        decay = 0.18,
        delay = 0,
      } = opts
      const t0 = ctx.currentTime + delay
      const osc = ctx.createOscillator()
      const g = ctx.createGain()
      osc.type = type
      osc.frequency.setValueAtTime(freq, t0)
      osc.connect(g)
      g.connect(ctx.destination)
      g.gain.setValueAtTime(0.0001, t0)
      g.gain.exponentialRampToValueAtTime(gain * volume, t0 + attack)
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + decay)
      osc.start(t0)
      osc.stop(t0 + attack + decay + 0.02)
    },
    [volume],
  )

  const play = useCallback(
    (name: SoundName) => {
      if (!enabled) return
      const ctx = getCtx()
      if (!ctx) return

      switch (name) {
        case 'click':
          // 短促高频 tick
          tone(ctx, { freq: 880, type: 'triangle', gain: 0.12, decay: 0.06 })
          break
        case 'toggle':
          // 轻柔 pop：双音叠加
          tone(ctx, { freq: 520, type: 'sine', gain: 0.14, decay: 0.1 })
          tone(ctx, { freq: 780, type: 'sine', gain: 0.08, decay: 0.14, delay: 0.02 })
          break
        case 'open':
          // 上扬：从 440 滑到 880
          tone(ctx, { freq: 440, type: 'sine', gain: 0.14, decay: 0.18 })
          tone(ctx, { freq: 660, type: 'sine', gain: 0.12, decay: 0.22, delay: 0.06 })
          tone(ctx, { freq: 880, type: 'sine', gain: 0.1, decay: 0.28, delay: 0.12 })
          break
        case 'close':
          // 下沉：从 660 滑到 330
          tone(ctx, { freq: 660, type: 'sine', gain: 0.12, decay: 0.16 })
          tone(ctx, { freq: 495, type: 'sine', gain: 0.1, decay: 0.2, delay: 0.06 })
          tone(ctx, { freq: 330, type: 'sine', gain: 0.1, decay: 0.26, delay: 0.12 })
          break
        case 'success':
          // 完成提示：三音和弦
          tone(ctx, { freq: 523.25, type: 'sine', gain: 0.14, decay: 0.5 })
          tone(ctx, { freq: 659.25, type: 'sine', gain: 0.12, decay: 0.55, delay: 0.04 })
          tone(ctx, { freq: 783.99, type: 'sine', gain: 0.1, decay: 0.7, delay: 0.08 })
          break
        case 'accent':
          // 主题色切换：铃声（高八度）
          tone(ctx, { freq: 1320, type: 'sine', gain: 0.12, decay: 0.35 })
          tone(ctx, { freq: 1760, type: 'sine', gain: 0.08, decay: 0.4, delay: 0.05 })
          break
      }
    },
    [enabled, getCtx, tone],
  )

  const setEnabled = useCallback((v: boolean) => {
    setEnabledState(v)
    // 首次启用时立即初始化 AudioContext（此时一定有用户手势）
    if (v) {
      const ctx = getCtx()
      if (ctx && ctx.state === 'suspended') void ctx.resume().catch(() => {})
    }
  }, [getCtx])

  const toggle = useCallback(() => setEnabled(!enabled), [enabled, setEnabled])
  const setVolume = useCallback((v: number) => setVolumeState(v), [])

  const value: SoundState = { enabled, volume, setEnabled, toggle, setVolume, play }

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useSound(): SoundState {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useSound must be used within SoundProvider')
  return ctx
}
