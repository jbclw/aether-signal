import { useEffect, useRef } from 'react'
import { useMusic } from '../store/music'

/**
 * Hero 标题光晕：AETHER 大字背后的柔光团
 * 随音乐低频能量呼吸放大/明暗，仅播放时激活
 * 直接操作 DOM style，避免每帧触发 React 重渲染
 */
export default function HeroTitleGlow() {
  const { analyser, playing, heroGlow } = useMusic()
  const glowRef = useRef<HTMLDivElement>(null)

  const active = heroGlow && playing

  useEffect(() => {
    if (!active || !analyser || !glowRef.current) return
    const el = glowRef.current
    const buf = new Uint8Array(analyser.frequencyBinCount)
    let raf = 0
    let smooth = 0
    let smoothMid = 0

    const tick = () => {
      raf = requestAnimationFrame(tick)
      analyser.getByteFrequencyData(buf)
      // 低频（bass）：前 8 个 bin，对应 ~20-160Hz
      let bassSum = 0
      const bassN = Math.min(buf.length, 8)
      for (let i = 0; i < bassN; i++) bassSum += buf[i]
      const bass = bassSum / bassN / 255
      // 中频：bin 8-48，对应 ~160-1000Hz
      let midSum = 0
      const midN = Math.min(buf.length, 48)
      for (let i = 8; i < midN; i++) midSum += buf[i]
      const mid = midSum / (midN - 8) / 255

      // 平滑跟随，避免抖动
      smooth += (bass - smooth) * 0.18
      smoothMid += (mid - smoothMid) * 0.12

      // 光晕缩放：基础 1.0 + 低频驱动 0.0-0.35
      const scale = 1 + smooth * 0.35
      // 透明度：基础 0.35 + 中频驱动 0-0.4
      const opacity = 0.35 + smoothMid * 0.4
      // 模糊半径：能量越大越聚焦
      const blur = 40 + smooth * 30

      el.style.transform = `translate(-50%, -50%) scale(${scale})`
      el.style.opacity = String(opacity)
      el.style.filter = `blur(${blur}px)`
    }
    tick()

    return () => {
      cancelAnimationFrame(raf)
      // 退出时重置
      el.style.opacity = '0'
    }
  }, [active, analyser])

  if (!heroGlow) return null

  return (
    <div
      ref={glowRef}
      aria-hidden
      className="pointer-events-none absolute left-1/2 top-1/2 h-[60vh] w-[60vw] max-w-[900px] max-h-[700px] rounded-full"
      style={{
        transform: 'translate(-50%, -50%)',
        opacity: active ? 0.35 : 0,
        background:
          'radial-gradient(circle, var(--accent) 0%, var(--accent-glow) 35%, transparent 70%)',
        filter: 'blur(40px)',
        transition: active ? 'none' : 'opacity 0.6s ease-out',
        zIndex: -1,
      }}
    />
  )
}
