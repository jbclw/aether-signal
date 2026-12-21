export type ThemeAccent = 'lime' | 'cyan' | 'magenta' | 'amber'
export type ThemeQuality = 'high' | 'balanced' | 'low'

export interface ThemePayload {
  accent: ThemeAccent
  density: number
  showGrid: boolean
  scanline: boolean
  backgroundMode: 'particles' | 'fluid' | 'aurora'
  quality: ThemeQuality
  audioReactive: boolean
  useCoverColor?: boolean
  coverAccent?: string | null
  useCustomAccent?: boolean
  customAccent?: string | null
}

const ACCENTS: ThemeAccent[] = ['lime', 'cyan', 'magenta', 'amber']
const QUALITIES: ThemeQuality[] = ['high', 'balanced', 'low']
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/

/** 规范化 #RRGGBB 颜色；非法时返回 null */
export function normalizeHexColor(input: unknown): string | null {
  if (typeof input !== 'string') return null
  const value = input.trim()
  if (!HEX_COLOR.test(value)) return null
  return value.toUpperCase()
}

/** 由强调色生成整套 CSS 变量（供封面取色与自定义强调色共用） */
export function accentCssVars(hex: string): Record<string, string> | null {
  const color = normalizeHexColor(hex)
  if (!color) return null
  const r = parseInt(color.slice(1, 3), 16)
  const g = parseInt(color.slice(3, 5), 16)
  const b = parseInt(color.slice(5, 7), 16)
  return {
    '--accent': color,
    '--accent-soft': `rgba(${r}, ${g}, ${b}, 0.16)`,
    '--accent-line': `rgba(${r}, ${g}, ${b}, 0.42)`,
    '--accent-glow': `rgba(${r}, ${g}, ${b}, 0.35)`,
    '--accent-dim': `rgba(${r}, ${g}, ${b}, 0.22)`,
  }
}

export const ACCENT_CSS_VAR_NAMES = [
  '--accent',
  '--accent-soft',
  '--accent-line',
  '--accent-glow',
  '--accent-dim',
] as const

/** 校验主题对象，只保留合法字段；没有任何合法字段时返回 null */
export function validateTheme(input: unknown): Partial<ThemePayload> | null {
  if (!input || typeof input !== 'object') return null
  const obj = input as Record<string, unknown>
  const out: Partial<ThemePayload> = {}
  if (typeof obj.accent === 'string' && ACCENTS.includes(obj.accent as ThemeAccent)) {
    out.accent = obj.accent as ThemeAccent
  }
  if (typeof obj.density === 'number' && Number.isFinite(obj.density)) {
    out.density = Math.min(1.5, Math.max(0.2, obj.density))
  }
  if (typeof obj.showGrid === 'boolean') out.showGrid = obj.showGrid
  if (typeof obj.scanline === 'boolean') out.scanline = obj.scanline
  if (
    obj.backgroundMode === 'particles' ||
    obj.backgroundMode === 'fluid' ||
    obj.backgroundMode === 'aurora'
  ) {
    out.backgroundMode = obj.backgroundMode
  }
  if (typeof obj.quality === 'string' && QUALITIES.includes(obj.quality as ThemeQuality)) {
    out.quality = obj.quality as ThemeQuality
  }
  if (typeof obj.audioReactive === 'boolean') out.audioReactive = obj.audioReactive
  if (typeof obj.useCoverColor === 'boolean') out.useCoverColor = obj.useCoverColor
  if (obj.coverAccent === null) out.coverAccent = null
  else {
    const color = normalizeHexColor(obj.coverAccent)
    if (color) out.coverAccent = color
  }
  if (typeof obj.useCustomAccent === 'boolean') out.useCustomAccent = obj.useCustomAccent
  if (obj.customAccent === null) out.customAccent = null
  else {
    const color = normalizeHexColor(obj.customAccent)
    if (color) out.customAccent = color
  }
  return Object.keys(out).length > 0 ? out : null
}

export function encodeTheme(theme: ThemePayload): string {
  return btoa(JSON.stringify(theme)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function decodeTheme(encoded: string): Partial<ThemePayload> | null {
  try {
    const b64 = encoded.replace(/-/g, '+').replace(/_/g, '/')
    const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4)
    const json = atob(padded)
    return validateTheme(JSON.parse(json))
  } catch {
    return null
  }
}

/** 从 location.hash（#theme=...）读取主题，非主题 hash 返回 null */
export function readThemeHash(hash: string): Partial<ThemePayload> | null {
  const prefix = '#theme='
  if (!hash.startsWith(prefix)) return null
  return decodeTheme(hash.slice(prefix.length))
}

export function buildThemeUrl(theme: ThemePayload): string {
  const base = `${window.location.origin}${window.location.pathname}${window.location.search}`
  return `${base}#theme=${encodeTheme(theme)}`
}
