import { motion } from 'framer-motion'
import { Maximize2, X } from 'lucide-react'
import { useState } from 'react'
import { useTime } from '../hooks/useTime'
import { useLocalStorage } from '../hooks/useLocalStorage'
import { useDialogA11y } from '../hooks/useDialogA11y'
import { useSound } from '../store/sound'
import { useT, useI18n } from '../store/i18n'
import { pad2 } from '../lib/utils'
import GlassPanel from '../components/GlassPanel'
import SectionHeader from '../components/SectionHeader'
import ScrollReveal from '../components/ScrollReveal'
import { CountdownCard, StopwatchCard, UnixStamp, WorldClocks } from '../components/ChronosTools'

const WEEKDAYS_ZH = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
const WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = [
  'JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN',
  'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC',
]

export default function Chronos() {
  const t = useTime(200)
  const tt = useT()
  const { lang } = useI18n()
  const [hour24, setHour24] = useLocalStorage<boolean>('aether.hour24', true)
  const [showMs] = useState(true)
  const [clockFullscreen, setClockFullscreen] = useState(false)
  const clockOverlayRef = useDialogA11y<HTMLDivElement>(clockFullscreen, () =>
    setClockFullscreen(false),
  )
  const sound = useSound()

  const displayHours = hour24 ? t.hours : t.hours % 12 || 12
  const ampm = t.hours >= 12 ? 'PM' : 'AM'
  const hh = pad2(displayHours)
  const mm = pad2(t.minutes)
  const ss = pad2(t.seconds)
  const ms = pad2(Math.floor(t.ms / 10))

  // 秒进度环
  const secProgress = (t.seconds + t.ms / 1000) / 60
  const circumference = 2 * Math.PI * 54
  const dash = circumference * secProgress

  const dateStr = `${t.date.getFullYear()} · ${MONTHS[t.date.getMonth()]} ${pad2(t.date.getDate())}`
  const weekdays = lang === 'zh' ? WEEKDAYS_ZH : WEEKDAYS_EN

  return (
    <section id="chronos" className="px-6 py-24 md:px-12 md:py-32">
      <div className="mx-auto max-w-6xl">
        <SectionHeader
          index="01 / CHRONOS"
          en="TIME · SIGNAL"
          title={tt('chronos.title')}
          desc={tt('chronos.desc')}
        />

        <ScrollReveal delay={0.05}>
          <GlassPanel className="overflow-hidden">
            <div className="grid grid-cols-1 gap-8 p-8 md:grid-cols-[1.4fr_1fr] md:p-12">
              {/* 大时间 */}
              <div>
                <div className="mono-label mb-4 flex items-center gap-3">
                  <span className="chip-dot animate-pulseSoft" />
                  LIVE · {t.date.getFullYear()}
                </div>
                <div className="flex items-end gap-2 font-mono">
                  <span className="text-[clamp(3.5rem,11vw,7rem)] font-medium leading-none tracking-tight text-grad">
                    {hh}
                  </span>
                  <span className="text-[clamp(3.5rem,11vw,7rem)] font-medium leading-none text-[var(--text-muted)]">
                    :
                  </span>
                  <span className="text-[clamp(3.5rem,11vw,7rem)] font-medium leading-none tracking-tight text-grad">
                    {mm}
                  </span>
                  <span className="mb-3 ml-2 flex flex-col">
                    <span className="text-[clamp(1.2rem,4vw,2.2rem)] font-medium leading-none accent-text">
                      {ss}
                    </span>
                    <span className="mono-label mt-2">
                      {showMs ? `.${ms}` : '\u00A0'}
                    </span>
                  </span>
                  {!hour24 && (
                    <span className="mb-3 ml-2 font-mono text-lg text-[var(--text-secondary)]">
                      {ampm}
                    </span>
                  )}
                </div>

                <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2">
                  <span className="text-sm text-[var(--text-secondary)]">
                    {dateStr}
                  </span>
                  <span className="chip">{weekdays[t.date.getDay()]}</span>
                  <button
                    onClick={() => setHour24(!hour24)}
                    className="mono-label -ml-2 rounded-full px-2 py-2 transition hover:accent-text"
                    data-cursor="hover"
                  >
                    {hour24 ? '24H' : '12H'} · {tt('chronos.toggle')} →
                  </button>
                  <button
                    onClick={() => {
                      setClockFullscreen(true)
                      sound.play('open')
                    }}
                    className="mono-label flex items-center gap-1 rounded-full px-2 py-2 transition hover:accent-text"
                    data-cursor="hover"
                    aria-label={tt('chronos.fullscreen')}
                    title={tt('chronos.fullscreen')}
                  >
                    <Maximize2 size={12} /> {tt('chronos.fullscreen')}
                  </button>
                </div>
              </div>

              {/* 秒环 */}
              <div className="flex items-center justify-center">
                <div className="relative aspect-square w-full max-w-[240px]">
                  <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
                    <circle
                      cx="60"
                      cy="60"
                      r="54"
                      fill="none"
                      stroke="rgba(255,255,255,0.08)"
                      strokeWidth="1.5"
                    />
                    <motion.circle
                      cx="60"
                      cy="60"
                      r="54"
                      fill="none"
                      stroke="var(--accent)"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      animate={{ strokeDashoffset: circumference - dash }}
                      transition={{ duration: 0.2, ease: 'linear' }}
                      style={{ filter: 'drop-shadow(0 0 6px var(--accent-glow))' }}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="display text-5xl accent-text">{ss}</span>
                    <span className="mono-label mt-1">SEC</span>
                  </div>
                  {/* 刻度 */}
                  {Array.from({ length: 12 }).map((_, i) => (
                    <span
                      key={i}
                      className="absolute left-1/2 top-1/2 h-2 w-px origin-top bg-white/15"
                      style={{
                        transform: `translate(-50%, 0) rotate(${i * 30}deg) translateY(112px)`,
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>
            <UnixStamp />
          </GlassPanel>
        </ScrollReveal>

        <ScrollReveal delay={0.08}>
          <div className="mt-6">
            <WorldClocks hour24={hour24} lang={lang} />
          </div>
        </ScrollReveal>

        <ScrollReveal delay={0.1}>
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
            <StopwatchCard />
            <CountdownCard />
          </div>
        </ScrollReveal>
      </div>

      {/* 全屏时钟 */}
      {clockFullscreen && (
        <div
          ref={clockOverlayRef}
          role="dialog"
          aria-modal="true"
          aria-label={tt('chronos.fullscreen')}
          tabIndex={-1}
          className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-[var(--ink-950)]/95 px-6 backdrop-blur-xl"
          style={{
            paddingTop: 'env(safe-area-inset-top)',
            paddingBottom: 'env(safe-area-inset-bottom)',
          }}
        >
          <button
            data-autofocus
            onClick={() => setClockFullscreen(false)}
            className="absolute right-5 top-[max(1.25rem,env(safe-area-inset-top))] flex h-10 w-10 items-center justify-center rounded-full border border-white/10 text-[var(--text-secondary)] transition hover:border-white/20 hover:text-[var(--text-primary)]"
            aria-label={tt('chronos.exitFullscreen')}
            title={tt('chronos.exitFullscreen')}
            data-cursor="hover"
          >
            <X size={18} />
          </button>
          <div className="mono-label absolute left-1/2 top-[max(1.5rem,env(safe-area-inset-top))] -translate-x-1/2">
            AETHER · CHRONOS
          </div>
          <div className="font-mono text-[clamp(4rem,20vw,13rem)] leading-none tracking-tight text-grad">
            {hh}:{mm}:{ss}
          </div>
          <div className="mono-label mt-5 flex items-center gap-3">
            <span>{dateStr}</span>
            <span className="chip">{weekdays[t.date.getDay()]}</span>
            {!hour24 && <span>{ampm}</span>}
          </div>
          <div className="pointer-events-none absolute inset-0 -z-10 flex items-center justify-center opacity-20">
            <div className="h-[60vmin] w-[60vmin] rounded-full bg-[var(--accent)] blur-[120px]" />
          </div>
        </div>
      )}
    </section>
  )
}
