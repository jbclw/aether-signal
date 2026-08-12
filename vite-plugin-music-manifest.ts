/**
 * 音乐目录清单插件
 * - 提供虚拟模块 `virtual:music-manifest`，构建时烘焙文件列表（用于生产构建）
 * - 提供开发/预览服务器中间件 `/__music_list.json`，运行时实时扫描（支持手动刷新按钮）
 *
 * 用户向 public/ambient-music/ 添加新音频文件后，点击刷新即可重新加载列表，
 * 无需重启 dev server，无需修改 tracks.json。
 */
import fs from 'node:fs'
import path from 'node:path'
import type { Plugin } from 'vite'

const AUDIO_EXT = /\.(mp3|flac|wav|ogg|oga|m4a|aac|ape|opus|webm)$/i

function scanDir(dir: string): string[] {
  if (!fs.existsSync(dir)) return []
  return fs
    .readdirSync(dir)
    .filter((f) => AUDIO_EXT.test(f))
    .sort()
}

function resolveMusicDir(root: string, env: 'dev' | 'preview'): string {
  // dev 模式直接扫描 public；preview/prod 模式扫描 dist（已由 vite 复制）
  const publicDir = path.resolve(root, 'public/ambient-music')
  const distDir = path.resolve(root, 'dist/ambient-music')
  if (env === 'preview' && fs.existsSync(distDir)) return distDir
  return publicDir
}

const VIRTUAL_ID = '\0virtual:music-manifest'
const RESOLVED_ID = 'virtual:music-manifest'

export function musicManifest(): Plugin {
  return {
    name: 'aether-music-manifest',
    enforce: 'pre',
    resolveId(id) {
      if (id === RESOLVED_ID) return VIRTUAL_ID
      return null
    },
    load(id) {
      if (id !== VIRTUAL_ID) return null
      // 构建时烘焙 dev 模式的目录快照（生产构建没有运行时文件系统访问）
      const dir = resolveMusicDir(process.cwd(), 'dev')
      const files = scanDir(dir)
      return `export const files = ${JSON.stringify(files)};`
    },
    configureServer(server) {
      server.middlewares.use('/__music_list.json', (_req, res) => {
        const dir = resolveMusicDir(process.cwd(), 'dev')
        const files = scanDir(dir)
        res.setHeader('Content-Type', 'application/json')
        res.setHeader('Cache-Control', 'no-store')
        res.end(JSON.stringify({ files }))
      })
    },
    configurePreviewServer(server) {
      server.middlewares.use('/__music_list.json', (_req, res) => {
        const dir = resolveMusicDir(process.cwd(), 'preview')
        const files = scanDir(dir)
        res.setHeader('Content-Type', 'application/json')
        res.setHeader('Cache-Control', 'no-store')
        res.end(JSON.stringify({ files }))
      })
    },
  }
}
