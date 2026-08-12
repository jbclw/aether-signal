import { useEffect, useRef } from 'react'
import { useMusic, type VizMode } from '../store/music'

/**
 * 音乐可视化器：基于 AnalyserNode 实时频谱数据
 * 支持三种模式：bars 频谱柱 / wave 波形 / circular 圆形频谱
 */
export default function MusicVisualizer({ mode }: { mode: VizMode }) {
  const { analyser, playing } = useMusic()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rafRef = useRef<number>(0)
  const modeRef = useRef<VizMode>(mode)
  modeRef.current = mode

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // 取 CSS 变量颜色（运行时读取，主题切换时自动同步）
    const readAccent = () => {
      const cs = getComputedStyle(document.documentElement)
      return {
        accent: cs.getPropertyValue('--accent').trim() || '#7dd3fc',
        glow: cs.getPropertyValue('--accent-glow').trim() || '#7dd3fc66',
        primary: cs.getPropertyValue('--text-primary').trim() || '#ffffff',
      }
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const rect = canvas.getBoundingClientRect()
      canvas.width = Math.max(1, Math.floor(rect.width * dpr))
      canvas.height = Math.max(1, Math.floor(rect.height * dpr))
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)

    const freqBuf = analyser ? new Uint8Array(analyser.frequencyBinCount) : null
    const timeBuf = analyser ? new Uint8Array(analyser.fftSize) : null

    const draw = () => {
      rafRef.current = requestAnimationFrame(draw)
      const rect = canvas.getBoundingClientRect()
      const w = rect.width
      const h = rect.height
      const colors = readAccent()
      ctx.clearRect(0, 0, w, h)

      // 无 analyser 或未播放：绘制静态柔光底
      if (!analyser || !freqBuf || !timeBuf) {
        drawIdle(ctx, w, h, colors)
        return
      }

      analyser.getByteFrequencyData(freqBuf)
      analyser.getByteTimeDomainData(timeBuf)

      const m = modeRef.current
      if (m === 'bars') drawBars(ctx, w, h, freqBuf, colors)
      else if (m === 'wave') drawWave(ctx, w, h, timeBuf, colors)
      else drawCircular(ctx, w, h, freqBuf, colors)
    }
    draw()

    return () => {
      cancelAnimationFrame(rafRef.current)
      ro.disconnect()
    }
  }, [analyser, playing])

  return (
    <canvas
      ref={canvasRef}
      className="h-full w-full"
      aria-hidden
    />
  )
}

function drawIdle(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  colors: { accent: string; glow: string; primary: string },
) {
  // 极简水平线 + 慢呼吸渐变
  const y = h * 0.5
  const grad = ctx.createLinearGradient(0, 0, w, 0)
  grad.addColorStop(0, 'transparent')
  grad.addColorStop(0.5, colors.accent + '88')
  grad.addColorStop(1, 'transparent')
  ctx.strokeStyle = grad
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(0, y)
  ctx.lineTo(w, y)
  ctx.stroke()
}

function drawBars(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  buf: Uint8Array,
  colors: { accent: string; glow: string; primary: string },
) {
  // 取前 1/4 频段（音乐能量集中在低中频，更生动）
  const usable = Math.floor(buf.length * 0.35)
  const bars = 56
  const step = Math.max(1, Math.floor(usable / bars))
  const gap = 2
  const bw = (w - gap * (bars - 1)) / bars
  for (let i = 0; i < bars; i++) {
    let sum = 0
    for (let j = 0; j < step; j++) sum += buf[i * step + j]
    const v = sum / step / 255
    const bh = Math.max(1, v * h * 0.92)
    const x = i * (bw + gap)
    const y = h - bh
    const grad = ctx.createLinearGradient(0, y, 0, h)
    grad.addColorStop(0, colors.accent)
    grad.addColorStop(1, colors.accent + '33')
    ctx.fillStyle = grad
    ctx.shadowBlur = 8
    ctx.shadowColor = colors.glow
    ctx.fillRect(x, y, bw, bh)
  }
  ctx.shadowBlur = 0
}

function drawWave(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  buf: Uint8Array,
  colors: { accent: string; glow: string; primary: string },
) {
  ctx.lineWidth = 1.5
  ctx.strokeStyle = colors.accent
  ctx.shadowBlur = 8
  ctx.shadowColor = colors.glow
  ctx.beginPath()
  const slice = w / buf.length
  for (let i = 0; i < buf.length; i++) {
    const v = (buf[i] - 128) / 128
    const x = i * slice
    const y = h / 2 + v * h * 0.45
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.stroke()
  ctx.shadowBlur = 0
}

function drawCircular(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  buf: Uint8Array,
  colors: { accent: string; glow: string; primary: string },
) {
  const cx = w / 2
  const cy = h / 2
  const baseR = Math.min(w, h) * 0.22
  const usable = Math.floor(buf.length * 0.4)
  const bars = 72
  const step = Math.max(1, Math.floor(usable / bars))

  // 内圈柔光
  const innerGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, baseR)
  innerGrad.addColorStop(0, colors.accent + '22')
  innerGrad.addColorStop(1, 'transparent')
  ctx.fillStyle = innerGrad
  ctx.beginPath()
  ctx.arc(cx, cy, baseR, 0, Math.PI * 2)
  ctx.fill()

  ctx.lineWidth = 2
  for (let i = 0; i < bars; i++) {
    let sum = 0
    for (let j = 0; j < step; j++) sum += buf[i * step + j]
    const v = sum / step / 255
    const len = baseR * 0.18 + v * baseR * 0.85
    const angle = (i / bars) * Math.PI * 2 - Math.PI / 2
    const x1 = cx + Math.cos(angle) * baseR
    const y1 = cy + Math.sin(angle) * baseR
    const x2 = cx + Math.cos(angle) * (baseR + len)
    const y2 = cy + Math.sin(angle) * (baseR + len)
    ctx.strokeStyle = colors.accent + (v > 0.5 ? 'ff' : '88')
    ctx.shadowBlur = 6
    ctx.shadowColor = colors.glow
    ctx.beginPath()
    ctx.moveTo(x1, y1)
    ctx.lineTo(x2, y2)
    ctx.stroke()
  }
  ctx.shadowBlur = 0
}
