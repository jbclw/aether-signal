import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import { DEFAULT_SECTION_ORDER, type SectionId } from '../lib/sections'

interface LayoutState {
  order: SectionId[]
  hidden: SectionId[]
  visibleOrder: SectionId[]
  moveSection: (id: SectionId, dir: -1 | 1) => void
  toggleHidden: (id: SectionId) => void
  resetLayout: () => void
}

const Ctx = createContext<LayoutState | null>(null)
const STORAGE_KEY = 'aether.layout.v1'
const VALID = new Set<string>(DEFAULT_SECTION_ORDER)

function sanitizeOrder(input: unknown): SectionId[] {
  const out: SectionId[] = []
  if (Array.isArray(input)) {
    for (const item of input) {
      if (typeof item === 'string' && VALID.has(item) && !out.includes(item as SectionId)) {
        out.push(item as SectionId)
      }
    }
  }
  for (const id of DEFAULT_SECTION_ORDER) {
    if (!out.includes(id)) out.push(id)
  }
  return out
}

function sanitizeHidden(input: unknown): SectionId[] {
  if (!Array.isArray(input)) return []
  const out: SectionId[] = []
  for (const item of input) {
    if (typeof item === 'string' && VALID.has(item) && !out.includes(item as SectionId)) {
      out.push(item as SectionId)
    }
  }
  return out
}

function readStored(): { order: SectionId[]; hidden: SectionId[] } {
  const fallback = { order: [...DEFAULT_SECTION_ORDER], hidden: [] as SectionId[] }
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return fallback
    const parsed = JSON.parse(raw) as Partial<{ order: unknown; hidden: unknown }>
    const order = sanitizeOrder(parsed.order)
    let hidden = sanitizeHidden(parsed.hidden)
    if (hidden.length >= order.length) hidden = []
    return { order, hidden }
  } catch {
    return fallback
  }
}

export function LayoutProvider({ children }: { children: ReactNode }) {
  const initial = useState(readStored)[0]
  const [order, setOrder] = useState<SectionId[]>(initial.order)
  const [hidden, setHidden] = useState<SectionId[]>(initial.hidden)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ order, hidden }))
    } catch {
      /* ignore */
    }
  }, [order, hidden])

  const moveSection = useCallback((id: SectionId, dir: -1 | 1) => {
    setOrder((prev) => {
      const idx = prev.indexOf(id)
      const next = idx + dir
      if (idx < 0 || next < 0 || next >= prev.length) return prev
      const copy = [...prev]
      ;[copy[idx], copy[next]] = [copy[next], copy[idx]]
      return copy
    })
  }, [])

  const toggleHidden = useCallback((id: SectionId) => {
    setHidden((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id)
      if (prev.length >= DEFAULT_SECTION_ORDER.length - 1) return prev
      return [...prev, id]
    })
  }, [])

  const resetLayout = useCallback(() => {
    setOrder([...DEFAULT_SECTION_ORDER])
    setHidden([])
  }, [])

  const value: LayoutState = {
    order,
    hidden,
    visibleOrder: order.filter((id) => !hidden.includes(id)),
    moveSection,
    toggleHidden,
    resetLayout,
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useLayout(): LayoutState {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useLayout must be used within LayoutProvider')
  return ctx
}
