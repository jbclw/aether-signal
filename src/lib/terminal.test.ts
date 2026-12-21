import { describe, expect, it } from 'vitest'
import { completeTerminalInput, parseCommand } from './terminal'

describe('parseCommand', () => {
  it('parses command names and arguments', () => {
    expect(parseCommand('  Focus 25  ')).toEqual({ name: 'focus', args: ['25'], arg: '25' })
    expect(parseCommand('note hello world')).toEqual({ name: 'note', args: ['hello', 'world'], arg: 'hello world' })
    expect(parseCommand('help')).toEqual({ name: 'help', args: [], arg: '' })
  })

  it('returns null for empty input', () => {
    expect(parseCommand('   ')).toBeNull()
    expect(parseCommand('')).toBeNull()
  })

  it('completes unique command and argument prefixes', () => {
    expect(completeTerminalInput('fo')).toBe('focus ')
    expect(completeTerminalInput('noise wh')).toBe('noise white ')
    expect(completeTerminalInput('accent c')).toBe('accent cyan ')
    expect(completeTerminalInput('p')).toBe('p')
    expect(completeTerminalInput('note hello')).toBe('note hello')
    expect(completeTerminalInput('synth of')).toBe('synth off ')
  })
})
