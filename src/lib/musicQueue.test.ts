import { describe, expect, it } from 'vitest'
import { reconcileCurrentTrackAfterLocalRestore, reconcileQueue } from './musicQueue'

describe('music queue reconcile', () => {
  it('fills the queue with all tracks on a fresh install', () => {
    const result = reconcileQueue([], ['a', 'b', 'c'], null, false)
    expect(result.queue).toEqual(['a', 'b', 'c'])
    expect(result.changed).toBe(true)
    expect(result.known.has('a')).toBe(true)
  })

  it('keeps user-removed tracks out when a saved queue exists', () => {
    // 旧版本数据：保存过队列 ['b','c']，曲库里还有被移出的 a
    const first = reconcileQueue(['b', 'c'], ['a', 'b', 'c'], null, true)
    expect(first.queue).toEqual(['b', 'c'])
    expect(first.changed).toBe(false)
    expect(first.known.has('a')).toBe(true)

    // 后续曲库变化（元数据更新）不会把 a 加回来
    const again = reconcileQueue(first.queue, ['a', 'b', 'c'], first.known, true)
    expect(again.queue).toEqual(['b', 'c'])
    expect(again.changed).toBe(false)
    expect(again.queue).toBe(first.queue)
  })

  it('does not resurrect tracks that were removed from the queue', () => {
    // b 被手动移出队列后，元数据更新 / 新增曲目都只追加真正的新曲目
    const removed = reconcileQueue(['a', 'c'], ['a', 'b', 'c'], new Set(['a', 'b', 'c']), true)
    expect(removed.queue).toEqual(['a', 'c'])
    expect(removed.changed).toBe(false)

    const added = reconcileQueue(['a', 'c'], ['a', 'b', 'c', 'd'], new Set(['a', 'b', 'c']), true)
    expect(added.queue).toEqual(['a', 'c', 'd'])
    expect(added.changed).toBe(true)
  })

  it('keeps an explicitly emptied queue empty unless a new track appears', () => {
    const known = new Set(['a', 'b'])
    const empty = reconcileQueue([], ['a', 'b'], known, true)
    expect(empty.queue).toEqual([])
    expect(empty.changed).toBe(false)

    const withNew = reconcileQueue([], ['a', 'b', 'c'], empty.known, true)
    expect(withNew.queue).toEqual(['c'])
  })

  it('uses persisted known ids to append only genuinely new tracks', () => {
    const known = new Set(['a', 'b', 'c'])
    const result = reconcileQueue(['b', 'c'], ['a', 'b', 'c', 'd'], known, true)
    expect(result.queue).toEqual(['b', 'c', 'd'])
  })

  it('ignores missing tracks, empty libraries and duplicate saved ids', () => {
    const result = reconcileQueue(['x', 'a', 'x'], ['a', 'b'], new Set(['a', 'b']), true)
    expect(result.queue).toEqual(['a'])
    expect(result.changed).toBe(true)
    const emptyLib = reconcileQueue(['a'], [], new Set(['a']), true)
    expect(emptyLib.queue).toEqual(['a'])
    expect(emptyLib.changed).toBe(false)
  })
})

describe('reconcile current track after local restore', () => {
  it('keeps an existing track or a restored local record', () => {
    expect(reconcileCurrentTrackAfterLocalRestore('b', ['a', 'b'], [])).toBe('b')
    expect(reconcileCurrentTrackAfterLocalRestore('local:1', ['a'], ['local:1'])).toBe('local:1')
  })

  it('falls back to the first track for local ids from another device', () => {
    expect(reconcileCurrentTrackAfterLocalRestore('local:gone', ['a', 'b'], [])).toBe('a')
    expect(reconcileCurrentTrackAfterLocalRestore('local:gone', [], ['local:9'])).toBe('local:9')
    expect(reconcileCurrentTrackAfterLocalRestore(null, ['a', 'b'], [])).toBe('a')
  })

  it('leaves scan track ids for refreshTracks to validate later', () => {
    // 本地曲库先于扫描曲目就绪时，不能把记住的扫描曲目 id 冲掉
    expect(reconcileCurrentTrackAfterLocalRestore('scan-b.mp3', [], [])).toBe('scan-b.mp3')
  })

  it('returns null when nothing is available yet', () => {
    expect(reconcileCurrentTrackAfterLocalRestore('local:gone', [], [])).toBeNull()
    expect(reconcileCurrentTrackAfterLocalRestore(null, [], [])).toBeNull()
  })
})
