/** 把毫秒格式化为秒表读数：MM:SS.cc（超过 1 小时为 HH:MM:SS.cc） */
export function formatStopwatch(ms: number): string {
  const total = Math.max(0, Math.floor(ms))
  const centis = Math.floor((total % 1000) / 10)
  const totalSec = Math.floor(total / 1000)
  const sec = totalSec % 60
  const min = Math.floor(totalSec / 60) % 60
  const hour = Math.floor(totalSec / 3600)
  const cs = String(centis).padStart(2, '0')
  if (hour > 0) {
    return `${hour}:${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}.${cs}`
  }
  return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}.${cs}`
}

export const FALLBACK_TIME_ZONES = [
  'UTC',
  'Asia/Shanghai',
  'Asia/Tokyo',
  'Asia/Singapore',
  'Europe/London',
  'Europe/Paris',
  'America/New_York',
  'America/Los_Angeles',
  'Australia/Sydney',
]

export function getTimeZones(): string[] {
  try {
    const intl = Intl as typeof Intl & { supportedValuesOf?: (key: string) => string[] }
    const list = intl.supportedValuesOf?.('timeZone')
    if (Array.isArray(list) && list.length > 0) {
      // 部分运行环境的时区列表不含 UTC（例如 Node 24 的 Intl），合并默认时区保证可重新添加
      const merged = Array.from(new Set([...FALLBACK_TIME_ZONES, ...list]))
      return merged.sort((a, b) => (a === 'UTC' ? -1 : b === 'UTC' ? 1 : a.localeCompare(b)))
    }
  } catch {
    /* fallback */
  }
  return FALLBACK_TIME_ZONES
}

export interface ZoneTimeParts {
  time: string
  date: string
  offset: string
}

export function formatZoneTime(
  date: Date,
  timeZone: string,
  options: { lang: string; hour24: boolean },
): ZoneTimeParts {
  const locale = options.lang === 'zh' ? 'zh-CN' : 'en-US'
  try {
    const time = new Intl.DateTimeFormat(locale, {
      timeZone,
      hour12: !options.hour24,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(date)
    const dateStr = new Intl.DateTimeFormat(locale, {
      timeZone,
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    }).format(date)
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      timeZoneName: 'shortOffset',
    }).formatToParts(date)
    const offset = parts.find((p) => p.type === 'timeZoneName')?.value ?? timeZone
    return { time, date: dateStr, offset }
  } catch {
    return { time: '--:--:--', date: '—', offset: timeZone }
  }
}
export const COUNTDOWN_MIN_MINUTES = 1
export const COUNTDOWN_MAX_MINUTES = 180
export const COUNTDOWN_DEFAULT_MINUTES = 5

export interface StoredCountdown {
  minutes: number
  endAt: number | null
  remaining: number
}

export interface RestoredCountdown {
  minutes: number
  endAt: number | null
  remaining: number
  /** 倒计时在页面关闭 / 刷新期间已经结束 */
  finished: boolean
}

/**
 * 从本地设置恢复倒计时状态（刷新 / 重新打开 PWA 后接着走）：
 * - 运行中（endAt 在未来）：按当前时间重新计算剩余时间，并防止系统时钟回拨导致超时
 * - 已到点：剩余归零并标记 finished，界面显示「已结束」
 * - 暂停中：恢复剩余时间（不超过总时长）
 * - 字段缺失或非法：回退到默认 5 分钟
 */
export function restoreCountdown(raw: unknown, now: number = Date.now()): RestoredCountdown {
  const clampMinutes = (value: unknown, fallback: number): number =>
    typeof value === 'number' && Number.isFinite(value)
      ? Math.max(COUNTDOWN_MIN_MINUTES, Math.min(COUNTDOWN_MAX_MINUTES, Math.round(value)))
      : fallback
  if (!raw || typeof raw !== 'object') {
    const minutes = COUNTDOWN_DEFAULT_MINUTES
    return { minutes, endAt: null, remaining: minutes * 60_000, finished: false }
  }
  const data = raw as Record<string, unknown>
  const minutes = clampMinutes(data.minutes, COUNTDOWN_DEFAULT_MINUTES)
  const total = minutes * 60_000
  const rawEnd = data.endAt
  if (typeof rawEnd === 'number' && Number.isFinite(rawEnd) && rawEnd > 0) {
    if (rawEnd > now) {
      // 剩余时间不超过设定总时长，避免系统时钟被回拨后出现超长倒计时
      const left = Math.min(total, rawEnd - now)
      return { minutes, endAt: now + left, remaining: left, finished: false }
    }
    return { minutes, endAt: null, remaining: 0, finished: true }
  }
  const rawRemaining = data.remaining
  const remaining =
    typeof rawRemaining === 'number' && Number.isFinite(rawRemaining)
      ? Math.max(0, Math.min(total, Math.round(rawRemaining)))
      : total
  return { minutes, endAt: null, remaining, finished: remaining <= 0 }
}
