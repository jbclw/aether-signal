import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react'
import { cn } from '../lib/utils'

interface GlassPanelProps {
  children: ReactNode
  className?: string
  strong?: boolean
  /** 左上角序号 / 标签 */
  index?: string
  label?: string
}

/** 统一的玻璃容器：圆角、描边、内描边高光、角标 */
export default function GlassPanel({
  children,
  className,
  strong,
  index,
  label,
}: GlassPanelProps) {
  // 指针移动时更新高光位置，让玻璃面板带一点跟随光标的折射光
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return
    const el = e.currentTarget
    const rect = el.getBoundingClientRect()
    el.style.setProperty('--spot-x', (e.clientX - rect.left).toFixed(1) + 'px')
    el.style.setProperty('--spot-y', (e.clientY - rect.top).toFixed(1) + 'px')
  }
  return (
    <div className={cn('relative', className)}>
      {/* 四角标记 */}
      <span className="pointer-events-none absolute -left-px -top-px h-3 w-3 border-l border-t border-white/30" />
      <span className="pointer-events-none absolute -right-px -top-px h-3 w-3 border-r border-t border-white/30" />
      <span className="pointer-events-none absolute -bottom-px -left-px h-3 w-3 border-b border-l border-white/30" />
      <span className="pointer-events-none absolute -bottom-px -right-px h-3 w-3 border-b border-r border-white/30" />
      <div
        onPointerMove={onPointerMove}
        className={cn('glass-spotlight relative h-full w-full', strong ? 'glass-strong' : 'glass')}
      >
        {(index || label) && (
          <div className="relative z-[1] flex items-center justify-between border-b border-white/5 px-5 py-3">
            {index && (
              <span className="mono-label accent-text">{index}</span>
            )}
            {label && (
              <span className="mono-label">{label}</span>
            )}
          </div>
        )}
        <div className="relative z-[1]">{children}</div>
      </div>
    </div>
  )
}
