import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  ACCENT_CSS_VAR_NAMES,
  accentCssVars,
  normalizeHexColor,
  readThemeHash,
  validateTheme,
  type ThemePayload,
  type ThemeQuality,
} from '../lib/theme'

export type AccentName = 'lime' | 'cyan' | 'magenta' | 'amber'
export type BackgroundMode = 'particles' | 'fluid' | 'aurora'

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

interface AmbientState {
  accent: AccentName
  setAccent: (a: AccentName) => void
  useCoverColor: boolean
  setUseCoverColor: (v: boolean) => void
  coverAccent: string | null
  setCoverAccent: (hex: string | null) => void
  useCustomAccent: boolean
  customAccent: string | null
  setCustomAccent: (hex: string | null) => void
  setUseCustomAccent: (v: boolean) => void
  density: number
  setDensity: (d: number) => void
  showGrid: boolean
  toggleGrid: () => void
  scanline: boolean
  toggleScanline: () => void
  backgroundMode: BackgroundMode
  setBackgroundMode: (m: BackgroundMode) => void
  toggleBackgroundMode: () => void
  quality: ThemeQuality
  setQuality: (q: ThemeQuality) => void
  audioReactive: boolean
  toggleAudioReactive: () => void
  hud: boolean
  toggleHud: () => void
  getTheme: () => ThemePayload
  applyTheme: (theme: Partial<ThemePayload>) => boolean
}

const Ctx = createContext<AmbientState | null>(null)
const STORAGE_KEY = 'aether.ambient.v1'
const QUALITIES: ThemeQuality[] = ['high', 'balanced', 'low']

interface Stored {
  accent: AccentName
  useCoverColor: boolean
  coverAccent: string | null
  useCustomAccent: boolean
  customAccent: string | null
  density: number
  showGrid: boolean
  scanline: boolean
  backgroundMode: BackgroundMode
  quality: ThemeQuality
  audioReactive: boolean
  hud: boolean
}

function defaultQuality(): ThemeQuality {
  if (typeof window !== 'undefined' && window.matchMedia('(max-width: 768px)').matches) {
    return 'balanced'
  }
  return 'high'
}

function readStored(): Stored {
  const fallback: Stored = {
    accent: 'lime',
    useCoverColor: false,
    coverAccent: null,
    useCustomAccent: false,
    customAccent: null,
    density: 1,
    showGrid: true,
    scanline: true,
    backgroundMode: 'particles',
    quality: defaultQuality(),
    audioReactive: true,
    hud: false,
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return fallback
    const parsed = JSON.parse(raw) as Partial<Stored>
    return {
      accent: ACCENTS.some((a) => a.name === parsed.accent) ? (parsed.accent as AccentName) : fallback.accent,
      useCoverColor: typeof parsed.useCoverColor === 'boolean' ? parsed.useCoverColor : fallback.useCoverColor,
      coverAccent: normalizeHexColor(parsed.coverAccent),
      useCustomAccent:
        typeof parsed.useCustomAccent === 'boolean' ? parsed.useCustomAccent : fallback.useCustomAccent,
      customAccent: normalizeHexColor(parsed.customAccent),
      density: typeof parsed.density === 'number' && Number.isFinite(parsed.density) ? parsed.density : fallback.density,
      showGrid: typeof parsed.showGrid === 'boolean' ? parsed.showGrid : fallback.showGrid,
      scanline: typeof parsed.scanline === 'boolean' ? parsed.scanline : fallback.scanline,
      backgroundMode:
        parsed.backgroundMode === 'fluid' ||
        parsed.backgroundMode === 'particles' ||
        parsed.backgroundMode === 'aurora'
          ? parsed.backgroundMode
          : fallback.backgroundMode,
      quality: QUALITIES.includes(parsed.quality as ThemeQuality)
        ? (parsed.quality as ThemeQuality)
        : fallback.quality,
      audioReactive: typeof parsed.audioReactive === 'boolean' ? parsed.audioReactive : fallback.audioReactive,
      hud: typeof parsed.hud === 'boolean' ? parsed.hud : fallback.hud,
    }
  } catch {
    return fallback
  }
}

export function AmbientProvider({ children }: { children: ReactNode }) {
  const initial = useMemo(readStored, [])
  const [accent, setAccentState] = useState<AccentName>(initial.accent)
  const [useCoverColor, setUseCoverColorState] = useState<boolean>(initial.useCoverColor)
  const [coverAccent, setCoverAccentState] = useState<string | null>(initial.coverAccent)
  const [useCustomAccent, setUseCustomAccentState] = useState<boolean>(initial.useCustomAccent)
  const [customAccent, setCustomAccentState] = useState<string | null>(initial.customAccent)
  const [density, setDensity] = useState<number>(initial.density)
  const [showGrid, setShowGrid] = useState<boolean>(initial.showGrid)
  const [scanline, setScanline] = useState<boolean>(initial.scanline)
  const [backgroundMode, setBackgroundModeState] = useState<BackgroundMode>(initial.backgroundMode)
  const [quality, setQualityState] = useState<ThemeQuality>(initial.quality)
  const [audioReactive, setAudioReactive] = useState<boolean>(initial.audioReactive)
  const [hud, setHud] = useState<boolean>(initial.hud)

  // 同步到 <html data-accent>，供 CSS 变量切换；封面取色/自定义色用行内变量覆盖
  useEffect(() => {
    const root = document.documentElement
    root.setAttribute('data-accent', accent)
    const overrideColor = useCustomAccent
      ? customAccent
      : useCoverColor
        ? coverAccent
        : null
    const vars = overrideColor ? accentCssVars(overrideColor) : null
    if (!vars) {
      for (const name of ACCENT_CSS_VAR_NAMES) root.style.removeProperty(name)
      return
    }
    for (const [name, value] of Object.entries(vars)) root.style.setProperty(name, value)
    return () => {
      for (const name of ACCENT_CSS_VAR_NAMES) root.style.removeProperty(name)
    }
  }, [accent, useCoverColor, coverAccent, useCustomAccent, customAccent])

  // 持久化
  useEffect(() => {
    const payload: Stored = {
      accent,
      useCoverColor,
      coverAccent,
      useCustomAccent,
      customAccent,
      density,
      showGrid,
      scanline,
      backgroundMode,
      quality,
      audioReactive,
      hud,
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
    } catch {
      /* ignore */
    }
  }, [accent, useCoverColor, coverAccent, useCustomAccent, customAccent, density, showGrid, scanline, backgroundMode, quality, audioReactive, hud])

  const setAccent = useCallback((a: AccentName) => {
    setAccentState(a)
    setUseCoverColorState(false)
    setUseCustomAccentState(false)
  }, [])
  const setUseCoverColor = useCallback((v: boolean) => {
    setUseCoverColorState(v)
    if (v) setUseCustomAccentState(false)
  }, [])
  const setCoverAccent = useCallback((hex: string | null) => {
    setCoverAccentState(hex ? normalizeHexColor(hex) : null)
  }, [])
  const setCustomAccent = useCallback(
    (hex: string | null) => {
      if (!hex) {
        setCustomAccentState(null)
        setUseCustomAccentState(false)
        return
      }
      const color = normalizeHexColor(hex)
      if (!color) return
      setCustomAccentState(color)
      setUseCustomAccentState(true)
      setUseCoverColorState(false)
    },
    [],
  )
  const setUseCustomAccent = useCallback(
    (v: boolean) => {
      setUseCustomAccentState(v)
      if (v) setUseCoverColorState(false)
    },
    [],
  )
  const toggleGrid = useCallback(() => setShowGrid((v) => !v), [])
  const toggleScanline = useCallback(() => setScanline((v) => !v), [])
  const setBackgroundMode = useCallback((m: BackgroundMode) => setBackgroundModeState(m), [])
  const toggleBackgroundMode = useCallback(
    () =>
      setBackgroundModeState((v) =>
        v === 'particles' ? 'fluid' : v === 'fluid' ? 'aurora' : 'particles',
      ),
    [],
  )
  const setQuality = useCallback((q: ThemeQuality) => setQualityState(q), [])
  const toggleAudioReactive = useCallback(() => setAudioReactive((v) => !v), [])
  const toggleHud = useCallback(() => setHud((v) => !v), [])

  const getTheme = useCallback((): ThemePayload => ({
    accent,
    density,
    showGrid,
    scanline,
    backgroundMode,
    quality,
    audioReactive,
    useCoverColor,
    coverAccent,
    useCustomAccent,
    customAccent,
  }), [accent, density, showGrid, scanline, backgroundMode, quality, audioReactive, useCoverColor, coverAccent, useCustomAccent, customAccent])

  const applyTheme = useCallback((input: Partial<ThemePayload>): boolean => {
    const theme = validateTheme(input)
    if (!theme) return false
    if (theme.accent) {
      setAccentState(theme.accent)
      if (typeof theme.useCoverColor !== 'boolean' && typeof theme.useCustomAccent !== 'boolean') {
        setUseCoverColorState(false)
        setUseCustomAccentState(false)
      }
    }
    if (typeof theme.useCoverColor === 'boolean') {
      setUseCoverColorState(theme.useCoverColor)
      if (theme.useCoverColor) setUseCustomAccentState(false)
    }
    if ('coverAccent' in theme) setCoverAccentState(theme.coverAccent ?? null)
    if (typeof theme.useCustomAccent === 'boolean') {
      setUseCustomAccentState(theme.useCustomAccent)
      if (theme.useCustomAccent) setUseCoverColorState(false)
    }
    if ('customAccent' in theme) setCustomAccentState(theme.customAccent ?? null)
    if (typeof theme.density === 'number') setDensity(theme.density)
    if (typeof theme.showGrid === 'boolean') setShowGrid(theme.showGrid)
    if (typeof theme.scanline === 'boolean') setScanline(theme.scanline)
    if (theme.backgroundMode) setBackgroundModeState(theme.backgroundMode)
    if (theme.quality) setQualityState(theme.quality)
    if (typeof theme.audioReactive === 'boolean') setAudioReactive(theme.audioReactive)
    return true
  }, [])

  // 从 #theme=... 链接应用共享主题（应用后清理 hash）
  useEffect(() => {
    try {
      const theme = readThemeHash(window.location.hash)
      if (!theme) return
      applyTheme(theme)
      window.history.replaceState(null, '', window.location.pathname + window.location.search)
    } catch {
      /* ignore */
    }
  }, [applyTheme])

  const value: AmbientState = {
    accent,
    setAccent,
    useCoverColor,
    setUseCoverColor,
    coverAccent,
    setCoverAccent,
    useCustomAccent,
    customAccent,
    setCustomAccent,
    setUseCustomAccent,
    density,
    setDensity,
    showGrid,
    toggleGrid,
    scanline,
    toggleScanline,
    backgroundMode,
    setBackgroundMode,
    toggleBackgroundMode,
    quality,
    setQuality,
    audioReactive,
    toggleAudioReactive,
    hud,
    toggleHud,
    getTheme,
    applyTheme,
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAmbient(): AmbientState {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useAmbient must be used within AmbientProvider')
  return ctx
}
