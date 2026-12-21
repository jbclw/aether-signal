export type VizMode = 'bars' | 'wave' | 'circular' | 'mirror' | 'rings' | 'aurora' | 'dots'

export const VIZ_MODE_LIST: VizMode[] = [
  'bars',
  'wave',
  'circular',
  'mirror',
  'rings',
  'aurora',
  'dots',
]

export function isVizMode(value: unknown): value is VizMode {
  return typeof value === 'string' && (VIZ_MODE_LIST as string[]).includes(value)
}

export interface VizColors {
  accent: string
  glow: string
  primary: string
}

export interface VizFrame {
  freq: Uint8Array | null
  time: Uint8Array | null
}

function withAlpha(color: string, alpha: number): string {
  const clamped = Math.max(0, Math.min(1, alpha))
  const hex = Math.round(clamped * 255).toString(16).padStart(2, '0')
  if (/^#[0-9a-fA-F]{6}$/.test(color)) return color + hex
  if (/^#[0-9a-fA-F]{3}$/.test(color)) {
    return `#${color[1]}${color[1]}${color[2]}${color[2]}${color[3]}${color[3]}${hex}`
  }
  return color
}

function averageBins(buf: Uint8Array, start: number, end: number): number {
  const from = Math.max(0, Math.min(buf.length - 1, start))
  const to = Math.max(from + 1, Math.min(buf.length, end))
  let sum = 0
  for (let i = from; i < to; i++) sum += buf[i]
  return sum / (to - from) / 255
}

export function drawIdleVisualization(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  colors: VizColors,
) {
  const y = h * 0.5
  const grad = ctx.createLinearGradient(0, 0, w, 0)
  grad.addColorStop(0, 'transparent')
  grad.addColorStop(0.5, colors.accent + '88')
  grad.addColorStop(1, 'transparent')
  ctx.save()
  ctx.strokeStyle = grad
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(0, y)
  ctx.lineTo(w, y)
  ctx.stroke()
  ctx.restore()
}

function drawBars(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  buf: Uint8Array | null,
  colors: VizColors,
) {
  if (!buf) return
  const usable = Math.max(1, Math.floor(buf.length * 0.35))
  const bars = Math.max(24, Math.min(88, Math.round(w / 10)))
  const step = Math.max(1, Math.floor(usable / bars))
  const gap = Math.max(1.5, (w / bars) * 0.18)
  const bw = Math.max(1, (w - gap * (bars - 1)) / bars)
  ctx.save()
  for (let i = 0; i < bars; i++) {
    const v = averageBins(buf, i * step, i * step + step)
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
  ctx.restore()
}

function drawWave(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  buf: Uint8Array | null,
  colors: VizColors,
) {
  if (!buf) return
  ctx.save()
  ctx.lineWidth = Math.max(1.5, w / 900)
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
  ctx.restore()
}

function drawCircular(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  buf: Uint8Array | null,
  colors: VizColors,
) {
  if (!buf) return
  const cx = w / 2
  const cy = h / 2
  const baseR = Math.min(w, h) * 0.22
  const usable = Math.max(1, Math.floor(buf.length * 0.4))
  const bars = 72
  const step = Math.max(1, Math.floor(usable / bars))
  ctx.save()
  const innerGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, baseR)
  innerGrad.addColorStop(0, colors.accent + '22')
  innerGrad.addColorStop(1, 'transparent')
  ctx.fillStyle = innerGrad
  ctx.beginPath()
  ctx.arc(cx, cy, baseR, 0, Math.PI * 2)
  ctx.fill()
  ctx.lineWidth = 2
  ctx.shadowBlur = 6
  ctx.shadowColor = colors.glow
  for (let i = 0; i < bars; i++) {
    const v = averageBins(buf, i * step, i * step + step)
    const len = baseR * 0.18 + v * baseR * 0.85
    const angle = (i / bars) * Math.PI * 2 - Math.PI / 2
    const x1 = cx + Math.cos(angle) * baseR
    const y1 = cy + Math.sin(angle) * baseR
    const x2 = cx + Math.cos(angle) * (baseR + len)
    const y2 = cy + Math.sin(angle) * (baseR + len)
    ctx.strokeStyle = withAlpha(colors.accent, v > 0.5 ? 1 : 0.55)
    ctx.beginPath()
    ctx.moveTo(x1, y1)
    ctx.lineTo(x2, y2)
    ctx.stroke()
  }
  ctx.restore()
}

function drawMirror(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  buf: Uint8Array | null,
  colors: VizColors,
) {
  if (!buf) return
  const usable = Math.max(1, Math.floor(buf.length * 0.4))
  const bars = Math.max(24, Math.min(84, Math.round(w / 11)))
  const step = Math.max(1, Math.floor(usable / bars))
  const gap = Math.max(1.5, (w / bars) * 0.2)
  const bw = Math.max(1, (w - gap * (bars - 1)) / bars)
  const centerY = h / 2
  const maxH = h * 0.42
  ctx.save()
  ctx.shadowBlur = 10
  ctx.shadowColor = colors.glow
  for (let i = 0; i < bars; i++) {
    const v = averageBins(buf, i * step, i * step + step)
    const bh = Math.max(1, v * maxH)
    const x = i * (bw + gap)
    const topGrad = ctx.createLinearGradient(0, centerY - bh, 0, centerY)
    topGrad.addColorStop(0, colors.accent)
    topGrad.addColorStop(1, colors.accent + '22')
    ctx.fillStyle = topGrad
    ctx.fillRect(x, centerY - bh, bw, bh)
    const bottomGrad = ctx.createLinearGradient(0, centerY, 0, centerY + bh)
    bottomGrad.addColorStop(0, colors.accent + '22')
    bottomGrad.addColorStop(1, colors.accent)
    ctx.fillStyle = bottomGrad
    ctx.fillRect(x, centerY, bw, bh)
  }
  ctx.shadowBlur = 0
  ctx.strokeStyle = colors.accent + '44'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(0, centerY)
  ctx.lineTo(w, centerY)
  ctx.stroke()
  ctx.restore()
}

function drawRings(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  buf: Uint8Array | null,
  colors: VizColors,
) {
  if (!buf) return
  const usable = Math.max(1, Math.floor(buf.length * 0.4))
  const cx = w / 2
  const cy = h / 2
  const minDim = Math.min(w, h)
  const baseR = minDim * 0.085
  const ringCount = 6
  const step = Math.max(1, Math.floor(usable / ringCount))
  ctx.save()
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, baseR * 2.2)
  glow.addColorStop(0, colors.accent + '26')
  glow.addColorStop(1, 'transparent')
  ctx.fillStyle = glow
  ctx.beginPath()
  ctx.arc(cx, cy, baseR * 2.2, 0, Math.PI * 2)
  ctx.fill()
  ctx.shadowBlur = 14
  ctx.shadowColor = colors.glow
  for (let r = 0; r < ringCount; r++) {
    const v = averageBins(buf, r * step, r * step + step)
    const radius = baseR + r * minDim * 0.06 + v * minDim * 0.045
    ctx.strokeStyle = withAlpha(colors.accent, 0.22 + v * 0.68)
    ctx.lineWidth = Math.max(1.2, minDim * 0.006 + v * minDim * 0.012)
    ctx.beginPath()
    ctx.arc(cx, cy, radius, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.restore()
}

function drawAurora(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  buf: Uint8Array | null,
  colors: VizColors,
) {
  if (!buf) return
  const usable = Math.max(1, Math.floor(buf.length * 0.5))
  const points = Math.max(32, Math.min(96, Math.round(w / 12)))
  const values: number[] = []
  for (let i = 0; i < points; i++) {
    const start = Math.floor((i * usable) / points)
    const end = Math.max(start + 1, Math.floor(((i + 1) * usable) / points))
    values.push(averageBins(buf, start, end))
  }
  const yAt = (i: number) => h * 0.92 - h * 0.08 - values[i] * h * 0.62
  ctx.save()
  const fill = ctx.createLinearGradient(0, h * 0.18, 0, h)
  fill.addColorStop(0, withAlpha(colors.accent, 0.55))
  fill.addColorStop(0.65, withAlpha(colors.accent, 0.12))
  fill.addColorStop(1, withAlpha(colors.accent, 0))
  ctx.beginPath()
  ctx.moveTo(0, h)
  for (let i = 0; i < points; i++) {
    const x = (i / (points - 1)) * w
    const y = yAt(i)
    if (i === 0) ctx.lineTo(x, y)
    else {
      const px = ((i - 1) / (points - 1)) * w
      const py = yAt(i - 1)
      ctx.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2)
    }
  }
  ctx.lineTo(w, yAt(points - 1))
  ctx.lineTo(w, h)
  ctx.closePath()
  ctx.fillStyle = fill
  ctx.fill()
  ctx.beginPath()
  for (let i = 0; i < points; i++) {
    const x = (i / (points - 1)) * w
    const y = yAt(i)
    if (i === 0) ctx.moveTo(x, y)
    else {
      const px = ((i - 1) / (points - 1)) * w
      const py = yAt(i - 1)
      ctx.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2)
    }
  }
  const lastX = w
  const lastY = yAt(points - 1)
  ctx.lineTo(lastX, lastY)
  ctx.strokeStyle = colors.accent
  ctx.lineWidth = Math.max(1.8, w / 600)
  ctx.shadowBlur = 16
  ctx.shadowColor = colors.glow
  ctx.stroke()
  ctx.restore()
}

function drawDots(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  buf: Uint8Array | null,
  colors: VizColors,
) {
  if (!buf) return
  const usable = Math.max(1, Math.floor(buf.length * 0.45))
  const cols = Math.max(16, Math.min(48, Math.round(w / 18)))
  const rows = 10
  const step = Math.max(1, Math.floor(usable / cols))
  const cellW = w / cols
  const areaH = h * 0.72
  const cellH = areaH / rows
  const baseY = h * 0.92
  const radius = Math.max(1.2, Math.min(cellW, cellH) * 0.26)
  ctx.save()
  for (let c = 0; c < cols; c++) {
    const v = averageBins(buf, c * step, c * step + step)
    const litRows = Math.round(v * rows * 1.15)
    for (let r = 0; r < rows; r++) {
      const lit = r < litRows
      const cx = c * cellW + cellW / 2
      const cy = baseY - r * cellH
      ctx.beginPath()
      ctx.arc(cx, cy, radius, 0, Math.PI * 2)
      ctx.fillStyle = colors.accent
      ctx.globalAlpha = lit ? Math.min(1, 0.35 + (0.65 * r) / rows + v * 0.25) : 0.08
      if (lit) {
        ctx.shadowBlur = 6
        ctx.shadowColor = colors.glow
      } else {
        ctx.shadowBlur = 0
      }
      ctx.fill()
    }
  }
  ctx.restore()
}

export function drawVisualization(
  ctx: CanvasRenderingContext2D,
  mode: VizMode,
  w: number,
  h: number,
  frame: VizFrame,
  colors: VizColors,
) {
  switch (mode) {
    case 'bars':
      drawBars(ctx, w, h, frame.freq, colors)
      break
    case 'wave':
      drawWave(ctx, w, h, frame.time, colors)
      break
    case 'circular':
      drawCircular(ctx, w, h, frame.freq, colors)
      break
    case 'mirror':
      drawMirror(ctx, w, h, frame.freq, colors)
      break
    case 'rings':
      drawRings(ctx, w, h, frame.freq, colors)
      break
    case 'aurora':
      drawAurora(ctx, w, h, frame.freq, colors)
      break
    case 'dots':
      drawDots(ctx, w, h, frame.freq, colors)
      break
  }
}
