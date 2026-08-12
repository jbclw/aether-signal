export type ClassValue = string | number | false | null | undefined

/** 轻量 classNames 合并（无第三方依赖） */
export function cn(...inputs: ClassValue[]): string {
  return inputs.filter(Boolean).join(' ')
}

export function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n)
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

export function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v))
}

export function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${pad2(m)}:${pad2(s)}`
}

/** 读取 CSS 变量（运行时主题色） */
export function getAccentColor(): string {
  if (typeof window === 'undefined') return '#c6ff3d'
  return getComputedStyle(document.documentElement)
    .getPropertyValue('--accent')
    .trim() || '#c6ff3d'
}
