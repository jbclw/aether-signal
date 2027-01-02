import { describe, expect, it } from 'vitest'
import { DEFAULT_MOBILE_BAR, RESET_MODULES, sanitizeMobileBar, setMobileBarSlot } from './shell'

describe('shell configuration helpers', () => {
  it('sanitizes mobile bar items and pads to four slots', () => {
    expect(sanitizeMobileBar(null)).toEqual(DEFAULT_MOBILE_BAR)
    expect(sanitizeMobileBar(['notes', 'notes', 'bad', 'music'])).toEqual(['notes', 'music', 'cmd', 'focus'])
    expect(sanitizeMobileBar(['prism', 'orbit', 'synth', 'tasks', 'notes'])).toEqual(['prism', 'orbit', 'synth', 'tasks'])
  })

  it('swaps slots when assigning an already used item', () => {
    const items = [...DEFAULT_MOBILE_BAR]
    const next = setMobileBarSlot(items, 0, 'focus')
    expect(next[0]).toBe('focus')
    expect(next[3]).toBe('cmd')
    expect(setMobileBarSlot(items, 1, 'tasks')[1]).toBe('tasks')
  })

  it('defines reset keys for every module', () => {
    expect(RESET_MODULES.map((m) => m.id)).toEqual([
      'notes', 'focus', 'tasks', 'orbit', 'synth', 'chronos', 'music', 'ambient', 'prism', 'sound', 'layout', 'shell',
    ])
    const ids = new Set(RESET_MODULES.map((m) => m.id))
    for (const m of RESET_MODULES) {
      expect(m.keys.length).toBeGreaterThan(0)
      expect(ids.has(m.id)).toBe(true)
    }
    expect(RESET_MODULES.find((m) => m.id === 'music')?.clearMusicDb).toBe(true)
    expect(RESET_MODULES.find((m) => m.id === 'focus')?.keys).toContain('aether.focus.session.v1')
    expect(RESET_MODULES.find((m) => m.id === 'chronos')?.keys).toContain('aether.chronos.countdown.v1')
  })
})
