import { afterEach, describe, expect, it } from 'vitest'
import { BackupError, applyBackup, parseBackup } from './backup'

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

  it('rejects structurally invalid module data', () => {
    // notes 必须是带 id/text/ts 的数组，不能是 "{}" 字符串
    expect(() =>
      parseBackup(JSON.stringify({ app: 'aether', data: { 'aether.notes': '{}' } })),
    ).toThrow('invalid-data')
    expect(() =>
      parseBackup(JSON.stringify({ app: 'aether', data: { 'aether.notes': 'not-json' } })),
    ).toThrow('invalid-data')
    expect(() =>
      parseBackup(JSON.stringify({ app: 'aether', data: { 'aether.tasks.v1': '[{"id":1}]' } })),
    ).toThrow('invalid-data')
    expect(() =>
      parseBackup(JSON.stringify({ app: 'aether', data: { 'aether.mobilebar.v1': '["cmd",1]' } })),
    ).toThrow('invalid-data')
    // 旧的未知 aether.* 键仍按原样字符串接受
    expect(
      parseBackup(JSON.stringify({ app: 'aether', data: { 'aether.future': 'plain' } })).data[
        'aether.future'
      ],
    ).toBe('plain')
  })
})

type FakeStorage = { data: Map<string, string>; failOnKey?: string }

interface FakeLocalStorage {
  getItem(k: string): string | null
  setItem(k: string, v: string): void
  removeItem(k: string): void
}

function fakeLocalStorage(): FakeLocalStorage {
  return (globalThis as unknown as { window: { localStorage: FakeLocalStorage } }).window
    .localStorage
}

function installFakeStorage(failOnKey?: string): FakeStorage {
  const data = new Map<string, string>()
  const storage = {
    get length() {
      return data.size
    },
    key(i: number) {
      return Array.from(data.keys())[i] ?? null
    },
    getItem(k: string) {
      return data.has(k) ? (data.get(k) as string) : null
    },
    setItem(k: string, v: string) {
      if (failOnKey && k === failOnKey) {
        const err = new Error('quota')
        err.name = 'QuotaExceededError'
        throw err
      }
      data.set(k, v)
    },
    removeItem(k: string) {
      data.delete(k)
    },
  }
  ;(globalThis as unknown as { window: unknown }).window = { localStorage: storage }
  return { data, failOnKey }
}

afterEach(() => {
  delete (globalThis as unknown as { window?: unknown }).window
})

describe('applyBackup', () => {
  it('replaces aether.* keys and reports how many were written', () => {
    installFakeStorage()
    const fake = fakeLocalStorage()
    fake.setItem('aether.notes', '[{"id":"old","text":"old","ts":1}]')
    fake.setItem('other', 'keep')
    const file = parseBackup(
      JSON.stringify({ app: 'aether', data: { 'aether.notes': '[]', 'aether.lang.v1': '"en"' } }),
    )
    expect(applyBackup(file)).toBe(2)
    const storage = fakeLocalStorage()
    expect(storage.getItem('aether.notes')).toBe('[]')
    expect(storage.getItem('aether.lang.v1')).toBe('"en"')
    expect(storage.getItem('other')).toBe('keep')
  })

  it('rolls back all original keys when a write fails midway', () => {
    const fakeStorage = installFakeStorage('aether.tasks.v1')
    const storage = fakeLocalStorage()
    const originalNotes = '[{"id":"n1","text":"keep me","ts":1}]'
    storage.setItem('aether.notes', originalNotes)
    storage.setItem('aether.lang.v1', '"zh"')
    const file = parseBackup(
      JSON.stringify({
        app: 'aether',
        data: {
          'aether.lang.v1': '"en"',
          'aether.notes': '[]',
          'aether.tasks.v1': '[]',
        },
      }),
    )
    expect(() => applyBackup(file)).toThrow(BackupError)
    try {
      applyBackup(file)
    } catch (err) {
      expect((err as BackupError).code).toBe('quota')
    }
    expect(storage.getItem('aether.notes')).toBe(originalNotes)
    expect(storage.getItem('aether.lang.v1')).toBe('"zh"')
    expect(fakeStorage.data.has('aether.tasks.v1')).toBe(false)
  })
})
