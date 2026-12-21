import { useEffect, useRef } from 'react'
import { useMusic } from '../store/music'
import { drawVisualization } from '../lib/visualizers'

/**
 * Hero 背景可视化层
 * 与浮层 MusicVisualizer 共享 AnalyserNode，但渲染更克制：
 * - 低饱和度、大模糊、低透明度，作为氛围背景而非主体
 * - 仅在 heroViz && playing 时激活；未激活时不运行 rAF
 */
export default function HeroVisualizer() {
  const { analyser, playing, vizMode, heroViz } = useMusic()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const modeRef = useRef(vizMode)
  modeRef.current = vizMode

  const active = heroViz && playing

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const readAccent = () => {
      const cs = getComputedStyle(document.documentElement)
      return {
        accent: cs.getPropertyValue('--accent').trim() || '#7dd3fc',
        glow: cs.getPropertyValue('--accent-glow').trim() || '#7dd3fc66',
        primary: cs.getPropertyValue('--text-primary').trim() || '#ffffff',
      }
    }

    const freqBuf = analyser ? new Uint8Array(analyser.frequencyBinCount) : null

    // 平滑能量值，避免抖动
    let smoothEnergy = 0
    let raf = 0
    let running = false

    const clearCanvas = () => {
      const rect = canvas.getBoundingClientRect()
      ctx.clearRect(0, 0, rect.width, rect.height)
    }

    const renderFrame = () => {
      const rect = canvas.getBoundingClientRect()
      const w = rect.width
      const h = rect.height
      const colors = readAccent()
      ctx.clearRect(0, 0, w, h)

      if (!analyser || !freqBuf || !active) return

      analyser.getByteFrequencyData(freqBuf)

      // 整体能量（用于全局呼吸）
      let sum = 0
      const sampleN = Math.min(freqBuf.length, 64)
      for (let i = 0; i < sampleN; i++) sum += freqBuf[i]
      const energy = sum / sampleN / 255
      smoothEnergy += (energy - smoothEnergy) * 0.12

      const m = modeRef.current
      if (m === 'bars') drawBarsBg(ctx, w, h, freqBuf, colors, smoothEnergy)
      else if (m === 'wave') drawWaveBg(ctx, w, h, freqBuf, colors, smoothEnergy)
      else if (m === 'circular') drawCircularBg(ctx, w, h, freqBuf, colors, smoothEnergy)
      else drawVisualization(ctx, m, w, h, { freq: freqBuf, time: null }, colors)
    }

    const loop = () => {
      if (!running) return
      renderFrame()
      raf = requestAnimationFrame(loop)
    }
    const start = () => {
      if (running) return
      running = true
      raf = requestAnimationFrame(loop)
    }
    const stop = () => {
      running = false
      cancelAnimationFrame(raf)
      raf = 0
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const rect = canvas.getBoundingClientRect()
      canvas.width = Math.max(1, Math.floor(rect.width * dpr))
      canvas.height = Math.max(1, Math.floor(rect.height * dpr))
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      if (!active || !running) clearCanvas()
    }
    resize()
    if (active) {
      if (!document.hidden) start()
      else clearCanvas()
    } else {
      clearCanvas()
    }

    const ro = new ResizeObserver(resize)
    ro.observe(canvas)
    const onVis = () => {
      if (!active) return
      if (document.hidden) stop()
      else start()
    }
    document.addEventListener('visibilitychange', onVis)

    return () => {
      stop()
      ro.disconnect()
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [analyser, active])

  if (!heroViz) return null

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.22]"
      style={{ filter: 'blur(8px)' }}
    />
  )
}

/** 底部频谱柱：从屏幕底部生长，柔和渐隐到顶部 */
function drawBarsBg(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  buf: Uint8Array,
  colors: { accent: string; glow: string },
  energy: number,
) {
  const usable = Math.floor(buf.length * 0.4)
  const bars = 48
  const step = Math.max(1, Math.floor(usable / bars))
  const gap = 3
  const bw = (w - gap * (bars - 1)) / bars
  for (let i = 0; i < bars; i++) {
    let sum = 0
    for (let j = 0; j < step; j++) sum += buf[i * step + j]
    const v = sum / step / 255
    const bh = Math.max(2, v * h * 0.55)
    const x = i * (bw + gap)
    const y = h - bh
    const grad = ctx.createLinearGradient(0, y, 0, h)
    grad.addColorStop(0, colors.accent + 'cc')
    grad.addColorStop(1, colors.accent + '08')
    ctx.fillStyle = grad
    ctx.fillRect(x, y, bw, bh)
  }
  // 底部柔光带（随能量明暗）
  const baseGrad = ctx.createLinearGradient(0, h * 0.7, 0, h)
  baseGrad.addColorStop(0, 'transparent')
  baseGrad.addColorStop(1, colors.accent + Math.round(40 + energy * 80).toString(16).padStart(2, '0'))
  ctx.fillStyle = baseGrad
  ctx.fillRect(0, h * 0.7, w, h * 0.3)
}

/** 横向波形：屏幕中部流动的波 */
function drawWaveBg(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  buf: Uint8Array,
  colors: { accent: string; glow: string },
  _energy: number,
) {
  const midY = h * 0.55
  ctx.lineWidth = 2
  ctx.strokeStyle = colors.accent + '88'
  ctx.shadowBlur = 16
  ctx.shadowColor = colors.glow
  ctx.beginPath()
  const slice = w / Math.min(buf.length, 128)
  const n = Math.min(buf.length, 128)
  for (let i = 0; i < n; i++) {
    const v = buf[i * Math.floor(buf.length / n)] / 255
    const x = i * slice
    const y = midY + (v - 0.5) * h * 0.35
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.stroke()
  ctx.shadowBlur = 0
}

/** 中心圆形辐射：从屏幕中央向外扩散 */
function drawCircularBg(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  buf: Uint8Array,
  colors: { accent: string; glow: string },
  energy: number,
) {
  const cx = w / 2
  const cy = h * 0.45
  const baseR = Math.min(w, h) * 0.18

  // 中心柔光（随能量呼吸）
  const haloR = baseR * (1 + energy * 0.6)
  const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, haloR)
  halo.addColorStop(0, colors.accent + '44')
  halo.addColorStop(0.6, colors.accent + '14')
  halo.addColorStop(1, 'transparent')
  ctx.fillStyle = halo
  ctx.beginPath()
  ctx.arc(cx, cy, haloR, 0, Math.PI * 2)
  ctx.fill()

  // 辐射线条
  const usable = Math.floor(buf.length * 0.45)
  const bars = 96
  const step = Math.max(1, Math.floor(usable / bars))
  ctx.lineWidth = 1.5
  for (let i = 0; i < bars; i++) {
    let sum = 0
    for (let j = 0; j < step; j++) sum += buf[i * step + j]
    const v = sum / step / 255
    const len = baseR * 0.3 + v * baseR * 1.4
    const angle = (i / bars) * Math.PI * 2 - Math.PI / 2
    const x1 = cx + Math.cos(angle) * baseR
    const y1 = cy + Math.sin(angle) * baseR
    const x2 = cx + Math.cos(angle) * (baseR + len)
    const y2 = cy + Math.sin(angle) * (baseR + len)
    ctx.strokeStyle = colors.accent + (v > 0.4 ? 'aa' : '44')
    ctx.beginPath()
    ctx.moveTo(x1, y1)
    ctx.lineTo(x2, y2)
    ctx.stroke()
  }
}
