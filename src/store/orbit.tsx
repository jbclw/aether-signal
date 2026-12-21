import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  type ReactNode,
} from 'react'
import { useLocalStorage } from '../hooks/useLocalStorage'
import { nanoid } from '../lib/nanoid'
import { dateKey } from '../lib/focus'
import { useFocus } from './focus'
import {
  DEFAULT_ORBIT_DATA,
  applyAutoFocusCheckins,
  sanitizeOrbitData,
  type CheckinMap,
  type Habit,
  type OrbitData,
} from '../lib/orbit'

export interface NewHabitInput {
  name: string
  icon?: string
  targetDaysPerWeek?: number
  autoFocusMinutes?: number
}

export interface HabitPatch {
  name?: string
  icon?: string
  targetDaysPerWeek?: number
  autoFocusMinutes?: number
}

interface OrbitState {
  habits: Habit[]
  checkins: CheckinMap
  addHabit: (input: NewHabitInput) => string | null
  updateHabit: (id: string, patch: HabitPatch) => void
  removeHabit: (id: string) => void
  toggleCheckin: (habitId: string, day?: string) => void
}

const Ctx = createContext<OrbitState | null>(null)

export function OrbitProvider({ children }: { children: ReactNode }) {
  const [raw, setRaw] = useLocalStorage<OrbitData>('aether.orbit.v1', DEFAULT_ORBIT_DATA)
  const data = useMemo(() => sanitizeOrbitData(raw), [raw])
  const focus = useFocus()

  // 专注历史变化时，为达到阈值的习惯自动打卡
  useEffect(() => {
    const result = applyAutoFocusCheckins(data.habits, data.checkins, focus.history, new Date())
    if (!result.changed) return
    setRaw((prev) => {
      const cur = sanitizeOrbitData(prev)
      const res = applyAutoFocusCheckins(cur.habits, cur.checkins, focus.history, new Date())
      return res.changed ? { habits: cur.habits, checkins: res.checkins } : cur
    })
  }, [data.habits, data.checkins, focus.history, setRaw])

  const addHabit = useCallback((input: NewHabitInput) => {
    const name = input.name.trim()
    if (!name) return null
    const id = nanoid()
    const habit: Habit = {
      id,
      name,
      icon: input.icon?.trim() || '🎯',
      targetDaysPerWeek: input.targetDaysPerWeek ?? 3,
      autoFocusMinutes: input.autoFocusMinutes ?? 0,
      createdAt: Date.now(),
    }
    setRaw((prev) => {
      const cur = sanitizeOrbitData(prev)
      return sanitizeOrbitData({ habits: [...cur.habits, habit], checkins: cur.checkins })
    })
    return id
  }, [setRaw])

  const updateHabit = useCallback((id: string, patch: HabitPatch) => {
    setRaw((prev) => {
      const cur = sanitizeOrbitData(prev)
      const nextHabits = cur.habits.map((h) => {
        if (h.id !== id) return h
        const name = patch.name !== undefined ? patch.name.trim() : h.name
        if (!name) return h
        return {
          ...h,
          name,
          icon: patch.icon !== undefined ? patch.icon.trim() || h.icon : h.icon,
          targetDaysPerWeek: patch.targetDaysPerWeek ?? h.targetDaysPerWeek,
          autoFocusMinutes: patch.autoFocusMinutes ?? h.autoFocusMinutes,
        }
      })
      return sanitizeOrbitData({ habits: nextHabits, checkins: cur.checkins })
    })
  }, [setRaw])

  const removeHabit = useCallback((id: string) => {
    setRaw((prev) => {
      const cur = sanitizeOrbitData(prev)
      const checkins = { ...cur.checkins }
      delete checkins[id]
      return { habits: cur.habits.filter((h) => h.id !== id), checkins }
    })
  }, [setRaw])

  const toggleCheckin = useCallback((habitId: string, day?: string) => {
    const key = day ?? dateKey(new Date())
    setRaw((prev) => {
      const cur = sanitizeOrbitData(prev)
      if (!cur.habits.some((h) => h.id === habitId)) return cur
      const map = { ...(cur.checkins[habitId] ?? {}) }
      if (map[key]) delete map[key]
      else map[key] = true
      const checkins = { ...cur.checkins }
      if (Object.keys(map).length > 0) checkins[habitId] = map
      else delete checkins[habitId]
      return { habits: cur.habits, checkins }
    })
  }, [setRaw])

  const value: OrbitState = {
    habits: data.habits,
    checkins: data.checkins,
    addHabit,
    updateHabit,
    removeHabit,
    toggleCheckin,
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useOrbit(): OrbitState {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useOrbit must be used within OrbitProvider')
  return ctx
}
