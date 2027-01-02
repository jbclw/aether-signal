import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AlertTriangle, RotateCcw, Trash2 } from 'lucide-react'
import { translate, type Lang } from '../store/i18n'

function currentLang(): Lang {
  try {
    const raw = window.localStorage.getItem('aether.lang.v1')
    return raw === 'en' ? 'en' : 'zh'
  } catch {
    return 'zh'
  }
}

interface Props {
  children: ReactNode
  /** 模块级边界：只影响该模块；不传则为整页兜底 */
  section?: string
}

interface State {
  error: Error | null
}

/**
 * 渲染错误边界：单个模块或整页渲染抛错时展示可恢复的提示，
 * 避免整页白屏。支持重试、重新加载与重置布局（显示全部模块）。
 */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[aether] render error', error, info.componentStack)
  }

  private retry = () => {
    this.setState({ error: null })
  }

  private reload = () => {
    window.location.reload()
  }

  private resetLayout = () => {
    try {
      window.localStorage.removeItem('aether.layout.v1')
    } catch {
      /* ignore */
    }
    window.location.reload()
  }

  render() {
    if (!this.state.error) return this.props.children
    const t = (key: string) => translate(key, currentLang())
    const isSection = !!this.props.section
    const shell = isSection
      ? 'flex flex-col items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.02] p-6'
      : 'glass-strong flex min-h-[60vh] w-full max-w-lg flex-col items-start gap-4 p-7'
    const content = (
      <div role="alert" className={shell}>
        <div className="flex items-center gap-2 accent-text">
          <AlertTriangle size={16} />
          <span className="mono-label">
            {isSection ? `${t('error.section')} · ${this.props.section}` : t('error.title')}
          </span>
        </div>
        <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{t('error.desc')}</p>
        <div className="flex flex-wrap gap-2">
          <button onClick={this.retry} className="btn !px-4 !py-2.5 text-xs" data-cursor="hover">
            <RotateCcw size={12} /> {t('error.retry')}
          </button>
          <button onClick={this.reload} className="btn !px-4 !py-2.5 text-xs" data-cursor="hover">
            {t('error.reload')}
          </button>
          {!isSection && (
            <button
              onClick={this.resetLayout}
              className="btn !px-4 !py-2.5 text-xs"
              data-cursor="hover"
            >
              <Trash2 size={12} /> {t('error.resetLayout')}
            </button>
          )}
        </div>
      </div>
    )
    if (isSection) return <div className="px-6 py-8 md:px-12">{content}</div>
    return (
      <div className="flex min-h-screen items-center justify-center px-5">
        {content}
      </div>
    )
  }
}
