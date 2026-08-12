import { motion } from 'framer-motion'
import { Pause, Play, RotateCcw } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import GlassPanel from '../components/GlassPanel'
import SectionHeader from '../components/SectionHeader'
import ScrollReveal from '../components/ScrollReveal'
import { useLocalStorage } from '../hooks/useLocalStorage'
import { useSound } from '../store/sound'
import { useT } from '../store/i18n'
import { formatDuration } from '../lib/utils'

type Mode = 'focus' | 'break'
const PRESETS: Record<Mode, number[]> = { focus: [25, 15, 5], break: [5, 10, 15] }

export default function Focus() {
  const [mode, setMode] = useState<Mode>('focus')
  const [duration, setDuration] = useLocalStorage<number>('aether.focus.dur', 25 * 60)
  const [remaining, setRemaining] = useState<number>(duration)
  const [running, setRunning] = useState(false)
  const [rounds, setRounds] = useLocalStorage<number>('aether.focus.rounds', 0)
  const [customMin, setCustomMin] = useState<string>('')
  const endRef = useRef<number>(0)
  const sound = useSound()
  const t = useT()
  const modeLabel = (m: Mode) => m === 'focus' ? t('focus.modeFocus') : t('focus.modeBreak')
  // 保存最新的 play 函数，避免它进入计时器 effect 的依赖数组
  const playRef = useRef(sound.play)
  useEffect(() => {
    playRef.current = sound.play
  }, [sound.play])

  // 当切换预设 / 模式时重置 remaining
  useEffect(() => {
    setRemaining(duration)
    setRunning(false)
  }, [duration])

  // 计时器：基于时间戳，避免后台节流偏差
  useEffect(() => {
    if (!running) return
    endRef.current = Date.now() + remaining * 1000
    const tick = () => {
      const left = Math.max(0, Math.round((endRef.current - Date.now()) / 1000))
      setRemaining(left)
      if (left <= 0) {
        setRunning(false)
        if (mode === 'focus') setRounds((r) => r + 1)
        playRef.current('success')
        return
      }
      timer = window.setTimeout(tick, 250)
    }
    let timer = window.setTimeout(tick, 250)
    return () => window.clearTimeout(timer)
  }, [running, mode, rounds, setRounds])

  const progress = useMemo(() => {
    return duration > 0 ? 1 - remaining / duration : 0
  }, [remaining, duration])

  const R = 80
  const C = 2 * Math.PI * R

  const switchMode = (m: Mode) => {
    setMode(m)
    setDuration((m === 'focus' ? 25 : 5) * 60)
    setCustomMin('')
  }

  /** 应用自定义分钟数（1-180） */
  const applyCustom = () => {
    const n = parseInt(customMin, 10)
    if (Number.isNaN(n) || n < 1 || n > 180) return
    setDuration(n * 60)
    sound.play('click')
  }

  /** 当前时长是否为预设之外的自定义值 */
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
                    <circle
                      cx="100"
                      cy="100"
                      r={R}
                      fill="none"
                      stroke="rgba(255,255,255,0.07)"
                      strokeWidth="6"
                    />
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
                <div className="mt-8 flex items-center gap-3">
                  <button
                    onClick={() => {
                      setRunning((r) => !r)
                      sound.play('click')
                    }}
                    className="btn btn-primary !px-6"
                    data-cursor="hover"
                  >
                    {running ? <Pause size={16} /> : <Play size={16} />}
                    {running ? t('focus.pause') : t('focus.start')}
                  </button>
                  <button
                    onClick={() => {
                      setRunning(false)
                      setRemaining(duration)
                      sound.play('click')
                    }}
                    className="btn !px-5"
                    data-cursor="hover"
                    aria-label={t('focus.reset')}
                  >
                    <RotateCcw size={15} /> {t('focus.reset')}
                  </button>
                </div>
              </div>

              {/* 模式与预设 */}
              <div className="flex flex-col justify-center gap-6">
                <div className="flex gap-2">
                  {(Object.keys(PRESETS) as Mode[]).map((m) => (
                    <button
                      key={m}
                      onClick={() => switchMode(m)}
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

                <div>
                  <div className="mono-label mb-3">DURATION · {t('focus.duration')}</div>
                  <div className="flex flex-wrap gap-2">
                    {PRESETS[mode].map((min) => (
                      <button
                        key={min}
                        onClick={() => {
                          setDuration(min * 60)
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
                  {/* 自定义时间输入 */}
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
                      onBlur={() => { if (customMin) applyCustom() }}
                      placeholder={t('focus.customHint')}
                      className="min-h-[44px] w-24 rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 font-mono text-sm text-[var(--text-primary)] outline-none transition placeholder:text-[var(--text-muted)] focus:border-[var(--accent-line)]"
                      data-cursor="hover"
                      aria-label={t('focus.custom')}
                    />
                    <button
                      onClick={applyCustom}
                      className="btn !px-4"
                      data-cursor="hover"
                    >
                      {t('focus.apply')}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-white/5 bg-white/[0.02] p-4">
                  <div>
                    <div className="mono-label">{t('focus.rounds')}</div>
                    <div className="mt-1 font-mono text-3xl accent-text">{rounds}</div>
                  </div>
                  <button
                    onClick={() => setRounds(0)}
                    className="mono-label transition hover:accent-text"
                    data-cursor="hover"
                  >
                    {t('focus.zeroOut')} →
                  </button>
                </div>
              </div>
            </div>
          </GlassPanel>
        </ScrollReveal>
      </div>
    </section>
  )
}
