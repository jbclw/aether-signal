import { useEffect, useState } from 'react'
import { dateKey } from '../lib/focus'

/**
 * 本地日期 key（YYYY-MM-DD）。跨过午夜、页面重新可见或窗口获得焦点时自动刷新，
 * 供热力图 / 周视图 / 今日统计共用，避免页面开着一整天仍停留在前一天。
 */
export function useTodayKey(): string {
  const [today, setToday] = useState(() => dateKey(new Date()))
  useEffect(() => {
    const check = () => {
      const next = dateKey(new Date())
      setToday((prev) => (prev === next ? prev : next))
    }
    const timer = window.setInterval(check, 60_000)
    document.addEventListener('visibilitychange', check)
    window.addEventListener('focus', check)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('focus', check)
    }
  }, [])
  return today
}
