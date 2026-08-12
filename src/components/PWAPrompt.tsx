import { AnimatePresence, motion } from 'framer-motion'
import { Download, RefreshCw, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { useT } from '../store/i18n'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

/**
 * PWA 提示组件：
 * - 「安装到桌面」按钮，在 beforeinstallprompt 触发后展示
 * - 「新版本可用」刷新条，在 SW 检测到更新时展示
 * 两者都尊重用户选择，可关闭。
 */
export default function PWAPrompt() {
  const t = useT()
  // ===== 安装提示 =====
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null)
  const [installDismissed, setInstallDismissed] = useState(
    () => localStorage.getItem('aether.pwa.install-dismissed') === '1',
  )

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault()
      setInstallEvent(e as BeforeInstallPromptEvent)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    return () => window.removeEventListener('beforeinstallprompt', onPrompt)
  }, [])

  const doInstall = async () => {
    if (!installEvent) return
    await installEvent.prompt()
    await installEvent.userChoice
    setInstallEvent(null)
  }

  const dismissInstall = () => {
    setInstallDismissed(true)
    localStorage.setItem('aether.pwa.install-dismissed', '1')
  }

  // ===== 更新提示 =====
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(url, registration) {
      // 每 30 分钟检查一次更新（生产环境）
      if (registration) {
        setInterval(
          () => registration.update().catch(() => {}),
          30 * 60 * 1000,
        )
      }
    },
  })

  const close = () => {
    setNeedRefresh(false)
    setInstallDismissed(true)
  }

  const showInstall = installEvent && !installDismissed
  const showCard = showInstall || needRefresh || offlineReady

  return (
    <AnimatePresence>
      {showCard && (
        <motion.div
          initial={{ opacity: 0, y: 24, filter: 'blur(8px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          exit={{ opacity: 0, y: 24, filter: 'blur(8px)' }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="fixed bottom-5 left-1/2 z-[300] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2"
        >
          <div className="glass-strong relative overflow-hidden rounded-2xl p-4">
            <button
              onClick={close}
              aria-label={t('pwa.close')}
              className="absolute right-3 top-3 rounded-full p-1.5 text-[var(--text-muted)] transition hover:text-[var(--text-primary)]"
            >
              <X size={14} />
            </button>

            <div className="flex items-start gap-3 pr-6">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--accent-line)] bg-[var(--accent-soft)] accent-text">
                {needRefresh ? <RefreshCw size={15} /> : <Download size={15} />}
              </span>
              <div className="flex-1">
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  {needRefresh
                    ? t('pwa.update')
                    : offlineReady
                      ? t('pwa.offlineReady')
                      : t('pwa.install')}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                  {needRefresh
                    ? t('pwa.updateDesc')
                    : offlineReady
                      ? t('pwa.offlineDesc')
                      : t('pwa.installDesc')}
                </p>
                <div className="mt-3 flex gap-2">
                  {needRefresh ? (
                    <button
                      onClick={() => updateServiceWorker(true)}
                      className="btn btn-primary !px-4 !py-2 text-xs"
                    >
                      <RefreshCw size={13} /> {t('pwa.updateBtn')}
                    </button>
                  ) : showInstall ? (
                    <button
                      onClick={doInstall}
                      className="btn btn-primary !px-4 !py-2 text-xs"
                    >
                      <Download size={13} /> {t('pwa.installBtn')}
                    </button>
                  ) : null}
                  <button
                    onClick={close}
                    className="btn !px-4 !py-2 text-xs"
                  >
                    {t('pwa.later')}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
