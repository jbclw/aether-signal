import { useMemo, useState } from 'react'
import { RotateCcw, Trash2 } from 'lucide-react'
import GlassPanel from './GlassPanel'
import { useLocalStorage } from '../hooks/useLocalStorage'
import { useT } from '../store/i18n'
import { useSound } from '../store/sound'
import {
  DEFAULT_MOBILE_BAR,
  MOBILE_BAR_ITEM_DEFS,
  RESET_MODULES,
  resetModuleStorage,
  sanitizeMobileBar,
  setMobileBarSlot,
  type MobileBarItemId,
} from '../lib/shell'

export default function ShellSettings() {
  const t = useT()
  const sound = useSound()
  const [storedBar, setStoredBar] = useLocalStorage<MobileBarItemId[]>('aether.mobilebar.v1', DEFAULT_MOBILE_BAR)
  const items = useMemo(() => sanitizeMobileBar(storedBar), [storedBar])
  const [status, setStatus] = useState('')

  const notifyBarChange = () => {
    window.dispatchEvent(new Event('aether:mobilebar-change'))
  }

  const changeSlot = (slot: number, id: MobileBarItemId) => {
    const next = setMobileBarSlot(items, slot, id)
    setStoredBar(next)
    notifyBarChange()
    sound.play('toggle')
  }

  const resetBar = () => {
    setStoredBar([...DEFAULT_MOBILE_BAR])
    notifyBarChange()
    sound.play('click')
  }

  const resetModule = (id: string) => {
    if (!window.confirm(t('shell.resetConfirm'))) return
    resetModuleStorage(id)
    setStatus(t('shell.resetDone'))
    sound.play('close')
    window.setTimeout(() => window.location.reload(), 600)
  }

  return (
    <GlassPanel index="// SHELL_CFG" label="SHELL">
      <div className="grid grid-cols-1 md:grid-cols-2">
        <div className="border-b border-white/5 p-6 md:border-b-0 md:border-r md:p-8">
          <div className="flex items-center gap-2">
            <span className="mono-label">MOBILE BAR · {t('shell.mobileBarTitle')}</span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">
            {t('shell.mobileBarHint')}
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {items.map((id, slot) => (
              <label
                key={slot}
                className="flex flex-col gap-1 text-[10px] text-[var(--text-muted)]"
              >
                {t('shell.slot')} {slot + 1}
                <select
                  value={id}
                  onChange={(e) => changeSlot(slot, e.target.value as MobileBarItemId)}
                  aria-label={`${t('shell.slot')} ${slot + 1}`}
                  className="min-h-[40px] rounded-lg border border-white/10 bg-[var(--ink-900)] px-2.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-line)]"
                >
                  {MOBILE_BAR_ITEM_DEFS.map((def) => (
                    <option key={def.id} value={def.id}>
                      {t(def.labelKey)}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <button
            onClick={resetBar}
            className="mono-label mt-4 flex items-center gap-1 transition hover:accent-text"
            data-cursor="hover"
          >
            <RotateCcw size={11} /> {t('shell.mobileBarReset')}
          </button>
        </div>
        <div className="p-6 md:p-8">
          <div className="flex items-center gap-2">
            <span className="mono-label">DATA · {t('shell.resetTitle')}</span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">
            {t('shell.resetHint')}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {RESET_MODULES.map((mod) => (
              <button
                key={mod.id}
                onClick={() => resetModule(mod.id)}
                className="flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/10 px-3 font-mono text-[11px] text-[var(--text-secondary)] transition hover:border-[var(--signal-red)] hover:text-[var(--signal-red)]"
                data-cursor="hover"
              >
                <Trash2 size={11} /> {t(mod.labelKey)}
              </button>
            ))}
          </div>
          {status && <p className="mt-3 text-xs accent-text">{status}</p>}
        </div>
      </div>
    </GlassPanel>
  )
}
