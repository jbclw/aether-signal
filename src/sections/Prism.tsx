import { useEffect, useMemo, useRef, useState } from 'react'
import { Download, Maximize2, RotateCcw, Shuffle, Sparkles, X } from 'lucide-react'
import GlassPanel from '../components/GlassPanel'
import SectionHeader from '../components/SectionHeader'
import ScrollReveal from '../components/ScrollReveal'
import { useLocalStorage } from '../hooks/useLocalStorage'
import { useDialogA11y } from '../hooks/useDialogA11y'
import { useSound } from '../store/sound'
import { useT } from '../store/i18n'
import {
  DEFAULT_PRISM_PARAMS,
  PRISM_PRESETS,
  hslColor,
  randomizePrismParams,
  sanitizePrismParams,
  type PrismParams,
} from '../lib/prism'
import { cn } from '../lib/utils'

interface PrismParticle {
  x: number
  y: number
  px: number
  py: number
  vx: number
  vy: number
  seed: number
}

function Slider({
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
      <span className="mono-label w-16 shrink-0">{label}</span>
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

export default function Prism() {
  const t = useT()
  const sound = useSound()
  const [raw, setRaw] = useLocalStorage<PrismParams>('aether.prism.v1', DEFAULT_PRISM_PARAMS)
  const params = useMemo(() => sanitizePrismParams(raw), [raw])
  const paramsRef = useRef(params)
  paramsRef.current = params
  const sectionRef = useRef<HTMLElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const particlesRef = useRef<PrismParticle[]>([])
  const sizeRef = useRef({ w: 0, h: 0 })
  const [inView, setInView] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  const [status, setStatus] = useState('')
  const dialogRef = useDialogA11y<HTMLDivElement>(fullscreen, () => setFullscreen(false))
  const paintRef = useRef<(() => void) | null>(null)
  const reduceMotion = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  )

  const update = (patch: Partial<PrismParams>) => {
    setRaw((prev) => sanitizePrismParams({ ...sanitizePrismParams(prev), ...patch }))
  }

  useEffect(() => {
    const el = sectionRef.current
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true)
      return
    }
    const io = new IntersectionObserver(
      (entries) => setInView(entries[0]?.isIntersecting ?? false),
      { threshold: 0.05 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    particlesRef.current = []
    let raf = 0
    let running = false
    let last = 0

    const makeParticle = (w: number, h: number): PrismParticle => {
      const x = Math.random() * w
      const y = Math.random() * h
      const angle = Math.random() * Math.PI * 2
      const v = 0.25 + Math.random() * 0.65
      return { x, y, px: x, py: y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v, seed: Math.random() * 100 }
    }

    const ensureParticles = (w: number, h: number, mode: PrismParams['mode'], count: number) => {
      const target = Math.round(mode === 'fluid' ? Math.min(320, count * 1.6) : count)
      const list = particlesRef.current
      while (list.length < target) list.push(makeParticle(w, h))
      if (list.length > target) list.length = target
    }

    const paint = (dt: number) => {
      const p = paramsRef.current
      const { w, h } = sizeRef.current
      if (w <= 0 || h <= 0) return
      ensureParticles(w, h, p.mode, p.count)
      const list = particlesRef.current
      if (list.length === 0) return
      const bgAlpha = 0.07 + (1 - p.trails) * 0.32
      ctx.fillStyle = `rgba(5, 6, 9, ${bgAlpha})`
      ctx.fillRect(0, 0, w, h)
      const step = Math.min(2.5, dt) || 0
      if (p.mode === 'particles') {
        const speed = p.speed
        const radiusBase = 0.8 + p.size * 0.9
        ctx.save()
        ctx.shadowBlur = p.glow * 14
        ctx.shadowColor = hslColor(p.hue, 90, 65, 0.85)
        if (list.length <= 140 && p.glow > 0.05) {
          const maxDist = 70 + p.size * 26
          ctx.beginPath()
          for (let i = 0; i < list.length; i++) {
            const a = list[i]
            for (let j = i + 1; j < list.length; j++) {
              const b = list[j]
              const dx = a.x - b.x
              const dy = a.y - b.y
              if (dx * dx + dy * dy < maxDist * maxDist) {
                ctx.moveTo(a.x, a.y)
                ctx.lineTo(b.x, b.y)
              }
            }
          }
          ctx.strokeStyle = hslColor(p.hue, 85, 65, 0.06 + p.glow * 0.16)
          ctx.lineWidth = 0.7
          ctx.stroke()
        }
        for (let i = 0; i < list.length; i++) {
          const q = list[i]
          q.px = q.x
          q.py = q.y
          q.x += q.vx * speed * step * 1.6
          q.y += q.vy * speed * step * 1.6
          if (q.x < -20) q.x = w + 20
          else if (q.x > w + 20) q.x = -20
          if (q.y < -20) q.y = h + 20
          else if (q.y > h + 20) q.y = -20
          const r = radiusBase * (0.65 + ((i % 7) / 7) * 0.7)
          ctx.beginPath()
          ctx.arc(q.x, q.y, r, 0, Math.PI * 2)
          ctx.fillStyle = hslColor(p.hue + ((i % 5) - 2) * 7, 88, 64 + (i % 3) * 4, 0.82)
          ctx.fill()
        }
        ctx.restore()
      } else {
        const speed = p.speed
        ctx.save()
        ctx.lineCap = 'round'
        ctx.lineWidth = 0.4 + p.size * 0.4
        ctx.strokeStyle = hslColor(p.hue, 90, 64, 0.48)
        ctx.shadowBlur = p.glow * 12
        ctx.shadowColor = hslColor(p.hue, 90, 65, 0.6)
        ctx.beginPath()
        for (const q of list) {
          q.px = q.x
          q.py = q.y
          const phase = last * 0.00012
          const angle =
            Math.sin(q.y * 0.0065 + phase + q.seed * 0.03) * Math.PI +
            Math.cos(q.x * 0.005 - phase * 0.8) * Math.PI * 0.45
          const sp = (0.8 + p.size * 0.7) * speed * step * 1.3
          q.x += Math.cos(angle) * sp
          q.y += Math.sin(angle) * sp
          if (q.x < -10 || q.x > w + 10 || q.y < -10 || q.y > h + 10) {
            q.x = Math.random() * w
            q.y = Math.random() * h
            q.px = q.x
            q.py = q.y
            continue
          }
          ctx.moveTo(q.px, q.py)
          ctx.lineTo(q.x, q.y)
        }
        ctx.stroke()
        ctx.restore()
      }
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = Math.max(1, Math.round(rect.width))
      const h = Math.max(1, Math.round(rect.height))
      canvas.width = Math.max(1, Math.round(w * dpr))
      canvas.height = Math.max(1, Math.round(h * dpr))
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      sizeRef.current = { w, h }
      ctx.fillStyle = '#050609'
      ctx.fillRect(0, 0, w, h)
      paint(0.6)
      paint(0)
    }

    const loop = (now: number) => {
      if (!running) return
      const dt = last ? (now - last) / 16.6667 : 1
      last = now
      paint(dt)
      raf = requestAnimationFrame(loop)
    }
    const start = () => {
      if (running || reduceMotion) return
      running = true
      last = performance.now()
      raf = requestAnimationFrame(loop)
    }
    const stop = () => {
      running = false
      cancelAnimationFrame(raf)
    }

    paintRef.current = () => {
      if (sizeRef.current.w > 0 && sizeRef.current.h > 0) paint(0.4)
    }
    const active = inView || fullscreen
    resize()
    if (active) start()
    const ro = new ResizeObserver(() => resize())
    ro.observe(canvas)
    const onVis = () => {
      if (document.hidden) stop()
      else if (active) start()
    }
    document.addEventListener('visibilitychange', onVis)
    return () => {
      paintRef.current = null
      stop()
      ro.disconnect()
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [inView, fullscreen, params.mode, reduceMotion])

  // 减少动效模式下动画循环不运行；参数变化时手动重绘一帧
  useEffect(() => {
    if (!reduceMotion || (!inView && !fullscreen)) return
    paintRef.current?.()
  }, [params, inView, fullscreen, reduceMotion])

  const exportPng = () => {
    const canvas = canvasRef.current
    if (!canvas) {
      setStatus(t('prism.exportError'))
      return
    }
    try {
      canvas.toBlob((blob) => {
        if (!blob) {
          setStatus(t('prism.exportError'))
          return
        }
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `aether-prism-${Date.now()}.png`
        document.body.appendChild(a)
        a.click()
        a.remove()
        window.setTimeout(() => URL.revokeObjectURL(url), 1000)
        setStatus(t('prism.exported'))
        window.setTimeout(() => setStatus(''), 2000)
        sound.play('success')
      }, 'image/png')
    } catch {
      setStatus(t('prism.exportError'))
    }
  }

  return (
    <section ref={sectionRef} id="prism" className="px-6 py-24 md:px-12 md:py-32">
      <div className="mx-auto max-w-6xl">
        <SectionHeader
          index="09 / PRISM"
          en="PRISM · LIGHT LAB"
          title={t('prism.title')}
          desc={t('prism.desc')}
        />
        <ScrollReveal delay={0.05}>
          <GlassPanel index="// PRISM_LAB" label="LIGHT">
            <div className="p-4 md:p-6">
              <div
                ref={dialogRef}
                role={fullscreen ? 'dialog' : undefined}
                aria-modal={fullscreen ? true : undefined}
                aria-label={fullscreen ? t('prism.fullscreen') : undefined}
                tabIndex={fullscreen ? -1 : undefined}
                className={cn(
                  'relative overflow-hidden bg-[#050609]',
                  fullscreen
                    ? 'fixed inset-0 z-[200] h-[100dvh] w-[100dvw]'
                    : 'aspect-[16/9] w-full rounded-xl border border-white/8',
                )}
              >
                <canvas ref={canvasRef} className="h-full w-full" aria-label={t('prism.title')} />
                {fullscreen && (
                  <>
                    <div className="pointer-events-none absolute left-1/2 top-[max(1.25rem,env(safe-area-inset-top))] -translate-x-1/2">
                      <span className="mono-label">AETHER · PRISM</span>
                    </div>
                    <button
                      data-autofocus
                      onClick={() => setFullscreen(false)}
                      aria-label={t('prism.exitFullscreen')}
                      title={t('prism.exitFullscreen')}
                      className="absolute right-5 top-[max(1.25rem,env(safe-area-inset-top))] flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/30 text-[var(--text-primary)] backdrop-blur-sm transition hover:border-white/30"
                      data-cursor="hover"
                    >
                      <X size={18} />
                    </button>
                  </>
                )}
                {!fullscreen && (
                  <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-1.5 rounded-full border border-white/10 bg-black/30 px-2.5 py-1 backdrop-blur-sm">
                    <Sparkles size={10} className="accent-text" />
                    <span className="mono-label text-[9px]">{params.mode.toUpperCase()} · {params.count}</span>
                  </div>
                )}
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-2">
                <div className="rounded-xl border border-white/8 bg-white/[0.02] p-4">
                  <div className="mb-3 flex items-center gap-2">
                    {(['particles', 'fluid'] as const).map((mode) => (
                      <button
                        key={mode}
                        onClick={() => {
                          update({ mode })
                          sound.play('toggle')
                        }}
                        className={cn(
                          'min-h-[36px] rounded-lg border px-3 font-mono text-[11px] transition',
                          params.mode === mode
                            ? 'border-[var(--accent-line)] accent-text bg-[var(--accent-soft)]'
                            : 'border-white/10 text-[var(--text-secondary)] hover:border-[var(--accent-line)]',
                        )}
                        data-cursor="hover"
                      >
                        {t(mode === 'particles' ? 'prism.particles' : 'prism.fluid')}
                      </button>
                    ))}
                  </div>
                  <div className="mb-3 border-t border-white/5 pt-3">
                    <div className="mono-label mb-2">PRESETS · {t('prism.presets')}</div>
                    <div className="flex flex-wrap gap-1.5">
                      {PRISM_PRESETS.map((preset) => {
                        const active = (Object.keys(preset.params) as (keyof PrismParams)[]).every(
                          (key) => params[key] === preset.params[key],
                        )
                        return (
                          <button
                            key={preset.id}
                            onClick={() => {
                              setRaw(sanitizePrismParams(preset.params))
                              sound.play('accent')
                            }}
                            aria-pressed={active}
                            className={cn(
                              'min-h-[34px] rounded-lg border px-2.5 font-mono text-[11px] transition',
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
                  <div className="flex flex-col gap-2.5">
                    <Slider
                      label={t('prism.count')}
                      value={params.count}
                      min={24}
                      max={220}
                      onChange={(v) => update({ count: v })}
                    />
                    <Slider
                      label={t('prism.speed')}
                      value={params.speed}
                      min={0.1}
                      max={4}
                      step={0.1}
                      suffix="x"
                      onChange={(v) => update({ speed: v })}
                    />
                    <Slider
                      label={t('prism.size')}
                      value={params.size}
                      min={0.4}
                      max={3}
                      step={0.1}
                      suffix="x"
                      onChange={(v) => update({ size: v })}
                    />
                  </div>
                </div>
                <div className="rounded-xl border border-white/8 bg-white/[0.02] p-4">
                  <div className="flex flex-col gap-2.5">
                    <Slider
                      label={t('prism.hue')}
                      value={params.hue}
                      min={0}
                      max={360}
                      suffix="°"
                      onChange={(v) => update({ hue: v })}
                    />
                    <Slider
                      label={t('prism.glow')}
                      value={Math.round(params.glow * 100)}
                      min={0}
                      max={100}
                      suffix="%"
                      onChange={(v) => update({ glow: v / 100 })}
                    />
                    <Slider
                      label={t('prism.trails')}
                      value={Math.round(params.trails * 100)}
                      min={0}
                      max={100}
                      suffix="%"
                      onChange={(v) => update({ trails: v / 100 })}
                    />
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      onClick={() => {
                        setRaw(randomizePrismParams())
                        sound.play('toggle')
                      }}
                      className="btn !px-3 !py-2 text-xs"
                      data-cursor="hover"
                    >
                      <Shuffle size={13} /> {t('prism.randomize')}
                    </button>
                    <button
                      onClick={() => {
                        setRaw({ ...DEFAULT_PRISM_PARAMS, mode: params.mode })
                        sound.play('click')
                      }}
                      className="btn !px-3 !py-2 text-xs"
                      data-cursor="hover"
                    >
                      <RotateCcw size={13} /> {t('prism.reset')}
                    </button>
                    <button
                      onClick={() => {
                        setFullscreen(true)
                        sound.play('open')
                      }}
                      className="btn !px-3 !py-2 text-xs"
                      data-cursor="hover"
                    >
                      <Maximize2 size={13} /> {t('prism.fullscreen')}
                    </button>
                    <button
                      onClick={exportPng}
                      className="btn btn-primary !px-3 !py-2 text-xs"
                      data-cursor="hover"
                    >
                      <Download size={13} /> {t('prism.exportPng')}
                    </button>
                  </div>
                  {status && <p className="mt-2 text-[11px] accent-text">{status}</p>}
                </div>
              </div>
              <p className="mt-3 text-[11px] leading-relaxed text-[var(--text-muted)]">{t('prism.hint')}</p>
            </div>
          </GlassPanel>
        </ScrollReveal>
      </div>
    </section>
  )
}
