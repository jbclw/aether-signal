import { describe, expect, it } from 'vitest'
import { buildDiagnosticsText, formatBytes } from './diagnostics'

describe('diagnostics helpers', () => {
  it('builds a text report with rows and subtitles', () => {
    const text = buildDiagnosticsText({
      generatedAt: '2026-01-01T00:00:00.000Z',
      rows: [
        { label: 'SCREEN', value: '1800×2880', sub: 'CSS 720×1152' },
        { label: 'BATTERY', value: '80%' },
      ],
    })
    expect(text).toContain('generatedAt: 2026-01-01T00:00:00.000Z')
    expect(text).toContain('SCREEN: 1800×2880')
    expect(text).toContain('  CSS 720×1152')
    expect(text).toContain('BATTERY: 80%')
  })

  it('formats byte sizes', () => {
    expect(formatBytes(0)).toBe('0 B')
    expect(formatBytes(999)).toBe('999 B')
    expect(formatBytes(1024)).toBe('1.00 KB')
    expect(formatBytes(5 * 1024 * 1024)).toBe('5.00 MB')
    expect(formatBytes(12.5 * 1024 * 1024 * 1024)).toBe('12.5 GB')
  })
})
