import { useEffect, useState } from 'react'
import { useAmbient } from '../store/ambient'
import { useMusic } from '../store/music'

/** 可选性能 HUD：FPS、画质、背景模式、音乐状态 */
export default function PerformanceHud() {
  const { hud, quality, backgroundMode, audioReactive } = useAmbient()
  const { playing } = useMusic()
  const [fps, setFps] = useState(0)

  useEffect(() => {
    if (!hud) return
    let raf = 0
    let frames = 0
    let last = performance.now()
    let visible = !document.hidden
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      if (!visible) return
      frames++
      if (now - last >= 500) {
        setFps(Math.round((frames * 1000) / (now - last)))
        frames = 0
        last = now
      }
    }
    const onVis = () => {
      visible = !document.hidden
      frames = 0
      last = performance.now()
    }
    document.addEventListener('visibilitychange', onVis)
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [hud])

  if (!hud) return null
  return (
    <div
      className="glass pointer-events-none fixed left-3 z-[130] rounded-lg px-3 py-2 font-mono text-[10px] tracking-wide text-[var(--text-secondary)] md:bottom-4"
      style={{ bottom: 'calc(4.5rem + env(safe-area-inset-bottom))' }}
      aria-hidden
    >
      <div className="flex items-center gap-3">
        <span className="accent-text">{fps} FPS</span>
        <span>Q:{quality.toUpperCase()}</span>
        <span>
          BG:
          {backgroundMode === 'fluid'
            ? 'FLUID'
            : backgroundMode === 'aurora'
              ? 'AURORA'
              : 'PARTICLES'}
        </span>
        <span>{playing && audioReactive ? 'AUDIO●' : playing ? 'AUDIO○' : 'IDLE'}</span>
      </div>
    </div>
  )
}
