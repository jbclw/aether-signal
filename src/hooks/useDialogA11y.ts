import { useEffect, useRef } from 'react'

let scrollLocks = 0
let prevBodyOverflow = ''
// 已打开弹层的栈：只有最上层响应 Esc / Tab，避免嵌套弹层一次全部关闭
const dialogStack: number[] = []
let nextDialogId = 0

function lockBodyScroll() {
  if (scrollLocks === 0) {
    prevBodyOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
  }
  scrollLocks++
}

function unlockBodyScroll() {
  scrollLocks = Math.max(0, scrollLocks - 1)
  if (scrollLocks === 0) document.body.style.overflow = prevBodyOverflow
}

function getFocusable(root: HTMLElement): HTMLElement[] {
  const selector =
    'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
  return Array.from(root.querySelectorAll<HTMLElement>(selector)).filter(
    (el) =>
      el.getClientRects().length > 0 &&
      el.getAttribute('aria-hidden') !== 'true' &&
      !el.hasAttribute('hidden'),
  )
}

/**
 * 弹层无障碍：role/aria 由调用方加上；此 hook 负责
 * - 打开时初始聚焦 [data-autofocus] 或首个可聚焦元素
 * - Tab 焦点循环
 * - Esc 关闭（捕获阶段，不依赖各弹层重复监听）
 * - 锁定 body 滚动（支持多个弹层嵌套）
 * - 关闭后还原焦点
 */
export function useDialogA11y<T extends HTMLElement = HTMLElement>(
  open: boolean,
  onClose: () => void,
) {
  const containerRef = useRef<T>(null)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!open) return
    const previousFocus = document.activeElement as HTMLElement | null
    const dialogId = ++nextDialogId
    dialogStack.push(dialogId)
    lockBodyScroll()

    const focusTimer = window.setTimeout(() => {
      const container = containerRef.current
      if (!container) return
      const preferred = container.querySelector<HTMLElement>('[data-autofocus]')
      const focusables = getFocusable(container)
      ;(preferred ?? focusables[0] ?? container).focus()
    }, 0)

    const isTop = () => dialogStack[dialogStack.length - 1] === dialogId

    const onKey = (e: KeyboardEvent) => {
      if (!isTop()) return
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        onCloseRef.current()
        return
      }
      if (e.key !== 'Tab') return
      const container = containerRef.current
      if (!container) return
      const focusables = getFocusable(container)
      if (focusables.length === 0) {
        e.preventDefault()
        container.focus()
        return
      }
      const first = focusables[0]
      const last = focusables[focusables.length - 1]
      const current = document.activeElement
      if (e.shiftKey) {
        if (current === first || !container.contains(current)) {
          e.preventDefault()
          last.focus()
        }
      } else if (current === last || !container.contains(current)) {
        e.preventDefault()
        first.focus()
      }
    }

    window.addEventListener('keydown', onKey, true)
    return () => {
      window.clearTimeout(focusTimer)
      window.removeEventListener('keydown', onKey, true)
      const stackIdx = dialogStack.indexOf(dialogId)
      if (stackIdx >= 0) dialogStack.splice(stackIdx, 1)
      unlockBodyScroll()
      if (previousFocus && document.contains(previousFocus)) previousFocus.focus()
    }
  }, [open])

  return containerRef
}
