import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { musicManifest } from './vite-plugin-music-manifest'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    musicManifest(),
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: ['favicon.svg', 'icon.svg'],
      manifest: {
        name: 'AETHER · 信号台',
        short_name: 'AETHER',
        description:
          '一座属于你自己的未来信号台 —— 时间、系统、思绪与专注，皆在一束光中流转。',
        theme_color: '#050609',
        background_color: '#050609',
        display: 'standalone',
        orientation: 'portrait',
        scope: '/',
        start_url: '/',
        lang: 'zh-CN',
        icons: [
          {
            src: '/icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any',
          },
          {
            src: '/icon-maskable.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // 预缓存应用 shell + 所有静态资源
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff,woff2}'],
        // Google Fonts 跨域资源走缓存优先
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
          // 环境音乐清单：缓存优先
          {
            urlPattern: /\/ambient-music\/tracks\.json$/i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'aether-music-manifest',
              expiration: { maxEntries: 1, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
          // 环境音乐音频文件：缓存优先（离线可播，含无损格式）
          {
            urlPattern: /\/ambient-music\/.*\.(mp3|ogg|wav|m4a|aac|flac|opus|ape)$/i,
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
