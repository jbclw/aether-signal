import { useEffect, useRef } from 'react'
import type { ThemeQuality } from '../lib/theme'
import { computeParticleLinks } from '../lib/particleGraph'

interface ParticleFieldProps {
  /** 粒子密度系数 0~1.5，受 Ambient 控制 */
  density?: number
  /** 是否启用鼠标互动连线 */
  interactive?: boolean
  quality?: ThemeQuality
  analyser?: AnalyserNode | null
  playing?: boolean
  audioReactive?: boolean
  className?: string
}

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  r: number
}

/**
 * 互动粒子网络背景
 * - 自适应 devicePixelRatio
 * - 粒子数随屏幕面积缩放，移动端自动降级
 * - 鼠标附近粒子产生连线
 * - prefers-reduced-motion 时降级为静态星点，主题色/resize 时重绘
 */
export default function ParticleField({
  density = 1,
  interactive = true,
  quality = 'high',
  analyser = null,
  playing = false,
  audioReactive = true,
  className,
}: ParticleFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  // 音频状态放 ref，播放状态变化时不重建粒子
  const audioRef = useRef({ analyser, active: false })
  audioRef.current = { analyser, active: !!audioReactive && !!playing }

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d', { alpha: true })
    if (!ctx) return

    const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    const mqMobile = window.matchMedia('(max-width: 768px)')
    let reduce = mqReduce.matches
    let isMobile = mqMobile.matches

    let width = 0
    let height = 0
    let dpr = 1
    let particles: Particle[] = []
    let raf = 0
    let running = false
    let freqAnalyser: AnalyserNode | null = null
    let freqBuf: Uint8Array<ArrayBuffer> | null = null
    let energy = 0
    const qualityFactor = quality === 'high' ? 1 : quality === 'balanced' ? 0.8 : 0.55
    const dprCap = quality === 'high' ? 2 : quality === 'balanced' ? 1.5 : 1
    const mouse = { x: -9999, y: -9999, active: false }

    const readAccent = (): string => {
      return (
        getComputedStyle(document.documentElement)
          .getPropertyValue('--accent')
          .trim() || '#c6ff3d'
      )
    }

    const buildParticles = () => {
      const area = width * height
      // 每 14000 像素一个粒子，密度受参数与设备控制
      const base = Math.min(area / 14000, 150)
      let count = Math.floor(base * density * qualityFactor * (isMobile ? 0.5 : 1))
      count = Math.max(18, Math.min(count, 160))
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.18,
        vy: (Math.random() - 0.5) * 0.18,
        r: Math.random() * 1.4 + 0.5,
      }))
    }

    const drawStatic = () => {
      ctx.clearRect(0, 0, width, height)
      const accent = readAccent()
      for (const p of particles) {
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        ctx.fillStyle = accent
        ctx.globalAlpha = 0.5
        ctx.fill()
      }
      ctx.globalAlpha = 1
    }

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, dprCap)
      width = canvas.clientWidth
      height = canvas.clientHeight
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      buildParticles()
      if (reduce) drawStatic()
    }

    const draw = () => {
      ctx.clearRect(0, 0, width, height)
      const accent = readAccent()
      const linkDist = isMobile ? 90 : 130

      // 音频律动：低频能量驱动粒子速度与连线亮度
      let boost = 1
      const a = audioRef.current
      if (a.active && a.analyser) {
        if (freqAnalyser !== a.analyser) {
          freqAnalyser = a.analyser
          freqBuf = new Uint8Array(a.analyser.frequencyBinCount)
        }
        if (freqBuf) {
          a.analyser.getByteFrequencyData(freqBuf)
          const bins = Math.min(16, freqBuf.length)
          let sum = 0
          for (let i = 0; i < bins; i++) sum += freqBuf[i]
          const target = bins > 0 ? sum / bins / 255 : 0
          energy += (target - energy) * 0.18
          boost = 1 + energy * 2.2
        }
      } else {
        energy += (0 - energy) * 0.1
      }

      // 先移动粒子并绘制点 / 鼠标连线；粒子间连线用空间网格计算，避免 O(n²) 距离检查
      const mouseLinks: number[] = []
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i]
        p.x += p.vx * boost
        p.y += p.vy * boost
        if (p.x < 0 || p.x > width) p.vx *= -1
        if (p.y < 0 || p.y > height) p.vy *= -1

        // 粒子点
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        ctx.fillStyle = accent
        ctx.globalAlpha = Math.min(1, 0.55 + energy * 0.3)
        ctx.fill()

        // 鼠标互动
        if (interactive && mouse.active) {
          const dxm = p.x - mouse.x
          const dym = p.y - mouse.y
          const dm = Math.hypot(dxm, dym)
          if (dm < 160) {
            mouseLinks.push(p.x, p.y, mouse.x, mouse.y, 1 - dm / 160)
          }
        }
      }
      if (mouseLinks.length > 0) {
        ctx.strokeStyle = accent
        ctx.lineWidth = 0.7
        for (let k = 0; k < mouseLinks.length; k += 5) {
          ctx.beginPath()
          ctx.moveTo(mouseLinks[k], mouseLinks[k + 1])
          ctx.lineTo(mouseLinks[k + 2], mouseLinks[k + 3])
          ctx.globalAlpha = mouseLinks[k + 4] * 0.5
          ctx.stroke()
        }
      }

      // 粒子间连线：空间网格找出连线后按强度分 4 档批量描边
      const links = computeParticleLinks(particles, linkDist)
      if (links.length > 0) {
        const buckets: number[][] = [[], [], [], []]
        for (const link of links) {
          const level = Math.min(3, Math.floor(link.strength * 4))
          const p = particles[link.i]
          const q = particles[link.j]
          buckets[level].push(p.x, p.y, q.x, q.y)
        }
        ctx.strokeStyle = accent
        ctx.lineWidth = 0.6
        const baseAlpha = 0.16 + energy * 0.25
        for (let level = 0; level < 4; level++) {
          const arr = buckets[level]
          if (arr.length === 0) continue
          ctx.beginPath()
          for (let k = 0; k < arr.length; k += 4) {
            ctx.moveTo(arr[k], arr[k + 1])
            ctx.lineTo(arr[k + 2], arr[k + 3])
          }
          ctx.globalAlpha = ((level + 1) / 4) * baseAlpha
          ctx.stroke()
        }
      }
      ctx.globalAlpha = 1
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

    const onMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect()
      mouse.x = e.clientX - rect.left
      mouse.y = e.clientY - rect.top
      mouse.active = true
    }
    const onLeave = () => {
      mouse.active = false
    }
    const onWindowResize = () => resize()
    const onMqChange = () => {
      reduce = mqReduce.matches
      isMobile = mqMobile.matches
      resize()
      if (reduce) stop()
      else start()
    }

    // 静态模式下主题色变化也要重绘粒子
    const accentObserver = new MutationObserver(() => {
      if (reduce) drawStatic()
    })
    accentObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-accent'],
    })

    resize()
    if (!reduce) start()
    if (interactive) {
      window.addEventListener('mousemove', onMove, { passive: true })
      window.addEventListener('mouseleave', onLeave)
    }
    window.addEventListener('resize', onWindowResize, { passive: true })
    mqReduce.addEventListener('change', onMqChange)
    mqMobile.addEventListener('change', onMqChange)

    return () => {
      stop()
      accentObserver.disconnect()
      if (interactive) {
        window.removeEventListener('mousemove', onMove)
        window.removeEventListener('mouseleave', onLeave)
      }
      window.removeEventListener('resize', onWindowResize)
      mqReduce.removeEventListener('change', onMqChange)
      mqMobile.removeEventListener('change', onMqChange)
    }
  }, [density, interactive, quality])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={className}
      style={{ width: '100%', height: '100%', display: 'block' }}
    />
  )
}
