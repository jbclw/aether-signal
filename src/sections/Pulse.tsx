import { motion } from 'framer-motion'
import {
  BatteryCharging,
  Copy,
  Cpu,
  Database,
  Download,
  Gauge,
  Globe,
  HardDrive,
  MonitorSmartphone,
  RefreshCw,
  Video,
  Wifi,
  Languages,
  Clock,
  Fingerprint,
} from 'lucide-react'
import { useState } from 'react'
import { useSystemInfo } from '../hooks/useSystemInfo'
import { usePulseExtra } from '../hooks/usePulseExtra'
import { buildDiagnosticsText, formatBytes } from '../lib/diagnostics'
import { useT } from '../store/i18n'
import GlassPanel from '../components/GlassPanel'
import SectionHeader from '../components/SectionHeader'
import ScrollReveal from '../components/ScrollReveal'
import TiltCard from '../components/TiltCard'
import Terminal from '../components/Terminal'

interface Row {
  icon: typeof Cpu
  label: string
  value: string
  sub?: string
  live?: boolean
}

export default function Pulse() {
  const info = useSystemInfo()
  const extra = usePulseExtra()
  const tt = useT()
  const [diagStatus, setDiagStatus] = useState('')

  const connEstimated = info.connectionType === '—'
  const connValue =
    info.effectiveType === '—' && connEstimated
      ? tt('pulse.unknown')
      : connEstimated
        ? `${info.effectiveType} · ${tt('pulse.estimated')}`
        : info.connection
  const connParts: string[] = []
  if (info.downlink !== null) connParts.push(`↓ ${info.downlink} Mbps`)
  if (info.rtt !== null) connParts.push(`RTT ${info.rtt} ms`)
  if (info.saveData) connParts.push('Save-Data')
  const connSub = connParts.length > 0 ? connParts.join(' · ') : tt('pulse.networkHint')

  const rows: Row[] = [
    { icon: Fingerprint, label: 'PLATFORM', value: info.platform },
    { icon: Globe, label: 'BROWSER', value: info.browser },
    { icon: Cpu, label: 'CPU CORES', value: info.cores ? `${info.cores}` : '—' },
    { icon: HardDrive, label: 'MEMORY', value: info.memory },
    { icon: MonitorSmartphone, label: 'SCREEN', value: info.screen, sub: `CSS ${info.screenCss}` },
    { icon: MonitorSmartphone, label: 'VIEWPORT', value: info.viewport, sub: 'CSS px' },
    {
      icon: MonitorSmartphone,
      label: 'PIXEL RATIO',
      value: `${info.pixelRatio}x`,
      sub: tt('pulse.dprHint'),
    },
    { icon: Languages, label: 'LANGUAGE', value: info.language },
    { icon: Clock, label: 'TIMEZONE', value: info.timezone },
    { icon: Wifi, label: 'NETWORK', value: connValue, sub: connSub, live: true },
    {
      icon: BatteryCharging,
      label: 'BATTERY',
      value: extra.battery ? `${Math.round(extra.battery.level * 100)}%` : tt('pulse.unsupported'),
      sub: extra.battery
        ? extra.battery.charging
          ? tt('pulse.charging')
          : tt('pulse.discharging')
        : undefined,
    },
    {
      icon: Database,
      label: 'STORAGE',
      value: extra.storage
        ? `${Math.round((extra.storage.usage / extra.storage.quota) * 100)}%`
        : tt('pulse.unsupported'),
      sub: extra.storage
        ? `${formatBytes(extra.storage.usage)} / ${formatBytes(extra.storage.quota)}`
        : undefined,
    },
    {
      icon: Gauge,
      label: 'GPU',
      value: extra.gpu?.renderer || tt('pulse.unsupported'),
      sub: extra.gpu?.vendor || undefined,
    },
    {
      icon: Video,
      label: 'MEDIA DEVICES',
      value: extra.devices
        ? `${extra.devices.audioinput} in / ${extra.devices.audiooutput} out / ${extra.devices.videoinput} cam`
        : tt('pulse.unsupported'),
      sub: tt('pulse.devicesHint'),
    },
  ]

  const diagnosticText = () =>
    buildDiagnosticsText({
      generatedAt: new Date().toISOString(),
      rows: rows.map((r) => ({ label: r.label, value: r.value, sub: r.sub })),
    })

  const copyDiagnostics = async () => {
    const text = diagnosticText()
    let ok = false
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text)
        ok = true
      }
    } catch {
      ok = false
    }
    if (!ok) {
      try {
        const ta = document.createElement('textarea')
        ta.value = text
        ta.style.position = 'fixed'
        ta.style.top = '-9999px'
        document.body.appendChild(ta)
        ta.select()
        ok = document.execCommand('copy')
        ta.remove()
      } catch {
        ok = false
      }
    }
    setDiagStatus(ok ? tt('pulse.copied') : tt('pulse.copyError'))
    window.setTimeout(() => setDiagStatus(''), 1800)
  }

  const exportDiagnostics = () => {
    try {
      const blob = new Blob([diagnosticText()], { type: 'text/plain;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `aether-diagnostics-${new Date().toISOString().replace(/[:.]/g, '-')}.txt`
      document.body.appendChild(a)
      a.click()
      a.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      setDiagStatus(tt('pulse.exported'))
      window.setTimeout(() => setDiagStatus(''), 1800)
    } catch {
      setDiagStatus(tt('pulse.exportError'))
    }
  }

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
                    title={r.value}
                  >
                    {r.value}
                  </motion.div>
                  {r.sub && (
                    <p className="mt-1.5 break-words text-[10px] leading-relaxed text-[var(--text-muted)]">
                      {r.sub}
                    </p>
                  )}
                </div>
              ))}
            </div>

            {/* 诊断操作 */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/5 px-6 py-4">
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => {
                    extra.refresh()
                    setDiagStatus('')
                  }}
                  className="btn !px-3 !py-2 text-[11px]"
                  data-cursor="hover"
                >
                  <RefreshCw size={12} /> {tt('pulse.refresh')}
                </button>
                <button onClick={copyDiagnostics} className="btn !px-3 !py-2 text-[11px]" data-cursor="hover">
                  <Copy size={12} /> {tt('pulse.copyDiag')}
                </button>
                <button onClick={exportDiagnostics} className="btn !px-3 !py-2 text-[11px]" data-cursor="hover">
                  <Download size={12} /> {tt('pulse.exportDiag')}
                </button>
              </div>
              {diagStatus && <span className="mono-label accent-text">{diagStatus}</span>}
            </div>

            {/* 指标口径说明 */}
            <div className="border-t border-white/5 px-6 py-3 text-[11px] leading-relaxed text-[var(--text-muted)]">
              {tt('pulse.metricNote')}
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

        {/* 交互式终端：桌面直接输入，手机可用命令 chips */}
        <ScrollReveal delay={0.08}>
          <div className="mt-6">
            <Terminal />
          </div>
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
