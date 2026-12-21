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

export type SoundName =
  | 'click'
  | 'toggle'
  | 'open'
  | 'close'
  | 'success'
  | 'accent'

export type NoiseType = 'off' | 'white' | 'pink' | 'brown' | 'rain'

interface SoundState {
  /** 总开关，默认关闭（避免打扰） */
  enabled: boolean
  /** SFX 0~1 音量 */
  volume: number
  noiseType: NoiseType
  noiseVolume: number
  /** 第二层噪声（与主噪声混合；off 表示不使用） */
  noiseTypeB: NoiseType
  /** 第二层噪声相对主噪声的音量比例 0..1 */
  noiseMix: number
  setEnabled: (v: boolean) => void
  toggle: () => void
  setVolume: (v: number) => void
  setNoiseType: (t: NoiseType) => void
  setNoiseVolume: (v: number) => void
  setNoiseTypeB: (t: NoiseType) => void
  setNoiseMix: (v: number) => void
  /** 播放指定音效；若未启用则静默跳过 */
  play: (name: SoundName) => void
}

const Ctx = createContext<SoundState | null>(null)
const STORAGE_KEY = 'aether.sound.v1'
const NOISE_TYPES: NoiseType[] = ['off', 'white', 'pink', 'brown', 'rain']

interface Stored {
  enabled: boolean
  volume: number
  noiseType: NoiseType
  noiseVolume: number
  noiseTypeB: NoiseType
  noiseMix: number
}

interface NoiseLayer {
  source: AudioBufferSourceNode
  gain: GainNode
  scale: number
}

type ActiveNoiseType = Exclude<NoiseType, 'off'>

/** 本地真实录音素材（public/noises），由 Wikimedia Commons 的 CC0 / CC BY / 公有领域素材裁剪循环而来 */
const NOISE_FILES: Record<ActiveNoiseType, string> = {
  white: 'noises/white.mp3',
  pink: 'noises/pink.mp3',
  brown: 'noises/brown.mp3',
  rain: 'noises/rain.mp3',
}

function readStored(): Stored {
  const fallback: Stored = {
    enabled: false,
    volume: 0.6,
    noiseType: 'off',
    noiseVolume: 0.5,
    noiseTypeB: 'off',
    noiseMix: 0.5,
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return fallback
    const parsed = JSON.parse(raw) as Partial<Stored>
    return {
      enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : fallback.enabled,
      volume:
        typeof parsed.volume === 'number' && Number.isFinite(parsed.volume)
          ? Math.min(1, Math.max(0, parsed.volume))
          : fallback.volume,
      noiseType: NOISE_TYPES.includes(parsed.noiseType as NoiseType)
        ? (parsed.noiseType as NoiseType)
        : fallback.noiseType,
      noiseVolume:
        typeof parsed.noiseVolume === 'number' && Number.isFinite(parsed.noiseVolume)
          ? Math.min(1, Math.max(0, parsed.noiseVolume))
          : fallback.noiseVolume,
      noiseTypeB: NOISE_TYPES.includes(parsed.noiseTypeB as NoiseType)
        ? (parsed.noiseTypeB as NoiseType)
        : fallback.noiseTypeB,
      noiseMix:
        typeof parsed.noiseMix === 'number' && Number.isFinite(parsed.noiseMix)
          ? Math.min(1, Math.max(0, parsed.noiseMix))
          : fallback.noiseMix,
    }
  } catch {
    return fallback
  }
}

export function SoundProvider({ children }: { children: ReactNode }) {
  const initial = useMemo(readStored, [])
  const [enabled, setEnabledState] = useState<boolean>(initial.enabled)
  const [volume, setVolumeState] = useState<number>(initial.volume)
  const [noiseType, setNoiseTypeState] = useState<NoiseType>(initial.noiseType)
  const [noiseVolume, setNoiseVolumeState] = useState<number>(initial.noiseVolume)
  const [noiseTypeB, setNoiseTypeBState] = useState<NoiseType>(initial.noiseTypeB)
  const [noiseMix, setNoiseMixState] = useState<number>(initial.noiseMix)
  const ctxRef = useRef<AudioContext | null>(null)
  const primaryLayerRef = useRef<NoiseLayer | null>(null)
  const secondaryLayerRef = useRef<NoiseLayer | null>(null)
  const noiseVolumeRef = useRef(noiseVolume)
  noiseVolumeRef.current = noiseVolume
  const noiseMixRef = useRef(noiseMix)
  noiseMixRef.current = noiseMix
  const bufferCacheRef = useRef<Map<ActiveNoiseType, AudioBuffer>>(new Map())
  const loadingRef = useRef<Map<ActiveNoiseType, Promise<AudioBuffer | null>>>(new Map())

  // 持久化
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ enabled, volume, noiseType, noiseVolume, noiseTypeB, noiseMix }),
      )
    } catch {
      /* ignore */
    }
  }, [enabled, volume, noiseType, noiseVolume, noiseTypeB, noiseMix])

  /** 懒加载 AudioContext，首次调用时创建（满足浏览器自动播放策略） */
  const getCtx = useCallback((): AudioContext | null => {
    if (typeof window === 'undefined') return null
    if (!ctxRef.current) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (!AC) return null
      ctxRef.current = new AC()
    }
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

  /** 加载本地噪声录音并缓存成 AudioBuffer；同一素材只下载 / 解码一次 */
  const loadNoiseBuffer = useCallback(
    (ctx: AudioContext, type: ActiveNoiseType): Promise<AudioBuffer | null> => {
      const cached = bufferCacheRef.current.get(type)
      if (cached) return Promise.resolve(cached)
      const pending = loadingRef.current.get(type)
      if (pending) return pending
      const task = (async () => {
        try {
          const res = await fetch(`${import.meta.env.BASE_URL}${NOISE_FILES[type]}`)
          if (!res.ok) throw new Error(`noise ${type}: HTTP ${res.status}`)
          const data = await res.arrayBuffer()
          const buffer = await ctx.decodeAudioData(data)
          bufferCacheRef.current.set(type, buffer)
          return buffer
        } catch (err) {
          console.warn('[aether] 环境噪声素材加载失败：', type, err)
          return null
        } finally {
          loadingRef.current.delete(type)
        }
      })()
      loadingRef.current.set(type, task)
      return task
    },
    [],
  )

  const disconnectLayer = useCallback((layer: NoiseLayer) => {
    for (const node of [layer.source, layer.gain]) {
      try {
        node.disconnect()
      } catch {
        /* ignore */
      }
    }
  }, [])

  /** 停止一层噪声：默认 250ms 淡出后断开，避免咔嗒声 */
  const stopLayer = useCallback((layer: NoiseLayer | null, immediate = false) => {
    if (!layer) return
    const ctx = ctxRef.current
    if (!immediate && ctx && ctx.state === 'running') {
      const t = ctx.currentTime
      try {
        layer.gain.gain.cancelScheduledValues(t)
        layer.gain.gain.setValueAtTime(Math.max(0.0001, layer.gain.gain.value), t)
        layer.gain.gain.linearRampToValueAtTime(0.0001, t + 0.25)
        layer.source.stop(t + 0.28)
      } catch {
        try {
          layer.source.stop()
        } catch {
          /* ignore */
        }
      }
      window.setTimeout(() => disconnectLayer(layer), 340)
    } else {
      try {
        layer.source.stop()
      } catch {
        /* ignore */
      }
      disconnectLayer(layer)
    }
  }, [disconnectLayer])

  const startLayer = useCallback(
    (ctx: AudioContext, buffer: AudioBuffer, baseGain: number): NoiseLayer => {
      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.loop = true
      const gain = ctx.createGain()
      // 素材统一响度归一化到 -22 LUFS，scale=1 即可让四种声音听感一致
      const scale = 1
      const target = Math.max(0.0001, baseGain * scale)
      const t0 = ctx.currentTime
      gain.gain.setValueAtTime(0.0001, t0)
      gain.gain.linearRampToValueAtTime(target, t0 + 0.6)
      source.connect(gain)
      gain.connect(ctx.destination)
      source.start()
      return { source, gain, scale }
    },
    [],
  )

  // 主噪声层
  useEffect(() => {
    if (!enabled || noiseType === 'off') return
    let disposed = false
    const ensure = async () => {
      if (disposed || primaryLayerRef.current) return
      const ctx = getCtx()
      if (!ctx) return
      const buffer = await loadNoiseBuffer(ctx, noiseType)
      if (disposed || !buffer || primaryLayerRef.current) return
      primaryLayerRef.current = startLayer(ctx, buffer, noiseVolumeRef.current)
    }
    void ensure()
    const resume = () => {
      const ctx = getCtx()
      if (ctx && ctx.state === 'suspended') void ctx.resume().catch(() => {})
    }
    window.addEventListener('pointerdown', resume, { passive: true })
    return () => {
      disposed = true
      window.removeEventListener('pointerdown', resume)
      const layer = primaryLayerRef.current
      primaryLayerRef.current = null
      stopLayer(layer)
    }
  }, [enabled, noiseType, getCtx, loadNoiseBuffer, startLayer, stopLayer])

  // 副噪声层（与主噪声混合）
  useEffect(() => {
    if (!enabled || noiseTypeB === 'off') return
    let disposed = false
    const ensure = async () => {
      if (disposed || secondaryLayerRef.current) return
      const ctx = getCtx()
      if (!ctx) return
      const buffer = await loadNoiseBuffer(ctx, noiseTypeB)
      if (disposed || !buffer || secondaryLayerRef.current) return
      secondaryLayerRef.current = startLayer(
        ctx,
        buffer,
        noiseVolumeRef.current * noiseMixRef.current,
      )
    }
    void ensure()
    const resume = () => {
      const ctx = getCtx()
      if (ctx && ctx.state === 'suspended') void ctx.resume().catch(() => {})
    }
    window.addEventListener('pointerdown', resume, { passive: true })
    return () => {
      disposed = true
      window.removeEventListener('pointerdown', resume)
      const layer = secondaryLayerRef.current
      secondaryLayerRef.current = null
      stopLayer(layer)
    }
  }, [enabled, noiseTypeB, getCtx, loadNoiseBuffer, startLayer, stopLayer])

  // 噪声音量与双层混合比例实时更新（平滑过渡）
  useEffect(() => {
    const ctx = ctxRef.current
    if (!ctx) return
    const apply = (layer: NoiseLayer | null, target: number) => {
      if (!layer) return
      const value = Math.max(0.0001, target)
      try {
        layer.gain.gain.cancelScheduledValues(ctx.currentTime)
        layer.gain.gain.setTargetAtTime(value, ctx.currentTime, 0.06)
      } catch {
        try {
          layer.gain.gain.value = value
        } catch {
          /* ignore */
        }
      }
    }
    const primary = primaryLayerRef.current
    const secondary = secondaryLayerRef.current
    apply(primary, noiseVolume * (primary?.scale ?? 1))
    apply(secondary, noiseVolume * noiseMix * (secondary?.scale ?? 1))
  }, [noiseVolume, noiseMix, noiseType, noiseTypeB, enabled])

  /** 合成单音：振荡器 + 增益包络 */
  const tone = useCallback(
    (ctx: AudioContext, opts: { freq: number; type?: OscillatorType; gain?: number; attack?: number; decay?: number; delay?: number }) => {
      const { freq, type = 'sine', gain = 0.18, attack = 0.005, decay = 0.18, delay = 0 } = opts
      const t0 = ctx.currentTime + delay
      const osc = ctx.createOscillator()
      const g = ctx.createGain()
      osc.type = type
      osc.frequency.setValueAtTime(freq, t0)
      osc.connect(g)
      g.connect(ctx.destination)
      // 指数包络目标不能为 0（音量为 0 时浏览器会抛错），钳制到极小正值
      const peak = Math.max(0.0001, gain * volume)
      g.gain.setValueAtTime(0.0001, t0)
      g.gain.exponentialRampToValueAtTime(peak, t0 + attack)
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
          tone(ctx, { freq: 880, type: 'triangle', gain: 0.12, decay: 0.06 })
          break
        case 'toggle':
          tone(ctx, { freq: 520, type: 'sine', gain: 0.14, decay: 0.1 })
          tone(ctx, { freq: 780, type: 'sine', gain: 0.08, decay: 0.14, delay: 0.02 })
          break
        case 'open':
          tone(ctx, { freq: 440, type: 'sine', gain: 0.14, decay: 0.18 })
          tone(ctx, { freq: 660, type: 'sine', gain: 0.12, decay: 0.22, delay: 0.06 })
          tone(ctx, { freq: 880, type: 'sine', gain: 0.1, decay: 0.28, delay: 0.12 })
          break
        case 'close':
          tone(ctx, { freq: 660, type: 'sine', gain: 0.12, decay: 0.16 })
          tone(ctx, { freq: 495, type: 'sine', gain: 0.1, decay: 0.2, delay: 0.06 })
          tone(ctx, { freq: 330, type: 'sine', gain: 0.1, decay: 0.26, delay: 0.12 })
          break
        case 'success':
          tone(ctx, { freq: 523.25, type: 'sine', gain: 0.14, decay: 0.5 })
          tone(ctx, { freq: 659.25, type: 'sine', gain: 0.12, decay: 0.55, delay: 0.04 })
          tone(ctx, { freq: 783.99, type: 'sine', gain: 0.1, decay: 0.7, delay: 0.08 })
          break
        case 'accent':
          tone(ctx, { freq: 1320, type: 'sine', gain: 0.12, decay: 0.35 })
          tone(ctx, { freq: 1760, type: 'sine', gain: 0.08, decay: 0.4, delay: 0.05 })
          break
      }
    },
    [enabled, getCtx, tone],
  )

  const setEnabled = useCallback((v: boolean) => {
    setEnabledState(v)
    if (v) {
      const ctx = getCtx()
      if (ctx && ctx.state === 'suspended') void ctx.resume().catch(() => {})
    }
  }, [getCtx])

  const toggle = useCallback(() => setEnabled(!enabled), [enabled, setEnabled])
  const setVolume = useCallback((v: number) => setVolumeState(v), [])
  const resumeAudio = useCallback(() => {
    if (!enabled) return
    const ctx = getCtx()
    if (ctx && ctx.state === 'suspended') void ctx.resume().catch(() => {})
  }, [enabled, getCtx])
  const setNoiseType = useCallback((t: NoiseType) => {
    setNoiseTypeState(t)
    resumeAudio()
  }, [resumeAudio])
  const setNoiseVolume = useCallback((v: number) => setNoiseVolumeState(v), [])
  const setNoiseTypeB = useCallback((t: NoiseType) => {
    setNoiseTypeBState(t)
    resumeAudio()
  }, [resumeAudio])
  const setNoiseMix = useCallback((v: number) => setNoiseMixState(Math.min(1, Math.max(0, v))), [])

  const value: SoundState = {
    enabled,
    volume,
    noiseType,
    noiseVolume,
    noiseTypeB,
    noiseMix,
    setEnabled,
    toggle,
    setVolume,
    setNoiseType,
    setNoiseVolume,
    setNoiseTypeB,
    setNoiseMix,
    play,
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useSound(): SoundState {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useSound must be used within SoundProvider')
  return ctx
}