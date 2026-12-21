import { useEffect, useRef, useState } from 'react'
import { Terminal as TerminalIcon } from 'lucide-react'
import GlassPanel from './GlassPanel'
import { useAmbient, ACCENTS, type AccentName, type BackgroundMode } from '../store/ambient'
import { useSound, type NoiseType } from '../store/sound'
import { useI18n, useT } from '../store/i18n'
import { useMusic } from '../store/music'
import { useFocus } from '../store/focus'
import { useNotes } from '../store/notes'
import { useTasks } from '../store/tasks'
import { useSynth } from '../store/synth'
import { useOrbit } from '../store/orbit'
import { dateKey } from '../lib/focus'
import { isChecked } from '../lib/orbit'
import { completeTerminalInput, parseCommand } from '../lib/terminal'
import { downloadBackup } from '../lib/backup'
import { cn } from '../lib/utils'

interface Line {
  kind: 'cmd' | 'out' | 'err'
  text: string
}

const NOISE: NoiseType[] = ['off', 'white', 'pink', 'brown', 'rain']
const BG_MODES: BackgroundMode[] = ['particles', 'fluid']
const HISTORY_KEY = 'aether.term.history'
const HISTORY_LIMIT = 50

function readHistory(): string[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string').slice(-HISTORY_LIMIT)
      : []
  } catch {
    return []
  }
}

export default function Terminal() {
  const ambient = useAmbient()
  const sound = useSound()
  const music = useMusic()
  const focus = useFocus()
  const notes = useNotes()
  const tasks = useTasks()
  const synth = useSynth()
  const orbit = useOrbit()
  const { lang, setLang } = useI18n()
  const t = useT()
  const [input, setInput] = useState('')
  const [history, setHistory] = useState<string[]>(() => readHistory())
  const [histIndex, setHistIndex] = useState(-1)
  const [lines, setLines] = useState<Line[]>(() => [
    { kind: 'out', text: 'AETHER TTY · v' + (typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'dev') },
    { kind: 'out', text: 'type help to list commands' },
  ])
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [lines])

  const push = (kind: Line['kind'], text: string) => {
    setLines((prev) => [...prev, { kind, text }].slice(-120))
  }
  const out = (text: string) => push('out', text)
  const err = (text: string) => push('err', text)

  const helpText = () => {
    const zh = lang === 'zh'
    return [
      zh ? '命令列表：' : 'Commands:',
      '  help                     ' + (zh ? '显示帮助' : 'show this help'),
      '  clear                    ' + (zh ? '清空终端' : 'clear terminal'),
      '  focus <1-180>            ' + (zh ? '开始专注 N 分钟' : 'start focus for N minutes'),
      '  pause / resume / reset   ' + (zh ? '暂停 / 继续 / 重置专注' : 'pause / resume / reset focus'),
      '  note <text>              ' + (zh ? '新增一条速记' : 'add a note'),
      '  accent <lime|cyan|magenta|amber>',
      '  bg <particles|fluid>     ' + (zh ? '切换背景' : 'switch background'),
      '  grid / scan              ' + (zh ? '切换网格 / 扫描线' : 'toggle grid / scanline'),
      '  lang <zh|en>             ' + (zh ? '切换语言' : 'switch language'),
      '  play / next / prev       ' + (zh ? '音乐控制' : 'music control'),
      '  noise <off|white|pink|brown|rain>',
      '  sleep <off|1-600>        ' + (zh ? '睡眠定时器（分钟）' : 'sleep timer in minutes'),
      '  task <title>             ' + (zh ? '新增一个任务' : 'add a task'),
      '  synth <on|off>           ' + (zh ? '开启 / 关闭合成声场' : 'start / stop synth'),
      '  orbit <habit>            ' + (zh ? '今日打卡 / 取消某个习惯' : 'toggle today’s habit check-in'),
      '  export                   ' + (zh ? '导出本地数据备份' : 'export local data backup'),
    ].join('\n')
  }

  const runLine = (raw: string) => {
    const line = raw.trim()
    if (!line) return
    const parsed = parseCommand(line)
    if (!parsed) return
    setHistory((prev) => {
      if (prev[prev.length - 1] === line) return prev
      const next = [...prev, line].slice(-HISTORY_LIMIT)
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(next))
      } catch {
        /* ignore */
      }
      return next
    })
    setHistIndex(-1)
    if (parsed.name === 'clear') {
      setLines([])
      setInput('')
      return
    }
    push('cmd', `$ ${line}`)
    setInput('')
    const zh = lang === 'zh'
    switch (parsed.name) {
      case 'help':
        out(helpText())
        break
      case 'focus': {
        const n = Number(parsed.arg)
        if (!Number.isFinite(n) || n < 1 || n > 180) {
          err(zh ? '用法：focus <1-180>（分钟）' : 'usage: focus <1-180> (minutes)')
          break
        }
        if (focus.startWithMinutes(n)) out(zh ? `专注已开始：${Math.round(n)} 分钟` : `focus started: ${Math.round(n)} min`)
        else err(zh ? '无法开始专注' : 'failed to start focus')
        break
      }
      case 'pause':
        focus.pause()
        out(zh ? '专注已暂停' : 'focus paused')
        break
      case 'resume':
        focus.start()
        out(zh ? '专注已继续' : 'focus resumed')
        break
      case 'reset':
        focus.reset()
        out(zh ? '专注已重置' : 'focus reset')
        break
      case 'note':
        if (!parsed.arg.trim()) {
          err(zh ? '用法：note <文字>' : 'usage: note <text>')
          break
        }
        notes.addNote(parsed.arg)
        out(zh ? '速记已保存' : 'note saved')
        break
      case 'accent': {
        const a = ACCENTS.find((x) => x.name === parsed.arg.trim().toLowerCase())
        if (!a) {
          err(zh ? '可用颜色：lime / cyan / magenta / amber' : 'available: lime / cyan / magenta / amber')
          break
        }
        ambient.setAccent(a.name as AccentName)
        out(zh ? `强调色：${a.label}` : `accent: ${a.label}`)
        break
      }
      case 'bg': {
        const mode = parsed.arg.trim().toLowerCase() as BackgroundMode
        if (!BG_MODES.includes(mode)) {
          err(zh ? '用法：bg <particles|fluid>' : 'usage: bg <particles|fluid>')
          break
        }
        ambient.setBackgroundMode(mode)
        out(zh ? `背景：${mode}` : `background: ${mode}`)
        break
      }
      case 'grid':
        ambient.toggleGrid()
        out(zh ? '网格底纹已切换' : 'grid toggled')
        break
      case 'scan':
        ambient.toggleScanline()
        out(zh ? '扫描线已切换' : 'scanline toggled')
        break
      case 'lang': {
        const target = parsed.arg.trim().toLowerCase()
        if (target !== 'zh' && target !== 'en') {
          err('usage: lang <zh|en>')
          break
        }
        setLang(target)
        out(target === 'zh' ? '语言：中文' : 'Language: English')
        break
      }
      case 'play':
        music.togglePlay()
        out(zh ? '播放 / 暂停已切换' : 'play / pause toggled')
        break
      case 'next':
        music.next()
        out(zh ? '下一首' : 'next track')
        break
      case 'prev':
        music.prev()
        out(zh ? '上一首' : 'previous track')
        break
      case 'export':
        try {
          const count = downloadBackup()
          out(zh ? `已导出备份（${count} 项数据）` : `backup exported (${count} keys)`)
        } catch {
          err(zh ? '导出失败' : 'export failed')
        }
        break
      case 'noise': {
        const type = parsed.arg.trim().toLowerCase() as NoiseType
        if (!NOISE.includes(type)) {
          err('usage: noise <off|white|pink|brown|rain>')
          break
        }
        sound.setNoiseType(type)
        out(
          !sound.enabled && type !== 'off'
            ? zh
              ? `环境噪声：${type}（音效总开关已关闭，开启后才会发声）`
              : `noise: ${type} (master sound switch is off)`
            : zh
              ? `环境噪声：${type}`
              : `noise: ${type}`,
        )
        break
      }
      case 'task': {
        const title = parsed.arg.trim()
        if (!title) {
          err(zh ? '用法：task <任务名>' : 'usage: task <title>')
          break
        }
        const id = tasks.addTask({ title, priority: 'medium' })
        if (id) out(zh ? `任务已添加：${title}` : `task added: ${title}`)
        else err(zh ? '任务添加失败' : 'failed to add task')
        break
      }
      case 'synth': {
        const arg = parsed.arg.trim().toLowerCase()
        if (arg === 'on') {
          if (!sound.enabled) {
            err(zh ? '音效总开关已关闭，请先在 Ambient 开启' : 'master sound is off; enable it in Ambient')
            break
          }
          out(synth.start() ? (zh ? '合成声场已开始' : 'synth started') : zh ? '无法开始合成声场' : 'failed to start synth')
        } else if (arg === 'off') {
          synth.stop()
          out(zh ? '合成声场已停止' : 'synth stopped')
        } else {
          err('usage: synth <on|off>')
        }
        break
      }
      case 'orbit': {
        const name = parsed.arg.trim().toLowerCase()
        if (!name) {
          out(
            orbit.habits.length === 0
              ? zh
                ? '还没有习惯'
                : 'no habits yet'
              : orbit.habits.map((h) => h.icon + ' ' + h.name).join(' · '),
          )
          break
        }
        const habit = orbit.habits.find((h) => h.name.toLowerCase() === name)
        if (!habit) {
          err(zh ? '没有找到习惯：' + parsed.arg.trim() : 'habit not found: ' + parsed.arg.trim())
          break
        }
        const day = dateKey(new Date())
        const was = isChecked(orbit.checkins, habit.id, day)
        orbit.toggleCheckin(habit.id, day)
        out(
          zh
            ? habit.name + '：' + (was ? '已取消今日打卡' : '今日已打卡')
            : habit.name + ': ' + (was ? 'unchecked today' : 'checked in today'),
        )
        break
      }
      case 'sleep': {
        const arg = parsed.arg.trim().toLowerCase()
        if (arg === 'off' || arg === '') {
          music.setSleepTimer(null)
          out(zh ? '睡眠定时器已关闭' : 'sleep timer off')
          break
        }
        const n = Number(arg)
        if (!Number.isFinite(n) || n < 1 || n > 600) {
          err('usage: sleep <off|1-600>')
          break
        }
        music.setSleepTimer(n)
        out(zh ? `睡眠定时器：${Math.round(n)} 分钟` : `sleep timer: ${Math.round(n)} min`)
        break
      }
      default:
        err(
          zh
            ? `未知命令：${parsed.name}（输入 help 查看用法）`
            : `unknown command: ${parsed.name} (try help)`,
        )
    }
  }

  const chips: { label: string; cmd: string }[] = [
    { label: 'help', cmd: 'help' },
    { label: 'focus 25', cmd: 'focus 25' },
    { label: t('terminal.chipNote'), cmd: `note ${t('terminal.chipNoteText')}` },
    { label: 'accent cyan', cmd: 'accent cyan' },
    { label: 'bg fluid', cmd: 'bg fluid' },
    { label: 'play', cmd: 'play' },
    { label: 'white noise', cmd: 'noise white' },
    { label: 'export', cmd: 'export' },
  ]

  return (
    <GlassPanel index="// SHELL_TERM" label="TTY">
      <div className="p-6 md:p-8">
        <div className="flex items-center gap-2">
          <TerminalIcon size={15} className="accent-text" />
          <span className="mono-label">TERMINAL · {t('terminal.title')}</span>
          <span className="mono-label ml-auto hidden sm:inline">{t('terminal.hint')}</span>
        </div>
        <div
          ref={scrollRef}
          className="mt-5 h-48 overflow-y-auto rounded-xl border border-white/8 bg-black/30 p-3 font-mono text-[11px] leading-relaxed no-scrollbar md:h-56"
          role="log"
          aria-live="polite"
        >
          {lines.map((l, i) => (
            <div
              key={i}
              className={cn(
                'whitespace-pre-wrap break-words',
                l.kind === 'cmd'
                  ? 'mt-1 accent-text'
                  : l.kind === 'err'
                    ? 'text-[var(--signal-amber)]'
                    : 'text-[var(--text-secondary)]',
              )}
            >
              {l.text}
            </div>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            runLine(input)
          }}
          className="mt-4 flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.02] px-4 py-2 focus-within:border-[var(--accent-line)]"
        >
          <span className="font-mono text-xs accent-text">$</span>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Tab') {
                e.preventDefault()
                const next = completeTerminalInput(input)
                if (next !== input) setInput(next)
              } else if (e.key === 'ArrowUp') {
                if (history.length === 0) return
                e.preventDefault()
                const next = histIndex < 0 ? history.length - 1 : Math.max(0, histIndex - 1)
                setHistIndex(next)
                setInput(history[next])
              } else if (e.key === 'ArrowDown') {
                if (histIndex < 0) return
                e.preventDefault()
                const next = histIndex + 1
                if (next >= history.length) {
                  setHistIndex(-1)
                  setInput('')
                } else {
                  setHistIndex(next)
                  setInput(history[next])
                }
              }
            }}
            placeholder={t('terminal.placeholder')}
            className="min-h-[36px] min-w-0 flex-1 bg-transparent font-mono text-xs text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]"
            aria-label={t('terminal.input')}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
          />
          <button
            type="submit"
            className="mono-label rounded-md border border-white/10 px-2 py-1 transition hover:accent-text"
            aria-label={t('cmd.exec')}
          >
            ↵
          </button>
        </form>
        <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1 md:hidden">
          {chips.map((c) => (
            <button
              key={c.label}
              type="button"
              onClick={() => runLine(c.cmd)}
              className="shrink-0 rounded-full border border-white/10 bg-white/[0.02] px-3 py-1.5 font-mono text-[10px] text-[var(--text-secondary)] transition active:scale-95"
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>
    </GlassPanel>
  )
}
