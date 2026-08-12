import { useCallback } from 'react'

export interface ViewTransitionOptions {
  /** 行为类型，影响 root 上的 class，用于驱动不同动画 */
  variant?: 'nav' | 'palette' | 'ambient'
}

/**
 * 统一的「带视图过渡的跳转」入口。
 *
 * 设计要点：
 * - 同页锚点跳转不改变 DOM，只改变 scrollTop。View Transitions API
 *   仍可对前后两帧画面做快照过渡：在 callback 内执行 scrollIntoView。
 * - 跳转目标 section 必须有稳定的 view-transition-name，才会做独立段落转场，
 *   否则整页做 root 级淡入淡出。
 * - 浏览器不支持 / prefers-reduced-motion 时，自动回退到原生 smooth 滚动。
 */
export function useViewTransition() {
  return useCallback(
    (targetId: string, opts: ViewTransitionOptions = {}) => {
      const el = document.getElementById(targetId)
      if (!el) return

      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const supportsVT =
        typeof document !== 'undefined' &&
        'startViewTransition' in document &&
        typeof (document as Document).startViewTransition === 'function'

      // 不支持或已请求减少动效：直接平滑滚动
      if (!supportsVT || reduce) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' })
        return
      }

      const variant = opts.variant ?? 'nav'
      const root = document.documentElement
      root.setAttribute('data-vt', variant)

      // 给目标段落打上命名标记，使其做独立段落转场。
      // 必须保证全页同时只有一个元素持有该 name，否则浏览器会跳过命名转场。
      el.style.viewTransitionName = 'aether-target'

      // startViewTransition 的 callback 同步触发 DOM 变更（这里是滚动）
      const transition = (
        document as Document & {
          startViewTransition: (cb: () => void) => {
            finished: Promise<void>
          }
        }
      ).startViewTransition(() => {
        el.scrollIntoView({ block: 'start' })
      })

      transition.finished.finally(() => {
        root.removeAttribute('data-vt')
        // 清理标记，避免后续冲突
        el.style.viewTransitionName = ''
      })
    },
    [],
  )
}
