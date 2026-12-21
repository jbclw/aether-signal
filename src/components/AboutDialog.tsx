import { AnimatePresence, motion } from 'framer-motion'
import { Mail, MessageCircle, Youtube, X, Copy, Check } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useSound } from '../store/sound'
import { useT } from '../store/i18n'
import { useDialogA11y } from '../hooks/useDialogA11y'
import { cn } from '../lib/utils'

interface AboutDialogProps {
  open: boolean
  onClose: () => void
}

export default function AboutDialog({ open, onClose }: AboutDialogProps) {
  const sound = useSound()
  const t = useT()
  const [copied, setCopied] = useState<string | null>(null)
  const dialogRef = useDialogA11y<HTMLDivElement>(open, onClose)

  // 打开时播音效
  useEffect(() => {
    if (open) sound.play('open')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const copy = (text: string, label: string) => {
    const finish = (ok: boolean) => {
      if (!ok) return
      setCopied(label)
      sound.play('click')
      setTimeout(() => setCopied(null), 1600)
    }
    const legacyCopy = (): boolean => {
      try {
        const ta = document.createElement('textarea')
        ta.value = text
        ta.setAttribute('readonly', '')
        ta.style.position = 'fixed'
        ta.style.top = '-9999px'
        document.body.appendChild(ta)
        ta.select()
        const ok = document.execCommand('copy')
        document.body.removeChild(ta)
        return ok
      } catch {
        return false
      }
    }
    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(() => finish(true))
        .catch(() => finish(legacyCopy()))
    } else {
      finish(legacyCopy())
    }
  }

  const contacts = [
    {
      id: 'email',
      label: 'EMAIL',
      value: 'jbclw@outlook.com',
      href: 'mailto:jbclw@outlook.com',
      icon: Mail,
      copyable: 'jbclw@outlook.com',
    },
    {
      id: 'qq',
      label: 'QQ',
      value: '3419392952',
      href: null,
      icon: MessageCircle,
      copyable: '3419392952',
    },
    {
      id: 'bilibili',
      label: 'BILIBILI',
      value: t('about.bilibiliLabel'),
      href: 'https://m.bilibili.com/space/1705671238',
      icon: Youtube,
      copyable: null,
    },
  ]

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-[200] flex items-center justify-center px-4 py-8"
        >
          {/* 遮罩 */}
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => {
              sound.play('close')
              onClose()
            }}
          />

          {/* 弹窗主体 */}
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="about-dialog-title"
            tabIndex={-1}
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="glass-strong relative w-full max-w-lg overflow-hidden rounded-2xl"
          >
            {/* 四角标记 */}
            <Corner className="left-3 top-3" />
            <Corner className="right-3 top-3" />
            <Corner className="bottom-3 left-3" />
            <Corner className="bottom-3 right-3" />

            {/* 关闭按钮 */}
            <button
              data-autofocus
              onClick={() => {
                sound.play('close')
                onClose()
              }}
              className="absolute right-4 top-4 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-[var(--text-muted)] transition hover:border-white/20 hover:text-[var(--text-primary)] touch:scale-95"
              data-cursor="hover"
              aria-label={t('about.close')}
            >
              <X size={14} />
            </button>

            {/* 内容 */}
            <div className="px-8 py-10 md:px-10 md:py-12">
              {/* 标签 */}
              <div className="flex items-center gap-2">
                <span className="chip-dot" />
                <span className="mono-label">ABOUT · {t('about.sectionLabel')}</span>
              </div>

              {/* 名字 */}
              <h2 id="about-dialog-title" className="display mt-6 text-4xl text-grad md:text-5xl">
                jbclw
              </h2>

              {/* 简介 */}
              <p className="mt-5 text-sm leading-relaxed text-[var(--text-secondary)]">
                {t('about.intro')}
              </p>

              {/* 分隔线 */}
              <div className="my-8 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />

              {/* 联系方式 */}
              <div className="mono-label mb-4">CONTACT · {t('about.contactLabel')}</div>
              <div className="flex flex-col gap-2">
                {contacts.map((c) => {
                  const Icon = c.icon
                  const inner = (
                    <>
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/8 text-[var(--text-secondary)] transition group-hover:border-[var(--accent-line)] group-hover:accent-text">
                        <Icon size={15} />
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="mono-label">{c.label}</span>
                        <span className="mt-0.5 truncate font-mono text-sm text-[var(--text-primary)]">
                          {c.value}
                        </span>
                      </span>
                      {c.copyable && (
                        <span
                          className={cn(
                            'flex h-8 w-8 shrink-0 items-center justify-center rounded-md border transition',
                            copied === c.id
                              ? 'border-[var(--accent-line)] accent-text'
                              : 'border-white/8 text-[var(--text-muted)] group-hover:text-[var(--text-primary)]',
                          )}
                        >
                          {copied === c.id ? <Check size={13} /> : <Copy size={13} />}
                        </span>
                      )}
                    </>
                  )

                  if (c.href) {
                    return (
                      <a
                        key={c.id}
                        href={c.href}
                        target={c.href.startsWith('http') ? '_blank' : undefined}
                        rel="noopener noreferrer"
                        onClick={() => sound.play('click')}
                        className="group flex items-center gap-4 rounded-xl border border-white/5 bg-white/[0.02] p-3 transition hover:border-white/15 hover:bg-white/[0.04]"
                        data-cursor="hover"
                      >
                        {inner}
                      </a>
                    )
                  }
                  return (
                    <button
                      key={c.id}
                      onClick={() => c.copyable && copy(c.copyable, c.id)}
                      className="group flex items-center gap-4 rounded-xl border border-white/5 bg-white/[0.02] p-3 text-left transition hover:border-white/15 hover:bg-white/[0.04]"
                      data-cursor="hover"
                    >
                      {inner}
                    </button>
                  )
                })}
              </div>

              {/* 底部 */}
              <div className="mt-8 flex items-center justify-between">
                <span className="mono-label">AETHER · {t('about.station')}</span>
                <span className="mono-label accent-text">{t('about.esc')}</span>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function Corner({ className }: { className?: string }) {
  return (
    <span
      className={cn('pointer-events-none absolute h-3 w-3', className)}
      aria-hidden
    >
      <span className="absolute left-0 top-0 h-px w-3 bg-[var(--accent-line)]" />
      <span className="absolute left-0 top-0 h-3 w-px bg-[var(--accent-line)]" />
    </span>
  )
}
