import { motion, useMotionTemplate, useMotionValue, useSpring } from 'framer-motion'
import { useRef, type ReactNode } from 'react'

interface MagneticButtonProps {
  children: ReactNode
  className?: string
  strength?: number
  onClick?: () => void
  as?: 'button' | 'a'
  href?: string
}

/**
 * 磁吸按钮：鼠标靠近时元素被「拉拽」向光标，离开时弹回。
 */
export default function MagneticButton({
  children,
  className,
  strength = 0.35,
  onClick,
  as = 'button',
  href,
}: MagneticButtonProps) {
  const ref = useRef<HTMLButtonElement | HTMLAnchorElement>(null)
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const sx = useSpring(x, { stiffness: 220, damping: 18, mass: 0.4 })
  const sy = useSpring(y, { stiffness: 220, damping: 18, mass: 0.4 })
  const transform = useMotionTemplate`translate(${sx}px, ${sy}px)`

  const handleMove = (e: React.MouseEvent) => {
    const el = ref.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const cx = rect.left + rect.width / 2
    const cy = rect.top + rect.height / 2
    x.set((e.clientX - cx) * strength)
    y.set((e.clientY - cy) * strength)
  }
  const reset = () => {
    x.set(0)
    y.set(0)
  }

  const commonProps = {
    ref: ref as never,
    onMouseMove: handleMove,
    onMouseLeave: reset,
    style: { transform },
    className,
    onClick,
  }

  if (as === 'a') {
    return (
      <motion.a href={href} {...commonProps} data-cursor="hover">
        {children}
      </motion.a>
    )
  }
  return (
    <motion.button type="button" {...commonProps} data-cursor="hover">
      {children}
    </motion.button>
  )
}
