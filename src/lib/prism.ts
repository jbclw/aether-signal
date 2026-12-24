export type PrismMode = 'particles' | 'fluid'

export interface PrismParams {
  mode: PrismMode
  count: number
  speed: number
  size: number
  hue: number
  glow: number
  trails: number
}

export const DEFAULT_PRISM_PARAMS: PrismParams = {
  mode: 'particles',
  count: 110,
  speed: 1,
  size: 1.2,
  hue: 82,
  glow: 0.6,
  trails: 0.55,
}

export interface PrismPreset {
  id: string
  nameKey: string
  params: PrismParams
}

/** 内置光场预设：给不想逐项调参时的一键起点 */
export const PRISM_PRESETS: PrismPreset[] = [
  {
    id: 'nebula',
    nameKey: 'prism.presetNebula',
    params: { mode: 'fluid', count: 110, speed: 0.7, size: 1.5, hue: 270, glow: 0.85, trails: 0.8 },
  },
  {
    id: 'aurora',
    nameKey: 'prism.presetAurora',
    params: { mode: 'fluid', count: 130, speed: 0.8, size: 1.2, hue: 160, glow: 0.72, trails: 0.65 },
  },
  {
    id: 'stardust',
    nameKey: 'prism.presetStardust',
    params: { mode: 'particles', count: 150, speed: 0.7, size: 0.8, hue: 205, glow: 0.55, trails: 0.35 },
  },
  {
    id: 'ember',
    nameKey: 'prism.presetEmber',
    params: { mode: 'particles', count: 95, speed: 1.5, size: 1.4, hue: 24, glow: 0.82, trails: 0.7 },
  },
]

function clamp(value: unknown, min: number, max: number, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.min(max, Math.max(min, value))
    : fallback
}

export function sanitizePrismParams(input: unknown): PrismParams {
  if (!input || typeof input !== 'object') return { ...DEFAULT_PRISM_PARAMS }
  const o = input as Record<string, unknown>
  return {
    mode: o.mode === 'fluid' || o.mode === 'particles' ? o.mode : DEFAULT_PRISM_PARAMS.mode,
    count: Math.round(clamp(o.count, 24, 220, DEFAULT_PRISM_PARAMS.count)),
    speed: clamp(o.speed, 0.1, 4, DEFAULT_PRISM_PARAMS.speed),
    size: clamp(o.size, 0.4, 3, DEFAULT_PRISM_PARAMS.size),
    hue: Math.round(clamp(o.hue, 0, 360, DEFAULT_PRISM_PARAMS.hue)),
    glow: clamp(o.glow, 0, 1, DEFAULT_PRISM_PARAMS.glow),
    trails: clamp(o.trails, 0, 1, DEFAULT_PRISM_PARAMS.trails),
  }
}

export function hslColor(hue: number, saturation: number, lightness: number, alpha = 1): string {
  const h = ((Math.round(hue) % 360) + 360) % 360
  const s = Math.min(100, Math.max(0, saturation))
  const l = Math.min(100, Math.max(0, lightness))
  const a = Math.min(1, Math.max(0, alpha))
  return `hsla(${h}, ${s}%, ${l}%, ${a})`
}

export function randomizePrismParams(): PrismParams {
  const rand = (min: number, max: number) => min + Math.random() * (max - min)
  return sanitizePrismParams({
    mode: Math.random() < 0.5 ? 'particles' : 'fluid',
    count: Math.round(rand(50, 190)),
    speed: rand(0.5, 2.2),
    size: rand(0.7, 2),
    hue: Math.round(rand(0, 360)),
    glow: rand(0.2, 1),
    trails: rand(0.25, 0.9),
  })
}
