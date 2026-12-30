import { useCallback, useEffect, useRef, useState } from 'react'

function readStored<T>(key: string, initial: T): T {
  if (typeof window === 'undefined') return initial
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : initial
  } catch {
    return initial
  }
}

/**
 * 受 localStorage 同步的状态。
 * - 写入在事件处理里同步完成，写入失败时不更新状态并返回 false（调用方可保留草稿）
 * - 监听跨标签页 storage 事件，避免多个页面各自用旧数组覆盖
 * - 第四个返回值是写入错误标记（'write' | null）
 */
export function useLocalStorage<T>(key: string, initial: T) {
  const initialRef = useRef(initial)
  const [value, setValueState] = useState<T>(() => readStored(key, initialRef.current))
  const valueRef = useRef(value)
  valueRef.current = value
  const [error, setError] = useState<'write' | null>(null)

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== key) return
      let next = initialRef.current
      if (e.newValue !== null) {
        try {
          next = JSON.parse(e.newValue) as T
        } catch {
          return
        }
      }
      valueRef.current = next
      setValueState(next)
      setError(null)
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [key])

  const setValue = useCallback(
    (next: T | ((prev: T) => T)): boolean => {
      const prev = valueRef.current
      const nextValue = typeof next === 'function' ? (next as (p: T) => T)(prev) : next
      try {
        window.localStorage.setItem(key, JSON.stringify(nextValue))
      } catch {
        setError('write')
        return false
      }
      valueRef.current = nextValue
      setError(null)
      setValueState(nextValue)
      return true
    },
    [key],
  )

  const reset = useCallback(() => setValue(initialRef.current), [setValue])

  return [value, setValue, reset, error] as const
}
