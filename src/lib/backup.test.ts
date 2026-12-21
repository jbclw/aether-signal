import { describe, expect, it } from 'vitest'
import { parseBackup } from './backup'

describe('parseBackup', () => {
  it('parses a valid backup', () => {
    const file = parseBackup(JSON.stringify({
      app: 'aether',
      version: '0.5.1',
      exportedAt: '2026-01-01T00:00:00.000Z',
      data: { 'aether.notes': '[]', 'aether.lang.v1': 'zh' },
    }))
    expect(file.version).toBe('0.5.1')
    expect(file.data['aether.notes']).toBe('[]')
  })

  it('rejects invalid JSON and wrong app', () => {
    expect(() => parseBackup('not-json')).toThrow('invalid-json')
    expect(() => parseBackup(JSON.stringify({ app: 'other', data: {} }))).toThrow('invalid-app')
  })

  it('rejects non-aether keys and non-string values', () => {
    expect(() =>
      parseBackup(JSON.stringify({ app: 'aether', data: { evil: 'x' } })),
    ).toThrow('invalid-entry')
    expect(() =>
      parseBackup(JSON.stringify({ app: 'aether', data: { 'aether.x': 1 } })),
    ).toThrow('invalid-entry')
  })
})
