import { motion } from 'framer-motion'
import { useRef, useState } from 'react'
import {
  Grid3x3,
  Waves,
  Sparkles,
  Check,
  Volume2,
  VolumeX,
  CircleDot,
  Droplets,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Download,
  Upload,
  Link2,
  RotateCcw,
  Gauge,
  AudioLines,
  LayoutGrid,
  QrCode as QrIcon,
} from 'lucide-react'
import {
  ACCENTS,
  useAmbient,
  type AccentName,
  type BackgroundMode,
} from '../store/ambient'
import { useSound, type NoiseType } from '../store/sound'
import { useMusic } from '../store/music'
import { useLayout } from '../store/layout'
import { useT } from '../store/i18n'
import GlassPanel from '../components/GlassPanel'
import AmbientScenes from '../components/AmbientScenes'
import ShellSettings from '../components/ShellSettings'
import SectionHeader from '../components/SectionHeader'
import ScrollReveal from '../components/ScrollReveal'
import QrCode from '../components/QrCode'
import { useDialogA11y } from '../hooks/useDialogA11y'
import { SECTION_DEFS } from '../lib/sections'
import { BackupError, applyBackup, downloadBackup, parseBackup } from '../lib/backup'
import { buildThemeUrl, type ThemeQuality } from '../lib/theme'
import { cn } from '../lib/utils'

const BG_OPTIONS: { mode: BackgroundMode; labelKey: string; descKey: string; icon: typeof CircleDot }[] = [
  { mode: 'particles', labelKey: 'ambient.particles', descKey: 'ambient.particlesDesc', icon: CircleDot },
  { mode: 'fluid', labelKey: 'ambient.fluid', descKey: 'ambient.fluidDesc', icon: Droplets },
  { mode: 'aurora', labelKey: 'ambient.aurora', descKey: 'ambient.auroraDesc', icon: Sparkles },
]

const QUALITY_OPTIONS: { value: ThemeQuality; key: string }[] = [
  { value: 'high', key: 'ambient.qualityHigh' },
  { value: 'balanced', key: 'ambient.qualityBalanced' },
  { value: 'low', key: 'ambient.qualityLow' },
]

const NOISE_OPTIONS: { value: NoiseType; key: string }[] = [
  { value: 'off', key: 'ambient.noiseOff' },
  { value: 'white', key: 'ambient.noiseWhite' },
  { value: 'pink', key: 'ambient.noisePink' },
  { value: 'brown', key: 'ambient.noiseBrown' },
  { value: 'rain', key: 'ambient.noiseRain' },
]

export default function Ambient() {
  const {
    accent,
    setAccent,
    useCoverColor,
    setUseCoverColor,
    coverAccent,
    useCustomAccent,
    customAccent,
    setCustomAccent,
    setUseCustomAccent,
    density,
    setDensity,
    showGrid,
    toggleGrid,
    scanline,
    toggleScanline,
    backgroundMode,
    setBackgroundMode,
    quality,
    setQuality,
    audioReactive,
    toggleAudioReactive,
    hud,
    toggleHud,
    getTheme,
  } = useAmbient()
  const layout = useLayout()
  const sound = useSound()
  const music = useMusic()
  const t = useT()
  const [dataStatus, setDataStatus] = useState('')
  const [themeStatus, setThemeStatus] = useState('')
  const [qrOpen, setQrOpen] = useState(false)
  const [qrValue, setQrValue] = useState('')
  const qrRef = useDialogA11y<HTMLDivElement>(qrOpen, () => setQrOpen(false))
  const importInputRef = useRef<HTMLInputElement>(null)

  const densityPct = Math.round(density * 100)
  const volPct = Math.round(sound.volume * 100)
  const noiseVolPct = Math.round(sound.noiseVolume * 100)
  const noiseMixPct = Math.round(sound.noiseMix * 100)
  const noiseMixStyle = { '--val': `${noiseMixPct}%` } as React.CSSProperties
  // range 滑块的填充百分比样式变量（CSS 用 --val 画已选段）
  const densityStyle = { '--val': `${Math.round(((density - 0.2) / (1.5 - 0.2)) * 100)}%` } as React.CSSProperties
  const volStyle = { '--val': `${volPct}%` } as React.CSSProperties
  const noiseVolStyle = { '--val': `${noiseVolPct}%` } as React.CSSProperties

  const handleExport = () => {
    try {
      const count = downloadBackup()
      setDataStatus(`${t('data.exported')} (${count})`)
      sound.play('success')
    } catch {
      setDataStatus(t('data.exportError'))
    }
  }

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const backup = parseBackup(await file.text())
      if (!window.confirm(t('data.importConfirm'))) return
      const count = applyBackup(backup)
      setDataStatus(`${t('data.imported')} (${count})`)
      sound.play('success')
      window.setTimeout(() => window.location.reload(), 700)
    } catch (err) {
      setDataStatus(
        err instanceof BackupError && err.code === 'quota'
          ? t('data.importQuota')
          : t('data.importError'),
      )
      sound.play('close')
    }
  }

  const handleShareTheme = async () => {
    const url = buildThemeUrl(getTheme())
    let ok = false
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url)
        ok = true
      }
    } catch {
      ok = false
    }
    if (!ok) {
      try {
        const ta = document.createElement('textarea')
        ta.value = url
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
    setThemeStatus(ok ? t('theme.copied') : t('theme.copyError'))
    sound.play(ok ? 'click' : 'close')
  }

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
                <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {ACCENTS.map((a) => (
                    <button
                      key={a.name}
                      onClick={() => {
                        setAccent(a.name as AccentName)
                        sound.play('accent')
                      }}
                      data-cursor="hover"
                      className={cn(
                        'group relative flex flex-col items-center gap-2 rounded-xl border p-3 transition',
                        !useCoverColor && !useCustomAccent && accent === a.name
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
                      {!useCoverColor && !useCustomAccent && accent === a.name && (
                        <motion.span
                          layoutId="accent-check"
                          className="absolute right-2 top-2 flex h-4 w-4 items-center justify-center rounded-full bg-[var(--accent)]"
                        >
                          <Check size={10} className="text-black" />
                        </motion.span>
                      )}
                    </button>
                  ))}
                  <button
                    onClick={() => {
                      setUseCoverColor(true)
                      sound.play('accent')
                    }}
                    data-cursor="hover"
                    className={cn(
                      'group relative flex flex-col items-center gap-2 rounded-xl border p-3 transition',
                      useCoverColor
                        ? 'border-white/20 bg-white/[0.04]'
                        : 'border-white/8 hover:border-white/15',
                    )}
                    title={t('ambient.coverAccentOn')}
                  >
                    {music.currentTrack?.coverUrl ? (
                      <img
                        src={music.currentTrack.coverUrl}
                        alt=""
                        className="h-8 w-8 rounded-full object-cover ring-1 ring-white/20"
                      />
                    ) : (
                      <span
                        className="h-8 w-8 rounded-full ring-1 ring-white/10"
                        style={{
                          background:
                            'conic-gradient(from 120deg, #ff5c8a, #fbbf77, #c6ff3d, #5eead4, #a78bfa, #ff5c8a)',
                        }}
                      />
                    )}
                    <span className="mono-label">{t('ambient.coverAccent')}</span>
                    {useCoverColor && (
                      <motion.span
                        layoutId="accent-check"
                        className="absolute right-2 top-2 flex h-4 w-4 items-center justify-center rounded-full bg-[var(--accent)]"
                      >
                        <Check size={10} className="text-black" />
                      </motion.span>
                    )}
                  </button>
                  <label
                    data-cursor="hover"
                    className={cn(
                      'group relative flex cursor-pointer flex-col items-center gap-2 rounded-xl border p-3 transition',
                      useCustomAccent
                        ? 'border-white/20 bg-white/[0.04]'
                        : 'border-white/8 hover:border-white/15',
                    )}
                    title={t('ambient.customAccentHint')}
                  >
                    <input
                      type="color"
                      value={customAccent ?? '#7c9cff'}
                      onChange={(e) => {
                        setCustomAccent(e.target.value)
                        sound.play('accent')
                      }}
                      aria-label={t('ambient.customAccent')}
                      className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                    />
                    <span
                      className="h-8 w-8 rounded-full ring-1 ring-white/20"
                      style={{
                        background: customAccent ?? 'conic-gradient(from 0deg, #ff5c8a, #fbbf77, #c6ff3d, #5eead4, #a78bfa, #ff5c8a)',
                        boxShadow: customAccent ? `0 0 18px ${customAccent}66` : undefined,
                      }}
                    />
                    <span className="mono-label">{t('ambient.customAccent')}</span>
                    {useCustomAccent && (
                      <motion.span
                        layoutId="accent-check"
                        className="absolute right-2 top-2 flex h-4 w-4 items-center justify-center rounded-full bg-[var(--accent)]"
                      >
                        <Check size={10} className="text-black" />
                      </motion.span>
                    )}
                  </label>
                </div>
                {useCoverColor && (
                  <p className="mt-3 text-xs leading-relaxed text-[var(--text-muted)]">
                    {coverAccent
                      ? `${t('ambient.coverAccentOn')} · ${coverAccent}`
                      : t('ambient.coverFallback')}
                  </p>
                )}
                {useCustomAccent && customAccent && (
                  <p className="mt-3 text-xs leading-relaxed text-[var(--text-muted)]">
                    {t('ambient.customAccentOn')} · {customAccent}
                  </p>
                )}
                {!useCustomAccent && customAccent && (
                  <button
                    onClick={() => {
                      setUseCustomAccent(true)
                      sound.play('accent')
                    }}
                    className="mt-3 rounded-md border border-white/10 px-2 py-1 font-mono text-[10px] text-[var(--text-muted)] transition hover:border-[var(--accent-line)] hover:accent-text"
                    data-cursor="hover"
                  >
                    {t('ambient.useCustomAccent')} · {customAccent}
                  </button>
                )}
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
                    aria-label={t('ambient.density')}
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
                    {backgroundMode === 'fluid'
                      ? 'FLUID'
                      : backgroundMode === 'aurora'
                        ? 'AURORA'
                        : 'PARTICLES'}
                  </span>
                </div>
                <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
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

                {/* 性能档位、音频律动、性能 HUD */}
                <div className="mt-6 grid grid-cols-1 gap-6 border-t border-white/5 pt-6 sm:grid-cols-2">
                  <div>
                    <div className="mb-3 flex items-center gap-2">
                      <Gauge size={15} className="accent-text" />
                      <span className="mono-label">QUALITY · {t('ambient.quality')}</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {QUALITY_OPTIONS.map((q) => (
                        <button
                          key={q.value}
                          onClick={() => {
                            setQuality(q.value)
                            sound.play('toggle')
                          }}
                          className={cn(
                            'min-h-[40px] rounded-lg border px-4 font-mono text-xs transition',
                            quality === q.value
                              ? 'border-[var(--accent-line)] accent-text bg-[var(--accent-soft)]'
                              : 'border-white/10 text-[var(--text-secondary)] hover:border-white/20',
                          )}
                          aria-pressed={quality === q.value}
                          data-cursor="hover"
                        >
                          {t(q.key)}
                        </button>
                      ))}
                    </div>
                    <p className="mt-3 text-xs leading-relaxed text-[var(--text-muted)]">{t('ambient.qualityHint')}</p>
                  </div>
                  <div className="flex flex-col gap-4">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 text-sm text-[var(--text-primary)]">
                          <AudioLines size={14} className="accent-text" />
                          {t('ambient.audioReactive')}
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">{t('ambient.audioReactiveHint')}</p>
                      </div>
                      <Toggle
                        on={audioReactive}
                        onClick={() => {
                          toggleAudioReactive()
                          sound.play('toggle')
                        }}
                        label={t('ambient.audioReactive')}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="text-sm text-[var(--text-primary)]">{t('ambient.hud')}</div>
                        <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">{t('ambient.hudHint')}</p>
                      </div>
                      <Toggle
                        on={hud}
                        onClick={() => {
                          toggleHud()
                          sound.play('toggle')
                        }}
                        label={t('ambient.hud')}
                      />
                    </div>
                  </div>
                </div>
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
                  <Toggle on={showGrid} onClick={() => { toggleGrid(); sound.play('toggle') }} label={t('ambient.grid')} />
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
                  <Toggle on={scanline} onClick={() => { toggleScanline(); sound.play('toggle') }} label={t('ambient.scanline')} />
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
                  <Toggle on={sound.enabled} onClick={sound.toggle} label={t('ambient.sound')} />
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
                        aria-label={t('ambient.soundVolume')}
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

                {/* 环境噪声（真实录音循环） */}
                <div className="mt-6 border-t border-white/5 pt-6">
                  <div className="mono-label mb-3 flex items-center justify-between">
                    <span>NOISE · {t('ambient.noise')}</span>
                    {sound.noiseType !== 'off' && sound.enabled && (
                      <span className="accent-text">{t('ambient.noisePlaying')}</span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {NOISE_OPTIONS.map((n) => (
                      <button
                        key={n.value}
                        onClick={() => {
                          if (n.value !== 'off' && !sound.enabled) sound.setEnabled(true)
                          sound.setNoiseType(n.value)
                          sound.play('toggle')
                        }}
                        className={cn(
                          'min-h-[40px] rounded-lg border px-4 font-mono text-xs transition',
                          sound.noiseType === n.value
                            ? 'border-[var(--accent-line)] accent-text bg-[var(--accent-soft)]'
                            : 'border-white/10 text-[var(--text-secondary)] hover:border-white/20',
                        )}
                        aria-pressed={sound.noiseType === n.value}
                        data-cursor="hover"
                      >
                        {t(n.key)}
                      </button>
                    ))}
                  </div>
                  {sound.noiseType !== 'off' && (
                    <div className="mt-4 flex items-center gap-3">
                      <span className="mono-label shrink-0">{t('ambient.noiseVolume')}</span>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={sound.noiseVolume}
                        onChange={(e) => sound.setNoiseVolume(parseFloat(e.target.value))}
                        style={noiseVolStyle}
                        className="aether-range flex-1"
                        data-cursor="hover"
                        aria-label={t('ambient.noiseVolume')}
                      />
                      <span className="mono-label w-8 text-right accent-text">{noiseVolPct}%</span>
                    </div>
                  )}
                  <div className="mt-4 border-t border-white/5 pt-4">
                    <div className="mono-label mb-2">NOISE B · {t('ambient.noiseSecond')}</div>
                    <div className="flex flex-wrap gap-2">
                      {NOISE_OPTIONS.map((n) => (
                        <button
                          key={n.value}
                          onClick={() => {
                            if (n.value !== 'off' && !sound.enabled) sound.setEnabled(true)
                            sound.setNoiseTypeB(n.value)
                            sound.play('toggle')
                          }}
                          className={cn(
                            'min-h-[36px] rounded-lg border px-3 font-mono text-[11px] transition',
                            sound.noiseTypeB === n.value
                              ? 'border-[var(--accent-line)] accent-text bg-[var(--accent-soft)]'
                              : 'border-white/10 text-[var(--text-secondary)] hover:border-white/20',
                          )}
                          aria-pressed={sound.noiseTypeB === n.value}
                          data-cursor="hover"
                        >
                          {t(n.key)}
                        </button>
                      ))}
                    </div>
                    {sound.noiseTypeB !== 'off' && (
                      <div className="mt-3 flex items-center gap-3">
                        <span className="mono-label shrink-0">{t('ambient.noiseMix')}</span>
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.05}
                          value={sound.noiseMix}
                          onChange={(e) => sound.setNoiseMix(parseFloat(e.target.value))}
                          style={noiseMixStyle}
                          className="aether-range flex-1"
                          data-cursor="hover"
                          aria-label={t('ambient.noiseMix')}
                        />
                        <span className="mono-label w-8 text-right accent-text">{noiseMixPct}%</span>
                      </div>
                    )}
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-[var(--text-muted)]">
                    {sound.enabled ? t('ambient.noiseHint') : t('ambient.noiseMutedHint')}
                  </p>
                </div>
              </div>

              {/* 模块布局 + 数据与主题 */}
              <div className="grid grid-cols-1 border-t border-white/5 md:col-span-2 md:grid-cols-2">
                <div className="border-b border-white/5 p-8 md:border-b-0 md:border-r">
                  <div className="flex items-center gap-2">
                    <LayoutGrid size={15} className="accent-text" />
                    <span className="mono-label">LAYOUT · {t('layout.title')}</span>
                    <button
                      onClick={() => {
                        layout.resetLayout()
                        sound.play('toggle')
                      }}
                      className="mono-label ml-auto flex items-center gap-1 transition hover:accent-text"
                      data-cursor="hover"
                    >
                      <RotateCcw size={11} /> {t('layout.reset')}
                    </button>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-[var(--text-muted)]">{t('layout.hint')}</p>
                  <div className="mt-5 flex flex-col gap-2">
                    {layout.order.map((id, idx) => {
                      const def = SECTION_DEFS.find((s) => s.id === id)
                      const hidden = layout.hidden.includes(id)
                      return (
                        <div
                          key={id}
                          className="flex items-center gap-2 rounded-lg border border-white/8 bg-white/[0.02] px-3 py-2"
                        >
                          <span className="mono-label w-6 shrink-0">{String(idx + 1).padStart(2, '0')}</span>
                          <span
                            className={cn(
                              'min-w-0 flex-1 truncate text-sm',
                              hidden ? 'text-[var(--text-muted)] line-through' : 'text-[var(--text-primary)]',
                            )}
                          >
                            {t(def?.labelKey ?? id)}
                          </span>
                          <button
                            onClick={() => {
                              layout.moveSection(id, -1)
                              sound.play('click')
                            }}
                            disabled={idx === 0}
                            className="flex h-8 w-8 items-center justify-center rounded-md border border-white/10 text-[var(--text-secondary)] transition hover:border-[var(--accent-line)] hover:accent-text disabled:opacity-30"
                            aria-label={t('layout.moveUp')}
                            title={t('layout.moveUp')}
                            data-cursor="hover"
                          >
                            <ArrowUp size={13} />
                          </button>
                          <button
                            onClick={() => {
                              layout.moveSection(id, 1)
                              sound.play('click')
                            }}
                            disabled={idx === layout.order.length - 1}
                            className="flex h-8 w-8 items-center justify-center rounded-md border border-white/10 text-[var(--text-secondary)] transition hover:border-[var(--accent-line)] hover:accent-text disabled:opacity-30"
                            aria-label={t('layout.moveDown')}
                            title={t('layout.moveDown')}
                            data-cursor="hover"
                          >
                            <ArrowDown size={13} />
                          </button>
                          <button
                            onClick={() => {
                              layout.toggleHidden(id)
                              sound.play('toggle')
                            }}
                            className={cn(
                              'flex h-8 w-8 items-center justify-center rounded-md border transition',
                              hidden
                                ? 'border-white/10 text-[var(--text-muted)] hover:border-white/20'
                                : 'border-[var(--accent-line)] accent-text bg-[var(--accent-soft)]',
                            )}
                            aria-label={hidden ? t('layout.show') : t('layout.hide')}
                            title={hidden ? t('layout.show') : t('layout.hide')}
                            data-cursor="hover"
                          >
                            {hidden ? <EyeOff size={13} /> : <Eye size={13} />}
                          </button>
                        </div>
                      )
                    })}
                  </div>
                </div>

                <div className="p-8">
                  <div className="flex items-center gap-2">
                    <Download size={15} className="accent-text" />
                    <span className="mono-label">DATA · {t('data.title')}</span>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-[var(--text-muted)]">{t('data.hint')}</p>
                  <div className="mt-5 flex flex-wrap gap-2">
                    <button onClick={handleExport} className="btn !px-4 !py-2.5 text-xs" data-cursor="hover">
                      <Download size={13} /> {t('data.export')}
                    </button>
                    <button
                      onClick={() => importInputRef.current?.click()}
                      className="btn !px-4 !py-2.5 text-xs"
                      data-cursor="hover"
                    >
                      <Upload size={13} /> {t('data.import')}
                    </button>
                    <input
                      ref={importInputRef}
                      type="file"
                      accept="application/json,.json"
                      onChange={handleImport}
                      className="hidden"
                    />
                  </div>
                  {dataStatus && <p className="mt-3 text-xs accent-text">{dataStatus}</p>}

                  <div className="mt-7 border-t border-white/5 pt-6">
                    <div className="flex items-center gap-2">
                      <Link2 size={15} className="accent-text" />
                      <span className="mono-label">THEME · {t('theme.title')}</span>
                    </div>
                    <p className="mt-3 text-xs leading-relaxed text-[var(--text-muted)]">{t('theme.hint')}</p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        onClick={handleShareTheme}
                        className="btn !px-4 !py-2.5 text-xs"
                        data-cursor="hover"
                      >
                        <Link2 size={13} /> {t('theme.copy')}
                      </button>
                      <button
                        onClick={() => {
                          setQrValue(buildThemeUrl(getTheme()))
                          setQrOpen(true)
                          sound.play('open')
                        }}
                        className="btn !px-4 !py-2.5 text-xs"
                        data-cursor="hover"
                      >
                        <QrIcon size={13} /> {t('theme.qr')}
                      </button>
                    </div>
                    {themeStatus && <p className="mt-3 text-xs accent-text">{themeStatus}</p>}
                  </div>
                </div>
              </div>
            </div>
          </GlassPanel>
        </ScrollReveal>

        <ScrollReveal delay={0.08}>
          <div className="mt-6">
            <AmbientScenes />
          </div>
        </ScrollReveal>

        <ScrollReveal delay={0.1}>
          <div className="mt-6">
            <ShellSettings />
          </div>
        </ScrollReveal>
      </div>

      {qrOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center px-4 py-8">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setQrOpen(false)}
          />
          <div
            ref={qrRef}
            role="dialog"
            aria-modal="true"
            aria-label={t('theme.qr')}
            tabIndex={-1}
            className="glass-strong relative w-full max-w-xs rounded-2xl p-6 text-center"
          >
            <div className="mono-label mb-4">THEME · QR</div>
            <div className="mx-auto w-fit rounded-xl bg-white p-2">
              <QrCode value={qrValue} size={220} />
            </div>
            <p className="mt-4 break-all text-xs leading-relaxed text-[var(--text-muted)]">
              {t('theme.qrHint')}
            </p>
            <button
              data-autofocus
              onClick={() => setQrOpen(false)}
              className="btn mt-4 !px-4 !py-2 text-xs"
              data-cursor="hover"
            >
              {t('about.close')}
            </button>
          </div>
        </div>
      )}
    </section>
  )
}

function Toggle({
  on,
  onClick,
  label,
}: {
  on: boolean
  onClick: () => void
  label: string
}) {
  return (
    <button
      onClick={onClick}
      data-cursor="hover"
      aria-label={label}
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
