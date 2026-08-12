import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

export type AccentName = 'lime' | 'cyan' | 'magenta' | 'amber'

export interface AccentOption {
  name: AccentName
  label: string
  hex: string
}

export const ACCENTS: AccentOption[] = [
  { name: 'lime', label: 'Lime', hex: '#c6ff3d' },
  { name: 'cyan', label: 'Cyan', hex: '#5eead4' },
  { name: 'magenta', label: 'Magenta', hex: '#ff5c8a' },
  { name: 'amber', label: 'Amber', hex: '#fbbf77' },
]

export type BackgroundMode = 'particles' | 'fluid'

interface AmbientState {
  accent: AccentName
  setAccent: (a: AccentName) => void
  density: number
  setDensity: (d: number) => void
  showGrid: boolean
  toggleGrid: () => void
  scanline: boolean
  toggleScanline: () => void
  backgroundMode: BackgroundMode
  setBackgroundMode: (m: BackgroundMode) => void
  toggleBackgroundMode: () => void
}

const Ctx = createContext<AmbientState | null>(null)

const STORAGE_KEY = 'aether.ambient.v1'

interface Stored {
  accent: AccentName
  density: number
  showGrid: boolean
  scanline: boolean
  backgroundMode: BackgroundMode
}

function readStored(): Stored {
  const fallback: Stored = {
    accent: 'lime',
    density: 1,
    showGrid: true,
    scanline: true,
    backgroundMode: 'particles',
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return fallback
    return { ...fallback, ...JSON.parse(raw) }
  } catch {
    return fallback
  }
}

export function AmbientProvider({ children }: { children: ReactNode }) {
  const initial = useMemo(readStored, [])
  const [accent, setAccentState] = useState<AccentName>(initial.accent)
  const [density, setDensity] = useState<number>(initial.density)
  const [showGrid, setShowGrid] = useState<boolean>(initial.showGrid)
  const [scanline, setScanline] = useState<boolean>(initial.scanline)
  const [backgroundMode, setBackgroundModeState] = useState<BackgroundMode>(
    initial.backgroundMode,
  )

  // 同步到 <html data-accent>，供 CSS 变量切换
  useEffect(() => {
    document.documentElement.setAttribute('data-accent', accent)
  }, [accent])

  // 持久化
  useEffect(() => {
    const payload: Stored = { accent, density, showGrid, scanline, backgroundMode }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
    } catch {
      /* ignore */
    }
  }, [accent, density, showGrid, scanline, backgroundMode])

  const setAccent = useCallback((a: AccentName) => setAccentState(a), [])
  const toggleGrid = useCallback(() => setShowGrid((v) => !v), [])
  const toggleScanline = useCallback(() => setScanline((v) => !v), [])
  const setBackgroundMode = useCallback(
    (m: BackgroundMode) => setBackgroundModeState(m),
    [],
  )
  const toggleBackgroundMode = useCallback(
    () =>
      setBackgroundModeState((v) => (v === 'particles' ? 'fluid' : 'particles')),
    [],
  )

  const value: AmbientState = {
    accent,
    setAccent,
    density,
    setDensity,
    showGrid,
    toggleGrid,
    scanline,
    toggleScanline,
    backgroundMode,
    setBackgroundMode,
    toggleBackgroundMode,
  }

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAmbient(): AmbientState {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useAmbient must be used within AmbientProvider')
  return ctx
}
