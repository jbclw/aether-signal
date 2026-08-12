import { useEffect, useRef } from 'react'

interface ParticleFieldProps {
  /** 粒子密度系数 0~1.5，受 Ambient 控制 */
  density?: number
  /** 是否启用鼠标互动连线 */
  interactive?: boolean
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
 * - prefers-reduced-motion 时降级为静态星点
 */
export default function ParticleField({
  density = 1,
  interactive = true,
  className,
}: ParticleFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d', { alpha: true })
    if (!ctx) return

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const isMobile = window.matchMedia('(max-width: 768px)').matches

    let width = 0
    let height = 0
    let dpr = 1
    let particles: Particle[] = []
    let raf = 0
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
      let count = Math.floor(base * density * (isMobile ? 0.5 : 1))
      count = Math.max(18, Math.min(count, 160))
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.18,
        vy: (Math.random() - 0.5) * 0.18,
        r: Math.random() * 1.4 + 0.5,
      }))
    }

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = canvas.clientWidth
      height = canvas.clientHeight
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      buildParticles()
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

    const draw = () => {
      ctx.clearRect(0, 0, width, height)
      const accent = readAccent()
      const linkDist = isMobile ? 90 : 130

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i]
        p.x += p.vx
        p.y += p.vy
        if (p.x < 0 || p.x > width) p.vx *= -1
        if (p.y < 0 || p.y > height) p.vy *= -1

        // 粒子点
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        ctx.fillStyle = accent
        ctx.globalAlpha = 0.55
        ctx.fill()

        // 鼠标互动
        if (interactive && mouse.active) {
          const dxm = p.x - mouse.x
          const dym = p.y - mouse.y
          const dm = Math.hypot(dxm, dym)
          if (dm < 160) {
            ctx.beginPath()
            ctx.moveTo(p.x, p.y)
            ctx.lineTo(mouse.x, mouse.y)
            ctx.strokeStyle = accent
            ctx.globalAlpha = (1 - dm / 160) * 0.5
            ctx.lineWidth = 0.7
            ctx.stroke()
          }
        }

        // 粒子间连线
        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j]
          const dx = p.x - q.x
          const dy = p.y - q.y
          const d = Math.hypot(dx, dy)
          if (d < linkDist) {
            ctx.beginPath()
            ctx.moveTo(p.x, p.y)
            ctx.lineTo(q.x, q.y)
            ctx.strokeStyle = accent
            ctx.globalAlpha = (1 - d / linkDist) * 0.16
            ctx.lineWidth = 0.6
            ctx.stroke()
          }
        }
      }
      ctx.globalAlpha = 1
      raf = requestAnimationFrame(draw)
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

    resize()
    if (reduce) {
      drawStatic()
    } else {
      raf = requestAnimationFrame(draw)
    }
    if (interactive) {
      window.addEventListener('mousemove', onMove, { passive: true })
      window.addEventListener('mouseleave', onLeave)
    }
    window.addEventListener('resize', resize, { passive: true })

    return () => {
      cancelAnimationFrame(raf)
      if (interactive) {
        window.removeEventListener('mousemove', onMove)
        window.removeEventListener('mouseleave', onLeave)
      }
      window.removeEventListener('resize', resize)
    }
  }, [density, interactive])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={className}
      style={{ width: '100%', height: '100%', display: 'block' }}
    />
  )
}
