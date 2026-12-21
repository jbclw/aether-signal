import { useEffect, useRef } from 'react'
import { useMusic, type VizMode } from '../store/music'
import {
  drawIdleVisualization,
  drawVisualization,
  type VizColors,
} from '../lib/visualizers'

/**
 * 音乐可视化器：基于 AnalyserNode 实时频谱数据，使用共享渲染器支持 7 种模式
 * 仅在播放时运行 rAF，暂停时只绘制静态柔光底（页面隐藏时自动暂停）
 */
export default function MusicVisualizer({ mode }: { mode: VizMode }) {
  const { analyser, playing } = useMusic()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const modeRef = useRef<VizMode>(mode)
  modeRef.current = mode

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const readColors = (): VizColors => {
      const cs = getComputedStyle(document.documentElement)
      return {
        accent: cs.getPropertyValue('--accent').trim() || '#7dd3fc',
        glow: cs.getPropertyValue('--accent-glow').trim() || '#7dd3fc66',
        primary: cs.getPropertyValue('--text-primary').trim() || '#ffffff',
      }
    }

    const freqBuf = analyser ? new Uint8Array(analyser.frequencyBinCount) : null
    const timeBuf = analyser ? new Uint8Array(analyser.fftSize) : null
    const active = !!analyser && playing

    let raf = 0
    let running = false

    const renderIdle = () => {
      const rect = canvas.getBoundingClientRect()
      const w = rect.width
      const h = rect.height
      ctx.clearRect(0, 0, w, h)
      drawIdleVisualization(ctx, w, h, readColors())
    }

    const draw = () => {
      const rect = canvas.getBoundingClientRect()
      const w = rect.width
      const h = rect.height
      const colors = readColors()
      ctx.clearRect(0, 0, w, h)
      if (!analyser || !freqBuf || !timeBuf) {
        drawIdleVisualization(ctx, w, h, colors)
        return
      }
      analyser.getByteFrequencyData(freqBuf)
      analyser.getByteTimeDomainData(timeBuf)
      drawVisualization(
        ctx,
        modeRef.current,
        w,
        h,
        { freq: freqBuf, time: timeBuf },
        colors,
      )
    }

    const loop = () => {
      if (!running) return
      draw()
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
      if (!active || !running) renderIdle()
    }
    resize()
    if (active) {
      if (!document.hidden) start()
      else renderIdle()
    } else {
      renderIdle()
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
  }, [analyser, playing])

  return <canvas ref={canvasRef} className="h-full w-full" aria-hidden />
}
