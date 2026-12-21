import { useEffect, useRef } from 'react'
import type { ThemeQuality } from '../lib/theme'

interface AuroraFieldProps {
  /** 光幕密度系数 0~1.5，受 Ambient 控制 */
  density?: number
  quality?: ThemeQuality
  analyser?: AnalyserNode | null
  playing?: boolean
  audioReactive?: boolean
  className?: string
}

type RGB = [number, number, number]

function parseHex(input: string): RGB {
  const hex = input.trim().replace('#', '')
  if (hex.length === 3) {
    const r = parseInt(hex[0] + hex[0], 16)
    const g = parseInt(hex[1] + hex[1], 16)
    const b = parseInt(hex[2] + hex[2], 16)
    if ([r, g, b].every(Number.isFinite)) return [r, g, b]
  }
  if (hex.length === 6) {
    const r = parseInt(hex.slice(0, 2), 16)
    const g = parseInt(hex.slice(2, 4), 16)
    const b = parseInt(hex.slice(4, 6), 16)
    if ([r, g, b].every(Number.isFinite)) return [r, g, b]
  }
  return [198, 255, 61]
}

function rgba([r, g, b]: RGB, alpha: number): string {
  return 'rgba(' + r + ', ' + g + ', ' + b + ', ' + alpha.toFixed(4) + ')'
}

interface BandConfig {
  offset: number
  amp: number
  thickness: number
  speed: number
  phase: number
  secondary: boolean
}

/**
 * 极光幕背景（渲染方案 C）
 * - Canvas 2D 叠加多条缓慢漂移的极光光带，强调色与互补色交替
 * - 支持音频律动、密度与画质档位
 * - prefers-reduced-motion 时降级为静态画面；隐藏页面时暂停 rAF
 */
export default function AuroraField({
  density = 1,
  quality = 'high',
  analyser = null,
  playing = false,
  audioReactive = true,
  className,
}: AuroraFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const audioRef = useRef({ analyser, active: false })
  audioRef.current = { analyser, active: !!audioReactive && !!playing }

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d', { alpha: true })
    if (!ctx) return

    const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    let reduce = mqReduce.matches
    let width = 0
    let height = 0

    const qualityFactor = quality === 'high' ? 1 : quality === 'balanced' ? 0.8 : 0.55
    const dprCap = quality === 'high' ? 2 : quality === 'balanced' ? 1.5 : 1
    const segments = quality === 'high' ? 30 : quality === 'balanced' ? 22 : 14
    const bandCount = Math.max(
      3,
      Math.min(8, Math.round((3 + density * 3) * (quality === 'low' ? 0.7 : 1))),
    )
    const bands: BandConfig[] = Array.from({ length: bandCount }, (_, i) => {
      const f = i + 1
      return {
        offset: 0.26 + (i / Math.max(1, bandCount - 1)) * 0.46,
        amp: 0.045 + (Math.sin(f * 2.31) * 0.5 + 0.5) * 0.05,
        thickness: 0.035 + (Math.sin(f * 1.73) * 0.5 + 0.5) * 0.045,
        speed: 0.10 + (Math.sin(f * 0.91) * 0.5 + 0.5) * 0.12,
        phase: f * 1.83,
        secondary: i % 2 === 1,
      }
    })

    let raf = 0
    let running = false
    let visible = !document.hidden
    let energy = 0
    let frames = 0
    let accentRgb: RGB = [198, 255, 61]
    let freqAnalyser: AnalyserNode | null = null
    let freqBuf: Uint8Array<ArrayBuffer> | null = null

    const readAccent = (): RGB => {
      const value =
        getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#c6ff3d'
      return parseHex(value)
    }

    const sampleAudio = () => {
      const a = audioRef.current
      if (a.active && a.analyser) {
        if (freqAnalyser !== a.analyser) {
          freqAnalyser = a.analyser
          freqBuf = new Uint8Array(a.analyser.frequencyBinCount)
        }
        if (freqBuf) {
          a.analyser.getByteFrequencyData(freqBuf)
          const bins = Math.min(28, freqBuf.length)
          let sum = 0
          for (let i = 0; i < bins; i++) sum += freqBuf[i]
          const target = bins > 0 ? sum / bins / 255 : 0
          energy += (target - energy) * 0.07
          return
        }
      }
      energy += (0 - energy) * 0.04
    }

    const curveY = (x: number, band: BandConfig, t: number, baseY: number, amp: number) =>
      baseY +
      Math.sin(x * 0.0031 + t * band.speed * 2.2 + band.phase) * amp +
      Math.sin(x * 0.0087 - t * band.speed * 1.4 + band.phase * 1.7) * amp * 0.35

    const draw = (t: number) => {
      if (width <= 0 || height <= 0) return
      ctx.clearRect(0, 0, width, height)
      ctx.globalCompositeOperation = 'lighter'

      if (frames++ % 24 === 0) accentRgb = readAccent()
      const primary = accentRgb
      // 将 RGB 通道轮换得到互补色，与强调色交替形成冷暖光幕
      const secondary: RGB = [primary[2], primary[0], primary[1]]

      for (let bi = 0; bi < bands.length; bi++) {
        const band = bands[bi]
        const color = band.secondary ? secondary : primary
        const drift = t * band.speed * 2.2
        const baseY = height * (band.offset + Math.sin(t * band.speed + band.phase) * 0.025)
        const amp = height * band.amp * (1 + energy * 0.55)
        const thick = height * band.thickness * (1 + 0.3 * Math.sin(t * band.speed * 1.3 + band.phase) + energy * 0.5)
        const step = Math.max(8, width / segments)

        // 主体光带：上边界与下边界围成的流动多边形
        ctx.beginPath()
        for (let x = 0; x <= width + step; x += step) {
          const y = curveY(x, band, t, baseY, amp)
          if (x === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        for (let x = width; x >= 0; x -= step) {
          const y = curveY(x, band, t, baseY, amp)
          const lower = y + thick * (0.72 + 0.28 * Math.sin(x * 0.004 - drift + band.phase))
          ctx.lineTo(x, lower)
        }
        ctx.closePath()
        const grad = ctx.createLinearGradient(0, baseY - amp - thick, 0, baseY + amp + thick * 2.2)
        grad.addColorStop(0, rgba(color, 0))
        grad.addColorStop(0.34, rgba(color, 0.10 + energy * 0.12))
        grad.addColorStop(0.58, rgba(color, 0.055 + energy * 0.05))
        grad.addColorStop(1, rgba(color, 0))
        ctx.fillStyle = grad
        ctx.globalAlpha = 1
        ctx.fill()

        // 上沿高光：一条更亮的细线，像极光幕的褶皱边缘
        ctx.beginPath()
        for (let x = 0; x <= width + step; x += step) {
          const y = curveY(x, band, t, baseY, amp)
          if (x === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.strokeStyle = rgba(color, 0.16 + energy * 0.22)
        ctx.lineWidth = 1.1 + energy * 1.2
        ctx.stroke()

        // 竖向光帘：少量向上延伸的细光线，增加极光的垂直质感
        if (quality !== 'low') {
          ctx.fillStyle = rgba(color, 0.035 + energy * 0.04)
          const rayCount = quality === 'high' ? 7 : 4
          for (let r = 0; r < rayCount; r++) {
            const nx = (((bi * 0.19 + r * 0.137 + 0.08) % 1) + 1) % 1
            const x = width * nx
            const y = curveY(x, band, t, baseY, amp)
            const h = height * (0.10 + 0.09 * Math.abs(Math.sin(t * 0.22 + r * 1.7 + band.phase)))
            ctx.fillRect(x, y - h, 1.1, h)
          }
        }
      }

      ctx.globalCompositeOperation = 'source-over'
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, dprCap)
      width = canvas.clientWidth
      height = canvas.clientHeight
      canvas.width = Math.max(1, Math.floor(width * dpr))
      canvas.height = Math.max(1, Math.floor(height * dpr))
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      draw(reduce ? 1.7 : performance.now() / 1000)
    }

    const loop = (now: number) => {
      if (!running) return
      sampleAudio()
      draw(now / 1000)
      raf = requestAnimationFrame(loop)
    }
    const start = () => {
      if (running || reduce || !visible) return
      running = true
      raf = requestAnimationFrame(loop)
    }
    const stop = () => {
      running = false
      cancelAnimationFrame(raf)
    }

    const onVis = () => {
      visible = !document.hidden
      if (visible) {
        start()
        if (reduce) draw(1.7)
      } else stop()
    }
    const onReduce = () => {
      reduce = mqReduce.matches
      if (reduce) {
        stop()
        draw(1.7)
      } else start()
    }

    resize()
    start()
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)
    document.addEventListener('visibilitychange', onVis)
    mqReduce.addEventListener('change', onReduce)
    // 减少动效模式下，主题色变化时重绘静态画面
    const mo = new MutationObserver(() => {
      if (reduce) draw(1.7)
    })
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['style', 'class'] })

    return () => {
      stop()
      ro.disconnect()
      mo.disconnect()
      document.removeEventListener('visibilitychange', onVis)
      mqReduce.removeEventListener('change', onReduce)
    }
  }, [density, quality, audioReactive])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className={'pointer-events-none h-full w-full ' + (className ?? '')}
    />
  )
}