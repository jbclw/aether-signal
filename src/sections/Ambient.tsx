import { motion } from 'framer-motion'
import {
  Grid3x3,
  Waves,
  Sparkles,
  Check,
  Volume2,
  VolumeX,
  CircleDot,
  Droplets,
} from 'lucide-react'
import {
  ACCENTS,
  useAmbient,
  type AccentName,
  type BackgroundMode,
} from '../store/ambient'
import { useSound } from '../store/sound'
import { useT } from '../store/i18n'
import GlassPanel from '../components/GlassPanel'
import SectionHeader from '../components/SectionHeader'
import ScrollReveal from '../components/ScrollReveal'
import { cn } from '../lib/utils'

const BG_OPTIONS: { mode: BackgroundMode; labelKey: string; descKey: string; icon: typeof CircleDot }[] = [
  { mode: 'particles', labelKey: 'ambient.particles', descKey: 'ambient.particlesDesc', icon: CircleDot },
  { mode: 'fluid', labelKey: 'ambient.fluid', descKey: 'ambient.fluidDesc', icon: Droplets },
]

export default function Ambient() {
  const {
    accent,
    setAccent,
    density,
    setDensity,
    showGrid,
    toggleGrid,
    scanline,
    toggleScanline,
    backgroundMode,
    setBackgroundMode,
  } = useAmbient()
  const sound = useSound()
  const t = useT()

  const densityPct = Math.round(density * 100)
  const volPct = Math.round(sound.volume * 100)
  // range 滑块的填充百分比样式变量（CSS 用 --val 画已选段）
  const densityStyle = { '--val': `${Math.round(((density - 0.2) / (1.5 - 0.2)) * 100)}%` } as React.CSSProperties
  const volStyle = { '--val': `${volPct}%` } as React.CSSProperties

  return (
    <section id="ambient" className="px-6 py-24 md:px-12 md:py-32">
      <div className="mx-auto max-w-6xl">
        <SectionHeader
          index="05 / AMBIENT"
          en="ENVIRONMENT · CONTROL"
          title={t('ambient.title')}
          desc={t('ambient.desc')}
        />

        <ScrollReveal delay={0.05}>
          <GlassPanel index="// AMBIENT_CFG" label="RUNTIME">
            <div className="grid grid-cols-1 gap-0 md:grid-cols-2">
              {/* 强调色 */}
              <div className="border-b border-white/5 p-8 md:border-b-0 md:border-r">
                <div className="flex items-center gap-2">
                  <Sparkles size={15} className="accent-text" />
                  <span className="mono-label">ACCENT · {t('ambient.accent')}</span>
                </div>
                <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {ACCENTS.map((a) => (
                    <button
                      key={a.name}
                      onClick={() => {
                        setAccent(a.name as AccentName)
                        sound.play('accent')
                      }}
                      data-cursor="hover"
                      className={cn(
                        'group relative flex flex-col items-center gap-2 rounded-xl border p-4 transition',
                        accent === a.name
                          ? 'border-white/20 bg-white/[0.04]'
                          : 'border-white/8 hover:border-white/15',
                      )}
                    >
                      <span
                        className="h-8 w-8 rounded-full"
                        style={{
                          background: a.hex,
                          boxShadow: `0 0 18px ${a.hex}66`,
                        }}
                      />
                      <span className="mono-label">{a.label}</span>
                      {accent === a.name && (
                        <motion.span
                          layoutId="accent-check"
                          className="absolute right-2 top-2 flex h-4 w-4 items-center justify-center rounded-full bg-[var(--accent)]"
                        >
                          <Check size={10} className="text-black" />
                        </motion.span>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* 粒子密度 */}
              <div className="border-b border-white/5 p-8 md:border-b-0 md:border-r">
                <div className="flex items-center gap-2">
                  <Sparkles size={15} className="accent-text" />
                  <span className="mono-label">DENSITY · {t('ambient.density')}</span>
                  <span className="mono-label ml-auto accent-text">{densityPct}%</span>
                </div>
                <div className="mt-8">
                  <input
                    type="range"
                    min={0.2}
                    max={1.5}
                    step={0.1}
                    value={density}
                    onChange={(e) => setDensity(parseFloat(e.target.value))}
                    style={densityStyle}
                    className="aether-range w-full"
                    data-cursor="hover"
                  />
                  <div className="mt-3 flex justify-between mono-label">
                    <span>{t('ambient.sparse')}</span>
                    <span>{t('ambient.dense')}</span>
                  </div>
                </div>
                <p className="mt-6 text-xs leading-relaxed text-[var(--text-muted)]">
                  {t('ambient.densityHint')}
                </p>
              </div>

              {/* 渲染方案 */}
              <div className="border-b border-white/5 p-8 md:col-span-2 md:border-b-0">
                <div className="flex items-center gap-2">
                  <Droplets size={15} className="accent-text" />
                  <span className="mono-label">RENDER · {t('ambient.render')}</span>
                  <span className="mono-label ml-auto accent-text">
                    {backgroundMode === 'fluid' ? 'FLUID' : 'PARTICLES'}
                  </span>
                </div>
                <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {BG_OPTIONS.map((opt) => {
                    const Icon = opt.icon
                    const active = backgroundMode === opt.mode
                    return (
                      <button
                        key={opt.mode}
                        onClick={() => {
                          setBackgroundMode(opt.mode)
                          sound.play('toggle')
                        }}
                        data-cursor="hover"
                        className={cn(
                          'group flex min-h-[88px] flex-col items-start gap-2 rounded-xl border p-4 text-left transition',
                          active
                            ? 'border-[var(--accent-line)] bg-[var(--accent-soft)]'
                            : 'border-white/8 hover:border-white/15',
                        )}
                      >
                        <span
                          className={cn(
                            'flex h-8 w-8 items-center justify-center rounded-lg border transition',
                            active
                              ? 'border-[var(--accent-line)] accent-text'
                              : 'border-white/8 text-[var(--text-muted)] group-hover:text-[var(--text-primary)]',
                          )}
                        >
                          <Icon size={15} />
                        </span>
                        <span
                          className={cn(
                            'text-sm font-mono',
                            active ? 'accent-text' : 'text-[var(--text-primary)]',
                          )}
                        >
                          {t(opt.labelKey)}
                        </span>
                        <span className="text-[11px] leading-relaxed text-[var(--text-muted)]">
                          {t(opt.descKey)}
                        </span>
                      </button>
                    )
                  })}
                </div>
                <p className="mt-6 text-xs leading-relaxed text-[var(--text-muted)]">
                  {t('ambient.renderHint')}
                </p>
              </div>

              {/* 网格开关 */}
              <div className="border-b border-white/5 p-8 md:border-b-0 md:border-r">
                <div className="flex items-center gap-2">
                  <Grid3x3 size={15} className="accent-text" />
                  <span className="mono-label">GRID · {t('ambient.grid')}</span>
                </div>
                <div className="mt-6 flex items-center justify-between">
                  <span className="text-sm text-[var(--text-secondary)]">
                    {showGrid ? t('ambient.shown') : t('ambient.hidden')}
                  </span>
                  <Toggle on={showGrid} onClick={() => { toggleGrid(); sound.play('toggle') }} />
                </div>
                <p className="mt-6 text-xs leading-relaxed text-[var(--text-muted)]">
                  {t('ambient.gridHint')}
                </p>
              </div>

              {/* 扫描线 */}
              <div className="p-8">
                <div className="flex items-center gap-2">
                  <Waves size={15} className="accent-text" />
                  <span className="mono-label">SCANLINE · {t('ambient.scanline')}</span>
                </div>
                <div className="mt-6 flex items-center justify-between">
                  <span className="text-sm text-[var(--text-secondary)]">
                    {scanline ? t('ambient.scanOn') : t('ambient.scanOff')}
                  </span>
                  <Toggle on={scanline} onClick={() => { toggleScanline(); sound.play('toggle') }} />
                </div>
                <p className="mt-6 text-xs leading-relaxed text-[var(--text-muted)]">
                  {t('ambient.scanlineHint')}
                </p>
              </div>

              {/* 音效 */}
              <div className="border-t border-white/5 p-8 md:col-span-2">
                <div className="flex items-center gap-2">
                  {sound.enabled ? (
                    <Volume2 size={15} className="accent-text" />
                  ) : (
                    <VolumeX size={15} className="text-[var(--text-muted)]" />
                  )}
                  <span className="mono-label">SOUND · {t('ambient.sound')}</span>
                  <span className="mono-label ml-auto accent-text">
                    {sound.enabled ? `${volPct}%` : 'MUTED'}
                  </span>
                </div>
                <div className="mt-6 flex items-center justify-between gap-6">
                  <span className="text-sm text-[var(--text-secondary)]">
                    {sound.enabled ? t('ambient.soundOn') : t('ambient.soundOff')}
                  </span>
                  <Toggle on={sound.enabled} onClick={sound.toggle} />
                </div>
                {sound.enabled && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="overflow-hidden"
                  >
                    <div className="mt-6">
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={sound.volume}
                        onChange={(e) => sound.setVolume(parseFloat(e.target.value))}
                        style={volStyle}
                        className="aether-range w-full"
                        data-cursor="hover"
                      />
                      <div className="mt-3 flex justify-between mono-label">
                        <span>{t('ambient.mute')}</span>
                        <span>{t('ambient.loud')}</span>
                      </div>
                    </div>
                  </motion.div>
                )}
                <p className="mt-6 text-xs leading-relaxed text-[var(--text-muted)]">
                  {t('ambient.soundHint')}
                </p>
              </div>
            </div>
          </GlassPanel>
        </ScrollReveal>
      </div>
    </section>
  )
}

function Toggle({ on, onClick }: { on: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      data-cursor="hover"
      className={cn(
        'relative h-9 w-14 rounded-full border transition touch:scale-105',
        on ? 'border-[var(--accent-line)] bg-[var(--accent-soft)]' : 'border-white/10 bg-white/5',
      )}
      role="switch"
      aria-checked={on}
    >
      <motion.span
        animate={{ x: on ? 28 : 0 }}
        transition={{ type: 'spring', stiffness: 500, damping: 32 }}
        className={cn(
          'absolute left-0.5 top-1.5 h-6 w-6 rounded-full',
          on ? 'bg-[var(--accent)]' : 'bg-white/40',
        )}
      />
    </button>
  )
}
