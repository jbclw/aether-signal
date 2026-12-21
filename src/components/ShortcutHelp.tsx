import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { useT } from '../store/i18n'
import { useDialogA11y } from '../hooks/useDialogA11y'

export default function ShortcutHelp({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT()
  const dialogRef = useDialogA11y<HTMLDivElement>(open, onClose)
  const rows: { keys: string; label: string }[] = [
    { keys: '⌘/Ctrl + K', label: t('help.cmdK') },
    { keys: '⌘/Ctrl + I', label: t('help.cmdI') },
    { keys: '⌘/Ctrl + L', label: t('help.cmdL') },
    { keys: '⌘/Ctrl + Enter', label: t('help.cmdEnter') },
    { keys: '?', label: t('help.question') },
    { keys: 'Esc', label: t('help.esc') },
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
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={t('help.title')}
            tabIndex={-1}
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="glass-strong relative w-full max-w-md overflow-hidden rounded-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/8 px-6 py-4">
              <span className="mono-label">HELP · {t('help.title')}</span>
              <button
                onClick={onClose}
                aria-label={t('about.close')}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-[var(--text-muted)] transition hover:text-[var(--text-primary)]"
                data-cursor="hover"
              >
                <X size={14} />
              </button>
            </div>
            <div className="flex flex-col gap-2 p-5">
              {rows.map((r) => (
                <div
                  key={r.keys}
                  className="flex items-center justify-between gap-4 rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2.5"
                >
                  <span className="text-xs text-[var(--text-secondary)]">{r.label}</span>
                  <kbd className="shrink-0 rounded border border-white/10 bg-black/20 px-2 py-1 font-mono text-[10px] text-[var(--text-primary)]">
                    {r.keys}
                  </kbd>
                </div>
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
