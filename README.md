# AETHER · 信号台

> 一座纯前端的未来信号台 —— 时间、系统、思绪与专注，皆在一束光中流转。

AETHER 是一个「炫技型」前端展示站：用极少量实用功能，承载顶级的视觉设计、动效与工程质量。打开第一秒即有视觉冲击，滚动之间各模块次第展开。

- 纯前端 · 无后端 · 无追踪 · 无 Cookie
- 数据仅存于本地浏览器（localStorage）
- 响应式 · 自定义光标 · 命令面板 · 可访问性降级
- PWA 离线可用 · 可安装到桌面/主屏
- WebAudio 合成音效 + 可自选环境背景音乐
- 中英 i18n 完整切换（保留混排美学 · 默认跟随浏览器语言）
- 音乐播放器浮层：无损 FLAC / 标签解析 / 频谱可视化 / 歌词同步 / 自动扫描目录
- **Hero 音乐可视化背景**：首屏背景与标题光晕随音频呼吸（仅播放时激活，可独立开关）
- **Focus 自定义时长**：番茄钟支持 1-180 分钟自定义输入（Enter / 失焦 / 应用按钮三种提交方式）
- **本地文件播放**：支持打开文件夹或添加文件，播放其他目录中的音乐，自动匹配同名 .lrc 歌词，与扫描曲目共存

---

## ✨ 六大功能模块

| # | 模块 | 说明 |
|---|------|------|
| 00 | **Hero** | 全屏主视觉，动态粒子场 + 自定义光标 + 入场动画 |
| 01 | **Chronos · 时间** | 毫秒级本地时钟、秒针光环、12/24h 切换 |
| 02 | **Pulse · 系统** | 浏览器/设备/网络诊断，零网络请求、全部本地解析 |
| 03 | **Notes · 速记** | 随手记录，本地持久，⌘/Ctrl+Enter 发送 |
| 04 | **Focus · 专注** | 番茄钟，光环推进，结束提示音，轮次记忆，**1-180 分钟自定义时长** |
| 05 | **Ambient · 环境** | 信号色切换、**渲染方案切换（粒子 / 流体）**、粒子密度、网格/扫描线开关、**合成音效**，偏好持久化 |
| ⌘K | **Command Palette** | 全局命令面板：跳转、换色、开关、关于、语言切换、**音乐播放器**，键盘全可达 |
| ⌘I | **About · 关于** | 关于作者弹窗：简介 + 联系方式（邮箱 / QQ / Bilibili） |
| ⌘L | **Language · ZH/EN** | 中英切换：顶栏按钮 / ⌘L 快捷键 / 命令面板「语言」命令，默认跟随浏览器 |
| MUSIC | **Music Deck** | 右侧浮层播放器：**无损 FLAC** / 标签解析（封面/艺人/标题）/ 三种频谱可视化 / 歌词同步（内嵌+外置 LRC）/ 自动扫描目录 / **Hero 背景可视化驱动** / **本地文件播放（打开文件夹/添加文件）** |

## 🎨 设计语言

- **基调**：深空近黑底（#050609）+ 电光青柠签名色（#C6FF3D）
- **配色**：4 套可切换强调色（Lime / Cyan / Magenta / Amber），主色 ≤ 3 种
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
- **音乐**：HTML5 Audio + `music-metadata-browser` 标签解析 + Web Audio API 频谱可视化，支持 FLAC/MP3/WAV/OGG/M4A/APE/Opus 全格式
- **歌词**：自建 LRC 解析器（`lib/lrc.ts`），支持外置 `.lrc` 文件和内嵌歌词字段
- **i18n**：自建轻量 i18n（Context + useT hook + 字典），中英切换，默认跟随浏览器
- **PWA**：vite-plugin-pwa + Workbox（离线缓存、可安装，含无损音频与歌词缓存）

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

# 生产构建
npm run build

# 预览构建产物
npm run preview
```

> Windows 下若 PowerShell 执行策略受限，请使用 `npm.cmd` / `npx.cmd` 调用，或直接用 `start.bat`。

## 📁 项目结构

```
aether/
├── index.html              # 入口 HTML，加载 Google Fonts
├── start.bat               # 一键启动脚本（Windows，双击即用）
├── tailwind.config.js      # Tailwind 主题扩展（颜色/字体/动画）
├── vite.config.ts                # Vite + PWA 配置（Workbox 运行时缓存）
├── vite-plugin-music-manifest.ts # 自定义 Vite 插件：扫描音乐目录（dev 端点 + 构建时虚拟模块）
├── public/
│   ├── ambient-music/            # 音乐目录（自动扫描，无需 tracks.json）
│   │   ├── README.md             # 如何添加曲目说明
│   │   ├── *.flac / *.mp3 / ...  # 音频文件（支持无损格式）
│   │   └── *.lrc                 # 外置歌词文件（与音频同名）
│   ├── favicon.svg
│   ├── icon.svg
│   └── icon-maskable.svg
├── src/
│   ├── main.tsx                  # 应用入口（首行注入 Buffer polyfill）
│   ├── App.tsx                   # 外壳：背景层、布局、全局快捷键、Provider 嵌套
│   ├── index.css                 # 设计系统（CSS 变量/组件类/光标/滑块/均衡器动画）
│   ├── store/
│   │   ├── ambient.tsx           # 环境状态 Context（强调色/密度/网格/扫描线）
│   │   ├── sound.tsx             # 音效 Context（WebAudio 合成，总开关/音量/播放）
│   │   ├── music.tsx             # 音乐 Context（HTML5 Audio + 标签解析 + 可视化 + 歌词 + 浮层状态）
│   │   └── i18n.tsx              # 中英 i18n Context（lang/toggleLang/useT/字典）
│   ├── hooks/
│   │   ├── useTime.ts            # 高频时钟
│   │   ├── useSystemInfo.ts      # 设备/浏览器探针
│   │   ├── useLocalStorage.ts   # 本地持久化状态
│   │   └── useViewTransition.ts  # View Transitions 段落转场
│   ├── lib/
│   │   ├── utils.ts              # cn / pad2 / 时长格式化
│   │   ├── nanoid.ts             # 极简 ID 生成（无依赖）
│   │   ├── lrc.ts                # LRC 歌词解析器（时间标签/元数据/二分查找）
│   │   ├── tags.ts               # 音频标签解析封装（music-metadata-browser）
│   │   └── buffer-polyfill.ts    # Node Buffer 浏览器 polyfill（music-metadata-browser 依赖）
│   ├── components/
│   │   ├── ParticleField.tsx     # Canvas 互动粒子网络（渲染方案 A）
│   │   ├── FluidField.tsx        # WebGL FBM 流体光场（渲染方案 B）
│   │   ├── CursorGlow.tsx        # 鼠标光晕 + 自定义光标
│   │   ├── MagneticButton.tsx    # 磁吸按钮
│   │   ├── TiltCard.tsx          # 3D 倾斜卡
│   │   ├── GlassPanel.tsx        # 玻璃容器
│   │   ├── ScrollReveal.tsx      # 滚动揭示
│   │   ├── SectionHeader.tsx     # 段落标题
│   │   ├── CommandPalette.tsx    # ⌘K 命令面板
│   │   ├── AboutDialog.tsx       # ⌘I 关于弹窗（简介 + 联系方式）
│   │   ├── MusicDeck.tsx         # 音乐浮层（侧边按钮 + 滑出面板 + 歌词/封面/列表）
│   │   ├── MusicVisualizer.tsx   # Canvas 频谱可视化（bars / wave / circular 三模式）
│   │   ├── PWAPrompt.tsx         # PWA 安装/更新提示
│   │   ├── Nav.tsx               # 顶栏 + 侧边点导航 + 进度条
│   │   └── Footer.tsx
│   └── sections/
│       ├── Hero.tsx
│       ├── Chronos.tsx
│       ├── Pulse.tsx
│       ├── Notes.tsx
│       ├── Focus.tsx
│       └── Ambient.tsx
```

## 🎵 音乐播放器

音乐播放器为独立浮层模块，通过右侧边缘的 **MUSIC** 按钮触发，从右侧滑出。

### 添加音乐

#### 方式一：扫描目录（默认）

1. 将音频文件放入 `public/ambient-music/`（支持 `.mp3` / `.flac` / `.wav` / `.ogg` / `.m4a` / `.aac` / `.ape` / `.opus`）
2. **无需修改任何清单文件**，播放器自动扫描目录
3. 点击浮层顶部「刷新」按钮即可加载新曲目（无需重启 dev server）

#### 方式二：打开文件夹 / 添加文件（0.5.0+）

播放器头部新增三个按钮：

- **打开文件夹**（`FolderOpen` 图标）：选择整个文件夹，自动筛选音频文件，支持 `.lrc` 歌词文件自动匹配
- **添加文件**（`FilePlus` 图标）：多选音频文件，可与 `.lrc` 歌词文件一同选择
- **清除本地**（`Trash2` 图标，红色）：一键移除所有本地添加的曲目

本地添加的曲目与扫描目录曲目**共存**，刷新扫描目录时保留本地曲目。曲目列表中本地文件显示 `LOCAL` 徽章。

> 📄 详细说明见 [`public/ambient-music/音乐存放说明.txt`](public/ambient-music/音乐存放说明.txt)

### 歌词

歌词自动加载，优先级：**同名 `.lrc` 外置文件 > 音频内嵌歌词字段**（FLAC LYRICS / MP3 USLT）。

- 外置 LRC：与音频同名，如 `Upsilon - DVRST.flac` 对应 `Upsilon - DVRST.lrc`
- 支持标准 `[mm:ss.xx]` 时间标签、多时间标签行、`[ti:]/[ar:]/[al:]` 元数据
- 当前行高亮并平滑滚动到中央

### 可视化

基于 Web Audio API `AnalyserNode` 实时频谱，三种模式可切换：

- **bars** 频谱柱（取低中频 35% 频段，56 根柱）
- **wave** 波形（时域数据）
- **circular** 圆形辐射（72 根放射线 + 内圈柔光）

封面图作为模糊背景层 + 中央方形封面浮层，主题色 CSS 变量驱动可视化配色。

### Hero 背景可视化驱动

音乐播放时，首屏 Hero 区域会叠加两层音频驱动效果（可在浮层「HERO 特效」区独立开关，状态持久化）：

- **背景可视化层**：全屏 Canvas 铺在 Hero 底层，复用 `AnalyserNode`，低透明度 + 模糊处理，三种模式跟随浮层可视化模式
- **标题光晕呼吸**：AETHER 大字背后的径向柔光团，随低频（bass）缩放、随中频明暗，直接操作 DOM style 零 React 开销
- **触发条件**：仅在播放时激活，未播放时 Hero 保持原样

> 音乐播放遵循音效总开关：总开关关闭时音乐暂停，开启后自动恢复。音量、循环、可视化模式独立持久化。

## ⚡ 性能与可访问性

- Canvas 粒子数随屏幕面积缩放，移动端自动减半，上限封顶 160
- `devicePixelRatio` 封顶 2，避免高分屏过载
- `prefers-reduced-motion` 自动降级为静态星点
- 自定义光标仅在桌面（`hover: hover`）启用，触屏自动回退系统光标
- 命令面板与所有交互控件键盘可达，焦点态可见
- 数据本地化，首屏无网络请求
- **PWA**：Service Worker 预缓存应用 shell，音乐文件运行时缓存（离线可播），支持安装到桌面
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
| **vite-plugin-pwa** | `1.3.0` | [MIT](https://opensource.org/licenses/MIT) | PWA 支持 (Progressive Web App Support) |

### 声明

所有使用的依赖库均为宽松型开源协议（Permissive Licenses），允许在商业及个人项目中自由使用、修改与分发。使用前请详细阅读各依赖库的完整协议条款。

---

## 📜 许可

MIT —— 仅作学习与展示用途。
