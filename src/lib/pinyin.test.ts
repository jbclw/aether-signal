import { describe, expect, it } from 'vitest'
import { matchesCommandPinyin, pinyinForCommand } from './pinyin'

describe('command pinyin matching', () => {
  it('matches command initials', () => {
    expect(pinyinForCommand('t-grid')).toContain('wgdw')
    expect(matchesCommandPinyin('n-synth', 'hcsc')).toBe(true)
    expect(matchesCommandPinyin('n-prism', 'gcsys')).toBe(true)
    expect(matchesCommandPinyin('act-focus-25', 'fqz')).toBe(true)
    expect(matchesCommandPinyin('act-synth-toggle', 'hcsc')).toBe(true)
    expect(matchesCommandPinyin('act-task-new', 'xj')).toBe(true)
    expect(matchesCommandPinyin('act-task-new', 'zzzz')).toBe(false)
    expect(matchesCommandPinyin('t-grid', 'zzz')).toBe(false)
    expect(matchesCommandPinyin('unknown', '')).toBe(true)
  })
})
