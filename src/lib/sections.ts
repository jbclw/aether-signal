export type SectionId = 'chronos' | 'pulse' | 'notes' | 'focus' | 'ambient' | 'tasks' | 'synth' | 'orbit' | 'prism'

export interface SectionDef {
  id: SectionId
  labelKey: string
}

export const SECTION_DEFS: SectionDef[] = [
  { id: 'chronos', labelKey: 'nav.chronos' },
  { id: 'pulse', labelKey: 'nav.pulse' },
  { id: 'notes', labelKey: 'nav.notes' },
  { id: 'focus', labelKey: 'nav.focus' },
  { id: 'ambient', labelKey: 'nav.ambient' },
  { id: 'tasks', labelKey: 'nav.tasks' },
  { id: 'synth', labelKey: 'nav.synth' },
  { id: 'orbit', labelKey: 'nav.orbit' },
  { id: 'prism', labelKey: 'nav.prism' },
]

export const DEFAULT_SECTION_ORDER: SectionId[] = SECTION_DEFS.map((s) => s.id)
