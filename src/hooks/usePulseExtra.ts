import { useCallback, useEffect, useMemo, useState } from 'react'

export interface BatteryInfo {
  level: number
  charging: boolean
}

export interface StorageInfo {
  usage: number
  quota: number
}

export interface GpuInfo {
  vendor: string
  renderer: string
}

export interface DeviceCounts {
  audioinput: number
  audiooutput: number
  videoinput: number
}

export interface PulseExtra {
  battery: BatteryInfo | null
  storage: StorageInfo | null
  gpu: GpuInfo | null
  devices: DeviceCounts | null
  refresh: () => void
}

interface BatteryLike {
  level: number
  charging: boolean
  addEventListener: (type: string, listener: () => void) => void
  removeEventListener: (type: string, listener: () => void) => void
}

function detectGpu(): GpuInfo | null {
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl') as WebGLRenderingContext | null
    if (!gl) return null
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    let vendor = ''
    let renderer = ''
    if (ext) {
      vendor = String(gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) ?? '')
      renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) ?? '')
    }
    if (!renderer) renderer = String(gl.getParameter(gl.RENDERER) ?? '')
    if (!vendor) vendor = String(gl.getParameter(gl.VENDOR) ?? '')
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    const clean = (s: string) => s.replace(/\s+/g, ' ').trim()
    if (!renderer && !vendor) return null
    return { vendor: clean(vendor), renderer: clean(renderer) }
  } catch {
    return null
  }
}

export function usePulseExtra(): PulseExtra {
  const [battery, setBattery] = useState<BatteryInfo | null>(null)
  const [storage, setStorage] = useState<StorageInfo | null>(null)
  const [devices, setDevices] = useState<DeviceCounts | null>(null)
  const [tick, setTick] = useState(0)
  const gpu = useMemo(detectGpu, [])

  const refresh = useCallback(() => setTick((n) => n + 1), [])

  // Battery API（部分浏览器不支持，按可用性渐进增强）
  useEffect(() => {
    let disposed = false
    let batteryRef: BatteryLike | null = null
    let onChange: (() => void) | null = null
    const nav = navigator as Navigator & { getBattery?: () => Promise<BatteryLike> }
    if (typeof nav.getBattery !== 'function') {
      setBattery(null)
      return
    }
    void nav
      .getBattery()
      .then((b) => {
        if (disposed) return
        batteryRef = b
        onChange = () => setBattery({ level: b.level, charging: b.charging })
        onChange()
        b.addEventListener('chargingchange', onChange)
        b.addEventListener('levelchange', onChange)
      })
      .catch(() => {
        if (!disposed) setBattery(null)
      })
    return () => {
      disposed = true
      if (batteryRef && onChange) {
        try {
          batteryRef.removeEventListener('chargingchange', onChange)
          batteryRef.removeEventListener('levelchange', onChange)
        } catch {
          /* ignore */
        }
      }
    }
  }, [tick])

  // Storage API
  useEffect(() => {
    let disposed = false
    const storageApi = navigator.storage
    if (!storageApi || typeof storageApi.estimate !== 'function') {
      setStorage(null)
      return
    }
    void storageApi
      .estimate()
      .then((est) => {
        if (disposed) return
        const usage = est.usage ?? 0
        const quota = est.quota ?? 0
        setStorage(quota > 0 ? { usage, quota } : null)
      })
      .catch(() => {
        if (!disposed) setStorage(null)
      })
    return () => {
      disposed = true
    }
  }, [tick])

  // MediaDevices 数量（不请求权限、不读取设备标签）
  useEffect(() => {
    let disposed = false
    const md = navigator.mediaDevices
    if (!md || typeof md.enumerateDevices !== 'function') {
      setDevices(null)
      return
    }
    const read = () => {
      void md
        .enumerateDevices()
        .then((list) => {
          if (disposed) return
          const counts: DeviceCounts = { audioinput: 0, audiooutput: 0, videoinput: 0 }
          for (const d of list) {
            if (d.kind === 'audioinput') counts.audioinput++
            else if (d.kind === 'audiooutput') counts.audiooutput++
            else if (d.kind === 'videoinput') counts.videoinput++
          }
          setDevices(counts)
        })
        .catch(() => {
          if (!disposed) setDevices(null)
        })
    }
    read()
    md.addEventListener?.('devicechange', read)
    return () => {
      disposed = true
      md.removeEventListener?.('devicechange', read)
    }
  }, [tick])

  return { battery, storage, gpu, devices, refresh }
}
