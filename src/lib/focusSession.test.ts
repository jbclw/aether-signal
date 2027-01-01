import { afterEach, describe, expect, it } from 'vitest'
import {
  FOCUS_SESSION_KEY,
  readFocusSession,
  restoreFocusSession,
  sanitizeFocusSession,
  writeFocusSession,
  type FocusSessionRecord,
} from './focusSession'

function record(over: Partial<FocusSessionRecord> = {}): FocusSessionRecord {
  return {
    v: 1,
    mode: 'focus',
    duration: 1500,
    running: true,
    endsAt: 1_000_000,
    remaining: 1500,
    taskId: 'a',
    since: 100_000,
    segments: [{ taskId: 'a', ms: 100_000 }],
    ...over,
  }
}

describe('sanitizeFocusSession', () => {
  it('rejects malformed records', () => {
    expect(sanitizeFocusSession(null)).toBeNull()
    expect(sanitizeFocusSession('x')).toBeNull()
    expect(sanitizeFocusSession({ v: 2, mode: 'focus' })).toBeNull()
    expect(sanitizeFocusSession({ v: 1, mode: 'nap' })).toBeNull()
  })

  it('clamps values and drops invalid segments', () => {
    const s = sanitizeFocusSession({
      v: 1,
      mode: 'focus',
      duration: 10,
      running: true,
      endsAt: 5000,
      remaining: 99999,
      taskId: 'a',
      since: 1000,
      segments: [{ taskId: 'a', ms: 1000 }, { taskId: 'b', ms: -1 }, { taskId: null, ms: 500 }, 'bad'],
    })
    expect(s).not.toBeNull()
    expect(s!.duration).toBe(60)
    expect(s!.remaining).toBe(60)
    expect(s!.segments).toEqual([
      { taskId: 'a', ms: 1000 },
      { taskId: null, ms: 500 },
    ])
  })

  it('downgrades a running record without endsAt to paused', () => {
    const s = sanitizeFocusSession({ v: 1, mode: 'break', duration: 300, running: true, remaining: 120 })
    expect(s).not.toBeNull()
    expect(s!.running).toBe(false)
    expect(s!.endsAt).toBeNull()
    expect(s!.since).toBeNull()
    expect(s!.remaining).toBe(120)
  })
})

describe('restoreFocusSession', () => {
  it('returns null for no record', () => {
    expect(restoreFocusSession(null, 5000)).toBeNull()
  })

  it('resumes a running session with remaining time and segment state', () => {
    const r = restoreFocusSession(record(), 900_000)
    expect(r).not.toBeNull()
    expect(r!.running).toBe(true)
    expect(r!.remaining).toBe(100)
    expect(r!.endsAt).toBe(1_000_000)
    expect(r!.since).toBe(100_000)
    expect(r!.segments).toEqual([{ taskId: 'a', ms: 100_000 }])
    expect(r!.completed).toBe(false)
  })

  it('never reports remaining longer than the configured duration after clock rollback', () => {
    const r = restoreFocusSession(record({ endsAt: 99_000_000 }), 1000)
    expect(r!.running).toBe(true)
    expect(r!.remaining).toBe(1500)
  })

  it('completes an expired focus round and allocates task time proportionally', () => {
    const r = restoreFocusSession(
      record({
        endsAt: 15_000_000,
        since: 12_000_000,
        taskId: 'b',
        segments: [{ taskId: 'a', ms: 10_000_000 }],
      }),
      20_000_000,
    )
    expect(r!.completed).toBe(true)
    expect(r!.running).toBe(false)
    expect(r!.completedAt).toBe(15_000_000)
    expect(r!.remaining).toBe(0)
    // a: 10 mins, b: 3 mins → 1500 * 10/13 ≈ 1153.85 → 1154? floor 1153, remainder to b...
    const total = Object.values(r!.allocations).reduce((s, v) => s + v, 0)
    expect(total).toBe(1500)
    expect(r!.allocations.a).toBeGreaterThan(r!.allocations.b)
  })

  it('marks an expired break as not completed', () => {
    const r = restoreFocusSession(record({ mode: 'break', endsAt: 1000 }), 2000)
    expect(r!.completed).toBe(false)
    expect(r!.running).toBe(false)
    expect(r!.remaining).toBe(0)
    expect(r!.allocations).toEqual({})
  })

  it('restores paused sessions with remaining time', () => {
    const r = restoreFocusSession(
      record({ running: false, endsAt: null, remaining: 321, since: null }),
      5000,
    )
    expect(r!.running).toBe(false)
    expect(r!.remaining).toBe(321)
    expect(r!.since).toBeNull()
    expect(r!.segments).toEqual([{ taskId: 'a', ms: 100_000 }])
  })
})

type FakeStorage = { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void }

function installFakeStorage(): FakeStorage {
  const data = new Map<string, string>()
  const storage: FakeStorage = {
    getItem: (k) => (data.has(k) ? (data.get(k) as string) : null),
    setItem: (k, v) => {
      data.set(k, v)
    },
    removeItem: (k) => {
      data.delete(k)
    },
  }
  ;(globalThis as unknown as { window: { localStorage: FakeStorage } }).window = { localStorage: storage }
  return storage
}

afterEach(() => {
  delete (globalThis as unknown as { window?: unknown }).window
})

describe('focus session storage', () => {
  it('round-trips a record and clears it with null', () => {
    installFakeStorage()
    writeFocusSession(record())
    const read = readFocusSession()
    expect(read).toEqual(record())
    writeFocusSession(null)
    expect(readFocusSession()).toBeNull()
  })

  it('returns null for corrupted storage content', () => {
    const storage = installFakeStorage()
    storage.setItem(FOCUS_SESSION_KEY, 'not-json')
    expect(readFocusSession()).toBeNull()
    storage.setItem(FOCUS_SESSION_KEY, JSON.stringify({ v: 1, mode: 'focus', running: true }))
    const read = readFocusSession()
    expect(read).not.toBeNull()
    expect(read!.running).toBe(false)
  })
})
