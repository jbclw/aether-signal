import { motion } from 'framer-motion'
import {
  Cpu,
  Globe,
  HardDrive,
  MonitorSmartphone,
  Wifi,
  Languages,
  Clock,
  Fingerprint,
} from 'lucide-react'
import { useSystemInfo } from '../hooks/useSystemInfo'
import { useT } from '../store/i18n'
import GlassPanel from '../components/GlassPanel'
import SectionHeader from '../components/SectionHeader'
import ScrollReveal from '../components/ScrollReveal'
import TiltCard from '../components/TiltCard'

interface Row {
  icon: typeof Cpu
  label: string
  value: string
  live?: boolean
}

export default function Pulse() {
  const info = useSystemInfo()
  const tt = useT()

  const rows: Row[] = [
    { icon: Fingerprint, label: 'PLATFORM', value: info.platform },
    { icon: Globe, label: 'BROWSER', value: info.browser },
    { icon: Cpu, label: 'CPU CORES', value: info.cores ? `${info.cores}` : '—' },
    { icon: HardDrive, label: 'MEMORY', value: info.memory },
    { icon: MonitorSmartphone, label: 'SCREEN', value: info.screen },
    { icon: MonitorSmartphone, label: 'PIXEL RATIO', value: `${info.pixelRatio}x` },
    { icon: Languages, label: 'LANGUAGE', value: info.language },
    { icon: Clock, label: 'TIMEZONE', value: info.timezone },
    { icon: Wifi, label: 'NETWORK', value: info.connection, live: true },
  ]

  return (
    <section id="pulse" className="px-6 py-24 md:px-12 md:py-32">
      <div className="mx-auto max-w-6xl">
        <SectionHeader
          index="02 / PULSE"
          en="SYSTEM · DIAGNOSTIC"
          title={tt('pulse.title')}
          desc={tt('pulse.desc')}
        />

        <ScrollReveal delay={0.05}>
          <GlassPanel index="// SYS_PULSE" label="READOUT">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
              {rows.map((r, i) => (
                <div
                  key={r.label}
                  className="group relative border-b border-r border-white/5 p-6 last:border-r-0"
                >
                  <div className="flex items-center justify-between">
                    <r.icon
                      size={16}
                      className="text-[var(--text-muted)] transition group-hover:accent-text"
                    />
                    {r.live && (
                      <span className="flex items-center gap-1.5">
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            info.online ? 'bg-[var(--accent)]' : 'bg-[var(--signal-red)]'
                          }`}
                          style={{
                            boxShadow: info.online
                              ? '0 0 8px var(--accent-glow)'
                              : '0 0 8px var(--signal-red)',
                          }}
                        />
                        <span className="mono-label">
                          {info.online ? 'ONLINE' : 'OFFLINE'}
                        </span>
                      </span>
                    )}
                  </div>
                  <div className="mt-5 mono-label">{r.label}</div>
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.04, duration: 0.5 }}
                    className="mt-1 truncate font-mono text-lg text-[var(--text-primary)] md:text-xl"
                  >
                    {r.value}
                  </motion.div>
                </div>
              ))}
            </div>

            {/* 底部终端条 */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/5 px-6 py-4">
              <div className="flex items-center gap-2 font-mono text-xs text-[var(--text-muted)]">
                <span className="accent-text">$</span>
                <span>probe --local</span>
                <span className="ml-2 inline-block h-3 w-1.5 animate-pulseSoft bg-[var(--accent)]" />
              </div>
              <span className="mono-label">
                {info.touch ? 'TOUCH · ENABLED' : 'POINTER · FINE'} ·{' '}
                {info.reducedMotion ? 'MOTION · REDUCED' : 'MOTION · FULL'}
              </span>
            </div>
          </GlassPanel>
        </ScrollReveal>

        {/* 性能提示卡 */}
        <ScrollReveal delay={0.1}>
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
            {[
              { k: tt('pulse.card1Title'), v: tt('pulse.card1Desc') },
              { k: tt('pulse.card2Title'), v: tt('pulse.card2Desc') },
              { k: tt('pulse.card3Title'), v: tt('pulse.card3Desc') },
            ].map((c) => (
              <TiltCard key={c.k} className="glass p-5" max={6}>
                <div className="mono-label accent-text">{c.k}</div>
                <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {c.v}
                </p>
              </TiltCard>
            ))}
          </div>
        </ScrollReveal>
      </div>
    </section>
  )
}
