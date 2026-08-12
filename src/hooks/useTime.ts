import { useEffect, useState } from 'react'

export interface ClockData {
  date: Date
  hours: number
  minutes: number
  seconds: number
  ms: number
}

/** 高频时钟（每 200ms 更新一次，足以驱动秒级动效与毫秒进度条） */
export function useTime(intervalMs = 200): ClockData {
  const [now, setNow] = useState<Date>(() => new Date())

  useEffect(() => {
    let raf = 0
    let timer = 0
    const tick = () => setNow(new Date())
    timer = window.setInterval(tick, intervalMs)
    // 校准：在下一秒整点立即触发一次，避免视觉跳动
    const align = 1000 - (Date.now() % 1000)
    const to = window.setTimeout(() => {
      tick()
      raf = requestAnimationFrame(tick)
    }, align)
    return () => {
      window.clearInterval(timer)
      window.clearTimeout(to)
      cancelAnimationFrame(raf)
    }
  }, [intervalMs])

  return {
    date: now,
    hours: now.getHours(),
    minutes: now.getMinutes(),
    seconds: now.getSeconds(),
    ms: now.getMilliseconds(),
  }
}
