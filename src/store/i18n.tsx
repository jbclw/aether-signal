import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

export type Lang = 'zh' | 'en'

export const LANGS: { code: Lang; label: string; short: string }[] = [
  { code: 'zh', label: '中文', short: 'ZH' },
  { code: 'en', label: 'English', short: 'EN' },
]

const STORAGE_KEY = 'aether.lang.v1'

/** 浏览器语言检测：zh* → zh，其余 → en */
function detectBrowserLang(): Lang {
  if (typeof navigator === 'undefined') return 'zh'
  const lang = (navigator.language || 'zh').toLowerCase()
  return lang.startsWith('zh') ? 'zh' : 'en'
}

function readStored(): Lang {
  const fallback = detectBrowserLang()
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw === 'zh' || raw === 'en') return raw
    return fallback
  } catch {
    return fallback
  }
}

interface I18nState {
  lang: Lang
  setLang: (l: Lang) => void
  toggleLang: () => void
}

const Ctx = createContext<I18nState | null>(null)

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(readStored)

  // 同步 <html lang>，影响无障碍与搜索引擎
  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  // 持久化
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, lang)
    } catch {
      /* ignore */
    }
  }, [lang])

  const setLang = useCallback((l: Lang) => setLangState(l), [])
  const toggleLang = useCallback(
    () => setLangState((v) => (v === 'zh' ? 'en' : 'zh')),
    [],
  )

  const value: I18nState = { lang, setLang, toggleLang }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useI18n(): I18nState {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useI18n must be used within I18nProvider')
  return ctx
}

/**
 * 翻译 hook：返回 t(key) 函数，lang 变化时自动重新渲染
 * 用法：const t = useT(); t('hero.tagline')
 */
export function useT(): (key: string) => string {
  const { lang } = useI18n()
  return useCallback((key: string) => translate(key, lang), [lang])
}

/**
 * 文案字典：仅包含「内容层」文案（标题/描述/按钮/提示）
 * mono-label 英文代号（ACCENT/DENSITY/FOCUS 等）不翻译，保留混排美学
 */
type Dict = Record<string, [string, string]> // [zh, en]

const DICT: Dict = {
  // ─── Hero ───
  'hero.tagline': ['一座属于你自己的未来信号台 —— 时间、系统、思绪与专注，皆在一束光中流转。', 'A future signal station of your own — time, system, thoughts and focus, all flowing in a single beam of light.'],
  'hero.launch': ['启动 · ⌘K', 'Launch · ⌘K'],
  'hero.enter': ['进入信号台', 'Enter the station'],
  'hero.scroll': ['向下探索 06 个信号模块', 'Explore 06 signal modules below'],

  // ─── Chronos ───
  'chronos.title': ['时间 · 让毫秒显形', 'Time · Reveal the milliseconds'],
  'chronos.desc': ['本地时钟，毫秒级精度。秒针光环每秒推进，12/24 小时制可切换。', 'Local clock with millisecond precision. Second-hand halo advances every second, 12/24h toggleable.'],
  'chronos.toggle': ['切换', 'Toggle'],

  // ─── Pulse ───
  'pulse.title': ['系统 · 读取你的设备', 'System · Read your device'],
  'pulse.desc': ['浏览器、屏幕、网络 —— 全部本地解析，零网络请求。', 'Browser, screen, network — all parsed locally, zero network requests.'],
  'pulse.online': ['在线', 'Online'],
  'pulse.offline': ['离线', 'Offline'],
  'pulse.pinging': ['探测中…', 'Pinging…'],
  'pulse.latency': ['延迟', 'Latency'],
  'pulse.resolution': ['屏幕分辨率', 'Screen Resolution'],
  'pulse.viewport': ['视口', 'Viewport'],
  'pulse.dpr': ['像素比', 'Pixel Ratio'],
  'pulse.lang': ['语言', 'Language'],
  'pulse.cores': ['CPU 核心', 'CPU Cores'],
  'pulse.memory': ['内存', 'Memory'],
  'pulse.touch': ['触控点', 'Touch Points'],
  'pulse.connection': ['网络', 'Connection'],
  'pulse.downlink': ['下行', 'Downlink'],
  'pulse.rtt': ['往返延迟', 'RTT'],
  'pulse.effType': ['有效类型', 'Effective Type'],
  'pulse.unknown': ['未知', 'Unknown'],
  'pulse.card1Title': ['本地解析', 'Local-first'],
  'pulse.card1Desc': ['所有探针均运行在浏览器内，零网络请求。', 'All probes run in-browser, zero network requests.'],
  'pulse.card2Title': ['隐私优先', 'Privacy-first'],
  'pulse.card2Desc': ['不写入 Cookie，不调用任何第三方 API。', 'No cookies, no third-party API calls.'],
  'pulse.card3Title': ['可访问性', 'Accessible'],
  'pulse.card3Desc': ['自动识别 prefers-reduced-motion 并降级。', 'Auto-detects prefers-reduced-motion and degrades.'],

  // ─── Notes ───
  'notes.title': ['速记 · 让念头落地', 'Notes · Let thoughts land'],
  'notes.desc': ['随手记录，本地持久。⌘/Ctrl+Enter 发送，进出有动画。', 'Quick notes, locally persisted. ⌘/Ctrl+Enter to send, with enter/exit animations.'],
  'notes.placeholder': ['写下此刻的信号…  ( ⌘/Ctrl + Enter 发送 )', 'Write a signal… ( ⌘/Ctrl + Enter to send )'],
  'notes.send': ['记录', 'Send'],
  'notes.empty': ['暂无记录 — 信号缓冲区为空', 'No notes — signal buffer is empty'],
  'notes.clear': ['清空', 'Clear'],
  'notes.justNow': ['刚刚', 'just now'],
  'notes.minutesAgo': ['分钟前', 'min ago'],
  'notes.hoursAgo': ['小时前', 'hr ago'],
  'notes.daysAgo': ['天前', 'd ago'],
  'notes.confirmClear': ['确定清空所有记录？', 'Clear all notes?'],

  // ─── Focus ───
  'focus.title': ['专注 · 让时间聚光', 'Focus · Let time converge'],
  'focus.desc': ['番茄钟以光环推进，结束时提示。完成的专注轮次会被记住。', 'Pomodoro with a halo progress. Chime on finish. Completed focus rounds are remembered.'],
  'focus.modeFocus': ['专注', 'Focus'],
  'focus.modeBreak': ['休息', 'Break'],
  'focus.modeWord': ['模式', 'mode'],
  'focus.start': ['开始', 'Start'],
  'focus.pause': ['暂停', 'Pause'],
  'focus.reset': ['重置', 'Reset'],
  'focus.duration': ['时长预设', 'Duration Presets'],
  'focus.custom': ['自定义', 'Custom'],
  'focus.customHint': ['分钟（1-180）', 'min (1-180)'],
  'focus.apply': ['应用', 'Apply'],
  'focus.rounds': ['已完成专注轮次', 'Completed Focus Rounds'],
  'focus.zeroOut': ['归零', 'Reset'],

  // ─── Ambient ───
  'ambient.title': ['环境 · 调谐你的信号台', 'Ambient · Tune your station'],
  'ambient.desc': ['切换强调色、选择渲染方案、调节密度、开关网格与扫描线、播放环境音乐 —— 你的偏好会被记住。', 'Switch accent, choose render mode, tune density, toggle grid/scanlines, play ambient music — your preferences persist.'],
  'ambient.accent': ['信号色', 'Accent'],
  'ambient.density': ['粒子密度', 'Density'],
  'ambient.densityHint': ['降低密度可提升移动端流畅度。当前在移动端会自动减半。流体光场模式下，该值控制流速与强度。', 'Lower density improves mobile smoothness. Halved automatically on mobile. In fluid mode, controls flow speed and intensity.'],
  'ambient.render': ['渲染方案', 'Render'],
  'ambient.renderHint': ['WebGL 流体光场使用 FBM 噪声合成，主题色作为高光浮现。移动端自动降级为低分辨率版本。', 'WebGL fluid field uses FBM noise, accent color as highlight. Auto-downgrades to low-res on mobile.'],
  'ambient.grid': ['网格底纹', 'Grid'],
  'ambient.gridHint': ['细密网格为画面增添工程感与纵深。', 'Fine grid adds engineering depth to the canvas.'],
  'ambient.scanline': ['扫描线', 'Scanline'],
  'ambient.scanlineHint': ['微妙的扫描光带，致敬 CRT 显示器的复古质感。', 'Subtle scan band, homage to CRT displays.'],
  'ambient.sound': ['信号音', 'Sound'],
  'ambient.soundHint': ['合成式音效：按钮点击、面板开关、计时器完成、主题色切换。无音频文件，零额外加载。', 'Synthesized SFX: clicks, panel toggles, timer finish, accent switch. No audio files, zero extra load.'],
  'ambient.particles': ['粒子网络', 'Particles'],
  'ambient.particlesDesc': ['Canvas 2D · 鼠标互动连线', 'Canvas 2D · Mouse-linked nodes'],
  'ambient.fluid': ['流体光场', 'Fluid Field'],
  'ambient.fluidDesc': ['WebGL · FBM 噪声星云', 'WebGL · FBM noise nebula'],
  'ambient.sparse': ['稀疏', 'Sparse'],
  'ambient.dense': ['密集', 'Dense'],
  'ambient.mute': ['静音', 'Mute'],
  'ambient.loud': ['响亮', 'Loud'],
  'ambient.soundOn': ['已启用 · 关键交互合成音效', 'Enabled · Synthesized interaction SFX'],
  'ambient.soundOff': ['已静音', 'Muted'],
  'ambient.shown': ['已显示', 'Shown'],
  'ambient.hidden': ['已隐藏', 'Hidden'],
  'ambient.scanOn': ['已开启', 'On'],
  'ambient.scanOff': ['已关闭', 'Off'],

  // ─── MusicDeck ───
  'music.label': ['音乐播放器', 'Music Player'],
  'music.openDeck': ['打开音乐播放器', 'Open music player'],
  'music.closeDeck': ['收起播放器', 'Close player'],
  'music.nowPlaying': ['NOW PLAYING', 'NOW PLAYING'],
  'music.tracks': ['TRACKS · 曲目库', 'TRACKS · Library'],
  'music.volume': ['音乐音量', 'Music Volume'],
  'music.mutedHint': ['音效总开关已关闭 · 开启后即可播放', 'Sound master switch is off · Enable it to play'],
  'music.empty': ['暂无曲目', 'No tracks'],
  'music.emptyHint': ['将音频文件放入 public/ambient-music/ 即可（支持 MP3/FLAC/WAV/OGG/M4A 等）', 'Put audio files in public/ambient-music/ (supports MP3/FLAC/WAV/OGG/M4A etc.)'],
  'music.loading': ['正在扫描曲目…', 'Scanning tracks…'],
  'music.errorHint': ['请检查 public/ambient-music/ 目录是否存在', 'Check that public/ambient-music/ exists'],
  'music.prev': ['上一首', 'Previous'],
  'music.next': ['下一首', 'Next'],
  'music.loop': ['循环', 'Loop'],
  'music.play': ['播放', 'Play'],
  'music.pause': ['暂停', 'Pause'],
  'music.refresh': ['刷新目录', 'Refresh folder'],
  'music.refreshing': ['正在重新扫描…', 'Rescanning…'],
  'music.viz': ['可视化', 'Visualizer'],
  'music.vizBars': ['频谱', 'Bars'],
  'music.vizWave': ['波形', 'Wave'],
  'music.vizCircular': ['圆形', 'Circular'],
  'music.lyrics': ['歌词', 'Lyrics'],
  'music.translation': ['翻译', 'Translation'],
  'music.showTranslation': ['显示翻译', 'Show translation'],
  'music.hideTranslation': ['隐藏翻译', 'Hide translation'],
  'music.noLyrics': ['本曲无歌词', 'No lyrics for this track'],
  'music.noTrack': ['未选择曲目', 'No track selected'],
  'music.metaLoading': ['正在解析标签…', 'Parsing tags…'],
  'music.metaError': ['标签解析失败', 'Tag parsing failed'],
  'music.heroFx': ['HERO 特效', 'HERO FX'],
  'music.heroFxHint': ['仅在播放时生效', 'Active only while playing'],
  'music.heroViz': ['背景可视化', 'Background viz'],
  'music.heroGlow': ['标题光晕', 'Title glow'],
  'music.openFolder': ['打开文件夹', 'Open folder'],
  'music.addFiles': ['添加文件', 'Add files'],
  'music.clearLocal': ['清除本地', 'Clear local'],
  'music.localAdded': ['已添加 {n} 首', '{n} track(s) added'],
  'music.localBadge': ['本地', 'LOCAL'],

  // ─── Nav ───
  'nav.about': ['关于', 'About'],
  'nav.cmd': ['命令', 'Cmd'],
  'nav.lang': ['语言', 'Lang'],
  'nav.top': ['顶部', 'Top'],
  'nav.chronos': ['时间', 'Time'],
  'nav.pulse': ['系统', 'System'],
  'nav.notes': ['速记', 'Notes'],
  'nav.focus': ['专注', 'Focus'],
  'nav.ambient': ['环境', 'Ambient'],

  // ─── CommandPalette ───
  'cmd.placeholder': ['输入命令、跳转或主题色…', 'Type a command, jump or accent…'],
  'cmd.noMatch': ['无匹配命令', 'No matching commands'],
  'cmd.nav': ['前往', 'Go to'],
  'cmd.accent': ['主题色', 'Accent'],
  'cmd.toggle': ['切换', 'Toggle'],
  'cmd.about': ['关于 · jbclw', 'About · jbclw'],
  'cmd.music': ['音乐播放器', 'Music Player'],
  'cmd.gridOn': ['关闭 · 网格底纹', 'Disable · Grid'],
  'cmd.gridOff': ['开启 · 网格底纹', 'Enable · Grid'],
  'cmd.scanOn': ['关闭 · 扫描线', 'Disable · Scanline'],
  'cmd.scanOff': ['开启 · 扫描线', 'Enable · Scanline'],
  'cmd.bgToFluid': ['背景 · 切换为流体光场', 'Background · Switch to Fluid'],
  'cmd.bgToParticles': ['背景 · 切换为粒子网络', 'Background · Switch to Particles'],
  'cmd.langToEn': ['语言 · 切换为英文', 'Language · Switch to English'],
  'cmd.langToZh': ['语言 · 切换为中文', 'Language · Switch to Chinese'],
  'cmd.exec': ['执行', 'Run'],
  'cmd.navigate': ['导航', 'Navigate'],

  // ─── AboutDialog ───
  'about.sectionLabel': ['关于', 'About'],
  'about.contactLabel': ['联系方式', 'Contact'],
  'about.intro': ['一位 B 站小 Up。', 'A small Bilibili creator.'],
  'about.station': ['信号台', 'Station'],
  'about.esc': ['ESC 关闭', 'ESC to close'],
  'about.close': ['关闭', 'Close'],
  'about.copy': ['复制', 'Copy'],
  'about.bilibiliLabel': ['个人主页', 'Profile'],

  // ─── PWAPrompt ───
  'pwa.install': ['安装 AETHER 到桌面', 'Install AETHER to desktop'],
  'pwa.installDesc': ['像原生 App 一样打开，离线可用。', 'Open like a native app, works offline.'],
  'pwa.installBtn': ['安装', 'Install'],
  'pwa.later': ['稍后', 'Later'],
  'pwa.update': ['新版本已就绪', 'New version ready'],
  'pwa.updateDesc': ['刷新页面以加载最新版本。', 'Refresh to load the latest version.'],
  'pwa.updateBtn': ['刷新', 'Refresh'],
  'pwa.offlineReady': ['已可离线使用', 'Ready for offline'],
  'pwa.offlineDesc': ['应用已缓存，断网仍可访问。', 'App cached, accessible offline.'],
  'pwa.close': ['关闭', 'Close'],

  // ─── Footer ───
  'footer.bio': ['一座纯前端的未来信号台。无后端、无追踪、无 Cookie —— 数据只属于此刻的浏览器。', 'A pure-frontend future signal station. No backend, no tracking, no cookies — data belongs only to this browser session.'],
  'footer.tagline': ['纯前端 · 本地优先 · 零追踪', 'Frontend-only · Local-first · Zero-tracking'],
  'footer.built': ['由 jbclw 打造', 'Built by jbclw'],
  'footer.launch': ['⌘K 启动', '⌘K Launch'],
}

/** 取文案。zh 索引 0，en 索引 1 */
export function translate(key: string, lang: Lang): string {
  const entry = DICT[key]
  if (!entry) {
    if (import.meta.env.DEV) console.warn(`[i18n] missing key: ${key}`)
    return key
  }
  return lang === 'zh' ? entry[0] : entry[1]
}

/** 预构建两种语言的查找表，模块加载时构建一次 */
const TABLE_ZH: Record<string, string> = {}
const TABLE_EN: Record<string, string> = {}
for (const [key, [z, e]] of Object.entries(DICT)) {
  TABLE_ZH[key] = z
  TABLE_EN[key] = e
}

export function getTable(lang: Lang): Record<string, string> {
  return lang === 'zh' ? TABLE_ZH : TABLE_EN
}
