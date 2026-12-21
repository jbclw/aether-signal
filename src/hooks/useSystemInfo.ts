import { useEffect, useState } from 'react'

export interface SystemInfo {
  platform: string
  browser: string
  cores: number
  memory: string
  /** 物理分辨率估算（CSS 屏幕尺寸 × DPR） */
  screen: string
  /** CSS 屏幕尺寸（window.screen 的逻辑像素） */
  screenCss: string
  /** 当前视口 CSS 像素 */
  viewport: string
  pixelRatio: number
  language: string
  timezone: string
  online: boolean
  /** 展示用网络值：真实 connection.type（若浏览器提供）或估算的 effectiveType */
  connection: string
  connectionType: string
  effectiveType: string
  downlink: number | null
  rtt: number | null
  saveData: boolean | null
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
  // 先判断移动/苹果设备：iPadOS 桌面模式 UA 呈 MacIntel，Android 的 platform 常为 Linux armv8l
  if (/iPhone|iPad|iPod/.test(ua)) return 'iOS'
  if (p === 'MacIntel' && navigator.maxTouchPoints > 1) return 'iOS'
  if (/Android/.test(ua)) return 'Android'
  if (/Mac/i.test(p) || /Macintosh/.test(ua)) return 'macOS'
  if (/Win/i.test(p)) return 'Windows'
  if (/Linux/i.test(p)) return 'Linux'
  return 'Unknown'
}

type ConnectionLike = {
  effectiveType?: string
  type?: string
  downlink?: number
  rtt?: number
  saveData?: boolean
  addEventListener?: (type: string, listener: () => void) => void
  removeEventListener?: (type: string, listener: () => void) => void
}

function getConnection(): ConnectionLike | undefined {
  return (navigator as Navigator & { connection?: ConnectionLike }).connection
}

function readConnection(): Pick<
  SystemInfo,
  'connection' | 'connectionType' | 'effectiveType' | 'downlink' | 'rtt' | 'saveData'
> {
  const c = getConnection()
  const connectionType = typeof c?.type === 'string' && c.type ? c.type : '—'
  const effectiveType = c?.effectiveType ? c.effectiveType.toUpperCase() : '—'
  const downlink =
    typeof c?.downlink === 'number' && Number.isFinite(c.downlink)
      ? Math.round(c.downlink * 10) / 10
      : null
  const rtt = typeof c?.rtt === 'number' && Number.isFinite(c.rtt) ? Math.round(c.rtt) : null
  const saveData = typeof c?.saveData === 'boolean' ? c.saveData : null
  const connection =
    connectionType !== '—'
      ? `${connectionType.toUpperCase()}${effectiveType !== '—' ? ` · ${effectiveType}` : ''}`
      : effectiveType
  return { connection, connectionType, effectiveType, downlink, rtt, saveData }
}

function readScreen(): Pick<SystemInfo, 'screen' | 'screenCss' | 'viewport' | 'pixelRatio'> {
  const dpr = Math.round((window.devicePixelRatio || 1) * 100) / 100
  const sw = Math.round(window.screen.width)
  const sh = Math.round(window.screen.height)
  return {
    // Web API 只能拿到 CSS 屏幕尺寸；乘以 DPR 估算物理像素（安卓浏览器标准行为）
    screen: `${Math.round(sw * dpr)}×${Math.round(sh * dpr)}`,
    screenCss: `${sw}×${sh}`,
    viewport: `${window.innerWidth}×${window.innerHeight}`,
    pixelRatio: dpr,
  }
}

function readInfo(): SystemInfo {
  const nav = navigator as Navigator & { deviceMemory?: number }
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  return {
    platform: detectPlatform(),
    browser: detectBrowser(),
    cores: navigator.hardwareConcurrency || 0,
    memory: nav.deviceMemory ? `${nav.deviceMemory} GB` : '—',
    ...readScreen(),
    language: navigator.language,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    online: navigator.onLine,
    ...readConnection(),
    touch: 'ontouchstart' in window || navigator.maxTouchPoints > 0,
    reducedMotion: mq.matches,
  }
}

export function useSystemInfo(): SystemInfo {
  const [info, setInfo] = useState<SystemInfo>(() => readInfo())

  useEffect(() => {
    const onNetwork = () => {
      setInfo((s) => ({
        ...s,
        online: navigator.onLine,
        ...readConnection(),
      }))
    }
    const onResize = () => {
      setInfo((s) => ({ ...s, ...readScreen() }))
    }
    const conn = getConnection()
    const visualViewport = window.visualViewport
    window.addEventListener('online', onNetwork)
    window.addEventListener('offline', onNetwork)
    window.addEventListener('resize', onResize, { passive: true })
    window.addEventListener('orientationchange', onResize)
    visualViewport?.addEventListener('resize', onResize)
    conn?.addEventListener?.('change', onNetwork)
    return () => {
      window.removeEventListener('online', onNetwork)
      window.removeEventListener('offline', onNetwork)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('orientationchange', onResize)
      visualViewport?.removeEventListener('resize', onResize)
      conn?.removeEventListener?.('change', onNetwork)
    }
  }, [])

  return info
}
