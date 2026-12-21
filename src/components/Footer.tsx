import { useT } from '../store/i18n'

export default function Footer() {
  const t = useT()

  return (
    <footer className="relative border-t border-white/5 px-6 py-12 md:px-12">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="font-display text-lg font-semibold tracking-[0.15em]">
            AETHER
          </div>
          <p className="mt-2 max-w-md text-xs leading-relaxed text-[var(--text-muted)]">
            {t('footer.bio')}
          </p>
        </div>
        <div className="flex flex-col items-start gap-2 md:items-end">
          <div className="flex items-center gap-3 mono-label">
            <span className="chip-dot animate-pulseSoft" />
            SIGNAL · STABLE
          </div>
          <div className="mono-label">
            v{__APP_VERSION__} · {__APP_BUILD__} · {t('footer.launch')}
          </div>
        </div>
      </div>
    </footer>
  )
}
