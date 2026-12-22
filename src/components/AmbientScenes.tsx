import { useMemo, useState } from 'react'
import { Check, Copy, Plus, Trash2 } from 'lucide-react'
import GlassPanel from './GlassPanel'
import { useAmbient } from '../store/ambient'
import { useSound } from '../store/sound'
import { useT } from '../store/i18n'
import { useLocalStorage } from '../hooks/useLocalStorage'
import { BUILTIN_SCENES, sanitizeSavedScenes, sceneMatches, type SavedScene } from '../lib/scenes'
import { cn } from '../lib/utils'

export default function AmbientScenes() {
  const ambient = useAmbient()
  const sound = useSound()
  const t = useT()
  const [storedScenes, setStoredScenes] = useLocalStorage<SavedScene[]>('aether.ambient.scenes.v1', [])
  const saved = useMemo(() => sanitizeSavedScenes(storedScenes), [storedScenes])
  const [name, setName] = useState('')
  const [copyStatus, setCopyStatus] = useState('')
  const current = ambient.getTheme()

  const applyScene = (theme: SavedScene['theme'] | (typeof BUILTIN_SCENES)[number]['theme']) => {
    if (ambient.applyTheme(theme)) sound.play('accent')
  }

  const saveScene = () => {
    const trimmed = name.trim()
    if (!trimmed) return
    const scene: SavedScene = {
      id: `scene-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmed,
      theme: ambient.getTheme(),
    }
    setStoredScenes([...saved, scene].slice(-20))
    setName('')
    sound.play('success')
  }

  const removeScene = (id: string) => {
    setStoredScenes(saved.filter((s) => s.id !== id))
    sound.play('close')
  }

  const copyConfig = async () => {
    const text = JSON.stringify(ambient.getTheme(), null, 2)
    let ok = false
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text)
        ok = true
      }
    } catch {
      ok = false
    }
    if (!ok) {
      try {
        const ta = document.createElement('textarea')
        ta.value = text
        ta.style.position = 'fixed'
        ta.style.top = '-9999px'
        document.body.appendChild(ta)
        ta.select()
        ok = document.execCommand('copy')
        ta.remove()
      } catch {
        ok = false
      }
    }
    setCopyStatus(ok ? t('ambient.configCopied') : t('ambient.configCopyError'))
    window.setTimeout(() => setCopyStatus(''), 1800)
    sound.play(ok ? 'click' : 'close')
  }

  return (
    <GlassPanel index="// SCENES" label="PRESET">
      <div className="p-6 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="mono-label">SCENES · {t('ambient.scenes')}</div>
            <p className="mt-1.5 max-w-xl text-xs leading-relaxed text-[var(--text-muted)]">
              {t('ambient.scenesHint')}
            </p>
          </div>
          <button onClick={copyConfig} className="btn !px-4 !py-2 text-xs" data-cursor="hover">
            <Copy size={12} /> {t('ambient.copyConfig')}
          </button>
        </div>
        {copyStatus && <p className="mt-2 text-xs accent-text">{copyStatus}</p>}
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {BUILTIN_SCENES.map((scene) => {
            const active = sceneMatches(scene.theme, current)
            return (
              <button
                key={scene.id}
                onClick={() => applyScene(scene.theme)}
                className={cn(
                  'relative rounded-xl border p-3 text-left transition',
                  active
                    ? 'border-[var(--accent-line)] bg-[var(--accent-soft)]'
                    : 'border-white/8 bg-white/[0.02] hover:border-white/20',
                )}
                data-cursor="hover"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-[var(--text-primary)]">{t(scene.nameKey)}</span>
                  {active && <Check size={12} className="shrink-0 accent-text" />}
                </div>
                <p className="mt-1 text-[10px] leading-relaxed text-[var(--text-muted)]">{t(scene.descKey)}</p>
              </button>
            )
          })}
        </div>
        {saved.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {saved.map((scene) => {
              const active = sceneMatches(scene.theme, current)
              return (
                <div
                  key={scene.id}
                  className={cn(
                    'flex items-center overflow-hidden rounded-lg border transition',
                    active ? 'border-[var(--accent-line)] bg-[var(--accent-soft)]' : 'border-white/10',
                  )}
                >
                  <button
                    onClick={() => applyScene(scene.theme)}
                    className="min-h-[34px] px-3 font-mono text-[11px] text-[var(--text-secondary)] transition hover:accent-text"
                    data-cursor="hover"
                  >
                    {scene.name}
                  </button>
                  <button
                    onClick={() => removeScene(scene.id)}
                    aria-label={`${t('ambient.sceneDelete')} ${scene.name}`}
                    title={t('ambient.sceneDelete')}
                    className="flex h-[34px] w-8 items-center justify-center border-l border-white/10 text-[var(--text-muted)] transition hover:text-[var(--signal-red)]"
                    data-cursor="hover"
                  >
                    <Trash2 size={11} />
                  </button>
                </div>
              )
            })}
          </div>
        )}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') saveScene()
            }}
            maxLength={24}
            placeholder={t('ambient.sceneNamePlaceholder')}
            aria-label={t('ambient.sceneNamePlaceholder')}
            className="min-h-[40px] min-w-[160px] flex-1 rounded-lg border border-white/10 bg-white/[0.02] px-3 text-xs text-[var(--text-primary)] outline-none transition placeholder:text-[var(--text-muted)] focus:border-[var(--accent-line)]"
            data-cursor="hover"
          />
          <button
            onClick={saveScene}
            disabled={!name.trim()}
            className="btn min-h-[40px] !px-4 text-xs disabled:opacity-40"
            data-cursor="hover"
          >
            <Plus size={13} /> {t('ambient.sceneSave')}
          </button>
        </div>
      </div>
    </GlassPanel>
  )
}
