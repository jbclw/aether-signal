import { motion, useScroll, useTransform } from 'framer-motion'
import { useRef } from 'react'
import { ArrowDown, Command, Flame, ListTodo, Music2, Orbit as OrbitIcon, StickyNote, Timer } from 'lucide-react'
import { useTime } from '../hooks/useTime'
import { useViewTransition } from '../hooks/useViewTransition'
import { useT } from '../store/i18n'
import { useFocus } from '../store/focus'
import { useNotes } from '../store/notes'
import { useMusic } from '../store/music'
import { useTasks } from '../store/tasks'
import { useOrbit } from '../store/orbit'
import { calcStreak, dateKey, todaySeconds } from '../lib/focus'
import { taskStats } from '../lib/tasks'
import { isChecked } from '../lib/orbit'
import { pad2 } from '../lib/utils'
import HeroVisualizer from '../components/HeroVisualizer'
import HeroTitleGlow from '../components/HeroTitleGlow'

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.15 } },
}
const item = {
  hidden: { opacity: 0, y: 24, filter: 'blur(8px)' },
  show: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] as const },
  },
}

export default function Hero({ onOpenPalette }: { onOpenPalette: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start start', 'end start'],
  })
  const y = useTransform(scrollYProgress, [0, 1], [0, -120])
  const opacity = useTransform(scrollYProgress, [0, 0.8], [1, 0])
  const t = useT()
  const transition = useViewTransition()
  const hour = new Date().getHours()
  const greetingKey =
    hour < 5
      ? 'hero.greetingNight'
      : hour < 11
        ? 'hero.greetingMorning'
        : hour < 14
          ? 'hero.greetingNoon'
          : hour < 18
            ? 'hero.greetingAfternoon'
            : 'hero.greetingEvening'

  const startNote = () => {
    document.getElementById('notes')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    window.setTimeout(() => window.dispatchEvent(new Event('aether:focus-note')), 350)
  }

  return (
    <section
      ref={ref}
      id="hero-anchor"
      className="relative flex min-h-[100svh] flex-col justify-between overflow-hidden px-6 pb-10 pt-28 md:px-12 md:pt-32"
    >
      {/* 音乐可视化背景层（仅播放时激活，受音乐浮层 HERO FX 开关控制） */}
      <div className="pointer-events-none absolute inset-0 z-0">
        <HeroVisualizer />
      </div>

      {/* 顶部状态条 */}
      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="relative z-10 flex items-center justify-between text-[11px]"
      >
        <motion.div variants={item} className="mono-label flex items-center gap-3">
          <span className="chip-dot animate-pulseSoft" />
          SIGNAL · ONLINE
        </motion.div>
        <motion.div variants={item} className="mono-label hidden sm:block">
          <HeroClock />
        </motion.div>
      </motion.div>

      {/* 主标题 */}
      <motion.div
        style={{ y, opacity }}
        variants={container}
        initial="hidden"
        animate="show"
        className="relative z-10 mx-auto w-full max-w-6xl"
      >
        <motion.p
          variants={item}
          className="mono-label mb-6 flex items-center gap-3"
        >
          <span className="h-px w-10 bg-white/30" />
          AETHER · 信号台 / {__APP_VERSION__}
        </motion.p>

        <motion.h1
          variants={item}
          className="relative display text-[clamp(3.2rem,15vw,12rem)] leading-[0.9] text-grad"
        >
          <HeroTitleGlow />
          AETHER
        </motion.h1>

        <motion.div
          variants={item}
          className="mt-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between"
        >
          <div className="max-w-md">
            <p className="mono-label mb-2 flex items-center gap-2">
              <span className="chip-dot animate-pulseSoft" /> {t(greetingKey)}
            </p>
            <p className="text-balance text-sm leading-relaxed text-[var(--text-secondary)] md:text-base">
              {t('hero.tagline')}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button className="btn btn-primary" onClick={onOpenPalette}>
              <Command size={14} /> {t('hero.launch')}
            </button>
            <HeroQuickFocus />
            <button className="btn" onClick={startNote} data-cursor="hover">
              <StickyNote size={14} /> {t('hero.quickNote')}
            </button>
            <a
              href="#chronos"
              onClick={(e) => {
                e.preventDefault()
                transition('chronos', { variant: 'nav' })
              }}
              className="btn"
              data-cursor="hover"
            >
              {t('hero.enter')} <ArrowDown size={14} />
            </a>
          </div>
        </motion.div>

        <motion.div variants={item} className="mt-8">
          <HeroStatus />
        </motion.div>
      </motion.div>

      {/* 底部滚动提示 */}
      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="relative z-10 flex items-end justify-between"
      >
        <motion.div variants={item} className="mono-label max-w-[14rem]">
          SCROLL · {t('hero.scroll')}
        </motion.div>
        <motion.div
          variants={item}
          className="hidden flex-col items-center gap-2 md:flex"
        >
          <span className="mono-label">↓</span>
          <span className="h-12 w-px animate-pulseSoft bg-gradient-to-b from-[var(--accent)] to-transparent" />
        </motion.div>
      </motion.div>
    </section>
  )
}

function goSection(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

/** 今日状态条：专注 / 连续打卡 / 速记 / 播放 / 待办 / 习惯，可点击直达对应模块 */
function HeroStatus() {
  const focus = useFocus()
  const notes = useNotes()
  const music = useMusic()
  const tasks = useTasks()
  const orbit = useOrbit()
  const t = useT()
  const todayMin = Math.round(todaySeconds(focus.history) / 60)
  const streak = calcStreak(focus.history)
  const taskInfo = taskStats(tasks.tasks)
  const today = dateKey(new Date())
  const habitsDone = orbit.habits.filter((h) => isChecked(orbit.checkins, h.id, today)).length
  const items = [
    {
      icon: Timer,
      label: t('hero.statusFocus'),
      value: `${todayMin}m`,
      hint: `${focus.goalMinutes}m`,
      action: () => goSection('focus'),
    },
    { icon: Flame, label: t('hero.statusStreak'), value: `${streak}d`, action: () => goSection('focus') },
    {
      icon: StickyNote,
      label: t('hero.statusNotes'),
      value: String(notes.notes.length),
      action: () => goSection('notes'),
    },
    {
      icon: Music2,
      label: t('hero.statusPlaying'),
      value: music.currentTrack?.title ?? t('hero.nonePlaying'),
      playing: music.playing,
      action: () => window.dispatchEvent(new Event('aether:open-deck')),
    },
    {
      icon: ListTodo,
      label: t('hero.statusTasks'),
      value: String(taskInfo.open),
      action: () => goSection('tasks'),
    },
    {
      icon: OrbitIcon,
      label: t('hero.statusHabits'),
      value: `${habitsDone}/${orbit.habits.length}`,
      action: () => goSection('orbit'),
    },
  ]
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
      {items.map(({ icon: Icon, label, value, hint, playing, action }) => (
        <button
          key={label}
          type="button"
          onClick={action}
          data-cursor="hover"
          className="glass flex min-w-0 items-center gap-3 rounded-xl border border-white/8 px-3.5 py-3 text-left transition hover:border-[var(--accent-line)] active:scale-[0.99]"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 accent-text">
            <Icon size={14} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="mono-label text-[9px]">{label}</div>
            <div className="mt-0.5 flex items-center gap-1.5 truncate font-mono text-sm text-[var(--text-primary)]">
              {playing && <span className="chip-dot shrink-0" />}
              <span className="truncate">{value}</span>
              {hint && <span className="shrink-0 text-[var(--text-muted)]">/ {hint}</span>}
            </div>
          </div>
        </button>
      ))}
    </div>
  )
}

/** 开始 25 分钟专注（独立成子组件，避免 Hero 订阅 Focus 更新） */
function HeroQuickFocus() {
  const focus = useFocus()
  const t = useT()
  return (
    <button
      className="btn"
      onClick={() => {
        focus.startWithMinutes(25)
        document.getElementById('focus')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }}
      data-cursor="hover"
    >
      <Timer size={14} /> {t('hero.quickFocus')}
    </button>
  )
}

/** 200ms 时钟独立成子组件，避免整棵 Hero 子树高频重渲染 */
function HeroClock() {
  const time = useTime()
  const timeStr = `${pad2(time.hours)}:${pad2(time.minutes)}:${pad2(time.seconds)}`
  return <>{timeStr} · LOCAL</>
}
