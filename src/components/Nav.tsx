import { motion, useScroll, useSpring } from 'framer-motion'
import { Command, User, Languages } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useTime } from '../hooks/useTime'
import { useViewTransition } from '../hooks/useViewTransition'
import { useT, useI18n } from '../store/i18n'
import { useLayout } from '../store/layout'
import { SECTION_DEFS } from '../lib/sections'
import { pad2 } from '../lib/utils'

/** 顶栏时钟单独订阅秒级更新，避免 Nav 每秒重渲染全部导航节点 */
function NavClock() {
  const time = useTime(1000)
  return (
    <span className="mono-label hidden sm:block">
      {pad2(time.hours)}:{pad2(time.minutes)}
    </span>
  )
}

export default function Nav({
  onOpenPalette,
  onOpenAbout,
}: {
  onOpenPalette: () => void
  onOpenAbout: () => void
}) {
  const { scrollYProgress } = useScroll()
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 24 })
  const t = useT()
  const { lang, toggleLang } = useI18n()
  const [active, setActive] = useState('hero-anchor')
  const transition = useViewTransition()
  const { visibleOrder } = useLayout()
  const sections = useMemo(
    () => [
      { id: 'hero-anchor', labelKey: 'nav.top' },
      ...visibleOrder.map((id) => ({
        id,
        labelKey: SECTION_DEFS.find((s) => s.id === id)?.labelKey ?? id,
      })),
    ],
    [visibleOrder],
  )

  const goTo = (id: string) => transition(id, { variant: 'nav' })

  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(e.target.id)
        })
      },
      { rootMargin: '-45% 0px -45% 0px' },
    )
    sections.forEach((s) => {
      const el = document.getElementById(s.id)
      if (el) obs.observe(el)
    })
    return () => obs.disconnect()
  }, [sections])

  return (
    <>
      {/* 顶部进度条 */}
      <motion.div
        aria-hidden
        className="fixed left-0 top-0 z-[150] h-px w-full origin-left bg-[var(--accent)]"
        style={{ scaleX: progress, boxShadow: '0 0 8px var(--accent-glow)' }}
      />

      {/* 顶栏 */}
      <header
        className="fixed left-0 right-0 top-0 z-[120] flex items-center justify-between px-6 py-5 md:px-12"
        style={{ paddingTop: 'max(1.25rem, env(safe-area-inset-top))' }}
      >
        <a
          href="#hero-anchor"
          onClick={(e) => {
            e.preventDefault()
            goTo('hero-anchor')
          }}
          className="flex items-center gap-2.5"
          data-cursor="hover"
        >
          <span className="relative flex h-7 w-7 items-center justify-center">
            <span className="absolute inset-0 rounded-full border border-[var(--accent-line)]" />
            <span className="h-2 w-2 rounded-full bg-[var(--accent)] animate-pulseSoft" />
          </span>
          <span className="font-display text-sm font-semibold tracking-[0.2em]">
            AETHER
          </span>
        </a>

        <div className="flex items-center gap-3 md:gap-5">
          <NavClock />
          <button
            onClick={toggleLang}
            className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs transition hover:border-[var(--accent-line)] hover:accent-text"
            data-cursor="hover"
            aria-label={t('nav.lang')}
            title={`${t('nav.lang')} · ⌘L`}
          >
            <Languages size={12} />
            <span className="hidden sm:inline font-mono">{lang === 'zh' ? 'ZH' : 'EN'}</span>
          </button>
          <button
            onClick={onOpenAbout}
            className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs transition hover:border-[var(--accent-line)] hover:accent-text"
            data-cursor="hover"
            aria-label={t('nav.about')}
          >
            <User size={12} />
            <span className="hidden sm:inline">{t('nav.about')}</span>
          </button>
          <button
            onClick={onOpenPalette}
            className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs transition hover:border-[var(--accent-line)] hover:accent-text"
            data-cursor="hover"
          >
            <Command size={12} />
            <span className="hidden sm:inline">{t('nav.cmd')}</span>
            <kbd className="mono-label hidden rounded border border-white/10 px-1 sm:inline">⌘K</kbd>
          </button>
        </div>
      </header>

      {/* 右侧导航点 */}
      <nav className="fixed right-5 top-1/2 z-[110] hidden -translate-y-1/2 flex-col gap-3 md:flex">
        {sections.map((s) => (
          <a
            key={s.id}
            href={`#${s.id}`}
            onClick={(e) => {
              e.preventDefault()
              goTo(s.id)
            }}
            className="group flex items-center justify-end gap-2"
            data-cursor="hover"
            aria-label={t(s.labelKey)}
            aria-current={active === s.id ? 'location' : undefined}
          >
            <span
              aria-hidden="true"
              className={`mono-label opacity-0 transition group-hover:opacity-100 ${
                active === s.id ? 'accent-text' : ''
              }`}
            >
              {t(s.labelKey)}
            </span>
            <span
              className={`h-2 w-2 rounded-full transition-all ${
                active === s.id
                  ? 'bg-[var(--accent)] scale-125'
                  : 'bg-white/20 group-hover:bg-white/50'
              }`}
              style={
                active === s.id
                  ? { boxShadow: '0 0 10px var(--accent-glow)' }
                  : undefined
              }
            />
          </a>
        ))}
      </nav>
    </>
  )
}
