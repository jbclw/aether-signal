import { AnimatePresence, motion } from 'framer-motion'
import { Download, RefreshCw, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { useT } from '../store/i18n'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const INSTALL_DISMISSED_KEY = 'aether.pwa.install-dismissed'

function readInstallDismissed(): boolean {
  try {
    return localStorage.getItem(INSTALL_DISMISSED_KEY) === '1'
  } catch {
    return false
  }
}

type CardKind = 'refresh' | 'offline' | 'install' | null

/**
 * PWA 提示组件：
 * - 「安装到桌面」按钮，在 beforeinstallprompt 触发后展示
 * - 「新版本可用」刷新条，在 SW 检测到更新时展示（registerType: 'prompt'）
 * - 离线就绪提示
 * 三张卡片状态独立，关闭只清除当前卡片；安装条关闭会持久记住。
 */
export default function PWAPrompt() {
  const t = useT()
  // ===== 安装提示 =====
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null)
  const [installDismissed, setInstallDismissed] = useState(readInstallDismissed)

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
    const evt = installEvent
    await evt.prompt()
    await evt.userChoice
    setInstallEvent(null)
  }

  const dismissInstall = () => {
    setInstallDismissed(true)
    try {
      localStorage.setItem(INSTALL_DISMISSED_KEY, '1')
    } catch {
      /* 隐私模式等不可写场景忽略 */
    }
  }

  // ===== 更新提示 =====
  const updateTimerRef = useRef<number | null>(null)
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      // 每 30 分钟检查一次更新（生产环境）
      if (!registration) return
      if (updateTimerRef.current !== null) {
        window.clearInterval(updateTimerRef.current)
      }
      updateTimerRef.current = window.setInterval(
        () => registration.update().catch(() => {}),
        30 * 60 * 1000,
      )
    },
  })

  useEffect(() => {
    return () => {
      if (updateTimerRef.current !== null) {
        window.clearInterval(updateTimerRef.current)
        updateTimerRef.current = null
      }
    }
  }, [])

  const showInstall = !!installEvent && !installDismissed
  const kind: CardKind = needRefresh
    ? 'refresh'
    : offlineReady
      ? 'offline'
      : showInstall
        ? 'install'
        : null

  const close = () => {
    if (kind === 'refresh') setNeedRefresh(false)
    else if (kind === 'offline') setOfflineReady(false)
    else if (kind === 'install') dismissInstall()
  }

  return (
    <AnimatePresence>
      {kind && (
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
                {kind === 'refresh' ? <RefreshCw size={15} /> : <Download size={15} />}
              </span>
              <div className="flex-1">
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  {kind === 'refresh'
                    ? t('pwa.update')
                    : kind === 'offline'
                      ? t('pwa.offlineReady')
                      : t('pwa.install')}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                  {kind === 'refresh'
                    ? t('pwa.updateDesc')
                    : kind === 'offline'
                      ? t('pwa.offlineDesc')
                      : t('pwa.installDesc')}
                </p>
                <div className="mt-3 flex gap-2">
                  {kind === 'refresh' ? (
                    <button
                      onClick={() => updateServiceWorker(true)}
                      className="btn btn-primary !px-4 !py-2 text-xs"
                    >
                      <RefreshCw size={13} /> {t('pwa.updateBtn')}
                    </button>
                  ) : kind === 'install' ? (
                    <button
                      onClick={doInstall}
                      className="btn btn-primary !px-4 !py-2 text-xs"
                    >
                      <Download size={13} /> {t('pwa.installBtn')}
                    </button>
                  ) : null}
                  <button onClick={close} className="btn !px-4 !py-2 text-xs">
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
