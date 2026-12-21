import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { execSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { musicManifest } from './vite-plugin-music-manifest'

const root = path.dirname(fileURLToPath(import.meta.url))
const pkg = JSON.parse(
  fs.readFileSync(path.join(root, 'package.json'), 'utf-8'),
) as { version: string }
let buildId = ''
try {
  buildId = execSync('git rev-parse --short HEAD', {
    cwd: root,
    stdio: ['ignore', 'pipe', 'ignore'],
  })
    .toString()
    .trim()
} catch {
  /* 无 git 环境时回退为构建时间 */
}
if (!buildId) buildId = 't' + Date.now().toString(36)

// https://vite.dev/config/
export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __APP_BUILD__: JSON.stringify(buildId),
  },
  plugins: [
    musicManifest(),
    react(),
    VitePWA({
      // prompt 模式：等待中的新版本由 PWAPrompt 提示用户点击刷新
      registerType: 'prompt',
      injectRegister: 'auto',
      includeAssets: [
        'favicon.svg',
        'icon.svg',
        'icon-192.png',
        'icon-512.png',
        'icon-maskable-512.png',
        'apple-touch-icon.png',
      ],
      manifest: {
        id: './',
        name: 'AETHER · 信号台',
        short_name: 'AETHER',
        description:
          '一座属于你自己的未来信号台 —— 时间、系统、思绪与专注，皆在一束光中流转。',
        theme_color: '#050609',
        background_color: '#050609',
        display: 'standalone',
        scope: './',
        start_url: './',
        lang: 'zh-CN',
        icons: [
          { src: './icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: './icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: './icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [
          {
            name: '新建速记',
            short_name: '速记',
            url: './?action=note',
            icons: [{ src: './icon-192.png', sizes: '192x192', type: 'image/png' }],
          },
          {
            name: '开始专注 25 分钟',
            short_name: '专注',
            url: './?action=focus',
            icons: [{ src: './icon-192.png', sizes: '192x192', type: 'image/png' }],
          },
          {
            name: '打开音乐播放器',
            short_name: '音乐',
            url: './?action=music',
            icons: [{ src: './icon-192.png', sizes: '192x192', type: 'image/png' }],
          },
          {
            name: '新建任务',
            short_name: '任务',
            url: './?action=new-task',
            icons: [{ src: './icon-192.png', sizes: '192x192', type: 'image/png' }],
          },
          {
            name: '习惯打卡',
            short_name: '习惯',
            url: './?action=orbit',
            icons: [{ src: './icon-192.png', sizes: '192x192', type: 'image/png' }],
          },
          {
            name: '打开合成声场',
            short_name: '合成器',
            url: './?action=synth',
            icons: [{ src: './icon-192.png', sizes: '192x192', type: 'image/png' }],
          },
          {
            name: '打开光场实验室',
            short_name: '光场',
            url: './?action=prism',
            icons: [{ src: './icon-192.png', sizes: '192x192', type: 'image/png' }],
          },
        ],
        share_target: {
          action: './',
          method: 'GET',
          params: { title: 'title', text: 'text', url: 'url' },
        },
      },
      workbox: {
        // 关闭 SW 压缩：部分受限环境（容器/proot）中 os.cpus() 返回 0，
        // @rollup/plugin-terser 的 worker 池会拿到 maxWorkers=0 并永久挂起。
        // development 模式跳过 terser，同时关闭调试日志。
        mode: 'development',
        disableDevLogs: true,
        // 预缓存应用 shell + 所有静态资源
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff,woff2}', 'noises/*.mp3'],
        // Google Fonts 跨域资源走缓存优先（兼容旧缓存；字体已改为自托管）
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-stylesheets',
              expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-webfonts',
              expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
          // 环境音乐音频文件：缓存优先（离线可播，含无损格式与 oga/webm）
          {
            urlPattern: /\/ambient-music\/.*\.(mp3|ogg|oga|wav|m4a|aac|flac|opus|ape|webm)$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'aether-music-tracks',
              expiration: { maxEntries: 50, maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
          // 歌词文件：缓存优先
          {
            urlPattern: /\/ambient-music\/.*\.lrc$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'aether-music-lyrics',
              expiration: { maxEntries: 100, maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
        ],
      },
      devOptions: {
        enabled: true,
        type: 'module',
      },
    }),
  ],
  server: {
    host: true,
    port: 5173,
  },
  optimizeDeps: {
    // music-metadata-browser 依赖 Node buffer/readable-stream，
    // 显式预构建避免 dev 模式下 CJS/ESM 互操作问题
    include: ['buffer', 'music-metadata-browser'],
  },
  build: {
    target: 'es2020',
    sourcemap: false,
  },
})
