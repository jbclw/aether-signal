import { useEffect, useState } from 'react'
import {
  Activity,
  AudioLines,
  Clock,
  Command,
  ListTodo,
  Music2,
  Orbit as OrbitIcon,
  SlidersHorizontal,
  Sparkles,
  StickyNote,
  Timer,
} from 'lucide-react'
import { useMusic } from '../store/music'
import { useFocus } from '../store/focus'
import { useSynth } from '../store/synth'
import { useT } from '../store/i18n'
import { useViewTransition } from '../hooks/useViewTransition'
import { cn } from '../lib/utils'
import {
  DEFAULT_MOBILE_BAR,
  MOBILE_BAR_ITEM_DEFS,
  sanitizeMobileBar,
  type MobileBarItemId,
} from '../lib/shell'

const BAR_KEY = 'aether.mobilebar.v1'

const ICONS: Record<MobileBarItemId, typeof Command> = {
  cmd: Command,
  music: Music2,
  notes: StickyNote,
  focus: Timer,
  tasks: ListTodo,
  synth: AudioLines,
  orbit: OrbitIcon,
  prism: Sparkles,
  ambient: SlidersHorizontal,
  chronos: Clock,
  pulse: Activity,
}

function readBar(): MobileBarItemId[] {
  try {
    const raw = localStorage.getItem(BAR_KEY)
    if (!raw) return DEFAULT_MOBILE_BAR
    return sanitizeMobileBar(JSON.parse(raw))
  } catch {
    return DEFAULT_MOBILE_BAR
  }
}

/** 手机端底部快捷栏：桌面（md 及以上）隐藏；4 个槽位可在 Ambient 中自定义 */
export default function MobileBar({ onOpenPalette }: { onOpenPalette: () => void }) {
  const music = useMusic()
  const focus = useFocus()
  const synth = useSynth()
  const t = useT()
  const transition = useViewTransition()
  const [items, setItems] = useState<MobileBarItemId[]>(() => readBar())

  useEffect(() => {
    const sync = () => setItems(readBar())
    window.addEventListener('aether:mobilebar-change', sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener('aether:mobilebar-change', sync)
      window.removeEventListener('storage', sync)
    }
  }, [])

  if (music.deckOpen) return null

  const itemClass =
    'flex min-h-[56px] min-w-0 flex-col items-center justify-center gap-1 px-1 text-center transition active:scale-95'

  return (
    <nav
      aria-label={t('mobile.bar')}
      className="fixed inset-x-0 bottom-0 z-[140] border-t border-white/8 bg-[var(--ink-950)]/88 backdrop-blur-xl md:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="mx-auto grid max-w-lg grid-cols-4">
        {items.map((id) => {
          const Icon = ICONS[id]
          const def = MOBILE_BAR_ITEM_DEFS.find((d) => d.id === id)
          const active =
            id === 'focus' ? focus.running : id === 'music' ? music.playing : id === 'synth' ? synth.playing : false
          const label = t(def?.labelKey ?? id)
          return (
            <button
              key={id}
              onClick={() => {
                if (id === 'cmd') onOpenPalette()
                else if (id === 'music') music.setDeckOpen(true)
                else transition(id, { variant: 'nav' })
              }}
              className={itemClass}
              data-cursor="hover"
              aria-label={label}
            >
              <Icon size={17} className={cn(active ? 'accent-text' : 'text-[var(--text-secondary)]')} />
              <span className="mono-label max-w-full truncate text-[9px]">{label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
