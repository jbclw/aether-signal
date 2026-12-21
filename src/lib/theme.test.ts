import { describe, expect, it } from 'vitest'
import { accentCssVars, decodeTheme, encodeTheme, normalizeHexColor, readThemeHash, validateTheme } from './theme'

const theme = {
  accent: 'cyan' as const,
  density: 1.2,
  showGrid: true,
  scanline: false,
  backgroundMode: 'fluid' as const,
  quality: 'balanced' as const,
  audioReactive: true,
}

describe('theme sharing', () => {
  it('round-trips through URL-safe base64', () => {
    const encoded = encodeTheme(theme)
    expect(encoded).not.toMatch(/[+/=]/)
    expect(decodeTheme(encoded)).toEqual(theme)
  })

  it('reads only #theme= hashes', () => {
    expect(readThemeHash('#theme=' + encodeTheme(theme))).toEqual(theme)
    expect(readThemeHash('#other')).toBeNull()
    expect(readThemeHash('')).toBeNull()
  })

  it('validates and clamps values', () => {
    const v = validateTheme({ accent: 'bad', density: 99, quality: 'low', extra: 1 })
    expect(v).toEqual({ density: 1.5, quality: 'low' })
    expect(validateTheme({ backgroundMode: 'aurora' })).toEqual({ backgroundMode: 'aurora' })
    expect(validateTheme('nope')).toBeNull()
    expect(validateTheme({})).toBeNull()
  })

  it('validates cover color fields and builds accent css vars', () => {
    expect(
      validateTheme({ useCoverColor: true, coverAccent: '#a1b2c3', accent: 'cyan' }),
    ).toEqual({ accent: 'cyan', useCoverColor: true, coverAccent: '#A1B2C3' })
    expect(validateTheme({ coverAccent: 'red' })).toBeNull()
    expect(validateTheme({ coverAccent: null })).toEqual({ coverAccent: null })
    expect(accentCssVars('#a1b2c3')?.['--accent']).toBe('#A1B2C3')
    expect(accentCssVars('#a1b2c3')?.['--accent-soft']).toBe('rgba(161, 178, 195, 0.16)')
    expect(accentCssVars('nope')).toBeNull()
    expect(normalizeHexColor(' #abcdef ')).toBe('#ABCDEF')
    expect(
      validateTheme({ useCustomAccent: true, customAccent: '#112233' }),
    ).toEqual({ useCustomAccent: true, customAccent: '#112233' })
    expect(validateTheme({ customAccent: 'blue' })).toBeNull()
  })
})

