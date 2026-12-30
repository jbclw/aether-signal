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
