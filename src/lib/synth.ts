export type ScaleName = 'major' | 'minor' | 'pentatonic' | 'dorian'

export const SCALE_OPTIONS: { name: ScaleName; intervals: number[] }[] = [
  { name: 'major', intervals: [0, 2, 4, 5, 7, 9, 11] },
  { name: 'minor', intervals: [0, 2, 3, 5, 7, 8, 10] },
  { name: 'pentatonic', intervals: [0, 2, 4, 7, 9] },
  { name: 'dorian', intervals: [0, 2, 3, 5, 7, 9, 10] },
]

export const ROOT_NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
export const BASE_ROOT_MIDI = 48 // C3

export interface ProgressionDef {
  id: string
  degrees: number[]
  nameKey: string
}

export const PROGRESSIONS: ProgressionDef[] = [
  { id: 'pop', degrees: [0, 4, 5, 3], nameKey: 'synth.progPop' },
  { id: 'sad', degrees: [5, 3, 0, 4], nameKey: 'synth.progSad' },
  { id: 'dream', degrees: [0, 3, 5, 4], nameKey: 'synth.progDream' },
  { id: 'ambient', degrees: [0, 2, 5, 4], nameKey: 'synth.progAmbient' },
]

export interface SynthSettings {
  rootOffset: number
  scale: ScaleName
  progression: string
  tempo: number
  beatsPerBar: number
  padEnabled: boolean
  metronomeEnabled: boolean
  binauralEnabled: boolean
  padVolume: number
  metronomeVolume: number
  binauralVolume: number
  binauralHz: number
  binauralCarrier: number
  autoProgression: boolean
  focusBackground: boolean
}

export const DEFAULT_SYNTH_SETTINGS: SynthSettings = {
  rootOffset: 0,
  scale: 'major',
  progression: 'pop',
  tempo: 72,
  beatsPerBar: 4,
  padEnabled: true,
  metronomeEnabled: false,
  binauralEnabled: false,
  padVolume: 0.55,
  metronomeVolume: 0.5,
  binauralVolume: 0.45,
  binauralHz: 10,
  binauralCarrier: 220,
  autoProgression: true,
  focusBackground: false,
}

export interface SynthPreset {
  id: string
  nameKey: string
  patch: Partial<SynthSettings>
}

/** 内置音色预设：不动 focusBackground，避免影响用户的专注联动偏好 */
export const SYNTH_PRESETS: SynthPreset[] = [
  {
    id: 'morning',
    nameKey: 'synth.presetMorning',
    patch: {
      rootOffset: 2,
      scale: 'major',
      progression: 'pop',
      tempo: 84,
      beatsPerBar: 4,
      padEnabled: true,
      metronomeEnabled: false,
      binauralEnabled: false,
      padVolume: 0.5,
      metronomeVolume: 0.5,
      autoProgression: true,
    },
  },
  {
    id: 'deep-space',
    nameKey: 'synth.presetDeepSpace',
    patch: {
      rootOffset: 9,
      scale: 'dorian',
      progression: 'ambient',
      tempo: 52,
      beatsPerBar: 4,
      padEnabled: true,
      metronomeEnabled: false,
      binauralEnabled: true,
      padVolume: 0.55,
      binauralVolume: 0.45,
      binauralHz: 8,
      binauralCarrier: 200,
      autoProgression: true,
    },
  },
  {
    id: 'night-drive',
    nameKey: 'synth.presetNightDrive',
    patch: {
      rootOffset: 7,
      scale: 'minor',
      progression: 'dream',
      tempo: 96,
      beatsPerBar: 4,
      padEnabled: true,
      metronomeEnabled: true,
      binauralEnabled: false,
      padVolume: 0.46,
      metronomeVolume: 0.4,
      autoProgression: true,
    },
  },
]

function clampNum(value: unknown, min: number, max: number, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.min(max, Math.max(min, value))
    : fallback
}

export function sanitizeSynthSettings(input: unknown): SynthSettings {
  if (!input || typeof input !== 'object') return { ...DEFAULT_SYNTH_SETTINGS }
  const o = input as Record<string, unknown>
  const scale = SCALE_OPTIONS.some((s) => s.name === o.scale)
    ? (o.scale as ScaleName)
    : DEFAULT_SYNTH_SETTINGS.scale
  const progression = PROGRESSIONS.some((p) => p.id === o.progression)
    ? (o.progression as string)
    : DEFAULT_SYNTH_SETTINGS.progression
  const beats = [2, 3, 4, 6].includes(o.beatsPerBar as number)
    ? (o.beatsPerBar as number)
    : DEFAULT_SYNTH_SETTINGS.beatsPerBar
  return {
    rootOffset: Math.round(clampNum(o.rootOffset, 0, 11, DEFAULT_SYNTH_SETTINGS.rootOffset)),
    scale,
    progression,
    tempo: Math.round(clampNum(o.tempo, 40, 240, DEFAULT_SYNTH_SETTINGS.tempo)),
    beatsPerBar: beats,
    padEnabled: typeof o.padEnabled === 'boolean' ? o.padEnabled : DEFAULT_SYNTH_SETTINGS.padEnabled,
    metronomeEnabled:
      typeof o.metronomeEnabled === 'boolean'
        ? o.metronomeEnabled
        : DEFAULT_SYNTH_SETTINGS.metronomeEnabled,
    binauralEnabled:
      typeof o.binauralEnabled === 'boolean'
        ? o.binauralEnabled
        : DEFAULT_SYNTH_SETTINGS.binauralEnabled,
    padVolume: clampNum(o.padVolume, 0, 1, DEFAULT_SYNTH_SETTINGS.padVolume),
    metronomeVolume: clampNum(o.metronomeVolume, 0, 1, DEFAULT_SYNTH_SETTINGS.metronomeVolume),
    binauralVolume: clampNum(o.binauralVolume, 0, 1, DEFAULT_SYNTH_SETTINGS.binauralVolume),
    binauralHz: clampNum(o.binauralHz, 0.5, 30, DEFAULT_SYNTH_SETTINGS.binauralHz),
    binauralCarrier: clampNum(o.binauralCarrier, 80, 600, DEFAULT_SYNTH_SETTINGS.binauralCarrier),
    autoProgression:
      typeof o.autoProgression === 'boolean'
        ? o.autoProgression
        : DEFAULT_SYNTH_SETTINGS.autoProgression,
    focusBackground:
      typeof o.focusBackground === 'boolean'
        ? o.focusBackground
        : DEFAULT_SYNTH_SETTINGS.focusBackground,
  }
}

export function scaleIntervals(scale: ScaleName): number[] {
  return SCALE_OPTIONS.find((s) => s.name === scale)?.intervals ?? SCALE_OPTIONS[0].intervals
}

/** 音阶级数（可跨八度）转 MIDI 音高 */
export function scaleMidi(rootMidi: number, scale: ScaleName, degree: number): number {
  const intervals = scaleIntervals(scale)
  const oct = Math.floor(degree / intervals.length)
  const idx = ((degree % intervals.length) + intervals.length) % intervals.length
  return rootMidi + oct * 12 + intervals[idx]
}

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12)
}

/** 以音阶级数构建三和弦（默认三个音，按三度堆叠） */
export function chordMidi(rootMidi: number, scale: ScaleName, degree: number, size = 3): number[] {
  const out: number[] = []
  for (let i = 0; i < size; i++) out.push(scaleMidi(rootMidi, scale, degree + i * 2))
  return out
}

export function midiNoteName(midi: number): string {
  const idx = ((Math.round(midi) % 12) + 12) % 12
  const oct = Math.floor(Math.round(midi) / 12) - 1
  return `${ROOT_NOTES[idx]}${oct}`
}
