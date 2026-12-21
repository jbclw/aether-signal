import { describe, expect, it } from 'vitest'
import { BUILTIN_SCENES, sanitizeSavedScenes, sceneMatches } from './scenes'
import { validateTheme, type ThemePayload } from './theme'

const current: ThemePayload = {
  accent: 'lime',
  density: 1,
  showGrid: true,
  scanline: true,
  backgroundMode: 'particles',
  quality: 'balanced',
  audioReactive: false,
  useCoverColor: false,
  coverAccent: null,
  useCustomAccent: false,
  customAccent: null,
}

describe('ambient scenes', () => {
  it('matches scenes against current theme', () => {
    expect(sceneMatches(BUILTIN_SCENES[0].theme, current)).toBe(false)
    expect(sceneMatches({ accent: 'lime', showGrid: true }, current)).toBe(true)
    expect(sceneMatches({ accent: 'cyan' }, current)).toBe(false)
  })

  it('sanitizes saved scenes', () => {
    const list = sanitizeSavedScenes([
      { id: 'a', name: ' Mine ', theme: { accent: 'cyan', density: 0.5 } },
      { id: 'a', name: 'dupe', theme: { accent: 'lime' } },
      { id: 'b', name: '', theme: { accent: 'lime' } },
      { id: 'c', name: 'bad', theme: { accent: 'nope' } },
      null,
    ])
    expect(list).toHaveLength(1)
    expect(list[0]).toEqual({ id: 'a', name: 'Mine', theme: { accent: 'cyan', density: 0.5 } })
    expect(sanitizeSavedScenes('nope')).toEqual([])
    // 确保内置主题都是合法主题
    for (const s of BUILTIN_SCENES) expect(validateTheme(s.theme)).not.toBeNull()
  })
})
