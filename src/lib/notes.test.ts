import { describe, expect, it } from 'vitest'
import { countChars, countWords, extractTags, filterNotes, notesToMarkdown, sanitizeNotes, splitHighlight } from './notes'

describe('notes helpers', () => {
  it('sanitizes stored note records and drops malformed entries', () => {
    expect(sanitizeNotes('not-array')).toEqual([])
    expect(sanitizeNotes(null)).toEqual([])
    const input = [
      { id: 'a', text: 'keep', ts: 10, pinned: true, updatedAt: 12, deletedAt: 13 },
      { id: 'a', text: 'duplicate', ts: 11 },
      { id: 'b', text: '   ', ts: 12 },
      { id: 'c', text: 'no ts' },
      { id: 'd', text: 'bad fields', ts: 20, pinned: 'yes', updatedAt: 'x', deletedAt: -1 },
      'junk',
      null,
    ]
    expect(sanitizeNotes(input)).toEqual([
      { id: 'a', text: 'keep', ts: 10, pinned: true, updatedAt: 12, deletedAt: 13 },
      { id: 'd', text: 'bad fields', ts: 20, pinned: undefined, updatedAt: undefined, deletedAt: undefined },
    ])
  })

  it('extracts unique tags in order', () => {
    expect(extractTags('记录 #专注 和 #阅读，还有 #专注 #A-B')).toEqual(['专注', '阅读', 'A-B'])
    expect(extractTags('no tags')).toEqual([])
  })

  it('counts characters and words', () => {
    expect(countChars('你好 world')).toBe(7)
    expect(countWords('你好 world hello')).toBe(4)
    expect(countWords('')).toBe(0)
  })

  it('filters active/trashed notes by query and tag', () => {
    const notes = [
      { text: '#专注 完成报告', ts: 1 },
      { text: '#阅读 读了一章', ts: 2 },
      { text: '#专注 旧记录', ts: 3, deletedAt: 10 },
    ]
    expect(filterNotes(notes, '', null).map((n) => n.ts)).toEqual([1, 2])
    expect(filterNotes(notes, '', '专注').map((n) => n.ts)).toEqual([1])
    expect(filterNotes(notes, '报告', null).map((n) => n.ts)).toEqual([1])
    expect(filterNotes(notes, '', null, true).map((n) => n.ts)).toEqual([3])
  })

  it('splits highlighted segments case-insensitively', () => {
    expect(splitHighlight('Hello World', 'world')).toEqual([
      { text: 'Hello ', match: false },
      { text: 'World', match: true },
    ])
    expect(splitHighlight('abc', '')).toEqual([{ text: 'abc', match: false }])
    expect(splitHighlight('a.b', '.')).toEqual([
      { text: 'a', match: false },
      { text: '.', match: true },
      { text: 'b', match: false },
    ])
  })

  it('exports markdown for active notes only', () => {
    const md = notesToMarkdown(
      [
        { text: 'note one', ts: new Date(2026, 0, 2, 3, 4).getTime() },
        { text: 'deleted', ts: 2, deletedAt: 99 },
        { text: 'pinned #专注', ts: new Date(2026, 0, 1, 3, 4).getTime(), pinned: true },
      ],
      new Date(2026, 0, 3, 12, 0),
    )
    expect(md).toContain('# AETHER · 速记导出')
    expect(md).toContain('共 2 条')
    expect(md).toContain('2026-01-01 03:04 · 置顶')
    expect(md).toContain('note one')
    expect(md).not.toContain('deleted')
  })
})
