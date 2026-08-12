/**
 * 音频标签解析：基于 music-metadata-browser
 * 支持封面/标题/艺人/专辑/内嵌歌词（FLAC LYRICS、MP3 USLT 等）
 */

import { parseBlob } from 'music-metadata-browser'

export interface TrackMeta {
  title?: string
  artist?: string
  album?: string
  /** 封面图 URL（object URL，组件卸载时需 revoke） */
  coverUrl?: string
  /** 内嵌歌词文本（可能为 LRC 或纯文本） */
  lyrics?: string
  /** 时长（秒） */
  duration?: number
}

const cache = new Map<string, TrackMeta>()
const coverUrls = new Set<string>()

/**
 * 解析音频文件的元数据。结果按 file 名缓存。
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
  const blob = await res.blob()
  const meta = await parseBlob(blob)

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

  const result: TrackMeta = {
    title: meta.common.title,
    artist: meta.common.artist,
    album: meta.common.album,
    coverUrl,
    lyrics: lyrics?.trim(),
    duration: meta.format.duration,
  }

  cache.set(cacheKey, result)
  return result
}

/** 释放所有 object URL（切换/卸载播放器时调用） */
export function revokeCoverUrls() {
  for (const url of coverUrls) {
    URL.revokeObjectURL(url)
  }
  coverUrls.clear()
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

  const meta = await parseBlob(file)

  let coverUrl: string | undefined
  const pic = meta.common.picture?.[0]
  if (pic) {
    const bytes = new Uint8Array(pic.data)
    const coverBlob = new Blob([bytes], { type: pic.format || 'image/jpeg' })
    coverUrl = URL.createObjectURL(coverBlob)
    coverUrls.add(coverUrl)
  }

  const lyrics = meta.common.lyrics?.[0]

  const result: TrackMeta = {
    title: meta.common.title,
    artist: meta.common.artist,
    album: meta.common.album,
    coverUrl,
    lyrics: lyrics?.trim(),
    duration: meta.format.duration,
  }

  cache.set(cacheKey, result)
  return result
}
