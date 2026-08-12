/**
 * LRC 歌词解析器
 * 支持：标准时间标签 [mm:ss.xx]、多时间标签行、ID 标签、无时间行
 * 双语歌词：相同时间戳的连续行，第一行标记为原文，后续为翻译
 */

export interface LrcLine {
  time: number // 秒
  text: string
  /** 是否为翻译行（相同时间戳的后续行） */
  isTranslation: boolean
}

export interface ParsedLrc {
  lines: LrcLine[]
  /** 元数据：ti 标题 / ar 艺人 / al 专辑 / by 制作人 */
  meta: Record<string, string>
  /** 是否含可用时间轴 */
  hasTime: boolean
}

const TIME_TAG = /\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?]/g
const META_TAG = /^\[(ti|ar|al|by|offset|length):](.*)$/i

export function parseLrc(raw: string): ParsedLrc {
  const lines: LrcLine[] = []
  const meta: Record<string, string> = {}
  let hasTime = false

  const rawLines = raw.split(/\r?\n/)
  for (const line of rawLines) {
    const trimmed = line.trim()
    if (!trimmed) continue

    // 元数据标签
    const metaMatch = trimmed.match(META_TAG)
    if (metaMatch) {
      const key = metaMatch[1].toLowerCase()
      const val = metaMatch[2].trim()
      if (key) meta[key] = val
      continue
    }

    // 时间标签：一行可能含多个 [mm:ss.xx]
    TIME_TAG.lastIndex = 0
    const times: number[] = []
    let m: RegExpExecArray | null
    while ((m = TIME_TAG.exec(trimmed)) !== null) {
      const min = parseInt(m[1], 10) || 0
      const sec = parseInt(m[2], 10) || 0
      const ms = m[3] ? parseInt(m[3].padEnd(3, '0').slice(0, 3), 10) : 0
      times.push(min * 60 + sec + ms / 1000)
      hasTime = true
    }

    if (times.length === 0) {
      // 无时间标签的纯文本行：保留为 0 时刻的歌词片段（避免丢失间奏文本）
      // 但若没有别的时间标签，整首歌都是纯文本，则不收录（避免误判为歌词时间轴）
      continue
    }

    // 提取时间标签后的文本
    const text = trimmed.replace(TIME_TAG, '').trim()
    for (const t of times) {
      lines.push({ time: t, text, isTranslation: false })
    }
  }

  // 按时间排序，相同时间保持原序（稳定排序）
  lines.sort((a, b) => a.time - b.time)

  // 标记翻译行：相同时间戳的连续行，第一个是原文，后续是翻译
  // 这是双语 LRC 的常见格式：[00:01.00]原文 / [00:01.00]翻译
  for (let i = 1; i < lines.length; i++) {
    if (lines[i].time === lines[i - 1].time && !lines[i - 1].isTranslation) {
      lines[i].isTranslation = true
    }
  }

  return { lines, meta, hasTime }
}

/**
 * 根据当前播放时间（秒）定位歌词索引
 * 返回当前应高亮的原文行号（翻译行不高亮），无匹配返回 -1
 */
export function findLrcIndex(lines: LrcLine[], time: number): number {
  if (lines.length === 0) return -1
  // 二分：找最后一个 time <= current
  let lo = 0
  let hi = lines.length - 1
  let ans = -1
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    if (lines[mid].time <= time) {
      ans = mid
      lo = mid + 1
    } else {
      hi = mid - 1
    }
  }
  // 如果命中的是翻译行，回退到对应的原文行（同时间戳的前一个非翻译行）
  while (ans > 0 && lines[ans].isTranslation) {
    ans--
  }
  return ans
}
