import { validateTheme, type ThemePayload } from './theme'

export interface BuiltinScene {
  id: string
  nameKey: string
  descKey: string
  theme: ThemePayload
}

const BASE: ThemePayload = {
  accent: 'lime',
  density: 1,
  showGrid: true,
  scanline: true,
  backgroundMode: 'particles',
  quality: 'balanced',
  audioReactive: false,
  useCoverColor: false,
  coverAccent: null,
  useCustomAccent: false,
  customAccent: null,
}

export const BUILTIN_SCENES: BuiltinScene[] = [
  {
    id: 'minimal',
    nameKey: 'ambient.sceneMinimal',
    descKey: 'ambient.sceneMinimalDesc',
    theme: { ...BASE, accent: 'lime', density: 0.5, showGrid: false, scanline: false },
  },
  {
    id: 'neon',
    nameKey: 'ambient.sceneNeon',
    descKey: 'ambient.sceneNeonDesc',
    theme: {
      ...BASE,
      accent: 'magenta',
      density: 1.2,
      showGrid: true,
      scanline: true,
      backgroundMode: 'fluid',
      quality: 'high',
      audioReactive: true,
    },
  },
  {
    id: 'aurora',
    nameKey: 'ambient.sceneAurora',
    descKey: 'ambient.sceneAuroraDesc',
    theme: {
      ...BASE,
      accent: 'cyan',
      density: 1.1,
      showGrid: false,
      scanline: false,
      backgroundMode: 'aurora',
      quality: 'high',
      audioReactive: true,
    },
  },
  {
    id: 'quiet',
    nameKey: 'ambient.sceneQuiet',
    descKey: 'ambient.sceneQuietDesc',
    theme: { ...BASE, accent: 'cyan', density: 0.8, showGrid: true, scanline: false },
  },
  {
    id: 'power',
    nameKey: 'ambient.scenePower',
    descKey: 'ambient.scenePowerDesc',
    theme: { ...BASE, accent: 'lime', density: 0.35, showGrid: false, scanline: false, quality: 'low' },
  },
]

export interface SavedScene {
  id: string
  name: string
  theme: Partial<ThemePayload>
}

const SCENE_KEYS: (keyof ThemePayload)[] = [
  'accent',
  'density',
  'showGrid',
  'scanline',
  'backgroundMode',
  'quality',
  'audioReactive',
  'useCoverColor',
  'coverAccent',
  'useCustomAccent',
  'customAccent',
]

export function sanitizeSavedScenes(input: unknown): SavedScene[] {
  if (!Array.isArray(input)) return []
  const out: SavedScene[] = []
  const seen = new Set<string>()
  for (const item of input) {
    if (!item || typeof item !== 'object') continue
    const o = item as Record<string, unknown>
    if (typeof o.id !== 'string' || !o.id || typeof o.name !== 'string' || !o.name.trim()) continue
    if (seen.has(o.id)) continue
    const theme = validateTheme(o.theme)
    if (!theme) continue
    seen.add(o.id)
    out.push({ id: o.id, name: o.name.trim(), theme })
    if (out.length >= 20) break
  }
  return out
}

export function sceneMatches(theme: Partial<ThemePayload>, current: ThemePayload): boolean {
  for (const key of SCENE_KEYS) {
    if (!(key in theme)) continue
    const a = (theme as Record<string, unknown>)[key]
    const b = (current as unknown as Record<string, unknown>)[key]
    if (a !== b) {
      // null 与 undefined 在主题快照里都表示未设置
      if ((a ?? null) !== (b ?? null)) return false
    }
  }
  return true
}
