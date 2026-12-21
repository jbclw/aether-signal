export interface ParsedCommand {
  name: string
  args: string[]
  arg: string
}

export const TERMINAL_COMMANDS = [
  'help',
  'clear',
  'focus',
  'pause',
  'resume',
  'reset',
  'note',
  'accent',
  'bg',
  'grid',
  'scan',
  'lang',
  'play',
  'next',
  'prev',
  'export',
  'noise',
  'sleep',
  'task',
  'synth',
  'orbit',
] as const

export const TERMINAL_ARG_OPTIONS: Record<string, string[]> = {
  noise: ['off', 'white', 'pink', 'brown', 'rain'],
  bg: ['particles', 'fluid'],
  lang: ['zh', 'en'],
  accent: ['lime', 'cyan', 'magenta', 'amber'],
  sleep: ['off'],
  focus: ['25', '15', '5', '45'],
  synth: ['on', 'off'],
}

export function parseCommand(input: string): ParsedCommand | null {
  const trimmed = input.trim()
  if (!trimmed) return null
  const parts = trimmed.split(/\s+/)
  const name = parts[0].toLowerCase()
  const args = parts.slice(1)
  return { name, args, arg: args.join(' ') }
}

/** Tab 补全：唯一匹配时返回补全后的输入，否则原样返回 */
export function completeTerminalInput(input: string): string {
  const trimmed = input.trimStart()
  if (!trimmed) return input
  const endsWithSpace = /\s$/.test(input)
  const parts = trimmed.split(/\s+/)
  if (parts.length === 1 && !endsWithSpace) {
    const prefix = parts[0].toLowerCase()
    const matches = TERMINAL_COMMANDS.filter((c) => c.startsWith(prefix))
    return matches.length === 1 ? matches[0] + ' ' : input
  }
  const cmd = parts[0].toLowerCase()
  const options = TERMINAL_ARG_OPTIONS[cmd]
  if (!options) return input
  const argPrefix = parts.length > 1 && !endsWithSpace ? parts[parts.length - 1].toLowerCase() : ''
  const matches = options.filter((o) => o.startsWith(argPrefix))
  if (matches.length === 1) return `${cmd} ${matches[0]} `
  return input
}
