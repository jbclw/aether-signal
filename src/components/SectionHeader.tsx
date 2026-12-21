import type { ReactNode } from 'react'
import ScrollReveal from './ScrollReveal'

interface SectionHeaderProps {
  index: string
  title: string
  en: string
  desc?: ReactNode
}

export default function SectionHeader({
  index,
  title,
  en,
  desc,
}: SectionHeaderProps) {
  return (
    <ScrollReveal className="mb-8 md:mb-12">
      <div className="flex items-center gap-4">
        <span className="flex items-center gap-2">
          <span className="h-1 w-1 rounded-full bg-[var(--accent)] animate-pulseSoft" aria-hidden />
          <span className="mono-label accent-text">{index}</span>
        </span>
        <span className="section-beam h-px flex-1 bg-gradient-to-r from-white/20 to-transparent" />
        <span className="mono-label">{en}</span>
      </div>
      <div className="mt-5 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <h2 className="display text-[clamp(2rem,5vw,3.6rem)] text-balance">
          {title}
        </h2>
        {desc && (
          <p className="max-w-sm text-sm leading-relaxed text-[var(--text-secondary)]">
            {desc}
          </p>
        )}
      </div>
    </ScrollReveal>
  )
}
