/**
 * 音频标签解析：基于 music-metadata-browser
 * 支持封面/标题/艺人/专辑/内嵌歌词（FLAC LYRICS、MP3 USLT 等）
 */

import type { IAudioMetadata } from 'music-metadata-browser'

type MetadataModule = typeof import('music-metadata-browser')
let metadataModulePromise: Promise<MetadataModule> | null = null

/** 标签解析库体积较大，按需加载：没有曲目解析需求时不会拖慢首屏 */
function loadMetadataModule(): Promise<MetadataModule> {
  metadataModulePromise ??= import('music-metadata-browser')
  return metadataModulePromise
}

export interface TrackMeta {
  title?: string
  artist?: string
  album?: string
  /** 封面图 URL（object URL，不再使用时需通过 revokeCoverUrl 释放） */
  coverUrl?: string
  /** 内嵌歌词文本（可能为 LRC 或纯文本） */
  lyrics?: string
  /** 时长（秒） */
  duration?: number
}

const cache = new Map<string, TrackMeta>()
const coverUrls = new Set<string>()

function toTrackMeta(meta: IAudioMetadata): TrackMeta {
  let coverUrl: string | undefined
  const pic = meta.common.picture?.[0]
  if (pic) {
    // music-metadata 返回 Buffer，包装为 Uint8Array 让 Blob 接受
    const bytes = new Uint8Array(pic.data)
    const coverBlob = new Blob([bytes], { type: pic.format || 'image/jpeg' })
    coverUrl = URL.createObjectURL(coverBlob)
    coverUrls.add(coverUrl)
  }

  // 内嵌歌词：music-metadata 在 common.lyrics 中存储为 string[]
  const lyrics = meta.common.lyrics?.[0]

  return {
    title: meta.common.title,
    artist: meta.common.artist,
    album: meta.common.album,
    coverUrl,
    lyrics: lyrics?.trim(),
    duration: meta.format.duration,
  }
}

/** 释放单个封面 object URL，并清理引用它的缓存条目 */
export function revokeCoverUrl(url: string | undefined) {
  if (!url) return
  for (const [key, meta] of cache) {
    if (meta.coverUrl === url) cache.delete(key)
  }
  if (coverUrls.delete(url)) URL.revokeObjectURL(url)
}

/** 释放所有封面 object URL 与元数据缓存（播放器卸载时调用） */
export function revokeCoverUrls() {
  for (const url of coverUrls) {
    URL.revokeObjectURL(url)
  }
  coverUrls.clear()
  cache.clear()
}

/**
 * 解析音频文件的元数据。结果按 cacheKey 缓存。
 * 扫描文件优先使用流式读取（parseReadableStream），避免为了读取封面把整首无损音频载入内存；
 * 流式解析失败时回退为整块 blob 解析。
 * @param fileUrl 音频文件 URL（用于 fetch）
 * @param cacheKey 缓存键，通常同 fileUrl
 */
export async function fetchTrackMeta(
  fileUrl: string,
  cacheKey: string = fileUrl,
): Promise<TrackMeta> {
  const cached = cache.get(cacheKey)
  if (cached) return cached

  const res = await fetch(fileUrl)
  if (!res.ok) throw new Error(`fetch ${fileUrl} → ${res.status}`)
  const { parseBlob, parseReadableStream } = await loadMetadataModule()

  let meta: IAudioMetadata
  try {
    if (res.body) {
      const len = Number(res.headers.get('content-length'))
      const fileInfo = {
        size: Number.isFinite(len) && len > 0 ? len : undefined,
        mimeType: res.headers.get('content-type') ?? undefined,
      }
      meta = await parseReadableStream(res.body, fileInfo)
    } else {
      meta = await parseBlob(await res.blob())
    }
  } catch {
    // 某些格式对流式解析支持不佳（或网络中断），重新请求后按旧方式整块解析
    const retry = await fetch(fileUrl)
    if (!retry.ok) throw new Error(`fetch ${fileUrl} → ${retry.status}`)
    meta = await parseBlob(await retry.blob())
  }

  const result = toTrackMeta(meta)
  cache.set(cacheKey, result)
  return result
}

/**
 * 直接从 File 对象解析元数据（用于本地文件选择）。
 * 不走 fetch，直接用 File 作为 Blob 解析。
 * @param file 用户选择的音频文件
 * @param cacheKey 缓存键，默认用 file.name+size
 */
export async function parseFileMeta(
  file: File,
  cacheKey: string = `file:${file.name}:${file.size}`,
): Promise<TrackMeta> {
  const cached = cache.get(cacheKey)
  if (cached) return cached

  const { parseBlob } = await loadMetadataModule()
  const meta = await parseBlob(file)
  const result = toTrackMeta(meta)
  cache.set(cacheKey, result)
  return result
}
