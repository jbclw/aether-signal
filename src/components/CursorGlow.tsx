import { useEffect, useRef } from 'react'

/**
 * 鼠标跟随光晕 + 自定义环状光标
 * - 桌面端启用；触屏自动隐藏
 * - 位置以 rAF 平滑插值，避免抖动
 * - 悬停在 [data-cursor] 元素时切换状态
 */
export default function CursorGlow() {
  const dotRef = useRef<HTMLDivElement>(null)
  const ringRef = useRef<HTMLDivElement>(null)
  const glowRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (window.matchMedia('(hover: none)').matches) return
    document.documentElement.classList.add('has-custom-cursor')

    const dot = dotRef.current!
    const ring = ringRef.current!
    const glow = glowRef.current!

    let mx = window.innerWidth / 2
    let my = window.innerHeight / 2
    let rx = mx
    let ry = my
    let gx = mx
    let gy = my
    let raf = 0
    let hovering = false

    const onMove = (e: MouseEvent) => {
      mx = e.clientX
      my = e.clientY
      dot.style.transform = `translate(${mx}px, ${my}px)`
      const target = e.target as HTMLElement
      const interactive = target.closest(
        'a, button, input, textarea, [data-cursor="hover"], [role="button"]',
      )
      hovering = !!interactive
    }
    const onDown = () => ring.classList.add('is-down')
    const onUp = () => ring.classList.remove('is-down')

    const loop = () => {
      rx += (mx - rx) * 0.18
      ry += (my - ry) * 0.18
      gx += (mx - gx) * 0.12
      gy += (my - gy) * 0.12
      ring.style.transform = `translate(${rx}px, ${ry}px) scale(${hovering ? 1.7 : 1})`
      glow.style.transform = `translate(${gx}px, ${gy}px)`
      ring.style.borderColor = hovering ? 'var(--accent)' : 'rgba(255,255,255,0.4)'
      raf = requestAnimationFrame(loop)
    }

    window.addEventListener('mousemove', onMove, { passive: true })
    window.addEventListener('mousedown', onDown)
    window.addEventListener('mouseup', onUp)
    raf = requestAnimationFrame(loop)

    return () => {
      document.documentElement.classList.remove('has-custom-cursor')
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mousedown', onDown)
      window.removeEventListener('mouseup', onUp)
      cancelAnimationFrame(raf)
    }
  }, [])

  return (
    <>
      <div
        ref={glowRef}
        aria-hidden
        className="pointer-events-none fixed left-0 top-0 z-[5] hidden md:block"
        style={{
          width: 540,
          height: 540,
          marginLeft: -270,
          marginTop: -270,
          background:
            'radial-gradient(circle, var(--accent-glow) 0%, transparent 60%)',
          opacity: 0.5,
          mixBlendMode: 'screen',
          filter: 'blur(20px)',
        }}
      />
      <div
        ref={ringRef}
        aria-hidden
        className="pointer-events-none fixed left-0 top-0 z-[9999] hidden h-6 w-6 md:block"
        style={{
          marginLeft: -12,
          marginTop: -12,
          border: '1px solid rgba(255,255,255,0.4)',
          borderRadius: 999,
          transition: 'border-color 0.2s, width 0.2s, height 0.2s',
        }}
      />
      <div
        ref={dotRef}
        aria-hidden
        className="pointer-events-none fixed left-0 top-0 z-[9999] hidden h-1.5 w-1.5 md:block"
        style={{
          marginLeft: -3,
          marginTop: -3,
          background: 'var(--accent)',
          borderRadius: 999,
          boxShadow: '0 0 12px var(--accent-glow)',
        }}
      />
    </>
  )
}
