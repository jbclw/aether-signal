import { useEffect, useRef, useState } from 'react'

/** 按需加载 qrcode 库并把文本渲染为二维码 canvas */
export default function QrCode({ value, size = 220 }: { value: string; size?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    let cancelled = false
    const canvas = canvasRef.current
    if (!canvas) return
    setError(false)
    void import('qrcode')
      .then(async (mod) => {
        if (cancelled) return
        const QR = ((mod as unknown as { default?: typeof mod }).default ?? mod) as typeof mod
        await QR.toCanvas(canvas, value, {
          width: size,
          margin: 1,
          color: { dark: '#050609', light: '#ffffff' },
        })
      })
      .catch(() => {
        if (!cancelled) setError(true)
      })
    return () => {
      cancelled = true
    }
  }, [value, size])

  return (
    <div className="flex flex-col items-center">
      <canvas
        ref={canvasRef}
        width={size}
        height={size}
        className="h-auto w-full max-w-[220px]"
        aria-label="QR code"
      />
      {error && <p className="mt-2 text-xs text-[var(--signal-amber)]">QR unavailable</p>}
    </div>
  )
}
