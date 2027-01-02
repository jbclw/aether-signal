import { clearLocalTracks } from './localLibrary'

export type MobileBarItemId =
  | 'cmd'
  | 'music'
  | 'notes'
  | 'focus'
  | 'tasks'
  | 'synth'
  | 'orbit'
  | 'prism'
  | 'ambient'
  | 'chronos'
  | 'pulse'

export interface MobileBarItemDef {
  id: MobileBarItemId
  labelKey: string
}

export const MOBILE_BAR_ITEM_DEFS: MobileBarItemDef[] = [
  { id: 'cmd', labelKey: 'nav.cmd' },
  { id: 'music', labelKey: 'mobile.music' },
  { id: 'notes', labelKey: 'nav.notes' },
  { id: 'focus', labelKey: 'nav.focus' },
  { id: 'tasks', labelKey: 'nav.tasks' },
  { id: 'synth', labelKey: 'nav.synth' },
  { id: 'orbit', labelKey: 'nav.orbit' },
  { id: 'prism', labelKey: 'nav.prism' },
  { id: 'ambient', labelKey: 'nav.ambient' },
  { id: 'chronos', labelKey: 'nav.chronos' },
  { id: 'pulse', labelKey: 'nav.pulse' },
]

export const DEFAULT_MOBILE_BAR: MobileBarItemId[] = ['cmd', 'music', 'notes', 'focus']
const VALID_MOBILE_ITEMS = new Set<string>(MOBILE_BAR_ITEM_DEFS.map((i) => i.id))

/** 规范化手机底部栏配置：去重、过滤非法项，并补足到 4 个位置 */
export function sanitizeMobileBar(input: unknown): MobileBarItemId[] {
  const out: MobileBarItemId[] = []
  if (Array.isArray(input)) {
    for (const item of input) {
      if (typeof item === 'string' && VALID_MOBILE_ITEMS.has(item) && !out.includes(item as MobileBarItemId)) {
        out.push(item as MobileBarItemId)
      }
      if (out.length >= 4) break
    }
  }
  for (const def of DEFAULT_MOBILE_BAR) {
    if (out.length >= 4) break
    if (!out.includes(def)) out.push(def)
  }
  return out
}

/** 设置某个槽位：若该图标已在其他槽位，则两槽互换 */
export function setMobileBarSlot(
  items: MobileBarItemId[],
  slot: number,
  id: MobileBarItemId,
): MobileBarItemId[] {
  const current = sanitizeMobileBar(items)
  if (slot < 0 || slot >= 4) return current
  const next = [...current]
  const existing = next.indexOf(id)
  if (existing >= 0 && existing !== slot) next[existing] = next[slot]
  next[slot] = id
  return sanitizeMobileBar(next)
}

export interface ResetModuleDef {
  id: string
  labelKey: string
  keys: string[]
  clearMusicDb?: boolean
}

export const RESET_MODULES: ResetModuleDef[] = [
  {
    id: 'notes',
    labelKey: 'shell.resetNotes',
    keys: ['aether.notes', 'aether.notes.draft'],
  },
  {
    id: 'focus',
    labelKey: 'shell.resetFocus',
    keys: [
      'aether.focus.mode',
      'aether.focus.dur',
      'aether.focus.rounds',
      'aether.focus.history',
      'aether.focus.goal',
      'aether.focus.auto',
      'aether.focus.session.v1',
    ],
  },
  {
    id: 'tasks',
    labelKey: 'shell.resetTasks',
    keys: ['aether.tasks.v1', 'aether.tasks.active'],
  },
  { id: 'orbit', labelKey: 'shell.resetOrbit', keys: ['aether.orbit.v1'] },
  { id: 'synth', labelKey: 'shell.resetSynth', keys: ['aether.synth.v1'] },
  {
    id: 'chronos',
    labelKey: 'shell.resetChronos',
    keys: ['aether.chronos.zones', 'aether.chronos.countdown.v1', 'aether.hour24'],
  },
  {
    id: 'music',
    labelKey: 'shell.resetMusic',
    keys: ['aether.music.v2', 'aether.music.btn.pos'],
    clearMusicDb: true,
  },
  {
    id: 'ambient',
    labelKey: 'shell.resetAmbient',
    keys: ['aether.ambient.v1', 'aether.ambient.scenes.v1'],
  },
  { id: 'prism', labelKey: 'shell.resetPrism', keys: ['aether.prism.v1'] },
  { id: 'sound', labelKey: 'shell.resetSound', keys: ['aether.sound.v1'] },
  {
    id: 'layout',
    labelKey: 'shell.resetLayout',
    keys: ['aether.layout.v1', 'aether.mobilebar.v1'],
  },
  {
    id: 'shell',
    labelKey: 'shell.resetShell',
    keys: ['aether.cmd.recent', 'aether.cmd.searchHistory', 'aether.term.history'],
  },
]

export function resetModuleStorage(id: string): boolean {
  const def = RESET_MODULES.find((m) => m.id === id)
  if (!def) return false
  try {
    if (typeof localStorage !== 'undefined') {
      for (const key of def.keys) localStorage.removeItem(key)
    }
  } catch {
    /* ignore */
  }
  if (def.clearMusicDb) void clearLocalTracks().catch(() => {})
  return true
}
