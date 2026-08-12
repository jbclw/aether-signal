import type { ReactNode } from 'react'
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
  return (
    <div className={cn('relative', className)}>
      {/* 四角标记 */}
      <span className="pointer-events-none absolute -left-px -top-px h-3 w-3 border-l border-t border-white/30" />
      <span className="pointer-events-none absolute -right-px -top-px h-3 w-3 border-r border-t border-white/30" />
      <span className="pointer-events-none absolute -bottom-px -left-px h-3 w-3 border-b border-l border-white/30" />
      <span className="pointer-events-none absolute -bottom-px -right-px h-3 w-3 border-b border-r border-white/30" />
      <div className={cn('relative h-full w-full', strong ? 'glass-strong' : 'glass')}>
        {(index || label) && (
          <div className="flex items-center justify-between border-b border-white/5 px-5 py-3">
            {index && (
              <span className="mono-label accent-text">{index}</span>
            )}
            {label && (
              <span className="mono-label">{label}</span>
            )}
          </div>
        )}
        <div className="relative">{children}</div>
      </div>
    </div>
  )
}
