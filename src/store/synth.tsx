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
import {
  BASE_ROOT_MIDI,
  DEFAULT_SYNTH_SETTINGS,
  PROGRESSIONS,
  chordMidi,
  midiToFreq,
  sanitizeSynthSettings,
  scaleMidi,
  type SynthSettings,
} from '../lib/synth'

interface SynthState {
  settings: SynthSettings
  update: (patch: Partial<SynthSettings>) => void
  playing: boolean
  start: () => boolean
  stop: () => void
  triggerPad: (degree: number) => void
  activeChordStep: number
}

const Ctx = createContext<SynthState | null>(null)

export function SynthProvider({ children }: { children: ReactNode }) {
  const sound = useSound()
  const [raw, setRaw] = useLocalStorage<SynthSettings>('aether.synth.v1', DEFAULT_SYNTH_SETTINGS)
  const soundEnabledRef = useRef(sound.enabled)
  soundEnabledRef.current = sound.enabled
  const settings = useMemo(() => sanitizeSynthSettings(raw), [raw])
  const settingsRef = useRef(settings)
  settingsRef.current = settings
  const [playing, setPlaying] = useState(false)
  const [activeChordStep, setActiveChordStep] = useState(0)
  const ctxRef = useRef<AudioContext | null>(null)
  const masterRef = useRef<GainNode | null>(null)
  const binauralGainsRef = useRef<{ left: GainNode; right: GainNode } | null>(null)

  const update = useCallback((patch: Partial<SynthSettings>) => {
    setRaw((prev) => sanitizeSynthSettings({ ...sanitizeSynthSettings(prev), ...patch }))
  }, [setRaw])

  useEffect(() => {
    soundEnabledRef.current = sound.enabled
    if (!sound.enabled) setPlaying(false)
  }, [sound.enabled])

  const ensureCtx = useCallback((): AudioContext | null => {
    if (typeof window === 'undefined') return null
    if (!ctxRef.current) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AC) return null
      try {
        const ctx = new AC()
        const master = ctx.createGain()
        master.gain.value = 0.9
        master.connect(ctx.destination)
        ctxRef.current = ctx
        masterRef.current = master
      } catch {
        return null
      }
    }
    if (ctxRef.current.state === 'suspended') {
      void ctxRef.current.resume().catch(() => {})
    }
    return ctxRef.current
  }, [])

  const playPadNotes = useCallback((midis: number[], duration: number) => {
    if (!soundEnabledRef.current) return
    const ctx = ensureCtx()
    const master = masterRef.current
    if (!ctx || !master) return
    const volume = settingsRef.current.padVolume
    if (volume <= 0) return
    const t0 = ctx.currentTime + 0.02
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.Q.value = 0.6
    filter.frequency.setValueAtTime(600, t0)
    filter.frequency.linearRampToValueAtTime(1600, t0 + Math.min(1.4, duration * 0.5))
    filter.connect(master)
    const peak = Math.max(0.0001, (volume * 0.16) / Math.sqrt(Math.max(1, midis.length)))
    const attack = 0.25
    const release = 0.6
    const holdEnd = Math.max(t0 + attack + 0.1, t0 + duration - release)
    for (const midi of midis) {
      const osc = ctx.createOscillator()
      osc.type = 'sawtooth'
      osc.frequency.value = midiToFreq(midi)
      osc.detune.value = Math.random() * 10 - 5
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, t0)
      g.gain.exponentialRampToValueAtTime(peak, t0 + attack)
      g.gain.setValueAtTime(peak, holdEnd)
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration)
      osc.connect(g)
      g.connect(filter)
      osc.start(t0)
      osc.stop(t0 + duration + 0.05)
      osc.onended = () => {
        try {
          osc.disconnect()
          g.disconnect()
        } catch {
          /* ignore */
        }
      }
    }
    window.setTimeout(() => {
      try {
        filter.disconnect()
      } catch {
        /* ignore */
      }
    }, (duration + 0.15) * 1000)
  }, [ensureCtx])

  const triggerPad = useCallback((degree: number) => {
    if (!soundEnabledRef.current) return
    const s = settingsRef.current
    const rootMidi = BASE_ROOT_MIDI + s.rootOffset
    const midi = scaleMidi(rootMidi, s.scale, degree)
    playPadNotes([midi], 1.8)
  }, [playPadNotes])

  const start = useCallback(() => {
    if (!soundEnabledRef.current) return false
    const ctx = ensureCtx()
    if (!ctx) return false
    setPlaying(true)
    return true
  }, [ensureCtx])

  const stop = useCallback(() => setPlaying(false), [])

  // 和弦自动进行
  useEffect(() => {
    if (!playing || !settings.padEnabled || !settings.autoProgression) return
    if (!soundEnabledRef.current) return
    let disposed = false
    let index = 0
    let timer = 0
    const prog = PROGRESSIONS.find((p) => p.id === settings.progression) ?? PROGRESSIONS[0]
    const barSec = Math.max(0.5, (60 / settings.tempo) * settings.beatsPerBar)
    const tick = () => {
      if (disposed) return
      const rootMidi = BASE_ROOT_MIDI + settings.rootOffset
      const step = index % prog.degrees.length
      const degree = prog.degrees[step]
      playPadNotes(chordMidi(rootMidi, settings.scale, degree), barSec * 1.02)
      setActiveChordStep(step)
      index++
      timer = window.setTimeout(tick, barSec * 1000)
    }
    tick()
    return () => {
      disposed = true
      window.clearTimeout(timer)
    }
  }, [
    playing,
    settings.padEnabled,
    settings.autoProgression,
    settings.progression,
    settings.rootOffset,
    settings.scale,
    settings.tempo,
    settings.beatsPerBar,
    playPadNotes,
  ])

  // 节拍器（前瞻调度，读取最新参数）
  useEffect(() => {
    if (!playing || !settings.metronomeEnabled) return
    if (!soundEnabledRef.current) return
    const ctx = ensureCtx()
    const master = masterRef.current
    if (!ctx || !master) return
    let disposed = false
    let beat = 0
    let nextTime = ctx.currentTime + 0.12
    const scheduleClick = (time: number, accent: boolean) => {
      const s = settingsRef.current
      if (s.metronomeVolume <= 0) return
      const osc = ctx.createOscillator()
      const g = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(accent ? 1600 : 1000, time)
      const peak = Math.max(0.0001, s.metronomeVolume * 0.18)
      g.gain.setValueAtTime(0.0001, time)
      g.gain.exponentialRampToValueAtTime(peak, time + 0.002)
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.05)
      osc.connect(g)
      g.connect(master)
      osc.start(time)
      osc.stop(time + 0.07)
      osc.onended = () => {
        try {
          osc.disconnect()
          g.disconnect()
        } catch {
          /* ignore */
        }
      }
    }
    const schedule = () => {
      if (disposed) return
      const s = settingsRef.current
      const beatSec = 60 / s.tempo
      while (nextTime < ctx.currentTime + 0.2) {
        scheduleClick(nextTime, beat % s.beatsPerBar === 0)
        beat++
        nextTime += beatSec
      }
    }
    schedule()
    const id = window.setInterval(schedule, 50)
    return () => {
      disposed = true
      window.clearInterval(id)
    }
  }, [playing, settings.metronomeEnabled, ensureCtx])

  // 双耳节拍（左右声道差频）
  useEffect(() => {
    if (!playing || !settings.binauralEnabled) return
    if (!soundEnabledRef.current) return
    const ctx = ensureCtx()
    const master = masterRef.current
    if (!ctx || !master) return
    const s = settingsRef.current
    const left = ctx.createOscillator()
    const right = ctx.createOscillator()
    left.type = 'sine'
    right.type = 'sine'
    left.frequency.value = s.binauralCarrier
    right.frequency.value = s.binauralCarrier + s.binauralHz
    const gl = ctx.createGain()
    const gr = ctx.createGain()
    const peak = Math.max(0.0001, s.binauralVolume * 0.1)
    gl.gain.value = peak
    gr.gain.value = peak
    const extra: AudioNode[] = []
    left.connect(gl)
    right.connect(gr)
    const canPan = typeof ctx.createStereoPanner === 'function'
    if (canPan) {
      const pannerL = ctx.createStereoPanner()
      const pannerR = ctx.createStereoPanner()
      pannerL.pan.value = -1
      pannerR.pan.value = 1
      gl.connect(pannerL)
      gr.connect(pannerR)
      pannerL.connect(master)
      pannerR.connect(master)
      extra.push(gl, gr, pannerL, pannerR)
    } else {
      gl.connect(master)
      gr.connect(master)
      extra.push(gl, gr)
    }
    binauralGainsRef.current = { left: gl, right: gr }
    left.start()
    right.start()
    return () => {
      binauralGainsRef.current = null
      try {
        left.stop()
        right.stop()
      } catch {
        /* ignore */
      }
      for (const node of [left, right, ...extra]) {
        try {
          node.disconnect()
        } catch {
          /* ignore */
        }
      }
    }
  }, [
    playing,
    settings.binauralEnabled,
    settings.binauralCarrier,
    settings.binauralHz,
    ensureCtx,
  ])

  // 双耳节拍音量实时更新
  useEffect(() => {
    const gains = binauralGainsRef.current
    const ctx = ctxRef.current
    if (!gains || !ctx) return
    const peak = Math.max(0.0001, settings.binauralVolume * 0.1)
    try {
      gains.left.gain.setTargetAtTime(peak, ctx.currentTime, 0.05)
      gains.right.gain.setTargetAtTime(peak, ctx.currentTime, 0.05)
    } catch {
      gains.left.gain.value = peak
      gains.right.gain.value = peak
    }
  }, [settings.binauralVolume, playing, settings.binauralEnabled])

  useEffect(() => {
    return () => {
      const ctx = ctxRef.current
      ctxRef.current = null
      masterRef.current = null
      if (ctx) void ctx.close().catch(() => {})
    }
  }, [])

  const value: SynthState = {
    settings,
    update,
    playing,
    start,
    stop,
    triggerPad,
    activeChordStep,
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useSynth(): SynthState {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useSynth must be used within SynthProvider')
  return ctx
}
