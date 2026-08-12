import { motion } from 'framer-motion'
import { useState } from 'react'
import { useTime } from '../hooks/useTime'
import { useLocalStorage } from '../hooks/useLocalStorage'
import { useSound } from '../store/sound'
import { useT, useI18n } from '../store/i18n'
import { pad2 } from '../lib/utils'
import GlassPanel from '../components/GlassPanel'
import SectionHeader from '../components/SectionHeader'
import ScrollReveal from '../components/ScrollReveal'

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
          </GlassPanel>
        </ScrollReveal>
      </div>
    </section>
  )
}
