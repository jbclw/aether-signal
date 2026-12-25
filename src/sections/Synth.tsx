import { useEffect, useRef, useState } from 'react'
import { AudioLines, Play, Sparkles, Square, Timer, Volume2, Waves } from 'lucide-react'
import GlassPanel from '../components/GlassPanel'
import SectionHeader from '../components/SectionHeader'
import ScrollReveal from '../components/ScrollReveal'
import { useSynth } from '../store/synth'
import { useSound } from '../store/sound'
import { useT } from '../store/i18n'
import {
  BASE_ROOT_MIDI,
  PROGRESSIONS,
  ROOT_NOTES,
  SCALE_OPTIONS,
  SYNTH_PRESETS,
  midiNoteName,
  scaleMidi,
} from '../lib/synth'
import { cn } from '../lib/utils'

const KEY_MAP: Record<string, number> = {
  a: 0,
  s: 1,
  d: 2,
  f: 3,
  g: 4,
  h: 5,
  j: 6,
  k: 7,
}
const KEY_HINTS = ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K']
const BINAURAL_PRESETS = [2, 6, 10, 18]
const CARRIERS = [150, 220, 300]
const BEAT_OPTIONS = [2, 3, 4, 6]

function ToggleSwitch({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={onClick}
      className={cn(
        'relative h-5 w-9 shrink-0 rounded-full border transition',
        on ? 'border-[var(--accent-line)] bg-[var(--accent-soft)]' : 'border-white/10 bg-white/5',
      )}
      data-cursor="hover"
    >
      <span
        className={cn(
          'absolute left-0.5 top-0.5 h-3.5 w-3.5 rounded-full transition-transform',
          on ? 'translate-x-4 bg-[var(--accent)]' : 'bg-white/40',
        )}
      />
    </button>
  )
}

function RangeRow({
  label,
  value,
  min,
  max,
  step = 1,
  suffix = '',
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  step?: number
  suffix?: string
  onChange: (v: number) => void
}) {
  const pct = `${Math.round(((value - min) / (max - min)) * 100)}%`
  return (
    <div className="flex items-center gap-3">
      <span className="mono-label w-20 shrink-0">{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        style={{ '--val': pct } as React.CSSProperties}
        className="aether-range flex-1"
        data-cursor="hover"
        aria-label={label}
      />
      <span className="w-14 text-right font-mono text-[11px] accent-text">
        {value}{suffix}
      </span>
    </div>
  )
}

export default function Synth() {
  const synth = useSynth()
  const sound = useSound()
  const t = useT()
  const sectionRef = useRef<HTMLElement>(null)
  const [inView, setInView] = useState(false)
  const { settings } = synth
  const rootMidi = BASE_ROOT_MIDI + settings.rootOffset
  const prog = PROGRESSIONS.find((p) => p.id === settings.progression) ?? PROGRESSIONS[0]

  useEffect(() => {
    const el = sectionRef.current
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true)
      return
    }
    const io = new IntersectionObserver(
      (entries) => setInView(entries[0]?.isIntersecting ?? false),
      { threshold: 0.15 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (!inView) return
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing || e.repeat) return
      const target = e.target as HTMLElement | null
      if (target?.closest('input, textarea, select, [contenteditable="true"], [contenteditable=""]')) return
      const degree = KEY_MAP[e.key.toLowerCase()]
      if (degree === undefined) return
      e.preventDefault()
      synth.triggerPad(degree)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [inView, synth.triggerPad])

  const togglePlaying = () => {
    if (!sound.enabled) {
      sound.setEnabled(true)
      return
    }
    if (synth.playing) synth.stop()
    else synth.start()
  }

  return (
    <section ref={sectionRef} id="synth" className="px-6 py-24 md:px-12 md:py-32">
      <div className="mx-auto max-w-6xl">
        <SectionHeader
          index="07 / SYNTH"
          en="SYNTH · SOUNDSCAPE"
          title={t('synth.title')}
          desc={t('synth.desc')}
        />
        <ScrollReveal delay={0.05}>
          <GlassPanel index="// SYNTH_CORE" label={synth.playing ? 'RUNNING' : 'IDLE'}>
            <div className="p-6 md:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <AudioLines size={15} className={cn('accent-text', synth.playing && 'animate-pulseSoft')} />
                  <span className="mono-label">SYNTH · {t('synth.title')}</span>
                  {synth.playing && <span className="mono-label accent-text">{t('synth.playing')}</span>}
                </div>
                <button
                  onClick={togglePlaying}
                  className={cn(
                    'btn min-h-[44px] !px-5 text-xs',
                    synth.playing ? '' : 'btn-primary',
                  )}
                  data-cursor="hover"
                >
                  {synth.playing ? <Square size={14} /> : <Play size={14} />}
                  {!sound.enabled
                    ? t('synth.enableSound')
                    : synth.playing
                      ? t('synth.stop')
                      : t('synth.start')}
                </button>
              </div>
              {!sound.enabled && (
                <p className="mt-3 text-xs leading-relaxed text-[var(--signal-amber)]">{t('synth.muted')}</p>
              )}

              {/* 与专注联动 */}
              <div className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-white/8 bg-white/[0.02] p-3.5">
                <div>
                  <div className="mono-label">{t('synth.focusBackground')}</div>
                  <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-muted)]">
                    {t('synth.focusBackgroundHint')}
                  </p>
                </div>
                <ToggleSwitch
                  on={settings.focusBackground}
                  onClick={() => {
                    synth.update({ focusBackground: !settings.focusBackground })
                    sound.play('toggle')
                  }}
                  label={t('synth.focusBackground')}
                />
              </div>

              <div className="mt-5">
                <div className="mono-label mb-2">PRESETS · {t('synth.presets')}</div>
                <div className="flex flex-wrap gap-1.5">
                  {SYNTH_PRESETS.map((preset) => {
                    const active = Object.entries(preset.patch).every(
                      ([key, value]) =>
                        (settings[key as keyof typeof settings] as unknown) === (value as unknown),
                    )
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          synth.update(preset.patch)
                          sound.play('accent')
                        }}
                        aria-pressed={active}
                        className={cn(
                          'min-h-[36px] rounded-lg border px-3 font-mono text-[11px] transition',
                          active
                            ? 'border-[var(--accent-line)] accent-text bg-[var(--accent-soft)]'
                            : 'border-white/10 text-[var(--text-secondary)] hover:border-[var(--accent-line)]',
                        )}
                        data-cursor="hover"
                      >
                        {t(preset.nameKey)}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
                {/* Pad */}
                <div className="rounded-xl border border-white/8 bg-white/[0.02] p-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="mono-label flex items-center gap-1.5">
                      <Sparkles size={12} /> {t('synth.pad')}
                    </span>
                    <ToggleSwitch
                      on={settings.padEnabled}
                      onClick={() => synth.update({ padEnabled: !settings.padEnabled })}
                      label={t('synth.pad')}
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--text-muted)]">
                    {t('synth.padHint')}
                  </p>
                  <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <label className="flex flex-col gap-1 text-[10px] text-[var(--text-muted)]">
                      {t('synth.root')}
                      <select
                        value={settings.rootOffset}
                        onChange={(e) => synth.update({ rootOffset: parseInt(e.target.value, 10) })}
                        className="min-h-[38px] rounded-lg border border-white/10 bg-[var(--ink-900)] px-2 text-xs text-[var(--text-primary)] outline-none"
                      >
                        {ROOT_NOTES.map((name, idx) => (
                          <option key={name} value={idx}>{name}</option>
                        ))}
                      </select>
                    </label>
                    <label className="flex flex-col gap-1 text-[10px] text-[var(--text-muted)]">
                      {t('synth.scale')}
                      <select
                        value={settings.scale}
                        onChange={(e) => synth.update({ scale: e.target.value as typeof settings.scale })}
                        className="min-h-[38px] rounded-lg border border-white/10 bg-[var(--ink-900)] px-2 text-xs text-[var(--text-primary)] outline-none"
                      >
                        {SCALE_OPTIONS.map((s) => (
                          <option key={s.name} value={s.name}>
                            {t(`synth.scale${s.name[0].toUpperCase()}${s.name.slice(1)}`)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="flex flex-col gap-1 text-[10px] text-[var(--text-muted)]">
                      {t('synth.progression')}
                      <select
                        value={settings.progression}
                        onChange={(e) => synth.update({ progression: e.target.value })}
                        className="min-h-[38px] rounded-lg border border-white/10 bg-[var(--ink-900)] px-2 text-xs text-[var(--text-primary)] outline-none"
                      >
                        {PROGRESSIONS.map((p) => (
                          <option key={p.id} value={p.id}>{t(p.nameKey)}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <span className="text-[11px] text-[var(--text-secondary)]">{t('synth.autoProgression')}</span>
                    <ToggleSwitch
                      on={settings.autoProgression}
                      onClick={() => synth.update({ autoProgression: !settings.autoProgression })}
                      label={t('synth.autoProgression')}
                    />
                  </div>
                  {settings.padEnabled && settings.autoProgression && (
                    <p className="mt-2 font-mono text-[10px] text-[var(--text-muted)]">
                      {t('synth.chordNow')} {t(prog.nameKey)} · {synth.activeChordStep + 1}/{prog.degrees.length}
                    </p>
                  )}
                  <div className="mt-3">
                    <RangeRow
                      label={t('synth.volume')}
                      value={Math.round(settings.padVolume * 100)}
                      min={0}
                      max={100}
                      suffix="%"
                      onChange={(v) => synth.update({ padVolume: v / 100 })}
                    />
                  </div>
                  <div className="mt-4 grid grid-cols-4 gap-1.5">
                    {KEY_HINTS.map((hint, degree) => (
                      <button
                        key={hint}
                        onClick={() => synth.triggerPad(degree)}
                        className="flex min-h-[48px] flex-col items-center justify-center rounded-lg border border-white/10 bg-white/[0.02] font-mono text-[11px] text-[var(--text-primary)] transition hover:border-[var(--accent-line)] hover:accent-text active:scale-95 touch:scale-95"
                        data-cursor="hover"
                      >
                        <span>{midiNoteName(scaleMidi(rootMidi, settings.scale, degree))}</span>
                        <span className="mono-label mt-0.5 hidden text-[8px] opacity-60 md:inline">{hint}</span>
                      </button>
                    ))}
                  </div>
                  <p className="mono-label mt-2 text-[9px]">{t('synth.keyboardHint')}</p>
                </div>

                {/* Metronome */}
                <div className="rounded-xl border border-white/8 bg-white/[0.02] p-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="mono-label flex items-center gap-1.5">
                      <Timer size={12} /> {t('synth.metronome')}
                    </span>
                    <ToggleSwitch
                      on={settings.metronomeEnabled}
                      onClick={() => synth.update({ metronomeEnabled: !settings.metronomeEnabled })}
                      label={t('synth.metronome')}
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--text-muted)]">
                    {t('synth.metronomeHint')}
                  </p>
                  <div className="mt-4 flex flex-col gap-3">
                    <RangeRow
                      label={t('synth.tempo')}
                      value={settings.tempo}
                      min={40}
                      max={240}
                      suffix=" BPM"
                      onChange={(v) => synth.update({ tempo: v })}
                    />
                    <RangeRow
                      label={t('synth.volume')}
                      value={Math.round(settings.metronomeVolume * 100)}
                      min={0}
                      max={100}
                      suffix="%"
                      onChange={(v) => synth.update({ metronomeVolume: v / 100 })}
                    />
                    <div className="flex items-center gap-2">
                      <span className="mono-label w-20 shrink-0">{t('synth.beats')}</span>
                      <div className="flex flex-wrap gap-1.5">
                        {BEAT_OPTIONS.map((b) => (
                          <button
                            key={b}
                            onClick={() => synth.update({ beatsPerBar: b })}
                            className={cn(
                              'min-h-[34px] rounded-lg border px-3 font-mono text-[11px] transition',
                              settings.beatsPerBar === b
                                ? 'border-[var(--accent-line)] accent-text bg-[var(--accent-soft)]'
                                : 'border-white/10 text-[var(--text-secondary)] hover:border-[var(--accent-line)]',
                            )}
                            data-cursor="hover"
                          >
                            {b}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Binaural */}
                <div className="rounded-xl border border-white/8 bg-white/[0.02] p-4 lg:col-span-2">
                  <div className="flex items-center justify-between gap-3">
                    <span className="mono-label flex items-center gap-1.5">
                      <Waves size={12} /> {t('synth.binaural')}
                    </span>
                    <ToggleSwitch
                      on={settings.binauralEnabled}
                      onClick={() => synth.update({ binauralEnabled: !settings.binauralEnabled })}
                      label={t('synth.binaural')}
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--text-muted)]">
                    {t('synth.binauralHint')}
                  </p>
                  <div className="mt-4 flex flex-col gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="mono-label w-20 shrink-0">Δ Hz</span>
                      {BINAURAL_PRESETS.map((hz) => (
                        <button
                          key={hz}
                          onClick={() => synth.update({ binauralHz: hz })}
                          className={cn(
                            'min-h-[34px] rounded-lg border px-3 font-mono text-[11px] transition',
                            settings.binauralHz === hz
                              ? 'border-[var(--accent-line)] accent-text bg-[var(--accent-soft)]'
                              : 'border-white/10 text-[var(--text-secondary)] hover:border-[var(--accent-line)]',
                          )}
                          data-cursor="hover"
                        >
                          {hz} Hz
                        </button>
                      ))}
                      <div className="min-w-[180px] flex-1">
                        <RangeRow
                          label="Hz"
                          value={settings.binauralHz}
                          min={0.5}
                          max={30}
                          step={0.5}
                          suffix=" Hz"
                          onChange={(v) => synth.update({ binauralHz: v })}
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="mono-label w-20 shrink-0">{t('synth.carrier')}</span>
                      {CARRIERS.map((hz) => (
                        <button
                          key={hz}
                          onClick={() => synth.update({ binauralCarrier: hz })}
                          className={cn(
                            'min-h-[34px] rounded-lg border px-3 font-mono text-[11px] transition',
                            settings.binauralCarrier === hz
                              ? 'border-[var(--accent-line)] accent-text bg-[var(--accent-soft)]'
                              : 'border-white/10 text-[var(--text-secondary)] hover:border-[var(--accent-line)]',
                          )}
                          data-cursor="hover"
                        >
                          {hz} Hz
                        </button>
                      ))}
                      <span className="mono-label text-[10px] opacity-60">HEADPHONES · L / R</span>
                    </div>
                    <RangeRow
                      label={t('synth.volume')}
                      value={Math.round(settings.binauralVolume * 100)}
                      min={0}
                      max={100}
                      suffix="%"
                      onChange={(v) => synth.update({ binauralVolume: v / 100 })}
                    />
                  </div>
                </div>
              </div>

              <p className="mt-5 flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
                <Volume2 size={12} /> {t('synth.footerHint')}
              </p>
            </div>
          </GlassPanel>
        </ScrollReveal>
      </div>
    </section>
  )
}
