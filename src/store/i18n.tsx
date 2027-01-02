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
  'hero.scroll': ['向下探索信号模块', 'Explore signal modules below'],
  'hero.statusFocus': ['今日专注', 'Focus today'],
  'hero.statusStreak': ['连续打卡', 'Streak'],
  'hero.statusNotes': ['速记', 'Notes'],
  'hero.statusPlaying': ['正在播放', 'Now playing'],
  'hero.statusTasks': ['待办任务', 'Open tasks'],
  'hero.statusHabits': ['今日习惯', 'Habits today'],
  'hero.nonePlaying': ['未播放', 'Nothing playing'],
  'hero.greetingNight': ['夜深了，信号还在', 'Late night — signal still on'],
  'hero.greetingMorning': ['早上好，新的一天', 'Good morning — a new day'],
  'hero.greetingNoon': ['午安，稍作停顿', 'Good noon — take a pause'],
  'hero.greetingAfternoon': ['下午好，继续前进', 'Good afternoon — keep moving'],
  'hero.greetingEvening': ['晚上好，收拢思绪', 'Good evening — gather your thoughts'],
  'hero.quickFocus': ['专注 25 分钟', 'Focus 25m'],
  'hero.quickNote': ['新建速记', 'New note'],

  // ─── Chronos ───
  'chronos.title': ['时间 · 让毫秒显形', 'Time · Reveal the milliseconds'],
  'chronos.desc': ['本地时钟，毫秒级精度。秒针光环每秒推进，12/24 小时制可切换；另有世界时钟、秒表、倒计时、Unix 时间与全屏时钟。', 'Local clock with millisecond precision, 12/24h toggle, plus world clocks, stopwatch, countdown, Unix time and fullscreen clock.'],
  'chronos.toggle': ['切换', 'Toggle'],
  'chronos.fullscreen': ['全屏时钟', 'Fullscreen clock'],
  'chronos.exitFullscreen': ['退出全屏', 'Exit fullscreen'],
  'chronos.world': ['世界时钟', 'World clocks'],
  'chronos.worldHint': ['添加你关心的时区，实时查看当地时间与 UTC 偏移。', 'Add the time zones you care about and see local time and UTC offset live.'],
  'chronos.selectZone': ['选择时区', 'Select time zone'],
  'chronos.zonePlaceholder': ['添加时区…', 'Add a time zone…'],
  'chronos.addZone': ['添加', 'Add'],
  'chronos.removeZone': ['移除时区', 'Remove time zone'],
  'chronos.noZones': ['还没有世界时钟，添加一个时区开始吧', 'No world clocks yet — add a time zone to begin'],
  'chronos.stopwatch': ['秒表', 'Stopwatch'],
  'chronos.start': ['开始', 'Start'],
  'chronos.pause': ['暂停', 'Pause'],
  'chronos.lap': ['计次', 'Lap'],
  'chronos.reset': ['重置', 'Reset'],
  'chronos.countdown': ['倒计时', 'Countdown'],
  'chronos.countdownDone': ['倒计时结束', 'Countdown finished'],
  'chronos.finished': ['已结束', 'Finished'],
  'chronos.minutes': ['分钟', 'min'],
  'chronos.unix': ['Unix 时间戳', 'Unix time'],
  'chronos.copySeconds': ['复制 Unix 秒', 'Copy Unix seconds'],
  'chronos.copyMs': ['复制毫秒', 'Copy milliseconds'],
  'chronos.copyTime': ['复制本地时间', 'Copy local time'],
  'chronos.copied': ['已复制', 'Copied'],

  // ─── Pulse ───
  'pulse.title': ['系统 · 读取你的设备', 'System · Read your device'],
  'pulse.desc': ['浏览器、屏幕、网络、电池、存储、GPU 与媒体设备 —— 全部本地解析，零网络请求；支持复制 / 导出诊断结果。', 'Browser, screen, network, battery, storage, GPU and media devices — all parsed locally with zero network requests; copy or export diagnostics.'],
  'pulse.unsupported': ['不支持', 'Unavailable'],
  'pulse.charging': ['充电中', 'Charging'],
  'pulse.discharging': ['使用电池', 'On battery'],
  'pulse.devicesHint': ['仅统计数量，不请求权限、不读取设备名称', 'Counts only — no permission prompt, no device labels'],
  'pulse.refresh': ['刷新探针', 'Refresh probes'],
  'pulse.copyDiag': ['复制诊断', 'Copy diagnostics'],
  'pulse.exportDiag': ['导出诊断', 'Export diagnostics'],
  'pulse.copied': ['诊断结果已复制', 'Diagnostics copied'],
  'pulse.copyError': ['复制失败', 'Copy failed'],
  'pulse.exported': ['诊断结果已导出', 'Diagnostics exported'],
  'pulse.exportError': ['导出失败', 'Export failed'],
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
  'pulse.estimated': ['估算', 'est.'],
  'pulse.dprHint': ['CSS 像素比（物理像素 ÷ CSS 像素）', 'CSS pixel ratio (physical ÷ CSS px)'],
  'pulse.networkHint': ['浏览器未提供 downlink / RTT', 'downlink / RTT unavailable'],
  'pulse.metricNote': ['说明：网页拿不到安卓真实物理分辨率与蜂窝制式。SCREEN = CSS 屏幕尺寸 × DPR 的物理分辨率估算；PIXEL RATIO 为 CSS 像素密度（如 400dpi ÷ 160 = 2.5）；NETWORK 的 4G/3G 来自 effectiveType，是浏览器按带宽估算的档位，Wi-Fi 或 5G 下也可能显示 4G。', 'Note: browsers cannot read Android physical resolution or cellular radio type directly. SCREEN estimates physical pixels as CSS screen size × DPR; PIXEL RATIO is the CSS pixel density (e.g. 400dpi ÷ 160 = 2.5); NETWORK 4G/3G comes from effectiveType, a bandwidth estimate that can also appear on Wi-Fi or 5G.'],
  'pulse.card1Title': ['本地解析', 'Local-first'],
  'pulse.card1Desc': ['所有探针均运行在浏览器内，零网络请求。', 'All probes run in-browser, zero network requests.'],
  'pulse.card2Title': ['隐私优先', 'Privacy-first'],
  'pulse.card2Desc': ['不写入 Cookie，不调用任何第三方 API。', 'No cookies, no third-party API calls.'],
  'pulse.card3Title': ['可访问性', 'Accessible'],
  'pulse.card3Desc': ['自动识别 prefers-reduced-motion 并降级。', 'Auto-detects prefers-reduced-motion and degrades.'],

  // ─── Notes ───
  'notes.title': ['速记 · 让念头落地', 'Notes · Let thoughts land'],
  'notes.desc': ['随手记录，本地持久。支持搜索高亮、标签筛选、编辑、置顶、回收站与撤销删除、Markdown 预览、导出、草稿自动保存与语音输入；⌘/Ctrl+Enter 发送。', 'Quick notes, locally persisted. Search highlight, tag filters, edit, pin, trash with undo, Markdown preview, export, autosaved draft and voice input; ⌘/Ctrl+Enter to send.'],
  'notes.placeholder': ['写下此刻的信号…  ( ⌘/Ctrl + Enter 发送 )', 'Write a signal… ( ⌘/Ctrl + Enter to send )'],
  'notes.chars': ['字符', 'chars'],
  'notes.words': ['字', 'words'],
  'notes.draftSaved': ['草稿自动保存', 'Draft autosaved'],
  'notes.trash': ['回收站', 'Trash'],
  'notes.trashHint': ['回收站中的速记可恢复或永久删除', 'Trashed notes can be restored or deleted forever'],
  'notes.listHint': ['搜索高亮 · 点击 #标签 筛选', 'Search highlights · click a #tag to filter'],
  'notes.trashEmpty': ['回收站是空的', 'Trash is empty'],
  'notes.tagsAll': ['全部', 'All'],
  'notes.emptyTrash': ['清空回收站', 'Empty trash'],
  'notes.emptyTrashConfirm': ['永久删除回收站中的所有速记？该操作不可恢复。', 'Permanently delete all trashed notes? This cannot be undone.'],
  'notes.exportMd': ['导出 Markdown', 'Export Markdown'],
  'notes.exported': ['速记已导出为 Markdown', 'Notes exported as Markdown'],
  'notes.exportError': ['导出失败', 'Export failed'],
  'notes.movedToTrash': ['已移入回收站', 'Moved to trash'],
  'notes.undo': ['撤销', 'Undo'],
  'notes.inTrash': ['回收站', 'In trash'],
  'notes.limitReached': ['已达 200 条上限：请先删除或导出旧速记，草稿已保留', 'Limit of 200 notes reached: delete or export old notes first; draft kept'],
  'notes.saveFailed': ['写入本地存储失败（可能空间不足）：草稿已保留，请重试', 'Failed to save locally (storage may be full): draft kept, please retry'],
  'notes.restore': ['恢复', 'Restore'],
  'notes.deleteForever': ['永久删除', 'Delete forever'],
  'notes.send': ['记录', 'Send'],
  'notes.empty': ['暂无记录 — 信号缓冲区为空', 'No notes — signal buffer is empty'],
  'notes.clear': ['清空', 'Clear'],
  'notes.justNow': ['刚刚', 'just now'],
  'notes.minutesAgo': ['分钟前', 'min ago'],
  'notes.hoursAgo': ['小时前', 'hr ago'],
  'notes.daysAgo': ['天前', 'd ago'],
  'notes.confirmClear': ['确定把所有速记移入回收站？之后仍可在回收站恢复。', 'Move all notes to trash? You can still restore them from the trash.'],
  'notes.delete': ['删除', 'Delete'],

  // ─── Focus ───
  'focus.title': ['专注 · 让时间聚光', 'Focus · Let time converge'],
  'focus.desc': ['番茄钟以光环推进，结束时提示并记录每日专注历史；支持全屏专注、屏幕常亮、关联任务、自动循环、每日目标与结束总结。', 'Pomodoro with a halo progress, chime and daily focus history; fullscreen, wake lock, linked tasks, auto cycle, daily goals and end-of-session summaries included.'],
  'focus.modeFocus': ['专注', 'Focus'],
  'focus.modeBreak': ['休息', 'Break'],
  'focus.modeWord': ['模式', 'mode'],
  'focus.start': ['开始', 'Start'],
  'focus.pause': ['暂停', 'Pause'],
  'focus.reset': ['重置', 'Reset'],
  'focus.duration': ['时长预设', 'Duration Presets'],
  'focus.custom': ['自定义', 'Custom'],
  'focus.customHint': ['1–180 分钟', '1–180 min'],
  'focus.apply': ['应用', 'Apply'],
  'focus.rounds': ['已完成专注轮次', 'Completed Focus Rounds'],
  'focus.zeroOut': ['归零', 'Reset'],
  'focus.task': ['关联任务', 'Linked task'],
  'focus.clearTask': ['取消关联', 'Unlink'],
  'focus.noTask': ['未关联任务', 'No task linked'],
  'focus.taskFocus': ['该任务累计专注', 'Task focus total'],
  'focus.dailyGoal': ['每日专注目标', 'Daily focus goal'],
  'focus.goalCurrent': ['目标', 'Goal'],
  'focus.autoCycle': ['自动番茄循环', 'Auto pomodoro cycle'],
  'focus.autoCycleHint': ['专注结束自动开始 5 分钟短休，短休结束再自动开始下一轮专注。', 'Automatically start a 5-minute break after focus, then the next focus round after the break.'],
  'focus.quickNoise': ['噪声快捷开关', 'Quick noise'],
  'focus.summaryTitle': ['专注完成 · 记录一句', 'Focus complete · one line'],
  'focus.summaryHint': ['可选：记下这一轮做了什么，保存为带 #专注 标签的速记。', 'Optional: jot down what you did this round and save it as a note tagged #focus.'],
  'focus.summaryPlaceholder': ['这一轮完成了什么…', 'What did you accomplish…'],
  'focus.summarySkip': ['跳过', 'Skip'],
  'focus.summarySave': ['保存速记', 'Save note'],

  // ─── Tasks ───
  'tasks.title': ['任务 · 把注意力落到实处', 'Tasks · Turn attention into action'],
  'tasks.desc': ['给想做的事排好优先级与截止时间，可设置每天 / 每周 / 每月重复；一键用任务开始专注，完成的每一轮都会累计到任务上。', 'Prioritize what matters with due dates and optional daily / weekly / monthly repeats; start a focus session from any task and accumulate completed focus time on it.'],
  'tasks.placeholder': ['添加一个新任务…', 'Add a new task…'],
  'tasks.notes': ['任务备注', 'Task notes'],
  'tasks.notesPlaceholder': ['备注（可选，支持搜索）', 'Notes (optional, searchable)'],
  'tasks.add': ['添加任务', 'Add'],
  'tasks.priority': ['优先级', 'Priority'],
  'tasks.priorityLow': ['低', 'Low'],
  'tasks.priorityMedium': ['中', 'Medium'],
  'tasks.priorityHigh': ['高', 'High'],
  'tasks.due': ['截止日期', 'Due date'],
  'tasks.repeat': ['重复', 'Repeat'],
  'tasks.repeatNone': ['不重复', 'Once'],
  'tasks.repeatDaily': ['每天', 'Daily'],
  'tasks.repeatWeekly': ['每周', 'Weekly'],
  'tasks.repeatMonthly': ['每月', 'Monthly'],
  'tasks.list': ['任务列表', 'Task list'],
  'tasks.filter': ['筛选任务', 'Filter tasks'],
  'tasks.filterAll': ['全部', 'All'],
  'tasks.filterOpen': ['待完成', 'Open'],
  'tasks.filterDone': ['已完成', 'Done'],
  'tasks.searchPlaceholder': ['搜索任务…', 'Search tasks…'],
  'tasks.searchEmpty': ['没有匹配的任务', 'No matching tasks'],
  'tasks.clearSearch': ['清除搜索', 'Clear search'],
  'tasks.reorderHint': ['清除搜索或筛选后可调整顺序', 'Clear search or filters to reorder'],
  'tasks.empty': ['还没有任务 — 添加一个开始吧', 'No tasks yet — add one to begin'],
  'tasks.total': ['全部任务', 'All tasks'],
  'tasks.open': ['待完成', 'Open'],
  'tasks.done': ['已完成', 'Completed'],
  'tasks.focusTotal': ['累计专注', 'Focus total'],
  'tasks.startFocus': ['开始专注', 'Start focus'],
  'tasks.edit': ['编辑任务', 'Edit task'],
  'tasks.save': ['保存', 'Save'],
  'tasks.cancel': ['取消', 'Cancel'],
  'tasks.delete': ['删除任务', 'Delete task'],
  'tasks.deleteConfirm': ['删除这个任务？累计的专注记录也会一并移除。', 'Delete this task? Its accumulated focus time will be removed too.'],
  'tasks.clearDone': ['清除已完成', 'Clear completed'],
  'tasks.active': ['当前关联', 'Active'],
  'tasks.clearActive': ['取消关联', 'Unlink'],
  'tasks.markDone': ['标记完成', 'Mark done'],
  'tasks.markOpen': ['重新打开', 'Reopen'],
  'tasks.moveUp': ['上移', 'Move up'],
  'tasks.moveDown': ['下移', 'Move down'],
  'tasks.overdue': ['已逾期', 'Overdue'],
  'tasks.focusTime': ['专注', 'Focus'],

  // ─── Synth ───
  'synth.title': ['合成声场', 'Synth'],
  'synth.desc': ['纯 WebAudio 生成和弦 Pad、节拍器与双耳节拍，不依赖任何音频文件。桌面用键盘弹奏，手机用触控垫，可作为专注背景声。', 'Pure WebAudio chord pads, metronome and binaural beats — no audio files. Play with the keyboard on desktop or touch pads on mobile, and use it as focus background sound.'],
  'synth.presets': ['预设', 'Presets'],
  'synth.presetMorning': ['晨雾', 'Morning Mist'],
  'synth.presetDeepSpace': ['深空', 'Deep Space'],
  'synth.presetNightDrive': ['夜航', 'Night Drive'],
  'synth.start': ['开始演奏', 'Start'],
  'synth.stop': ['停止', 'Stop'],
  'synth.playing': ['发声中的合成器', 'Synth active'],
  'synth.enableSound': ['开启音效后演奏', 'Enable sound to play'],
  'synth.muted': ['音效总开关已关闭：点击右上角按钮启用音效，即可开始演奏合成声场。', 'Master sound is off — use the button above to enable sound and start the synth.'],
  'synth.pad': ['和弦 Pad', 'Chord pad'],
  'synth.padHint': ['柔和锯齿波经低通滤波与包络塑形；关闭自动进行时可用键盘或触控垫自由弹奏。', 'Soft saw waves shaped by a low-pass filter and envelopes; play freely with keys or touch pads when auto progression is off.'],
  'synth.root': ['根音', 'Root'],
  'synth.scale': ['音阶', 'Scale'],
  'synth.scaleMajor': ['大调', 'Major'],
  'synth.scaleMinor': ['小调', 'Minor'],
  'synth.scalePentatonic': ['五声音阶', 'Pentatonic'],
  'synth.scaleDorian': ['多利亚', 'Dorian'],
  'synth.progression': ['和弦进行', 'Progression'],
  'synth.progPop': ['流行 I–V–vi–IV', 'Pop I–V–vi–IV'],
  'synth.progSad': ['抒情 vi–IV–I–V', 'Sad vi–IV–I–V'],
  'synth.progDream': ['梦幻 I–IV–vi–V', 'Dream I–IV–vi–V'],
  'synth.progAmbient': ['氛围 I–iii–vi–V', 'Ambient I–iii–vi–V'],
  'synth.autoProgression': ['自动和弦进行', 'Auto progression'],
  'synth.chordNow': ['当前和弦', 'Current chord'],
  'synth.volume': ['音量', 'Volume'],
  'synth.keyboardHint': ['桌面键盘 A S D F G H J K 对应 8 个触控垫；页面滚动到本模块时生效。', 'Desktop keys A S D F G H J K play the 8 pads while this module is in view.'],
  'synth.metronome': ['节拍器', 'Metronome'],
  'synth.metronomeHint': ['前瞻调度减少抖动，每小节第一拍为重音。', 'Look-ahead scheduling for low jitter; the first beat of each bar is accented.'],
  'synth.tempo': ['速度', 'Tempo'],
  'synth.beats': ['每小节拍数', 'Beats per bar'],
  'synth.binaural': ['双耳节拍', 'Binaural beats'],
  'synth.binauralHint': ['左右声道相差 Δ Hz 的纯音，需要佩戴耳机才能感知差频；不同频段可对应放松、专注或清醒状态。', 'Pure tones with a Δ Hz difference between left and right; headphones are required to perceive the beat.'],
  'synth.carrier': ['载波', 'Carrier'],
  'synth.focusBackground': ['作为专注背景声', 'Focus background sound'],
  'synth.focusBackgroundHint': ['开启后，专注计时运行时会自动开始合成声场，专注停止或切到休息时自动停止；若你已手动开启则不会被强制关闭。', 'When enabled, the synth starts automatically while a focus timer runs and stops when focus stops or switches to break; manually-started playback is left alone.'],
  'synth.footerHint': ['Synth 遵循音效总开关；所有声音均在浏览器本地实时合成，不发出网络请求。', 'Synth respects the master sound switch; all audio is synthesized locally in the browser with zero network requests.'],

  // ─── Orbit ───
  'orbit.title': ['习惯轨道', 'Orbit'],
  'orbit.desc': ['把想坚持的小事放进轨道：每日打卡、连续天数、12 周热力图、每周目标与完成率；还可以设置专注满 N 分钟自动打卡。', 'Put small habits on orbit: daily check-ins, streaks, 12-week heatmaps, weekly goals and completion rates — with automatic check-in once daily focus minutes reach a threshold.'],
  'orbit.habits': ['习惯总数', 'Habits'],
  'orbit.todayDone': ['今日已完成', 'Done today'],
  'orbit.autoFocusNote': ['与专注联动', 'Focus-linked habits'],
  'orbit.autoFocusHint': ['给习惯设置「专注 ≥ N 分钟自动打卡」后，当天专注历史达到阈值会自动完成打卡，不需要再手动点一次。', 'Set “auto check-in after N focus minutes” and the habit checks in automatically once today’s focus history reaches the threshold.'],
  'orbit.icon': ['图标', 'Icon'],
  'orbit.namePlaceholder': ['新的习惯，如 喝水 / 阅读 / 运动…', 'New habit, e.g. water / reading / exercise…'],
  'orbit.weeklyGoal': ['每周目标', 'Weekly goal'],
  'orbit.daysUnit': ['天', 'd'],
  'orbit.autoFocus': ['自动打卡', 'Auto check-in'],
  'orbit.autoOff': ['关闭', 'Off'],
  'orbit.add': ['添加习惯', 'Add habit'],
  'orbit.empty': ['还没有习惯 — 从每天一件小事开始吧', 'No habits yet — start with one small daily thing'],
  'orbit.streak': ['连续', 'Streak'],
  'orbit.weekProgress': ['本周', 'This week'],
  'orbit.total': ['累计', 'Total'],
  'orbit.autoBadge': ['专注', 'Focus'],
  'orbit.checked': ['已打卡', 'Done'],
  'orbit.checkin': ['今日打卡', 'Check in'],
  'orbit.edit': ['编辑习惯', 'Edit habit'],
  'orbit.save': ['保存', 'Save'],
  'orbit.cancel': ['取消', 'Cancel'],
  'orbit.delete': ['删除习惯', 'Delete habit'],
  'orbit.deleteConfirm': ['删除这个习惯及其所有打卡记录？该操作不可恢复。', 'Delete this habit and all its check-in history? This cannot be undone.'],
  'orbit.thisWeek': ['本周', 'Week'],
  'orbit.heatmap': ['习惯热力图', 'Habit heatmap'],
  'orbit.heatmapHint': ['最近 84 天 · 高亮为已打卡', 'Last 84 days · highlighted = checked in'],

  // ─── Prism ───
  'prism.title': ['光场实验室', 'Prism'],
  'prism.desc': ['可调参数的粒子网络与流体光场生成器，支持全屏展示与导出 PNG；用几组滑杆调出属于你的光。', 'A parameter-driven particle network and fluid light field generator with fullscreen mode and PNG export — tune your own light with a few sliders.'],
  'prism.particles': ['粒子网络', 'Particles'],
  'prism.fluid': ['流体光场', 'Fluid'],
  'prism.count': ['密度', 'Density'],
  'prism.speed': ['速度', 'Speed'],
  'prism.size': ['尺寸', 'Size'],
  'prism.hue': ['色相', 'Hue'],
  'prism.glow': ['发光', 'Glow'],
  'prism.trails': ['拖尾', 'Trails'],
  'prism.presets': ['预设', 'Presets'],
  'prism.presetNebula': ['星云', 'Nebula'],
  'prism.presetAurora': ['极光', 'Aurora'],
  'prism.presetStardust': ['星尘', 'Stardust'],
  'prism.presetEmber': ['余烬', 'Ember'],
  'prism.randomize': ['随机化', 'Randomize'],
  'prism.reset': ['重置', 'Reset'],
  'prism.fullscreen': ['全屏展示', 'Fullscreen'],
  'prism.exitFullscreen': ['退出全屏', 'Exit fullscreen'],
  'prism.exportPng': ['导出 PNG', 'Export PNG'],
  'prism.exported': ['PNG 已导出', 'PNG exported'],
  'prism.exportError': ['导出失败', 'Export failed'],
  'prism.hint': ['粒子模式可调密度 / 速度 / 尺寸 / 色相 / 发光 / 拖尾；流体模式生成连续流线。离开视口或页面隐藏时自动暂停以节省电量，减少动效偏好下保持静态画面。', 'Particles mode adjusts density, speed, size, hue, glow and trails; fluid mode draws flowing streamlines. Animation pauses off-screen or when the tab is hidden, and respects reduced-motion.'],

  // ─── Shell settings ───
  'shell.mobileBarTitle': ['手机底部栏', 'Mobile bar'],
  'shell.mobileBarHint': ['自定义手机底部 4 个快捷入口；若选择的入口已在其他槽位，会自动互换，桌面端不显示底部栏。', 'Customize the four shortcuts in the mobile bottom bar; selecting an item already in another slot swaps them. Hidden on desktop.'],
  'shell.mobileBarReset': ['恢复默认底部栏', 'Reset mobile bar'],
  'shell.slot': ['槽位', 'Slot'],
  'shell.resetTitle': ['按模块重置数据', 'Reset data by module'],
  'shell.resetHint': ['只清除所选模块的本地数据与设置，重置后页面会自动刷新；其他模块不受影响。', 'Clears only the selected module’s local data and settings; the page reloads after reset and other modules stay intact.'],
  'shell.resetConfirm': ['确定重置该模块的数据？该操作不可恢复（音乐模块会同时清空 IndexedDB 本地曲库）。', 'Reset this module’s data? This cannot be undone (the music reset also clears the IndexedDB local library).'],
  'shell.resetDone': ['已重置，正在刷新…', 'Reset complete, reloading…'],
  'shell.resetNotes': ['重置速记', 'Reset Notes'],
  'shell.resetFocus': ['重置专注', 'Reset Focus'],
  'shell.resetTasks': ['重置任务', 'Reset Tasks'],
  'shell.resetOrbit': ['重置习惯', 'Reset Orbit'],
  'shell.resetSynth': ['重置合成器', 'Reset Synth'],
  'shell.resetMusic': ['重置音乐', 'Reset Music'],
  'shell.resetAmbient': ['重置环境与场景', 'Reset Ambient'],
  'shell.resetPrism': ['重置光场', 'Reset Prism'],
  'shell.resetSound': ['重置声音设置', 'Reset Sound'],
  'shell.resetChronos': ['重置时间与世界时钟', 'Reset Chronos'],
  'cmd.synthOn': ['合成声场 · 开始演奏', 'Synth · Start'],
  'cmd.synthOff': ['合成声场 · 停止', 'Synth · Stop'],
  'cmd.newTask': ['新建任务', 'New task'],
  'cmd.resetLayout': ['恢复默认布局（显示全部模块）', 'Reset layout (show all modules)'],
  'shell.resetLayout': ['重置布局与底部栏', 'Reset layout & bar'],
  'shell.resetShell': ['重置命令与终端历史', 'Reset command history'],

  // ─── Ambient ───
  'ambient.title': ['环境 · 调谐你的信号台', 'Ambient · Tune your station'],
  'ambient.desc': ['切换配色、渲染方案、画质与音频律动，播放真实自然录音噪声，调整模块布局，备份数据或分享主题 —— 双端偏好自动保存。', 'Tune accent, render mode, quality and audio reactivity, play real ambient recordings, reorder modules, back up data or share a theme — saved on both phone and desktop.'],
  'ambient.accent': ['信号色', 'Accent'],
  'ambient.coverAccent': ['封面取色', 'Cover color'],
  'ambient.coverAccentOn': ['封面取色已启用（Monet/HCT）', 'Cover color active (Monet/HCT)'],
  'ambient.coverFallback': ['当前封面色彩偏灰或尚未加载，暂用预设强调色', 'Cover too neutral or not loaded — using preset accent'],
  'ambient.customAccent': ['自定义色', 'Custom'],
  'ambient.customAccentHint': ['点击打开颜色选择器，自动生成整套强调色变量', 'Click to pick a color; generates the full accent palette'],
  'ambient.customAccentOn': ['自定义强调色已启用', 'Custom accent active'],
  'ambient.useCustomAccent': ['使用自定义色', 'Use custom color'],
  'ambient.scenes': ['场景预设', 'Scenes'],
  'ambient.scenesHint': ['极简 / 霓虹 / 极光 / 静谧 / 省电一键切换；也可把当前配色、渲染、画质与动效保存成自己的场景。', 'Switch between minimal, neon, aurora, quiet and power-saving presets, or save the current palette, renderer, quality and motion as your own scene.'],
  'ambient.sceneMinimal': ['极简', 'Minimal'],
  'ambient.sceneMinimalDesc': ['低密度粒子 · 无网格扫描线', 'Light particles · no grid or scanline'],
  'ambient.sceneNeon': ['霓虹', 'Neon'],
  'ambient.sceneNeonDesc': ['品红强调色 · 流体光场 · 高清', 'Magenta accent · fluid field · high quality'],
  'ambient.sceneAurora': ['极光', 'Aurora'],
  'ambient.sceneAuroraDesc': ['青色强调色 · 极光光幕 · 无网格', 'Cyan accent · aurora curtains · no grid'],
  'ambient.sceneQuiet': ['静谧', 'Quiet'],
  'ambient.sceneQuietDesc': ['青色强调色 · 温和粒子 · 关律动', 'Cyan accent · gentle particles · no audio reactive'],
  'ambient.scenePower': ['省电', 'Power save'],
  'ambient.scenePowerDesc': ['最低画质与粒子密度 · 关闭动效', 'Lowest quality and density · motion off'],
  'ambient.sceneSave': ['保存当前场景', 'Save current scene'],
  'ambient.sceneNamePlaceholder': ['给当前场景起个名字…', 'Name this scene…'],
  'ambient.sceneDelete': ['删除场景', 'Delete scene'],
  'ambient.copyConfig': ['复制视觉配置', 'Copy visual config'],
  'ambient.configCopied': ['视觉配置 JSON 已复制', 'Visual config JSON copied'],
  'ambient.configCopyError': ['复制失败', 'Copy failed'],
  'ambient.density': ['粒子密度', 'Density'],
  'ambient.densityHint': ['降低密度可提升移动端流畅度。当前在移动端会自动减半。流体光场模式下，该值控制流速与强度。', 'Lower density improves mobile smoothness. Halved automatically on mobile. In fluid mode, controls flow speed and intensity.'],
  'ambient.render': ['渲染方案', 'Render'],
  'ambient.renderHint': ['粒子网络为 Canvas 2D 互动连线；流体光场使用 WebGL FBM 噪声合成；极光幕用 Canvas 2D 叠加流动光带。三者均支持音频律动，移动端自动降级为低分辨率版本。', 'Particles use Canvas 2D links; Fluid uses WebGL FBM noise; Aurora layers flowing Canvas 2D light curtains. All react to audio and auto-downgrade to low-res on mobile.'],
  'ambient.grid': ['网格底纹', 'Grid'],
  'ambient.gridHint': ['细密网格为画面增添工程感与纵深。', 'Fine grid adds engineering depth to the canvas.'],
  'ambient.scanline': ['扫描线', 'Scanline'],
  'ambient.scanlineHint': ['微妙的扫描光带，致敬 CRT 显示器的复古质感。', 'Subtle scan band, homage to CRT displays.'],
  'ambient.sound': ['信号音', 'Sound'],
  'ambient.soundHint': ['合成式音效：按钮点击、面板开关、计时器完成、主题色切换。无音频文件，零额外加载。', 'Synthesized SFX: clicks, panel toggles, timer finish, accent switch. No audio files, zero extra load.'],
  'ambient.soundVolume': ['音效音量', 'SFX Volume'],
  'ambient.particles': ['粒子网络', 'Particles'],
  'ambient.particlesDesc': ['Canvas 2D · 鼠标互动连线', 'Canvas 2D · Mouse-linked nodes'],
  'ambient.fluid': ['流体光场', 'Fluid Field'],
  'ambient.fluidDesc': ['WebGL · FBM 噪声星云', 'WebGL · FBM noise nebula'],
  'ambient.aurora': ['极光幕', 'Aurora'],
  'ambient.auroraDesc': ['Canvas 2D · 流动光带', 'Canvas 2D · flowing light curtains'],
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
  'music.seek': ['播放进度', 'Seek'],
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
  'music.vizMirror': ['镜像', 'Mirror'],
  'music.vizRings': ['圆环', 'Rings'],
  'music.vizAurora': ['极光', 'Aurora'],
  'music.vizDots': ['点阵', 'Dots'],
  'music.wordLyrics': ['逐字', 'WORD'],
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
  'music.tools': ['音效与歌词工具', 'Audio & lyric tools'],
  'music.eq': ['均衡器', 'Equalizer'],
  'music.eqLow': ['低频', 'LOW'],
  'music.eqMid': ['中频', 'MID'],
  'music.eqHigh': ['高频', 'HIGH'],
  'music.reset': ['重置', 'Reset'],
  'music.speed': ['播放速度', 'Playback speed'],
  'music.abLoop': ['A-B 循环', 'A-B loop'],
  'music.abPointA': ['设 A 点', 'Set A'],
  'music.abPointB': ['设 B 点', 'Set B'],
  'music.clear': ['清除', 'Clear'],
  'music.abHint': ['先设 A 点，再在更靠后的位置设 B 点；播放到 B 会自动跳回 A。', 'Set A first, then B later; playback jumps from B back to A.'],
  'music.lyricOffset': ['歌词偏移', 'Lyric offset'],
  'music.lyricOffsetHint': ['正值让歌词延后显示，负值让歌词提前显示；影响逐字歌词与双击跳转。', 'Positive delays lyrics, negative advances them; applies to word sync and double-click seek.'],
  'music.onlyFavorites': ['仅收藏', 'Only favorites'],
  'music.searchPlaceholder': ['搜索曲目、艺人、专辑…', 'Search title, artist, album…'],
  'music.searchEmpty': ['没有匹配的曲目', 'No matching tracks'],
  'music.clearSearch': ['清除搜索', 'Clear search'],
  'music.favoritesEmpty': ['还没有收藏曲目，点击曲目右侧的星标即可收藏', 'No favorite tracks yet — tap the star beside a track'],
  'music.searchHint': ['按标题、艺人、专辑或文件名筛选当前列表；与「仅收藏」可叠加使用', 'Filters the current list by title, artist, album or file name; works together with Only favorites'],
  'music.favorite': ['收藏', 'Favorite'],
  'music.unfavorite': ['取消收藏', 'Unfavorite'],
  'music.deleteLocal': ['删除这首本地曲目', 'Delete this local track'],
  'music.deleteLocalConfirm': ['从本地曲库删除这首曲目？该操作不可恢复。', 'Delete this track from the local library? This cannot be undone.'],

  // ─── Nav ───
  'nav.about': ['关于', 'About'],
  'nav.cmd': ['命令', 'Cmd'],
  'nav.lang': ['语言', 'Lang'],
  'nav.skip': ['跳到主要内容', 'Skip to main content'],
  'nav.top': ['顶部', 'Top'],
  'nav.chronos': ['时间', 'Time'],
  'nav.pulse': ['系统', 'System'],
  'nav.notes': ['速记', 'Notes'],
  'nav.focus': ['专注', 'Focus'],
  'nav.ambient': ['环境', 'Ambient'],
  'nav.tasks': ['任务', 'Tasks'],
  'nav.synth': ['合成声场', 'Synth'],
  'nav.orbit': ['习惯轨道', 'Orbit'],
  'nav.prism': ['光场实验室', 'Prism'],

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
  'cmd.bgToAurora': ['背景 · 切换为极光幕', 'Background · Switch to Aurora'],
  'cmd.langToEn': ['语言 · 切换为英文', 'Language · Switch to English'],
  'cmd.langToZh': ['语言 · 切换为中文', 'Language · Switch to Chinese'],
  'cmd.exec': ['执行', 'Run'],
  'cmd.navigate': ['导航', 'Navigate'],
  'cmd.searchHistory': ['最近搜索', 'Recent searches'],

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

  // ─── MobileBar ───
  'mobile.bar': ['底部快捷栏', 'Bottom shortcuts'],
  'mobile.music': ['音乐', 'Music'],

  // ─── Music v0.6 ───
  'music.shuffle': ['随机播放', 'Shuffle'],
  'music.repeat': ['循环模式', 'Repeat'],
  'music.repeatOff': ['不循环', 'Repeat off'],
  'music.repeatAll': ['列表循环', 'Repeat all'],
  'music.repeatOne': ['单曲循环', 'Repeat one'],
  'music.queue': ['播放队列', 'Queue'],
  'music.addQueue': ['加入队列', 'Add to queue'],
  'music.removeQueue': ['移出队列', 'Remove from queue'],
  'music.queueEmpty': ['队列为空，播放任意曲目即可开始', 'Queue is empty — play a track to start'],
  'music.sleepTimer': ['睡眠定时器', 'Sleep timer'],
  'music.sleepOff': ['关闭', 'Off'],

  // ─── Focus v0.7 ───
  'focus.fullscreen': ['全屏专注', 'Fullscreen focus'],
  'focus.exitFullscreen': ['退出全屏', 'Exit fullscreen'],
  'focus.today': ['今日专注', 'Today'],
  'focus.streak': ['连续打卡', 'Streak'],
  'focus.history': ['专注热力图 · 最近 12 周', 'Focus heatmap · last 12 weeks'],
  'focus.heatmapHint': ['每天专注时间越长，色块越亮', 'Brighter cells mean more focus time that day'],
  'focus.finishedTitle': ['专注完成', 'Focus complete'],
  'focus.finishedDesc': ['下一段休息或专注，准备好了吗？', 'Ready for the next round?'],

  // ─── Notes v0.7 ───
  'notes.search': ['搜索速记', 'Search notes'],
  'notes.noMatch': ['没有匹配的速记', 'No matching notes'],
  'notes.preview': ['Markdown', 'Markdown'],
  'notes.edit': ['编辑', 'Edit'],
  'notes.save': ['保存', 'Save'],
  'notes.cancel': ['取消', 'Cancel'],
  'notes.pin': ['置顶', 'Pin'],
  'notes.unpin': ['取消置顶', 'Unpin'],
  'notes.voiceStart': ['语音输入', 'Voice input'],
  'notes.voiceStop': ['停止语音输入', 'Stop voice input'],

  // ─── Ambient v0.9 / v1.0 ───
  'ambient.quality': ['画质', 'Quality'],
  'ambient.qualityHigh': ['高清', 'High'],
  'ambient.qualityBalanced': ['均衡', 'Balanced'],
  'ambient.qualityLow': ['省电', 'Low'],
  'ambient.qualityHint': ['手机默认均衡；省电档会降低粒子数与渲染分辨率，减轻发热耗电。', 'Balanced by default on phones; Low reduces particles and render resolution to save battery.'],
  'ambient.audioReactive': ['音频律动', 'Audio reactive'],
  'ambient.audioReactiveHint': ['播放音乐时让粒子/流体随低频起伏（可随时关闭）。', 'Let particles or fluid pulse with bass while music plays.'],
  'ambient.hud': ['性能 HUD', 'Performance HUD'],
  'ambient.hudHint': ['显示 FPS、画质档位、背景模式与音频律动状态。', 'Show FPS, quality, background mode and audio reactivity.'],
  'ambient.noise': ['环境噪声', 'Ambient noise'],
  'ambient.noiseOff': ['关闭', 'Off'],
  'ambient.noiseWhite': ['白噪声', 'White'],
  'ambient.noisePink': ['粉噪声', 'Pink'],
  'ambient.noiseBrown': ['棕噪声', 'Brown'],
  'ambient.noiseRain': ['雨声', 'Rain'],
  'ambient.noisePlaying': ['自然录音正在播放', 'Ambient recording active'],
  'ambient.noiseVolume': ['噪声音量', 'Noise volume'],
  'ambient.noiseHint': ['真实录音循环：白噪声·空调外机、粉噪声·溪流、棕噪声·海浪、雨声·窗边，来自 Wikimedia Commons 的 CC0 / CC BY / 公有领域素材；支持主 / 副两层混合与淡入淡出，离线可用。', 'Real recording loops: white = outdoor AC, pink = brook, brown = ocean waves, rain = rain on a window — Wikimedia Commons CC0 / CC BY / public-domain sources. Primary and secondary layers mix with smooth fades and work offline.'],
  'ambient.noiseSecond': ['第二层噪声', 'Second noise layer'],
  'ambient.noiseMix': ['混合比例', 'Mix'],
  'ambient.noiseMutedHint': ['音效总开关已关闭：开启后才能听到环境噪声。', 'Master sound is off — enable it to hear ambient noise.'],

  // ─── Layout ───
  'layout.title': ['模块布局', 'Layout'],
  'layout.reset': ['重置', 'Reset'],
  'layout.hint': ['用上下按钮调整模块顺序，点击眼睛隐藏/显示；两端通用并自动保存。', 'Reorder modules with arrows and hide/show with the eye button — persisted on both phone and desktop.'],
  'layout.moveUp': ['上移', 'Move up'],
  'layout.moveDown': ['下移', 'Move down'],
  'layout.show': ['显示模块', 'Show module'],
  'layout.hide': ['隐藏模块', 'Hide module'],

  // ─── Data & Theme ───
  'data.title': ['数据备份', 'Backup'],
  'data.hint': ['导出笔记、专注历史、播放器设置、布局与主题为 JSON；导入会替换当前本地数据并刷新。', 'Export notes, focus history, player settings, layout and theme as JSON; import replaces local data and reloads.'],
  'data.export': ['导出备份', 'Export'],
  'data.import': ['导入备份', 'Import'],
  'data.exported': ['已导出', 'Exported'],
  'data.imported': ['已导入，即将刷新', 'Imported, reloading'],
  'data.exportError': ['导出失败', 'Export failed'],
  'data.importError': ['导入失败：文件格式不正确', 'Import failed: invalid backup file'],
  'data.importQuota': ['导入失败：存储空间不足，已恢复原来的数据', 'Import failed: storage quota exceeded; original data restored'],
  'data.importConfirm': ['导入会覆盖当前所有本地数据，确定继续吗？', 'Importing replaces all current local data. Continue?'],

  // ─── ErrorBoundary ───
  'error.title': ['页面渲染出错了', 'Something went wrong while rendering'],
  'error.section': ['模块加载失败', 'Module failed to render'],
  'error.desc': ['可能是本地数据异常导致的。可以先重试；若仍失败，可重新加载页面或重置布局（不会删除速记、任务等数据）。', 'This may be caused by invalid local data. Try again first; if it persists, reload the page or reset the layout (your notes, tasks and other data are kept).'],
  'error.retry': ['重试', 'Try again'],
  'error.reload': ['重新加载', 'Reload'],
  'error.resetLayout': ['重置布局', 'Reset layout'],
  'theme.title': ['主题分享', 'Theme share'],
  'theme.hint': ['把当前配色、密度、背景与画质打包成链接；发给朋友打开即可套用（不包含笔记等隐私数据）。', 'Bundle current accent, density, background and quality into a link; opening it applies the theme (no personal data included).'],
  'theme.copy': ['复制主题链接', 'Copy theme link'],
  'theme.copied': ['主题链接已复制', 'Theme link copied'],
  'theme.copyError': ['复制失败，请手动复制', 'Copy failed'],
  'theme.qr': ['二维码分享', 'QR share'],
  'theme.qrHint': ['用另一台手机扫码，或把链接复制到电脑浏览器打开即可套用主题。', 'Scan with another phone or open the link on desktop to apply the theme.'],

  // ─── CommandPalette v0.8 ───
  'cmd.hudOn': ['开启 · 性能 HUD', 'Enable · Performance HUD'],
  'cmd.hudOff': ['关闭 · 性能 HUD', 'Disable · Performance HUD'],
  'cmd.reactiveOn': ['开启 · 音频律动', 'Enable · Audio reactive'],
  'cmd.reactiveOff': ['关闭 · 音频律动', 'Disable · Audio reactive'],
  'cmd.focus25': ['专注 · 开始 25 分钟', 'Focus · Start 25 minutes'],
  'cmd.focusToggle': ['专注 · 开始 / 暂停', 'Focus · Start / Pause'],
  'cmd.newNote': ['速记 · 新建', 'Notes · New note'],
  'cmd.musicToggle': ['音乐 · 播放 / 暂停', 'Music · Play / Pause'],
  'cmd.musicNext': ['音乐 · 下一首', 'Music · Next'],
  'cmd.musicPrev': ['音乐 · 上一首', 'Music · Previous'],
  'cmd.exportData': ['数据 · 导出备份', 'Data · Export backup'],
  'cmd.help': ['快捷键帮助', 'Keyboard shortcuts'],

  // ─── Terminal ───
  'terminal.title': ['交互终端', 'Interactive terminal'],
  'terminal.hint': ['桌面输入命令，手机点下方快捷命令', 'Type commands on desktop or tap chips on mobile'],
  'terminal.placeholder': ['输入命令，如 focus 25 / accent cyan', 'Type a command, e.g. focus 25 / accent cyan'],
  'terminal.input': ['终端命令输入', 'Terminal command input'],
  'terminal.chipNote': ['note', 'note'],
  'terminal.chipNoteText': ['一条新想法', 'a new idea'],

  // ─── ShortcutHelp ───
  'help.title': ['快捷键', 'Shortcuts'],
  'help.cmdK': ['打开 / 关闭命令面板', 'Open / close command palette'],
  'help.cmdI': ['打开关于弹窗', 'Open About dialog'],
  'help.cmdL': ['切换中英文', 'Toggle language'],
  'help.cmdEnter': ['在速记输入框中发送', 'Send a note while editing'],
  'help.question': ['打开 / 关闭快捷键帮助', 'Open / close this help'],
  'help.esc': ['关闭当前弹层 / 退出全屏', 'Close current dialog / exit fullscreen'],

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
