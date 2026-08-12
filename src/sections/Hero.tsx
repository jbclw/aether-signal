import { motion, useScroll, useTransform } from 'framer-motion'
import { useRef } from 'react'
import { ArrowDown, Command } from 'lucide-react'
import { useTime } from '../hooks/useTime'
import { useViewTransition } from '../hooks/useViewTransition'
import { useT } from '../store/i18n'
import { pad2 } from '../lib/utils'
import HeroVisualizer from '../components/HeroVisualizer'
import HeroTitleGlow from '../components/HeroTitleGlow'

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.15 } },
}
const item = {
  hidden: { opacity: 0, y: 24, filter: 'blur(8px)' },
  show: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] as const },
  },
}

export default function Hero({ onOpenPalette }: { onOpenPalette: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start start', 'end start'],
  })
  const y = useTransform(scrollYProgress, [0, 1], [0, -120])
  const opacity = useTransform(scrollYProgress, [0, 0.8], [1, 0])
  const time = useTime()
  const t = useT()
  const transition = useViewTransition()

  const timeStr = `${pad2(time.hours)}:${pad2(time.minutes)}:${pad2(time.seconds)}`

  return (
    <section
      ref={ref}
      id="hero-anchor"
      className="relative flex min-h-[100svh] flex-col justify-between overflow-hidden px-6 pb-10 pt-28 md:px-12 md:pt-32"
    >
      {/* 音乐可视化背景层（仅播放时激活，受音乐浮层 HERO FX 开关控制） */}
      <div className="pointer-events-none absolute inset-0 z-0">
        <HeroVisualizer />
      </div>

      {/* 顶部状态条 */}
      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="relative z-10 flex items-center justify-between text-[11px]"
      >
        <motion.div variants={item} className="mono-label flex items-center gap-3">
          <span className="chip-dot animate-pulseSoft" />
          SIGNAL · ONLINE
        </motion.div>
        <motion.div variants={item} className="mono-label hidden sm:block">
          {timeStr} · LOCAL
        </motion.div>
      </motion.div>

      {/* 主标题 */}
      <motion.div
        style={{ y, opacity }}
        variants={container}
        initial="hidden"
        animate="show"
        className="relative z-10 mx-auto w-full max-w-6xl"
      >
        <motion.p
          variants={item}
          className="mono-label mb-6 flex items-center gap-3"
        >
          <span className="h-px w-10 bg-white/30" />
          AETHER · 信号台 / 0.5.0
        </motion.p>

        <motion.h1
          variants={item}
          className="relative display text-[clamp(3.2rem,15vw,12rem)] leading-[0.9] text-grad"
        >
          <HeroTitleGlow />
          AETHER
        </motion.h1>

        <motion.div
          variants={item}
          className="mt-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between"
        >
          <p className="max-w-md text-balance text-sm leading-relaxed text-[var(--text-secondary)] md:text-base">
            {t('hero.tagline')}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <button className="btn btn-primary" onClick={onOpenPalette}>
              <Command size={14} /> {t('hero.launch')}
            </button>
            <a
              href="#chronos"
              onClick={(e) => {
                e.preventDefault()
                transition('chronos', { variant: 'nav' })
              }}
              className="btn"
              data-cursor="hover"
            >
              {t('hero.enter')} <ArrowDown size={14} />
            </a>
          </div>
        </motion.div>
      </motion.div>

      {/* 底部滚动提示 */}
      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="relative z-10 flex items-end justify-between"
      >
        <motion.div variants={item} className="mono-label max-w-[14rem]">
          SCROLL · {t('hero.scroll')}
        </motion.div>
        <motion.div
          variants={item}
          className="hidden flex-col items-center gap-2 md:flex"
        >
          <span className="mono-label">↓</span>
          <span className="h-12 w-px animate-pulseSoft bg-gradient-to-b from-[var(--accent)] to-transparent" />
        </motion.div>
      </motion.div>
    </section>
  )
}
