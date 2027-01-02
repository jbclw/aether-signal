import { useEffect, useMemo, useRef, useState } from 'react'
import { Copy, Pause, Play, Plus, RotateCcw, Square, Trash2, X } from 'lucide-react'
import { useTime } from '../hooks/useTime'
import { useLocalStorage } from '../hooks/useLocalStorage'
import { useSound } from '../store/sound'
import { useT } from '../store/i18n'
import { cn, formatDuration } from '../lib/utils'
import { formatStopwatch, formatZoneTime, getTimeZones, restoreCountdown } from '../lib/time'
import GlassPanel from './GlassPanel'

const DEFAULT_ZONES = ['UTC', 'America/New_York', 'Europe/London', 'Asia/Tokyo']
const COUNTDOWN_PRESETS = [1, 5, 10, 25]

export function WorldClocks({ hour24, lang }: { hour24: boolean; lang: string }) {
  const t = useT()
  const sound = useSound()
  const time = useTime(1000)
  const [zones, setZones] = useLocalStorage<string[]>('aether.chronos.zones', DEFAULT_ZONES)
  const [zoneToAdd, setZoneToAdd] = useState('')
  const allZones = useMemo(() => getTimeZones(), [])
  // 本地数据可能非数组 / 含非法条目 / 重复：统一清洗后再使用和写入
  const safeZones = useMemo(() => {
    if (!Array.isArray(zones)) return [] as string[]
    const seen = new Set<string>()
    const out: string[] = []
    for (const z of zones) {
      if (typeof z !== 'string' || !z || seen.has(z)) continue
      seen.add(z)
      out.push(z)
    }
    return out
  }, [zones])
  const available = useMemo(() => allZones.filter((z) => !safeZones.includes(z)), [allZones, safeZones])

  const addZone = () => {
    if (!zoneToAdd || safeZones.includes(zoneToAdd)) return
    setZones([...safeZones, zoneToAdd])
    setZoneToAdd('')
    sound.play('click')
  }

  return (
    <GlassPanel index="// WORLD_CLOCKS" label="WORLD">
      <div className="p-6 md:p-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="mono-label">{t('chronos.world')}</div>
            <p className="mt-1 text-xs text-[var(--text-muted)]">{t('chronos.worldHint')}</p>
          </div>
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <select
              value={zoneToAdd}
              onChange={(e) => setZoneToAdd(e.target.value)}
              aria-label={t('chronos.selectZone')}
              className="min-h-[40px] max-w-[220px] rounded-lg border border-white/10 bg-[var(--ink-900)] px-3 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-line)]"
            >
              <option value="">{t('chronos.zonePlaceholder')}</option>
              {available.map((zone) => (
                <option key={zone} value={zone}>
                  {zone.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
            <button
              onClick={addZone}
              disabled={!zoneToAdd}
              className="btn btn-primary min-h-[40px] !px-4 disabled:opacity-40"
              data-cursor="hover"
            >
              <Plus size={14} /> {t('chronos.addZone')}
            </button>
          </div>
        </div>
        {safeZones.length === 0 ? (
          <p className="mt-5 rounded-xl border border-dashed border-white/8 px-4 py-6 text-center text-xs text-[var(--text-muted)]">
            {t('chronos.noZones')}
          </p>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {safeZones.map((zone) => {
              const parts = formatZoneTime(time.date, zone, { lang, hour24 })
              return (
                <div
                  key={zone}
                  className="group relative rounded-xl border border-white/8 bg-white/[0.02] p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="mono-label min-w-0 truncate" title={zone}>
                      {zone.replace(/_/g, ' ')}
                    </span>
                    <button
                      onClick={() => {
                        setZones(safeZones.filter((z) => z !== zone))
                        sound.play('close')
                      }}
                      aria-label={`${t('chronos.removeZone')} ${zone}`}
                      title={t('chronos.removeZone')}
                      className="shrink-0 rounded p-1 text-[var(--text-muted)] opacity-60 transition hover:text-[var(--signal-red)] hover:opacity-100"
                      data-cursor="hover"
                    >
                      <X size={12} />
                    </button>
                  </div>
                  <div className="mt-2 font-mono text-xl accent-text">{parts.time}</div>
                  <div className="mt-1 flex items-center justify-between gap-2 text-[10px] text-[var(--text-muted)]">
                    <span>{parts.date}</span>
                    <span className="font-mono">{parts.offset}</span>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </GlassPanel>
  )
}

export function StopwatchCard() {
  const t = useT()
  const sound = useSound()
  const [elapsed, setElapsed] = useState(0)
  const [running, setRunning] = useState(false)
  const [laps, setLaps] = useState<number[]>([])
  const baseRef = useRef(0)
  const startRef = useRef(0)

  useEffect(() => {
    if (!running) return
    let raf = 0
    const tick = () => {
      setElapsed(baseRef.current + (Date.now() - startRef.current))
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [running])

  const toggle = () => {
    if (running) {
      const now = baseRef.current + (Date.now() - startRef.current)
      baseRef.current = now
      setElapsed(now)
      setRunning(false)
    } else {
      startRef.current = Date.now()
      setRunning(true)
    }
    sound.play('click')
  }
  const reset = () => {
    setRunning(false)
    baseRef.current = 0
    setElapsed(0)
    setLaps([])
    sound.play('click')
  }
  const lap = () => {
    if (!running) return
    const now = baseRef.current + (Date.now() - startRef.current)
    setLaps((prev) => [now, ...prev])
    sound.play('click')
  }

  return (
    <GlassPanel index="// STOPWATCH" label="LAP">
      <div className="p-6 md:p-8">
        <div className="flex items-center justify-between">
          <span className="mono-label">{t('chronos.stopwatch')}</span>
          <span className="font-mono text-3xl tracking-tight accent-text md:text-4xl">
            {formatStopwatch(elapsed)}
          </span>
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          <button onClick={toggle} className="btn btn-primary !px-5" data-cursor="hover">
            {running ? <Pause size={14} /> : <Play size={14} />}
            {running ? t('chronos.pause') : t('chronos.start')}
          </button>
          <button
            onClick={lap}
            disabled={!running}
            className="btn !px-4 disabled:opacity-40"
            data-cursor="hover"
          >
            <Square size={13} /> {t('chronos.lap')}
          </button>
          <button
            onClick={reset}
            disabled={elapsed === 0 && laps.length === 0 && !running}
            className="btn !px-4 disabled:opacity-40"
            data-cursor="hover"
          >
            <RotateCcw size={13} /> {t('chronos.reset')}
          </button>
        </div>
        {laps.length > 0 && (
          <div className="mt-4 max-h-40 overflow-y-auto rounded-xl border border-white/8 bg-black/20 p-2 no-scrollbar">
            {laps.map((value, i) => (
              <div
                key={`${i}-${value}`}
                className="flex items-center justify-between border-b border-white/5 px-2 py-1.5 font-mono text-[11px] last:border-b-0"
              >
                <span className="text-[var(--text-muted)]">{t('chronos.lap')} {laps.length - i}</span>
                <span>{formatStopwatch(value)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </GlassPanel>
  )
}

const COUNTDOWN_KEY = 'aether.chronos.countdown.v1'

function readStoredCountdown() {
  try {
    const raw = localStorage.getItem(COUNTDOWN_KEY)
    return restoreCountdown(raw ? JSON.parse(raw) : null)
  } catch {
    return restoreCountdown(null)
  }
}

function saveCountdown(minutes: number, endAt: number | null, remaining: number) {
  try {
    localStorage.setItem(COUNTDOWN_KEY, JSON.stringify({ minutes, endAt, remaining }))
  } catch {
    /* ignore */
  }
}

export function CountdownCard() {
  const t = useT()
  const sound = useSound()
  const [initial] = useState(readStoredCountdown)
  const [minutes, setMinutes] = useState(initial.minutes)
  const [remaining, setRemaining] = useState(initial.remaining)
  const [endAt, setEndAt] = useState<number | null>(initial.endAt)
  const [finished, setFinished] = useState(initial.finished)
  const running = endAt !== null
  const playRef = useRef(sound.play)
  const minutesRef = useRef(minutes)
  const tRef = useRef(t)
  useEffect(() => {
    playRef.current = sound.play
  }, [sound.play])
  useEffect(() => {
    minutesRef.current = minutes
  }, [minutes])
  useEffect(() => {
    tRef.current = t
  }, [t])
  const totalMs = Math.max(1, minutes) * 60 * 1000

  useEffect(() => {
    if (endAt === null) return
    let done = false
    const finish = () => {
      setEndAt(null)
      setRemaining(0)
      setFinished(true)
      saveCountdown(minutesRef.current, null, 0)
      playRef.current('success')
      try {
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
          const tt = tRef.current
          new Notification(tt('chronos.countdownDone'), {
            body: tt('chronos.countdown'),
            tag: 'aether-countdown',
            icon: `${import.meta.env.BASE_URL}icon-192.png`,
          })
        }
      } catch {
        /* ignore */
      }
    }
    const tick = () => {
      if (done) return
      const left = Math.max(0, endAt - Date.now())
      setRemaining(left)
      if (left <= 0) {
        done = true
        finish()
      }
    }
    tick()
    const id = window.setInterval(tick, 100)
    return () => window.clearInterval(id)
  }, [endAt])

  const toggle = () => {
    if (endAt !== null) {
      const left = Math.max(0, endAt - Date.now())
      setRemaining(left)
      setEndAt(null)
      saveCountdown(minutes, null, left)
      sound.play('click')
      return
    }
    const ms = remaining > 0 ? remaining : totalMs
    const next = Date.now() + ms
    setRemaining(ms)
    setEndAt(next)
    setFinished(false)
    saveCountdown(minutes, next, ms)
    sound.play('click')
    try {
      if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
        void Notification.requestPermission().catch(() => {})
      }
    } catch {
      /* ignore */
    }
  }
  const chooseMinutes = (m: number) => {
    if (endAt !== null) return
    const v = Math.max(1, Math.min(180, Math.round(m)))
    setMinutes(v)
    setRemaining(v * 60 * 1000)
    setFinished(false)
    saveCountdown(v, null, v * 60 * 1000)
  }
  const reset = () => {
    setEndAt(null)
    setRemaining(totalMs)
    setFinished(false)
    saveCountdown(minutes, null, totalMs)
    sound.play('click')
  }
  const progress = Math.min(100, Math.max(0, Math.round((1 - remaining / totalMs) * 100)))

  return (
    <GlassPanel index="// COUNTDOWN" label="TIMER">
      <div className="p-6 md:p-8">
        <div className="flex items-center justify-between gap-3">
          <span className="flex min-w-0 items-center gap-2">
            <span className="mono-label">{t('chronos.countdown')}</span>
            {finished && <span className="mono-label shrink-0 accent-text">{t('chronos.finished')}</span>}
          </span>
          <span className="shrink-0 font-mono text-3xl tracking-tight accent-text md:text-4xl">
            {formatDuration(Math.ceil(remaining / 1000))}
          </span>
        </div>
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
          className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/5"
        >
          <div className="h-full rounded-full bg-[var(--accent)] transition-all" style={{ width: `${progress}%` }} />
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {COUNTDOWN_PRESETS.map((m) => (
            <button
              key={m}
              onClick={() => chooseMinutes(m)}
              disabled={running}
              className={cn(
                'min-h-[36px] rounded-lg border px-3 font-mono text-[11px] transition disabled:opacity-40',
                minutes === m
                  ? 'border-[var(--accent-line)] accent-text bg-[var(--accent-soft)]'
                  : 'border-white/10 text-[var(--text-secondary)] hover:border-[var(--accent-line)]',
              )}
              data-cursor="hover"
            >
              {m}m
            </button>
          ))}
          <label className="flex min-h-[36px] items-center gap-1.5 rounded-lg border border-white/10 px-2.5 text-[11px] text-[var(--text-muted)]">
            <input
              type="number"
              min={1}
              max={180}
              value={minutes}
              disabled={running}
              onChange={(e) => chooseMinutes(parseInt(e.target.value, 10) || 1)}
              aria-label={t('chronos.minutes')}
              className="w-12 bg-transparent text-center font-mono text-[11px] text-[var(--text-primary)] outline-none"
            />
            {t('chronos.minutes')}
          </label>
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          <button onClick={toggle} className="btn btn-primary !px-5" data-cursor="hover">
            {running ? <Pause size={14} /> : <Play size={14} />}
            {running ? t('chronos.pause') : t('chronos.start')}
          </button>
          <button onClick={reset} className="btn !px-4" data-cursor="hover">
            <RotateCcw size={13} /> {t('chronos.reset')}
          </button>
        </div>
      </div>
    </GlassPanel>
  )
}

export function UnixStamp() {
  const t = useT()
  const time = useTime(100)
  const [copied, setCopied] = useState('')

  const copy = async (key: string, value: string) => {
    let ok = false
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value)
        ok = true
      }
    } catch {
      ok = false
    }
    if (!ok) {
      try {
        const ta = document.createElement('textarea')
        ta.value = value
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
    if (ok) {
      setCopied(key)
      window.setTimeout(() => setCopied((c) => (c === key ? '' : c)), 1600)
    }
  }

  const seconds = Math.floor(time.date.getTime() / 1000)
  const millis = time.date.getMilliseconds()
  const local = time.date.toLocaleString()
  const items = [
    { key: 'sec', label: 'UNIX', value: String(seconds), copyLabel: t('chronos.copySeconds') },
    { key: 'ms', label: 'MILLIS', value: String(millis).padStart(3, '0'), copyLabel: t('chronos.copyMs') },
    { key: 'local', label: 'LOCAL', value: local, copyLabel: t('chronos.copyTime') },
  ]

  return (
    <div className="border-t border-white/5 px-6 py-4 md:px-8">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <span className="mono-label">{t('chronos.unix')}</span>
        {items.map((item) => (
          <div key={item.key} className="flex min-w-0 items-center gap-2">
            <span className="mono-label text-[10px]">{item.label}</span>
            <span className="max-w-[220px] truncate font-mono text-xs text-[var(--text-primary)]">
              {item.value}
            </span>
            <button
              onClick={() => copy(item.key, item.value)}
              aria-label={item.copyLabel}
              title={item.copyLabel}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-white/10 text-[var(--text-muted)] transition hover:border-[var(--accent-line)] hover:accent-text"
              data-cursor="hover"
            >
              {copied === item.key ? <span className="mono-label text-[8px]">✓</span> : <Copy size={11} />}
            </button>
          </div>
        ))}
        {copied && <span className="mono-label accent-text">{t('chronos.copied')}</span>}
      </div>
    </div>
  )
}