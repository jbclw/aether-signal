import { motion } from 'framer-motion'
import { Maximize2, Pause, Play, RotateCcw, Target, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import GlassPanel from '../components/GlassPanel'
import SectionHeader from '../components/SectionHeader'
import ScrollReveal from '../components/ScrollReveal'
import { useFocus, useFocusTime, type FocusMode } from '../store/focus'
import { useSound, type NoiseType } from '../store/sound'
import { useTasks } from '../store/tasks'
import { useNotes } from '../store/notes'
import { useT } from '../store/i18n'
import { useDialogA11y } from '../hooks/useDialogA11y'
import { useTodayKey } from '../hooks/useTodayKey'
import { formatDuration } from '../lib/utils'
import { calcStreak, recentDays, todaySeconds } from '../lib/focus'
import { cn } from '../lib/utils'

const PRESETS: Record<FocusMode, number[]> = { focus: [25, 15, 5], break: [5, 10, 15] }
const NOISE_QUICK: { type: NoiseType; key: string }[] = [
  { type: 'off', key: 'ambient.noiseOff' },
  { type: 'white', key: 'ambient.noiseWhite' },
  { type: 'rain', key: 'ambient.noiseRain' },
  { type: 'pink', key: 'ambient.noisePink' },
  { type: 'brown', key: 'ambient.noiseBrown' },
]

export default function Focus() {
  const focus = useFocus()
  const { remaining } = useFocusTime()
  const { mode, duration, running, rounds, history, fullscreen } = focus
  const sound = useSound()
  const tasks = useTasks()
  const notes = useNotes()
  const t = useT()
  const [customMin, setCustomMin] = useState('')
  const [summaryText, setSummaryText] = useState('')
  const overlayRef = useDialogA11y<HTMLDivElement>(fullscreen, () => focus.setFullscreen(false))
  const summaryRef = useDialogA11y<HTMLDivElement>(focus.summaryOpen, () => focus.dismissSummary())
  const todayKey = useTodayKey()
  // 日期变化（跨午夜）时重新生成热力图日期序列
  const days = useMemo(() => recentDays(84), [todayKey])
  const modeLabel = (m: FocusMode) => (m === 'focus' ? t('focus.modeFocus') : t('focus.modeBreak'))

  useEffect(() => {
    const onFullscreen = () => focus.setFullscreen(true)
    window.addEventListener('aether:focus-fullscreen', onFullscreen)
    return () => window.removeEventListener('aether:focus-fullscreen', onFullscreen)
  }, [focus.setFullscreen])

  const progress = duration > 0 ? 1 - remaining / duration : 0
  const R = 80
  const C = 2 * Math.PI * R
  const todaySec = todaySeconds(history)
  const streak = calcStreak(history)
  const activeTask = tasks.activeTask
  const goalPct = Math.min(100, Math.round((todaySec / (focus.goalMinutes * 60)) * 100))

  const saveSummary = () => {
    const text = summaryText.trim()
    if (text) {
      const suffix = activeTask ? `#专注 · ${activeTask.title}` : '#专注'
      notes.addNote(`${text}\n\n${suffix}`)
    }
    setSummaryText('')
    focus.dismissSummary()
    sound.play(text ? 'success' : 'click')
  }

  const applyCustom = () => {
    const n = parseInt(customMin, 10)
    if (Number.isNaN(n) || n < 1 || n > 180) return
    focus.setDuration(n * 60)
    setCustomMin('')
    sound.play('click')
  }

  const isCustom = !PRESETS[mode].includes(duration / 60)
  const customDisplay = isCustom ? `${duration / 60}m` : ''

  return (
    <section id="focus" className="px-6 py-24 md:px-12 md:py-32">
      <div className="mx-auto max-w-6xl">
        <SectionHeader
          index="04 / FOCUS"
          en="POMODORO · TIMER"
          title={t('focus.title')}
          desc={t('focus.desc')}
        />

        <ScrollReveal delay={0.05}>
          <GlassPanel index="// FOCUS_CORE" label={modeLabel(mode).toUpperCase()}>
            <div className="grid grid-cols-1 gap-8 p-8 md:grid-cols-[1fr_1fr] md:p-12">
              {/* 圆环计时 */}
              <div className="flex flex-col items-center justify-center">
                <div className="relative aspect-square w-full max-w-[260px]">
                  <svg viewBox="0 0 200 200" className="h-full w-full -rotate-90">
                    <circle cx="100" cy="100" r={R} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="6" />
                    <motion.circle
                      cx="100"
                      cy="100"
                      r={R}
                      fill="none"
                      stroke="var(--accent)"
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeDasharray={C}
                      animate={{ strokeDashoffset: C * (1 - progress) }}
                      transition={{ duration: 0.3, ease: 'linear' }}
                      style={{ filter: 'drop-shadow(0 0 8px var(--accent-glow))' }}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="font-mono text-5xl tracking-tight text-grad md:text-6xl">
                      {formatDuration(remaining)}
                    </span>
                    <span className="mono-label mt-2">
                      {modeLabel(mode)} · {Math.round(progress * 100)}%
                    </span>
                  </div>
                </div>

                {/* 控制按钮 */}
                <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                  <button
                    onClick={focus.toggle}
                    className="btn btn-primary !px-6"
                    data-cursor="hover"
                  >
                    {running ? <Pause size={16} /> : <Play size={16} />}
                    {running ? t('focus.pause') : t('focus.start')}
                  </button>
                  <button
                    onClick={focus.reset}
                    className="btn !px-5"
                    data-cursor="hover"
                    aria-label={t('focus.reset')}
                  >
                    <RotateCcw size={15} /> {t('focus.reset')}
                  </button>
                  <button
                    onClick={() => {
                      focus.setFullscreen(true)
                      sound.play('open')
                    }}
                    className="btn !px-5"
                    data-cursor="hover"
                    aria-label={t('focus.fullscreen')}
                    title={t('focus.fullscreen')}
                  >
                    <Maximize2 size={15} />
                  </button>
                </div>
              </div>

              {/* 模式与预设 */}
              <div className="flex flex-col justify-center gap-6">
                <div className="flex gap-2">
                  {(Object.keys(PRESETS) as FocusMode[]).map((m) => (
                    <button
                      key={m}
                      onClick={() => focus.setMode(m)}
                      className={`flex-1 rounded-xl border px-4 py-3 text-sm transition ${
                        mode === m
                          ? 'border-[var(--accent-line)] bg-[var(--accent-soft)] accent-text'
                          : 'border-white/10 text-[var(--text-secondary)] hover:border-white/20'
                      }`}
                      data-cursor="hover"
                    >
                      {modeLabel(m)}{t('focus.modeWord')}
                    </button>
                  ))}
                </div>

                {/* 关联任务 */}
                <div className="rounded-xl border border-white/8 bg-white/[0.02] p-3">
                  <div className="mono-label mb-2 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Target size={11} /> {t('focus.task')}
                    </span>
                    {activeTask && (
                      <button
                        onClick={() => tasks.setActiveTaskId(null)}
                        className="flex items-center gap-1 text-[10px] transition hover:accent-text"
                        data-cursor="hover"
                      >
                        <X size={10} /> {t('focus.clearTask')}
                      </button>
                    )}
                  </div>
                  <select
                    value={tasks.activeTaskId ?? ''}
                    onChange={(e) => tasks.setActiveTaskId(e.target.value || null)}
                    aria-label={t('focus.task')}
                    className="min-h-[40px] w-full rounded-lg border border-white/10 bg-[var(--ink-900)] px-3 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-line)]"
                  >
                    <option value="">{t('focus.noTask')}</option>
                    {tasks.tasks
                      .filter((task) => !task.done)
                      .map((task) => (
                        <option key={task.id} value={task.id}>
                          {task.title}
                        </option>
                      ))}
                  </select>
                  {activeTask && (
                    <div className="mt-2 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                      <span>{t('focus.taskFocus')}</span>
                      <span className="font-mono accent-text">{formatDuration(activeTask.focusSeconds)}</span>
                    </div>
                  )}
                </div>

                {/* 每日目标 */}
                <div>
                  <div className="mono-label mb-2 flex items-center justify-between gap-2">
                    <span>{t('focus.dailyGoal')}</span>
                    <span className="accent-text">
                      {Math.round(todaySec / 60)} / {focus.goalMinutes} min · {goalPct}%
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={goalPct}
                    aria-label={t('focus.dailyGoal')}
                    className="h-2 overflow-hidden rounded-full bg-white/5"
                  >
                    <div
                      className="h-full rounded-full bg-[var(--accent)] transition-all"
                      style={{ width: `${goalPct}%` }}
                    />
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <button
                      onClick={() => focus.setGoalMinutes(focus.goalMinutes - 15)}
                      className="min-h-[34px] rounded-lg border border-white/10 px-2.5 font-mono text-[11px] text-[var(--text-secondary)] transition hover:border-[var(--accent-line)]"
                      data-cursor="hover"
                    >
                      −15m
                    </button>
                    <span className="mono-label flex-1 text-center">
                      {t('focus.goalCurrent')} {focus.goalMinutes}m
                    </span>
                    <button
                      onClick={() => focus.setGoalMinutes(focus.goalMinutes + 15)}
                      className="min-h-[34px] rounded-lg border border-white/10 px-2.5 font-mono text-[11px] text-[var(--text-secondary)] transition hover:border-[var(--accent-line)]"
                      data-cursor="hover"
                    >
                      +15m
                    </button>
                  </div>
                </div>

                {/* 自动循环与噪声快捷开关 */}
                <div className="flex flex-col gap-3 rounded-xl border border-white/8 bg-white/[0.02] p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="mono-label">{t('focus.autoCycle')}</div>
                      <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-muted)]">
                        {t('focus.autoCycleHint')}
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={focus.autoCycle}
                      aria-label={t('focus.autoCycle')}
                      onClick={() => {
                        focus.toggleAutoCycle()
                        sound.play('toggle')
                      }}
                      className={cn(
                        'relative mt-0.5 h-5 w-9 shrink-0 rounded-full border transition',
                        focus.autoCycle
                          ? 'border-[var(--accent-line)] bg-[var(--accent-soft)]'
                          : 'border-white/10 bg-white/5',
                      )}
                      data-cursor="hover"
                    >
                      <span
                        className={cn(
                          'absolute left-0.5 top-0.5 h-3.5 w-3.5 rounded-full transition-transform',
                          focus.autoCycle
                            ? 'translate-x-4 bg-[var(--accent)]'
                            : 'bg-white/40',
                        )}
                      />
                    </button>
                  </div>
                  <div>
                    <div className="mono-label mb-2">{t('focus.quickNoise')}</div>
                    <NoiseQuick />
                  </div>
                </div>

                <div>
                  <div className="mono-label mb-3">DURATION · {t('focus.duration')}</div>
                  <div className="flex flex-wrap gap-2">
                    {PRESETS[mode].map((min) => (
                      <button
                        key={min}
                        onClick={() => {
                          focus.setDuration(min * 60)
                          setCustomMin('')
                        }}
                        className={`min-h-[44px] rounded-lg border px-4 py-2.5 font-mono text-sm transition ${
                          duration === min * 60
                            ? 'border-[var(--accent-line)] accent-text'
                            : 'border-white/10 text-[var(--text-secondary)] hover:border-white/20'
                        }`}
                        data-cursor="hover"
                      >
                        {min}m
                      </button>
                    ))}
                    {isCustom && (
                      <span className="inline-flex min-h-[44px] items-center rounded-lg border border-[var(--accent-line)] px-4 py-2.5 font-mono text-sm accent-text">
                        {customDisplay}
                      </span>
                    )}
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <div className="mono-label shrink-0">{t('focus.custom')} ·</div>
                    <input
                      type="number"
                      min={1}
                      max={180}
                      value={customMin}
                      onChange={(e) => setCustomMin(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') applyCustom()
                      }}
                      onBlur={() => {
                        if (customMin) applyCustom()
                      }}
                      placeholder={t('focus.customHint')}
                      className="min-h-[44px] w-32 rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 font-mono text-sm text-[var(--text-primary)] outline-none transition placeholder:text-[var(--text-muted)] focus:border-[var(--accent-line)]"
                      data-cursor="hover"
                      aria-label={t('focus.custom')}
                    />
                    <button onClick={applyCustom} className="btn !px-4" data-cursor="hover">
                      {t('focus.apply')}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-xl border border-white/5 bg-white/[0.02] p-4">
                    <div className="mono-label">{t('focus.rounds')}</div>
                    <div className="mt-1 font-mono text-2xl accent-text">{rounds}</div>
                    <button
                      onClick={focus.resetRounds}
                      className="mono-label mt-1 transition hover:accent-text"
                      data-cursor="hover"
                    >
                      {t('focus.zeroOut')} →
                    </button>
                  </div>
                  <div className="rounded-xl border border-white/5 bg-white/[0.02] p-4">
                    <div className="mono-label">{t('focus.today')}</div>
                    <div className="mt-1 font-mono text-2xl accent-text">
                      {Math.round(todaySec / 60)}<span className="text-xs">m</span>
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/5 bg-white/[0.02] p-4">
                    <div className="mono-label">{t('focus.streak')}</div>
                    <div className="mt-1 font-mono text-2xl accent-text">
                      {streak}<span className="text-xs">d</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 专注历史热力图 */}
            <div className="border-t border-white/5 p-6 md:p-8">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <span className="mono-label">{t('focus.history')}</span>
                <span className="text-[11px] text-[var(--text-muted)]">{t('focus.heatmapHint')}</span>
              </div>
              <HistoryHeatmap history={history} days={days} />
            </div>
          </GlassPanel>
        </ScrollReveal>
      </div>

      {/* 全屏专注模式（手机/桌面通用） */}
      {fullscreen && (
        <div
          ref={overlayRef}
          role="dialog"
          aria-modal="true"
          aria-label={t('focus.fullscreen')}
          tabIndex={-1}
          className="fixed inset-0 z-[195] flex flex-col items-center justify-center bg-[var(--ink-950)]/95 px-6 backdrop-blur-xl"
          style={{
            paddingTop: 'env(safe-area-inset-top)',
            paddingBottom: 'env(safe-area-inset-bottom)',
          }}
        >
          <div className="mono-label absolute left-1/2 top-[max(1.5rem,env(safe-area-inset-top))] -translate-x-1/2">
            AETHER · {modeLabel(mode).toUpperCase()}
          </div>
          <button
            onClick={() => focus.setFullscreen(false)}
            className="absolute right-5 top-[max(1.25rem,env(safe-area-inset-top))] flex h-10 w-10 items-center justify-center rounded-full border border-white/10 text-[var(--text-secondary)] transition hover:border-white/20 hover:text-[var(--text-primary)]"
            aria-label={t('focus.exitFullscreen')}
            title={t('focus.exitFullscreen')}
            data-cursor="hover"
          >
            <X size={18} />
          </button>
          <div className="pointer-events-none absolute inset-0 -z-10 flex items-center justify-center opacity-20">
            <div className="h-[60vmin] w-[60vmin] rounded-full bg-[var(--accent)] blur-[120px]" />
          </div>
          <div className="font-mono text-[clamp(4rem,18vw,11rem)] leading-none tracking-tight text-grad">
            {formatDuration(remaining)}
          </div>
          <div className="mono-label mt-4">
            {modeLabel(mode)} · {Math.round(progress * 100)}%
          </div>
          {activeTask && (
            <div className="mono-label mt-2 max-w-[80vw] truncate">
              TASK · {activeTask.title}
            </div>
          )}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              data-autofocus
              onClick={focus.toggle}
              className="btn btn-primary !px-7"
              data-cursor="hover"
            >
              {running ? <Pause size={16} /> : <Play size={16} />}
              {running ? t('focus.pause') : t('focus.start')}
            </button>
            <button onClick={focus.reset} className="btn !px-5" data-cursor="hover">
              <RotateCcw size={15} /> {t('focus.reset')}
            </button>
          </div>
          <div className="mt-6 flex flex-col items-center gap-2">
            <span className="mono-label">{t('focus.quickNoise')}</span>
            <NoiseQuick />
          </div>
        </div>
      )}

      {/* 专注结束总结 */}
      {focus.summaryOpen && (
        <div className="fixed inset-0 z-[210] flex items-center justify-center bg-black/60 px-5 backdrop-blur-sm">
          <div
            ref={summaryRef}
            role="dialog"
            aria-modal="true"
            aria-label={t('focus.summaryTitle')}
            tabIndex={-1}
            className="glass-strong w-full max-w-md rounded-2xl border border-white/10 p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="mono-label accent-text">{t('focus.summaryTitle')}</span>
              <button
                onClick={() => {
                  setSummaryText('')
                  focus.dismissSummary()
                }}
                aria-label={t('focus.summarySkip')}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-[var(--text-secondary)] transition hover:border-white/20"
                data-cursor="hover"
              >
                <X size={14} />
              </button>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">
              {t('focus.summaryHint')}
            </p>
            <textarea
              data-autofocus
              value={summaryText}
              onChange={(e) => setSummaryText(e.target.value)}
              rows={3}
              maxLength={240}
              placeholder={t('focus.summaryPlaceholder')}
              className="mt-3 w-full resize-none rounded-xl border border-white/10 bg-white/[0.02] px-3 py-2.5 text-sm text-[var(--text-primary)] outline-none transition placeholder:text-[var(--text-muted)] focus:border-[var(--accent-line)]"
              data-cursor="hover"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                onClick={() => {
                  setSummaryText('')
                  focus.dismissSummary()
                  sound.play('click')
                }}
                className="btn !px-4"
                data-cursor="hover"
              >
                {t('focus.summarySkip')}
              </button>
              <button
                onClick={saveSummary}
                disabled={!summaryText.trim()}
                className="btn btn-primary !px-4 disabled:opacity-40"
                data-cursor="hover"
              >
                {t('focus.summarySave')}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

function NoiseQuick() {
  const sound = useSound()
  const t = useT()
  return (
    <div className="flex flex-wrap gap-1.5">
      {NOISE_QUICK.map(({ type, key }) => {
        const active = sound.noiseType === type
        return (
          <button
            key={type}
            onClick={() => {
              if (type === 'off') {
                sound.setNoiseType('off')
                sound.play('click')
              } else {
                if (!sound.enabled) sound.setEnabled(true)
                sound.setNoiseType(type)
                sound.play('toggle')
              }
            }}
            className={cn(
              'min-h-[34px] rounded-lg border px-2.5 font-mono text-[11px] transition',
              active
                ? 'border-[var(--accent-line)] accent-text bg-[var(--accent-soft)]'
                : 'border-white/10 text-[var(--text-secondary)] hover:border-[var(--accent-line)]',
            )}
            data-cursor="hover"
            aria-pressed={active}
          >
            {t(key)}
          </button>
        )
      })}
    </div>
  )
}

function HistoryHeatmap({
  history,
  days,
}: {
  history: Record<string, number>
  days: string[]
}) {
  return (
    <div className="overflow-x-auto no-scrollbar">
      <div
        className="grid min-w-[300px] gap-1"
        style={{
          gridTemplateRows: 'repeat(7, minmax(0, 1fr))',
          gridAutoFlow: 'column',
          gridAutoColumns: 'minmax(0, 1fr)',
        }}
      >
        {days.map((day) => {
          const sec = history[day] ?? 0
          const level = sec <= 0 ? 0 : sec < 900 ? 1 : sec < 1800 ? 2 : sec < 3600 ? 3 : 4
          return (
            <span
              key={day}
              title={`${day} · ${Math.round(sec / 60)} min`}
              className="aspect-square w-full rounded-[3px]"
              style={{
                background: level === 0 ? 'rgba(255,255,255,0.06)' : 'var(--accent)',
                opacity: level === 0 ? 1 : 0.25 + level * 0.18,
              }}
            />
          )
        })}
      </div>
    </div>
  )
}
