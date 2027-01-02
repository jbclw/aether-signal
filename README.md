# AETHER · 信号台

> 一座纯前端的未来信号台 —— 时间、系统、思绪与专注，皆在一束光中流转。

AETHER 是一个「炫技型」前端展示站：用极少量实用功能，承载顶级的视觉设计、动效与工程质量。打开第一秒即有视觉冲击，滚动之间各模块次第展开。

> 开源仓库：[github.com/jbclw/aether-signal](https://github.com/jbclw/aether-signal) · [Releases](https://github.com/jbclw/aether-signal/releases)

- 纯前端 · 无后端 · 无追踪 · 无 Cookie
- 数据仅存于本地浏览器（localStorage / IndexedDB 本地曲库）
- 本地数据容错：速记、专注时长 / 历史 / 轮次、时区列表在读取时清洗非法条目；模块级与整页渲染错误边界提供重试 / 重新加载 / 重置布局，单个模块异常不再导致整页白屏
- 响应式 · 自定义光标 · 命令面板 · 可访问性降级
- PWA 离线可用 · 可安装到桌面/主屏
- WebAudio 音效与合成器 + 本机真实自然录音噪声 + 可自选环境背景音乐
- 中英 i18n 完整切换（保留混排美学 · 默认跟随浏览器语言）
- 音乐播放器浮层：无损 FLAC / 标签解析 / 频谱可视化 / 歌词同步 / 自动扫描目录
- **Hero 音乐可视化背景**：首屏背景与标题光晕随音频呼吸（仅播放时激活，可独立开关）
- **Focus 自定义时长**：番茄钟支持 1-180 分钟自定义输入（Enter / 失焦 / 应用按钮三种提交方式）
- **本地文件播放**：支持打开文件夹或添加文件，播放其他目录中的音乐，自动匹配同名 .lrc 歌词，与扫描曲目共存
- **手机 / 桌面双端适配**：手机底部快捷栏、安全区与 16px 输入防缩放、手机端音乐浮层下滑关闭；桌面端悬浮迷你专注计时器、快捷键与键盘完整可达
- **音乐增强**：曲目库实时搜索（标题 / 艺人 / 专辑 / 文件名，可与仅收藏叠加）、播放队列（手动移出的曲目不会被自动加回）/ 随机播放 / 列表循环 / 单曲循环 / 睡眠定时器（前台淡出暂停，切后台 / 锁屏时到点直接暂停）/ MediaSession 锁屏与系统媒体控制 / IndexedDB 本地曲库持久化
- **专注增强**：全屏专注模式、屏幕常亮（Wake Lock）、系统通知、标签页倒计时、刷新 / 重开 PWA 后恢复进行中或暂停的专注会话（关闭期间到点自动补记本轮与任务归属）、12 周专注热力图、连续打卡、关联任务（中途切换任务时按实际投入分段归属时长）、自动番茄循环、每日目标、结束总结与噪声快捷开关
- **Tasks 任务台**：任务增删改、可选备注（可被搜索）、优先级、截止日期、每天 / 每周 / 每月循环任务（完成后自动生成下一次）、全部 / 待完成 / 已完成筛选与关键词搜索、桌面拖拽 / 手机上下移排序、一键开始专注并累计任务专注时长
- **Hero 状态条**：今日专注、连续打卡、速记数量、正在播放、待办任务、今日习惯；卡片可点击直达对应模块，随时间段的问候与快捷操作
- **速记增强**：搜索高亮、#标签筛选、编辑、置顶、Markdown 预览、回收站与撤销删除、草稿自动保存、字数统计、导出全部 Markdown、语音输入；支持 PWA 系统分享收集文字
- **时间工具**：世界时钟（增删时区）、秒表（计次）、倒计时（提示音 + 系统通知 + 刷新 / 重开 PWA 后恢复进度、「已结束」标记）、全屏时钟、Unix 时间戳复制
- **系统诊断**：电池、存储配额、WebGL GPU、媒体设备数量、诊断复制 / 导出；终端支持历史命令 ↑↓ 与 Tab 补全
- **交互终端**：桌面输入命令，手机点快捷命令 chips；支持 ↑↓ 历史命令与 Tab 补全，覆盖专注、任务、速记、主题色、背景、语言、音乐、噪声、睡眠定时器、导出等
- **音频律动与自然噪声**：粒子 / 流体随音乐低频律动；白噪声（空调外机风声）、粉噪声（溪流）、棕噪声（海浪）、雨声（窗边雨）全部改用 Wikimedia Commons 的 CC0 / CC BY / 公有领域真实录音，裁剪为无缝循环并统一响度；支持主 / 副两层混合与淡入淡出、离线缓存（素材与许可见 [public/noises/SOURCES.md](public/noises/SOURCES.md)）
- **Synth · 合成声场**：纯 WebAudio 和弦 Pad、节拍器、双耳节拍，内置晨雾 / 深空 / 夜航三个音色预设；可调根音 / 音阶 / 和弦进行 / 速度 / 音量；桌面键盘与手机触控垫弹奏，可作为专注背景声自动启停
- **Ambient 场景**：极简 / 霓虹 / 静谧 / 省电预设，保存自定义场景、自定义强调色取色器、一键复制视觉配置 JSON
- **Orbit · 习惯轨道**：自定义习惯（图标 / 每周目标 / 自动打卡分钟数）、每日打卡、连续天数、本周完成率、12 周热力图；专注满 N 分钟自动打卡
- **Prism · 光场实验室**：可调参数的粒子网络 / 流体光场，内置星云 / 极光 / 星尘 / 余烬四个预设，支持随机化、全屏展示与 PNG 导出
- **视觉与动效打磨**：新增极光幕背景（Canvas 2D 流动光带，与粒子 / 流体三种渲染方案可切换，切换时淡入淡出过渡）、玻璃面板光标跟随高光、章节标题流光与脉冲点；全部尊重「减少动态」偏好并随主题色变化
- **Shell 个性化**：命令面板搜索历史与拼音首字母匹配、快捷开始 / 停止合成声场与新建任务、恢复默认布局（显示全部模块）、手机底部栏 4 个槽位自定义、按模块重置数据（含声音设置与时间工具）
- **性能优化**：标签解析库按需懒加载（主包 raw 1,174,651 B → 770,961 B，gzip 319,409 B → 223,995 B）、离屏模块 `content-visibility` 延迟布局绘制、背景画布 memo 化、粒子连线空间网格 + 分档批量描边、Shell 与高频 focus / music 状态解耦、音乐播放时间与专注倒计时拆入独立时间 Context
- **个性化与数据**：低 / 均衡 / 高画质档位、性能 HUD、模块排序与隐藏、JSON 数据导出 / 导入备份、主题链接与二维码分享
- **PWA 快捷方式与分享目标**：长按图标直达速记 / 专注 / 音乐 / 新建任务 / 习惯打卡 / 合成声场 / 光场实验室；从系统分享面板把文字保存为速记

---

## ✨ 功能模块

| # | 模块 | 说明 |
|---|------|------|
| 00 | **Hero** | 全屏主视觉，动态粒子场 + 自定义光标 + 入场动画 |
| 01 | **Chronos · 时间** | 毫秒级本地时钟、秒针光环、12/24h 切换；世界时钟、秒表（计次）、倒计时、全屏时钟、Unix 时间戳复制 |
| 02 | **Pulse · 系统** | 浏览器/设备/网络/电池/存储/GPU/媒体设备诊断，零网络请求、全部本地解析；诊断复制与导出；**交互式终端**（历史命令 / Tab 补全 / 手机 chips） |
| 03 | **Notes · 速记** | 随手记录，本地持久；搜索高亮 / #标签筛选 / 编辑 / 置顶 / 回收站与撤销 / 草稿自动保存 / 字数统计 / Markdown 预览与导出 / 语音输入；⌘/Ctrl+Enter 发送 |
| 04 | **Focus · 专注** | 番茄钟，光环推进，**1-180 分钟自定义时长**；全屏专注、通知、常亮、热力图与连续打卡；关联 Tasks 任务并累计专注时长、自动循环、每日目标、结束总结、噪声快捷开关 |
| 05 | **Ambient · 环境** | 信号色 / 封面取色 / 自定义色、场景预设（极简 / 霓虹 / 极光 / 静谧 / 省电）与保存、三种渲染方案（粒子 / 流体 / 极光）、画质档位、音频律动、双层自然录音噪声、HUD、模块布局、数据备份、主题分享、复制视觉配置 |
| 06 | **Tasks · 任务台** | 任务增删改、可选备注、优先级、截止日期、循环任务（每天 / 每周 / 每月）、状态筛选与关键词搜索、完成状态，桌面拖拽 / 手机上下移排序，一键用任务开始专注并累计专注时长 |
| 07 | **Synth · 合成声场** | WebAudio 和弦 Pad / 节拍器 / 双耳节拍；晨雾 / 深空 / 夜航预设；音阶、和弦进行、速度、音量可调；桌面键盘 + 手机触控垫；可随专注自动作为背景声 |
| 08 | **Orbit · 习惯轨道** | 自定义习惯、每日打卡、连续天数、本周 7 天、12 周热力图、每周目标与完成率；专注满 N 分钟自动打卡 |
| 09 | **Prism · 光场实验室** | 粒子网络 / 流体光场可调参数（密度 / 速度 / 尺寸 / 色相 / 发光 / 拖尾），星云 / 极光 / 星尘 / 余烬预设，随机化、重置、全屏展示与 PNG 导出 |
| ⌘K | **Command Palette** | 全局命令面板：跳转、换色、开关、关于、语言、音乐、专注、速记、帮助与导出；支持最近使用、搜索历史与拼音首字母匹配 |
| ⌘I | **About · 关于** | 关于作者弹窗：简介 + 联系方式（邮箱 / QQ / Bilibili） |
| ⌘L | **Language · ZH/EN** | 中英切换：顶栏按钮 / ⌘L 快捷键 / 命令面板「语言」命令，默认跟随浏览器 |
| MUSIC | **Music Deck** | 右侧浮层（手机全屏可下滑关闭）：**无损 FLAC** / 标签解析 / 七种频谱可视化 / 逐字歌词 / 均衡器与倍速 / A-B 循环 / 收藏 / 队列 / 睡眠定时器 / MediaSession / IndexedDB 本地曲库 / Hero 可视化驱动 |
| TERM | **Terminal** | Pulse 底部交互终端：focus / note / task / accent / bg / play / noise / sleep / export 等命令，支持 ↑↓ 历史与 Tab 补全，双端均可使用 |
| MOBILE | **Mobile Bar** | 手机底部固定快捷栏：默认命令 / 音乐 / 速记 / 专注，4 个槽位可在 Ambient 的 Shell 设置中自定义，桌面隐藏 |
| ⌘? | **Shortcut Help** | 按 `?` 或命令面板查看全部快捷键 |

## 🎨 设计语言

- **基调**：深空近黑底（#050609）+ 电光青柠签名色（#C6FF3D）
- **配色**：4 套预设强调色（Lime / Cyan / Magenta / Amber）+ 封面取色（Monet/HCT）+ 自定义取色器，主色 ≤ 3 种
- **字体**：Unbounded（展示）× Manrope（正文）× JetBrains Mono（技术读数）
- **质感**：玻璃拟态、四角标记、网格底纹、CRT 扫描线、噪点叠层
- **动效**：粒子网络互动、磁吸按钮、3D 倾斜卡、滚动揭示、磁吸光标、**段落转场（View Transitions）**

## 🛠 技术栈

- **框架**：React 18 + TypeScript
- **构建**：Vite 5
- **样式**：Tailwind CSS 3 + CSS 变量（运行时主题切换）
- **动效**：Framer Motion + View Transitions API（段落转场）
- **图标**：lucide-react
- **背景**：双渲染方案可切换 —— Canvas 2D 粒子网络 / WebGL FBM 流体光场（自研，无三方依赖）
- **音效**：WebAudio API 合成（按钮点击 / 面板开关 / 计时完成 / 换色，零音频文件）
- **音乐**：HTML5 Audio + `music-metadata-browser` 流式标签解析 + Web Audio API 频谱可视化，支持 FLAC/MP3/WAV/OGG/M4A/APE/Opus 等；IDB 持久化本地曲库、MediaSession 系统媒体控制
- **歌词**：自建 LRC 解析器（`lib/lrc.ts`），支持外置 `.lrc` 文件、内嵌歌词、offset、纯文本歌词与 Enhanced LRC `<mm:ss.xx>` 逐字时间轴
- **合成器**：`SynthProvider` 纯 WebAudio 实时合成（锯齿波 Pad + 低通滤波、前瞻调度节拍器、StereoPanner 双耳节拍），设置持久化，无音频文件
- **自然噪声**：四个 `public/noises/*.mp3` 本地循环录音由 `SoundProvider` 按需 fetch → `decodeAudioData` → 缓存为 `AudioBuffer`，主 / 副两层独立循环播放并支持淡入淡出；PWA 预缓存，离线可用
- **封面取色**：`@material/material-color-utilities`（Monet / HCT）从专辑封面提取量化源色并生成深色 UI 强调色，灰阶/无封面时回退预设色
- **i18n**：自建轻量 i18n（Context + useT hook + 字典），中英切换，默认跟随浏览器
- **PWA**：vite-plugin-pwa + Workbox（离线缓存、可安装，含无损音频与歌词缓存；prompt 更新提示、shortcuts、share_target）
- **数据**：localStorage + IndexedDB；支持一键导出 / 导入 JSON 备份（仅处理 `aether.*` 键，导入前按模块校验结构，写入失败自动回滚原数据）；主题可编码为 URL hash 分享
- **专注与任务**：全局 FocusProvider（时间戳校准、Wake Lock、Notification、标题倒计时、每日历史热力图、自动番茄循环、每日目标、任务关联）与 TasksProvider（任务排序、优先级、累计专注、本地持久化）
- **习惯**：OrbitProvider 持久化习惯与打卡记录，读取 Focus 历史自动完成达到专注阈值的打卡
- **自然录音噪声**：白噪声 / 粉噪声 / 棕噪声 / 雨声来自 Wikimedia Commons 的真实录音，经裁剪、交叉淡化循环、响度归一化与 MP3 转码后内置；详细署名与许可见 `public/noises/SOURCES.md`
- **Shell**：命令面板拼音映射（零依赖）、手机栏配置清洗与交换、按模块重置本地数据（音乐重置额外清空 IndexedDB）
- **终端**：`lib/terminal.ts` 纯解析 + `components/Terminal.tsx` 双端界面

> Three.js/WebGL 经评估对当前视觉需求过重；Canvas 2D 粒子网络已足以表达「信号台」氛围，且包体更小、移动端更稳。

## 🚀 快速开始

### 方式一：一键启动（推荐 · Windows）

双击项目根目录的 **`start.bat`** 即可。脚本会自动完成以下流程：

1. 检测 Node.js 是否安装
2. 检测依赖是否就绪（缺失则自动 `npm install`）
3. 启动 Vite 开发服务器
4. 3 秒后自动打开默认浏览器访问 `http://localhost:5173/`

> 无需手动输入任何命令，双击即用。停止服务按 `Ctrl+C`。

### 方式二：命令行手动启动

```bash
# 安装依赖
npm install

# 开发服务器（默认 http://localhost:5173）
npm run dev

# 类型检查
npm run typecheck

# 单元测试（Vitest）
npm test

# 重新生成 PWA PNG 图标（需先 npm install）
npm run icons

# 生产构建
npm run build

# 预览构建产物
npm run preview
```

> Windows 下若 PowerShell 执行策略受限，请使用 `npm.cmd` / `npx.cmd` 调用，或直接用 `start.bat`。

## 📁 项目结构

```
aether/
├── index.html              # 入口 HTML（字体由 src/main.tsx 自托管引入，无外链）
├── start.bat               # 一键启动脚本（Windows，双击即用）
├── tailwind.config.js      # Tailwind 主题扩展（颜色/字体/动画）
├── vitest.config.ts        # 单元测试配置
├── scripts/generate-icons.mjs # 由 SVG 生成 PWA PNG 图标
├── vite.config.ts                # Vite + PWA 配置（Workbox 运行时缓存、版本号注入）
├── vite-plugin-music-manifest.ts # 自定义 Vite 插件：扫描音乐目录（dev 端点 + 构建时虚拟模块）
├── public/
│   ├── ambient-music/            # 音乐目录（自动扫描，无需 tracks.json）
│   │   ├── README.md             # 如何添加曲目说明
│   │   ├── *.flac / *.mp3 / ...  # 音频文件（支持无损格式）
│   │   └── *.lrc                 # 外置歌词文件（与音频同名）
│   ├── noises/                     # 真实录音噪声素材（white / pink / brown / rain.mp3）
│   │   └── SOURCES.md              # 素材来源、作者、许可与处理方式
│   ├── favicon.svg
│   ├── icon.svg / icon-maskable.svg
│   ├── icon-192.png / icon-512.png / icon-maskable-512.png
│   └── apple-touch-icon.png
├── src/
│   ├── main.tsx                  # 应用入口（首行注入 Buffer polyfill）
│   ├── App.tsx                   # 外壳：背景层、布局、全局快捷键、Provider 嵌套
│   ├── index.css                 # 设计系统（CSS 变量/组件类/光标/滑块/均衡器动画）
│   ├── store/
│   │   ├── ambient.tsx           # 环境状态（强调色/密度/网格/扫描线/画质/律动/HUD/主题导入导出）
│   │   ├── sound.tsx             # 音效与环境噪声 Context（真实录音循环 + WebAudio 音效，总开关/音量/双层混合）
│   │   ├── synth.tsx             # Synth 合成声场 Context（Pad/节拍器/双耳节拍/专注背景声）
│   │   ├── orbit.tsx             # Orbit 习惯 Context（习惯/打卡/专注自动打卡）
│   │   ├── music.tsx             # 音乐 Context（队列/随机/循环/睡眠定时器/MediaSession/IDB 本地曲库）
│   │   ├── focus.tsx             # 专注 Context（计时器/历史记录/通知/Wake Lock/全屏/目标/自动循环/任务累计/背景声联动）
│   │   ├── tasks.tsx             # Tasks Context（任务 CRUD/优先级/截止/排序/关联专注）
│   │   ├── notes.tsx             # 速记 Context（本地持久化 + 跨模块添加）
│   │   ├── layout.tsx            # 模块顺序与隐藏偏好
│   │   └── i18n.tsx              # 中英 i18n Context（lang/toggleLang/useT/字典）
│   ├── hooks/
│   │   ├── useTime.ts            # 高频时钟
│   │   ├── useSystemInfo.ts      # 设备/浏览器探针
│   │   ├── useLocalStorage.ts    # 本地持久化状态
│   │   ├── useDialogA11y.ts      # 弹层焦点循环 / Esc / 滚动锁定 / 焦点还原
│   │   ├── usePulseExtra.ts      # 电池 / 存储配额 / GPU / 媒体设备探针
│   │   └── useViewTransition.ts  # View Transitions 段落转场
│   ├── lib/
│   │   ├── utils.ts              # cn / pad2 / 时长格式化
│   │   ├── nanoid.ts             # 极简 ID 生成（无依赖）
│   │   ├── lrc.ts                # LRC 歌词解析器（时间标签/元数据/offset/纯文本/Enhanced LRC 逐字）
│   │   ├── coverColor.ts         # 封面取色（Monet / Material Color Utilities HCT）
│   │   ├── visualizers.ts        # 共享可视化渲染器（七种模式）
│   │   ├── particleGraph.ts      # 粒子连线空间网格（O(n) 邻域查找）
│   │   ├── tags.ts               # 音频标签解析封装（流式读取 + 封面释放）
│   │   ├── backup.ts             # JSON 备份导出 / 校验 / 导入
│   │   ├── theme.ts              # 主题链接编码与校验
│   │   ├── localLibrary.ts       # IndexedDB 本地曲库
│   │   ├── musicQueue.ts         # 播放队列校正 / 当前曲目回退（纯函数）
│   │   ├── markdown.ts           # 安全轻量 Markdown 渲染
│   │   ├── terminal.ts           # 终端命令解析
│   │   ├── focus.ts              # 专注日期/连续打卡/热力图辅助
│   │   ├── tasks.ts              # Tasks 纯函数（统计/排序/逾期/数据清洗）
│   │   ├── notes.ts              # 速记纯函数（标签/字数/筛选/高亮/Markdown 导出）
│   │   ├── time.ts               # 秒表/世界时区/时间格式化辅助
│   │   ├── diagnostics.ts        # 诊断文本生成与字节格式化
│   │   ├── synth.ts              # 音阶/和弦/MIDI/合成器设置辅助
│   │   ├── scenes.ts             # 环境场景预设与校验
│   │   ├── orbit.ts              # 习惯周目标/连续打卡/热力图/自动打卡辅助
│   │   ├── prism.ts              # Prism 参数清洗/随机化/内置预设/HSL 辅助
│   │   ├── pinyin.ts             # 命令面板拼音首字母映射
│   │   ├── shell.ts              # 手机栏配置 / 按模块重置辅助
│   │   ├── sections.ts           # 模块定义与默认顺序
│   │   ├── *.test.ts             # Vitest 单元测试（22 个文件，105 个用例）
│   │   └── buffer-polyfill.ts    # Node Buffer 浏览器 polyfill（music-metadata-browser 依赖）
│   ├── components/
│   │   ├── ParticleField.tsx     # Canvas 互动粒子网络（渲染方案 A）
│   │   ├── FluidField.tsx        # WebGL FBM 流体光场（渲染方案 B）
│   │   ├── AuroraField.tsx       # Canvas 2D 极光光幕（渲染方案 C）
│   │   ├── CursorGlow.tsx        # 鼠标光晕 + 自定义光标
│   │   ├── MagneticButton.tsx    # 磁吸按钮
│   │   ├── TiltCard.tsx          # 3D 倾斜卡
│   │   ├── GlassPanel.tsx        # 玻璃容器
│   │   ├── ScrollReveal.tsx      # 滚动揭示
│   │   ├── SectionHeader.tsx     # 段落标题
│   │   ├── CommandPalette.tsx    # ⌘K 命令面板
│   │   ├── AboutDialog.tsx       # ⌘I 关于弹窗（简介 + 联系方式）
│   │   ├── MusicDeck.tsx         # 音乐浮层（队列/睡眠/手机下滑关闭/逐字歌词/封面/收藏/列表）
│   │   ├── MusicTools.tsx        # 均衡器 / 倍速 / A-B 循环 / 歌词偏移工具面板
│   │   ├── MusicVisualizer.tsx   # Canvas 频谱可视化（共享渲染器，七种模式）
│   │   ├── ChronosTools.tsx      # 世界时钟 / 秒表 / 倒计时 / Unix 时间戳组件
│   │   ├── AmbientScenes.tsx     # 环境场景预设 / 保存 / 复制视觉配置
│   │   ├── ShellSettings.tsx     # 手机底部栏自定义 / 按模块重置数据
│   │   ├── Terminal.tsx          # 交互终端（桌面输入 + 手机快捷命令）
│   │   ├── MobileBar.tsx         # 手机底部快捷栏
│   │   ├── PerformanceHud.tsx    # 可选 FPS / 画质 HUD
│   │   ├── ShortcutHelp.tsx      # 快捷键帮助弹层
│   │   ├── PWAPrompt.tsx         # PWA 安装/更新提示
│   │   ├── Nav.tsx               # 顶栏 + 侧边点导航 + 进度条
│   │   └── Footer.tsx
│   └── sections/
│       ├── Hero.tsx
│       ├── Chronos.tsx
│       ├── Pulse.tsx
│       ├── Notes.tsx
│       ├── Focus.tsx
│       ├── Ambient.tsx
│       ├── Tasks.tsx
│       ├── Synth.tsx
│       ├── Orbit.tsx
│       └── Prism.tsx
```

## 🎵 音乐播放器

音乐播放器为独立浮层模块，通过右侧边缘的 **MUSIC** 按钮触发，从右侧滑出。

### 添加音乐

#### 方式一：扫描目录（默认）

1. 将音频文件放入 `public/ambient-music/`（支持 `.mp3` / `.flac` / `.wav` / `.ogg` / `.m4a` / `.aac` / `.ape` / `.opus`）；音频与歌词文件已加入 `.gitignore`，不随仓库和 Release 压缩包发布
2. **无需修改任何清单文件**，播放器自动扫描目录
3. 点击浮层顶部「刷新」按钮即可加载新曲目（无需重启 dev server）

#### 方式二：打开文件夹 / 添加文件（0.5.0+）

播放器头部新增三个按钮：

- **打开文件夹**（`FolderOpen` 图标）：选择整个文件夹，自动筛选音频文件，支持 `.lrc` 歌词文件自动匹配
- **添加文件**（`FilePlus` 图标）：多选音频文件，可与 `.lrc` 歌词文件一同选择
- **清除本地**（`Trash2` 图标，红色）：一键移除所有本地添加的曲目

本地添加的曲目与扫描目录曲目**共存**，刷新扫描目录时保留本地曲目；添加的音频与同名 .lrc 会存入 IndexedDB，刷新/重新打开页面后自动恢复（受浏览器配额限制）。曲目列表中本地文件显示 `LOCAL` 徽章。

### 队列、循环与系统媒体控制

- 曲目行右侧 `+` 加入播放队列、星标收藏；本地曲目可单独删除（同步清理 IndexedDB 与 object URL）；控制行可切换随机播放、循环模式（关 / 列表循环 / 单曲循环）、展开队列面板与音效工具面板
- 音效工具面板：三频段均衡器（低/中/高 ±12 dB）、播放速度（0.5x–2x，保持音高）、A-B 循环、歌词偏移（±5 秒）
- 曲目列表支持「仅收藏」过滤，播放上一首/下一首与自动切歌也会限制在收藏曲目中（无收藏时自动回退全部曲目）
- 关闭循环时播完自动下一首，最后一首播完停止；单曲循环由 `audio.loop` 处理
- 集成 MediaSession：锁屏/通知栏/系统媒体面板显示封面、标题、艺人，并支持播放/暂停/切歌/进度跳转
- 睡眠定时器：15 / 30 / 45 / 60 分钟后音量淡出并暂停
- 手机端浮层全屏显示，可在头部向下滑动关闭；桌面端为右侧 440px 抽屉

> 📄 详细说明见 [`public/ambient-music/音乐存放说明.txt`](public/ambient-music/音乐存放说明.txt)

### 歌词

歌词自动加载，优先级：**同名 `.lrc` 外置文件 > 音频内嵌歌词字段**（FLAC LYRICS / MP3 USLT）。

- 外置 LRC：与音频同名，如 `Upsilon - DVRST.flac` 对应 `Upsilon - DVRST.lrc`
- 支持标准 `[mm:ss.xx]` 时间标签、多时间标签行、`[ti:]/[ar:]/[al:]` 元数据、`[offset:]`
- 逐字歌词：Enhanced LRC 行内 `<mm:ss.xx>` 时间标签，如 `[00:10.00]<00:10.00>Hello <00:10.80>world`；播放时用 rAF 读取音频实时位置，当前词渐变填充。没有逐字标签自动退回整行高亮
- 当前行高亮并平滑滚动到中央，双击任意歌词行跳转播放位置（受歌词偏移影响）

### 可视化

基于 Web Audio API `AnalyserNode` 实时频谱，七种模式可切换（共享 `lib/visualizers.ts` 渲染器）：

- **bars** 频谱柱（自适应柱数）
- **wave** 波形（时域数据）
- **circular** 圆形辐射
- **mirror** 上下镜像频谱
- **rings** 同心脉冲圆环
- **aurora** 极光曲线 + 渐变面积
- **dots** 点阵频谱矩阵

封面图作为模糊背景层 + 中央方形封面浮层，主题色 CSS 变量驱动可视化配色。Ambient「信号色」新增「封面取色」：用 Monet（Material Color Utilities）从当前封面提取强调色，切歌自动更新；封面偏灰或没有封面时回退预设色。

### Hero 背景可视化驱动

音乐播放时，首屏 Hero 区域会叠加两层音频驱动效果（可在浮层「HERO 特效」区独立开关，状态持久化）：

- **背景可视化层**：全屏 Canvas 铺在 Hero 底层，复用 `AnalyserNode`，低透明度 + 模糊处理，七种模式跟随浮层可视化模式
- **标题光晕呼吸**：AETHER 大字背后的径向柔光团，随低频（bass）缩放、随中频明暗，直接操作 DOM style 零 React 开销
- **触发条件**：仅在播放时激活，未播放时 Hero 保持原样

> 音乐播放遵循音效总开关：总开关关闭时音乐暂停，开启后自动恢复。音量、循环、可视化模式、均衡器、播放速度、歌词偏移、收藏与仅收藏状态独立持久化。

## ⚡ 性能与可访问性

- Canvas 粒子数随屏幕面积缩放，移动端自动减半，上限封顶 160
- `devicePixelRatio` 封顶 2，避免高分屏过载
- `prefers-reduced-motion` 自动降级为静态星点
- 自定义光标仅在桌面（`hover: hover`）启用，触屏自动回退系统光标
- 命令面板与所有交互控件键盘可达，焦点态可见
- 数据本地化，首屏无网络请求
- **PWA**：Service Worker 预缓存应用 shell，音乐文件运行时缓存（离线可播），支持安装到桌面；更新采用 prompt 提示条由用户确认刷新
- **自托管字体**：Unbounded / Manrope / JetBrains Mono 通过 Fontsource 打包，首屏无外部字体请求，离线首屏完整
- **移动端**：触控目标 ≥ 44×44px、`touch` 变体适配、响应式栅格断点、自定义光标自动禁用

## 🛠 开源依赖与协议 (Open Source Dependencies & Licenses)

AETHER 的构建得益于以下优秀的开源项目：

### 核心框架与工具 (Core Framework & Tools)

| 依赖库 (Library) | 版本 | 协议 (License) | 用途 (Usage) |
| :--- | :--- | :--- | :--- |
| **React** & **React DOM** | `18.3.1` | [MIT](https://opensource.org/licenses/MIT) | 用户界面构建 (UI Building) |
| **Vite** | `5.3.5` | [MIT](https://opensource.org/licenses/MIT) | 前端构建工具 (Frontend Build Tool) |
| **TypeScript** | `5.5.4` | [Apache 2.0](https://www.apache.org/licenses/LICENSE-2.0) | 静态类型检查 (Static Type Checking) |
| **Tailwind CSS** | `3.4.7` | [MIT](https://opensource.org/licenses/MIT) | 原子化 CSS 框架 (Utility-First CSS) |
| **PostCSS** & **Autoprefixer** | `8.4.40` / `10.4.19` | [MIT](https://opensource.org/licenses/MIT) | CSS 转换与兼容处理 (CSS Transformation) |

### 功能依赖 (Functional Dependencies)

| 依赖库 (Library) | 版本 | 协议 (License) | 用途 (Usage) |
| :--- | :--- | :--- | :--- |
| **Framer Motion** | `11.3.19` | [MIT](https://opensource.org/licenses/MIT) | 页面与元素动画 (Animations & Gestures) |
| **Lucide React** | `0.417.0` | [ISC](https://opensource.org/licenses/ISC) | 开源图标库 (Open-Source Icon Set) |
| **music-metadata-browser** | `2.5.11` | [MIT](https://opensource.org/licenses/MIT) | 浏览器端音频标签解析 (Browser Audio Metadata Parsing) |
| **@fontsource-variable/** Unbounded / Manrope / JetBrains Mono | `^5.3` | [OFL-1.1](https://openfontlicense.org/) | 自托管可变字体 (Self-hosted Variable Fonts) |
| **qrcode** | `1.5.4` | [MIT](https://opensource.org/licenses/MIT) | 主题链接二维码生成 (Theme QR Code) |
| **@material/material-color-utilities** | `0.4.0` | [Apache 2.0](https://www.apache.org/licenses/LICENSE-2.0) | 封面取色 / Monet HCT 调色 (Cover Color Extraction) |
| **vite-plugin-pwa** | `1.3.0` | [MIT](https://opensource.org/licenses/MIT) | PWA 支持 (Progressive Web App Support) |

### 声明

所有使用的依赖库均为宽松型开源协议（Permissive Licenses），允许在商业及个人项目中自由使用、修改与分发。使用前请详细阅读各依赖库的完整协议条款。

---

## 📜 许可

MIT —— 仅作学习与展示用途。
