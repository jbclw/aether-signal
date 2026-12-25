import { describe, expect, it } from 'vitest'
import {
  BASE_ROOT_MIDI,
  DEFAULT_SYNTH_SETTINGS,
  SYNTH_PRESETS,
  chordMidi,
  midiNoteName,
  midiToFreq,
  sanitizeSynthSettings,
  scaleMidi,
} from './synth'

describe('synth helpers', () => {
  it('converts scale degrees to midi across octaves', () => {
    expect(scaleMidi(48, 'major', 0)).toBe(48)
    expect(scaleMidi(48, 'major', 4)).toBe(55)
    expect(scaleMidi(48, 'major', 7)).toBe(60)
    expect(scaleMidi(48, 'pentatonic', 5)).toBe(60)
    expect(scaleMidi(48, 'minor', -1)).toBe(46)
  })

  it('builds triads and note names', () => {
    expect(chordMidi(BASE_ROOT_MIDI, 'major', 0)).toEqual([48, 52, 55])
    expect(chordMidi(BASE_ROOT_MIDI, 'major', 4)).toEqual([55, 59, 62])
    expect(midiNoteName(60)).toBe('C4')
    expect(midiNoteName(61)).toBe('C#4')
  })

  it('converts midi to frequency', () => {
    expect(midiToFreq(69)).toBeCloseTo(440, 5)
    expect(midiToFreq(81)).toBeCloseTo(880, 5)
  })

  it('keeps built-in presets valid and leaves focus linkage untouched', () => {
    expect(new Set(SYNTH_PRESETS.map((p) => p.id)).size).toBe(SYNTH_PRESETS.length)
    for (const preset of SYNTH_PRESETS) {
      expect('focusBackground' in preset.patch).toBe(false)
      const merged = sanitizeSynthSettings({ ...DEFAULT_SYNTH_SETTINGS, ...preset.patch })
      for (const [key, value] of Object.entries(preset.patch)) {
        expect(merged[key as keyof typeof merged]).toBe(value)
      }
    }
  })

  it('sanitizes stored synth settings', () => {
    const s = sanitizeSynthSettings({
      tempo: 999,
      scale: 'weird',
      progression: 'nope',
      beatsPerBar: 5,
      padVolume: -1,
      focusBackground: true,
    })
    expect(s.tempo).toBe(240)
    expect(s.scale).toBe('major')
    expect(s.progression).toBe('pop')
    expect(s.beatsPerBar).toBe(4)
    expect(s.padVolume).toBe(0)
    expect(s.focusBackground).toBe(true)
    expect(sanitizeSynthSettings(null).tempo).toBe(72)
  })
})
