import { useEffect, useState } from 'react'

export interface SystemInfo {
  platform: string
  browser: string
  cores: number
  memory: string
  screen: string
  pixelRatio: number
  language: string
  timezone: string
  online: boolean
  connection: string
  touch: boolean
  reducedMotion: boolean
}

function detectBrowser(): string {
  const ua = navigator.userAgent
  if (/Edg\//.test(ua)) return 'Edge'
  if (/OPR\//.test(ua)) return 'Opera'
  if (/Chrome\//.test(ua)) return 'Chrome'
  if (/Firefox\//.test(ua)) return 'Firefox'
  if (/Safari\//.test(ua)) return 'Safari'
  return 'Unknown'
}

function detectPlatform(): string {
  const p = navigator.platform || ''
  const ua = navigator.userAgent
  if (/Mac/i.test(p) || /Macintosh/.test(ua)) return 'macOS'
  if (/Win/i.test(p)) return 'Windows'
  if (/Linux/i.test(p)) return 'Linux'
  if (/iPhone|iPad|iPod/.test(ua)) return 'iOS'
  if (/Android/.test(ua)) return 'Android'
  return 'Unknown'
}

export function useSystemInfo(): SystemInfo {
  const [info, setInfo] = useState<SystemInfo>(() => readInfo())

  useEffect(() => {
    const onOnline = () => setInfo((s) => ({ ...s, online: navigator.onLine }))
    const onConn = () => setInfo((s) => ({ ...s, connection: readConnection() }))
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOnline)
    window.addEventListener('resize', onConn, { passive: true })
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOnline)
      window.removeEventListener('resize', onConn)
    }
  }, [])

  return info
}

function readConnection(): string {
  const nav = navigator as Navigator & { connection?: { effectiveType?: string } }
  const c = nav.connection
  return c?.effectiveType ? c.effectiveType.toUpperCase() : '—'
}

function readInfo(): SystemInfo {
  const nav = navigator as Navigator & {
    deviceMemory?: number
    connection?: { effectiveType?: string }
  }
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  return {
    platform: detectPlatform(),
    browser: detectBrowser(),
    cores: navigator.hardwareConcurrency || 0,
    memory: nav.deviceMemory ? `${nav.deviceMemory} GB` : '—',
    screen: `${window.screen.width}×${window.screen.height}`,
    pixelRatio: Math.round((window.devicePixelRatio || 1) * 10) / 10,
    language: navigator.language,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    online: navigator.onLine,
    connection: readConnection(),
    touch: 'ontouchstart' in window || navigator.maxTouchPoints > 0,
    reducedMotion: mq.matches,
  }
}
