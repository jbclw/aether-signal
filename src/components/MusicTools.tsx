import { RotateCcw } from 'lucide-react'
import { useMusic, useMusicTime } from '../store/music'
import { useSound } from '../store/sound'
import { useT } from '../store/i18n'
import { cn, formatDuration } from '../lib/utils'

const EQ_BANDS: { band: 'low' | 'mid' | 'high'; labelKey: string }[] = [
  { band: 'low', labelKey: 'music.eqLow' },
  { band: 'mid', labelKey: 'music.eqMid' },
  { band: 'high', labelKey: 'music.eqHigh' },
]

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2]

/** 音乐高级工具：三频段均衡器、播放速度、A-B 循环、歌词偏移校正 */
export default function MusicTools() {
  const music = useMusic()
  const { currentTime } = useMusicTime()
  const sound = useSound()
  const t = useT()
  const fmt = (v: number | null) => (v === null ? '--' : formatDuration(v))
  const offsetLabel = `${music.lyricOffset > 0 ? '+' : ''}${music.lyricOffset.toFixed(1)}s`

  return (
    <div className="border-y border-white/5 bg-white/[0.02] px-5 py-4">
      {/* 均衡器 */}
      <div className="flex items-center justify-between">
        <span className="mono-label">{t('music.eq')}</span>
        <button
          onClick={() => {
            music.resetEq()
            sound.play('toggle')
          }}
          className="flex items-center gap-1 rounded-md border border-white/10 px-2 py-1 text-[10px] text-[var(--text-muted)] transition hover:border-[var(--accent-line)] hover:accent-text"
          data-cursor="hover"
        >
          <RotateCcw size={10} /> {t('music.reset')}
        </button>
      </div>
      <div className="mt-3 flex flex-col gap-2.5">
        {EQ_BANDS.map(({ band, labelKey }) => {
          const value = music.eq[band]
          const pct = `${((value + 12) / 24) * 100}%`
          return (
            <div key={band} className="flex items-center gap-3">
              <span className="mono-label w-10 shrink-0">{t(labelKey)}</span>
              <input
                type="range"
                min={-12}
                max={12}
                step={1}
                value={value}
                onChange={(e) => music.setEqBand(band, parseFloat(e.target.value))}
                style={{ '--val': pct } as React.CSSProperties}
                className="aether-range flex-1"
                data-cursor="hover"
                aria-label={t(labelKey)}
              />
              <span className={cn('w-12 text-right font-mono text-[11px]', value === 0 ? 'text-[var(--text-muted)]' : 'accent-text')}>
                {value > 0 ? '+' : ''}{value} dB
              </span>
            </div>
          )
        })}
      </div>

      {/* 播放速度 */}
      <div className="mt-5 flex items-center justify-between">
        <span className="mono-label">{t('music.speed')}</span>
        <span className="mono-label accent-text">{music.playbackRate}x</span>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {SPEEDS.map((rate) => (
          <button
            key={rate}
            onClick={() => {
              music.setPlaybackRate(rate)
              sound.play('toggle')
            }}
            className={cn(
              'min-h-[32px] rounded-lg border px-2.5 font-mono text-[11px] transition',
              music.playbackRate === rate
                ? 'border-[var(--accent-line)] accent-text bg-[var(--accent-soft)]'
                : 'border-white/10 text-[var(--text-secondary)] hover:border-[var(--accent-line)]',
            )}
            data-cursor="hover"
          >
            {rate}x
          </button>
        ))}
      </div>

      {/* A-B 循环 */}
      <div className="mt-5 flex items-center justify-between">
        <span className="mono-label">{t('music.abLoop')}</span>
        <span className="font-mono text-[10px] text-[var(--text-muted)]">
          A {fmt(music.abLoop.a)} · B {fmt(music.abLoop.b)}
        </span>
      </div>
      <div className="mt-2 flex items-center gap-1.5">
        <button
          onClick={() => {
            music.setABLoopPoint('a')
            sound.play('click')
          }}
          className={cn(
            'min-h-[34px] flex-1 rounded-lg border font-mono text-[11px] transition',
            music.abLoop.a !== null
              ? 'border-[var(--accent-line)] accent-text bg-[var(--accent-soft)]'
              : 'border-white/10 text-[var(--text-secondary)] hover:border-[var(--accent-line)]',
          )}
          data-cursor="hover"
        >
          {t('music.abPointA')}
        </button>
        <button
          onClick={() => {
            music.setABLoopPoint('b')
            sound.play('click')
          }}
          disabled={music.abLoop.a === null || currentTime <= music.abLoop.a}
          className={cn(
            'min-h-[34px] flex-1 rounded-lg border font-mono text-[11px] transition disabled:cursor-not-allowed disabled:opacity-35',
            music.abLoop.b !== null
              ? 'border-[var(--accent-line)] accent-text bg-[var(--accent-soft)]'
              : 'border-white/10 text-[var(--text-secondary)] hover:border-[var(--accent-line)]',
          )}
          data-cursor="hover"
        >
          {t('music.abPointB')}
        </button>
        <button
          onClick={() => {
            music.clearABLoop()
            sound.play('click')
          }}
          disabled={music.abLoop.a === null && music.abLoop.b === null}
          className="min-h-[34px] rounded-lg border border-white/10 px-3 font-mono text-[11px] text-[var(--text-muted)] transition hover:border-[var(--accent-line)] disabled:opacity-35"
          data-cursor="hover"
        >
          {t('music.clear')}
        </button>
      </div>
      <p className="mt-1.5 text-[10px] leading-relaxed text-[var(--text-muted)]">{t('music.abHint')}</p>

      {/* 歌词偏移 */}
      <div className="mt-5 flex items-center justify-between">
        <span className="mono-label">{t('music.lyricOffset')}</span>
        <span className={cn('font-mono text-[11px]', music.lyricOffset === 0 ? 'text-[var(--text-muted)]' : 'accent-text')}>
          {offsetLabel}
        </span>
      </div>
      <div className="mt-2 flex items-center gap-1.5">
        <button
          onClick={() => {
            music.setLyricOffset(music.lyricOffset - 0.5)
            sound.play('click')
          }}
          className="min-h-[34px] flex-1 rounded-lg border border-white/10 font-mono text-[11px] text-[var(--text-secondary)] transition hover:border-[var(--accent-line)] hover:accent-text"
          data-cursor="hover"
        >
          −0.5s
        </button>
        <button
          onClick={() => {
            music.setLyricOffset(0)
            sound.play('click')
          }}
          className="min-h-[34px] rounded-lg border border-white/10 px-3 font-mono text-[11px] text-[var(--text-muted)] transition hover:border-[var(--accent-line)]"
          data-cursor="hover"
        >
          0
        </button>
        <button
          onClick={() => {
            music.setLyricOffset(music.lyricOffset + 0.5)
            sound.play('click')
          }}
          className="min-h-[34px] flex-1 rounded-lg border border-white/10 font-mono text-[11px] text-[var(--text-secondary)] transition hover:border-[var(--accent-line)] hover:accent-text"
          data-cursor="hover"
        >
          +0.5s
        </button>
      </div>
      <p className="mt-1.5 text-[10px] leading-relaxed text-[var(--text-muted)]">{t('music.lyricOffsetHint')}</p>
    </div>
  )
}
