import { describe, expect, it } from 'vitest'
import { findLrcIndex, parseLrc } from './lrc'

describe('parseLrc', () => {
  it('parses standard metadata tags', () => {
    const parsed = parseLrc('[ti:Title]\n[ar:Artist]\n[al:Album]\n[00:10.00]Hello')
    expect(parsed.meta.ti).toBe('Title')
    expect(parsed.meta.ar).toBe('Artist')
    expect(parsed.meta.al).toBe('Album')
    expect(parsed.hasTime).toBe(true)
    expect(parsed.lines).toHaveLength(1)
  })

  it('applies positive offset by moving timestamps earlier and clamps at zero', () => {
    const parsed = parseLrc('[offset:500]\n[00:10.00]Hello\n[00:00.20]Early')
    expect(parsed.lines[0].time).toBe(0)
    expect(parsed.lines[1].time).toBeCloseTo(9.5)
  })

  it('supports multiple time tags on one line', () => {
    const parsed = parseLrc('[00:01.00][00:03.50]Chorus')
    expect(parsed.lines.map((l) => l.time)).toEqual([1, 3.5])
    expect(parsed.lines.every((l) => l.text === 'Chorus')).toBe(true)
  })

  it('marks all subsequent same-timestamp lines as translations', () => {
    const parsed = parseLrc('[00:05.00]Original\n[00:05.00]Translation 1\n[00:05.00]Translation 2')
    expect(parsed.lines.map((l) => l.isTranslation)).toEqual([false, true, true])
  })

  it('keeps plain text as untimed lyrics when there are no time tags', () => {
    const parsed = parseLrc('Line one\nLine two')
    expect(parsed.hasTime).toBe(false)
    expect(parsed.lines.map((l) => l.text)).toEqual(['Line one', 'Line two'])
    expect(parsed.lines.every((l) => l.time === 0)).toBe(true)
    // 纯文本行不能被误判为翻译行，否则关闭翻译后只剩第一行
    expect(parsed.lines.every((l) => l.isTranslation === false)).toBe(true)
  })

  it('ignores plain text when timed lines exist', () => {
    const parsed = parseLrc('Plain text\n[00:01.00]Timed')
    expect(parsed.hasTime).toBe(true)
    expect(parsed.lines).toHaveLength(1)
    expect(parsed.lines[0].text).toBe('Timed')
  })

  it('parses Enhanced LRC word timestamps', () => {
    const parsed = parseLrc(
      '[00:10.00]<00:10.00>Hello <00:10.80>world <00:11.50>!',
    )
    const line = parsed.lines[0]
    expect(line.text).toBe('Hello world !')
    expect(line.words).toHaveLength(3)
    expect(line.words?.map((w) => w.time)).toEqual([10, 10.8, 11.5])
    expect(line.words?.map((w) => w.text)).toEqual(['Hello ', 'world ', '!'])
  })

  it('keeps leading text as a word at the line time', () => {
    const parsed = parseLrc('[00:02.00]Oh <00:02.50>yeah')
    expect(parsed.lines[0].text).toBe('Oh yeah')
    expect(parsed.lines[0].words).toEqual([
      { time: 2, text: 'Oh ' },
      { time: 2.5, text: 'yeah' },
    ])
  })

  it('applies offset to word timestamps and does not share arrays across multi-tag lines', () => {
    const parsed = parseLrc(
      '[offset:500]\n[00:10.00][00:20.00]<00:10.50>Hi <00:11.00>there',
    )
    expect(parsed.lines[0].words?.map((w) => w.time)).toEqual([10, 10.5])
    expect(parsed.lines[1].words?.map((w) => w.time)).toEqual([10, 10.5])
    parsed.lines[0].words![0].time = 0
    expect(parsed.lines[1].words![0].time).toBe(10)
  })
})

describe('findLrcIndex', () => {
  it('finds the last line at or before the given time', () => {
    const { lines } = parseLrc('[00:01.00]A\n[00:03.00]B\n[00:05.00]C')
    expect(findLrcIndex(lines, 0)).toBe(-1)
    expect(findLrcIndex(lines, 1)).toBe(0)
    expect(findLrcIndex(lines, 4.5)).toBe(1)
    expect(findLrcIndex(lines, 10)).toBe(2)
  })

  it('returns the original line when hitting a translation line', () => {
    const { lines } = parseLrc('[00:01.00]Original\n[00:01.00]Translation')
    expect(findLrcIndex(lines, 1.5)).toBe(0)
  })

  it('returns -1 for empty lyrics', () => {
    expect(findLrcIndex([], 5)).toBe(-1)
  })
})
