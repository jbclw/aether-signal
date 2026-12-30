/**
 * LRC 歌词解析器
 * 支持：标准时间标签 [mm:ss.xx]、多时间标签行、ID 标签、offset 偏移、纯文本歌词
 * 逐字歌词：Enhanced LRC（A2 扩展）行内 <mm:ss.xx> 单词时间标签
 * 双语歌词：相同时间戳的多行中，第一行标记为原文，其余标记为翻译
 */

export interface LrcWord {
  /** 该词开始时间（秒） */
  time: number
  /** 词文本（通常包含尾随空格） */
  text: string
}

export interface LrcLine {
  time: number // 秒
  text: string
  /** 是否为翻译行（相同时间戳的后续行） */
  isTranslation: boolean
  /** 逐字时间轴（Enhanced LRC）；没有逐字标签时为 undefined */
  words?: LrcWord[]
}

export interface ParsedLrc {
  lines: LrcLine[]
  /** 元数据：ti 标题 / ar 艺人 / al 专辑 / by 制作人 / offset 偏移 */
  meta: Record<string, string>
  /** 是否含可用时间轴 */
  hasTime: boolean
}

const TIME_TAG = /\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?]/g
const WORD_TAG = /<(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?>/g
const META_TAG = /^\[(ti|ar|al|by|offset|length):(.*)\]$/i

function parseTagTime(m: RegExpExecArray): number {
  const min = parseInt(m[1], 10) || 0
  const sec = parseInt(m[2], 10) || 0
  const ms = m[3] ? parseInt(m[3].padEnd(3, '0').slice(0, 3), 10) : 0
  return min * 60 + sec + ms / 1000
}

function parseLineText(
  textPart: string,
  lineTime: number,
): { text: string; words?: LrcWord[] } {
  WORD_TAG.lastIndex = 0
  const words: LrcWord[] = []
  let found = false
  let lastIndex = 0
  let m: RegExpExecArray | null
  while ((m = WORD_TAG.exec(textPart)) !== null) {
    found = true
    const before = textPart.slice(lastIndex, m.index)
    const time = parseTagTime(m)
    if (words.length === 0) {
      if (before) words.push({ time: lineTime, text: before })
      words.push({ time, text: '' })
    } else {
      words[words.length - 1].text += before
      words.push({ time, text: '' })
    }
    lastIndex = WORD_TAG.lastIndex
  }
  if (!found) {
    return { text: textPart.trim() }
  }
  words[words.length - 1].text += textPart.slice(lastIndex)
  const cleaned = words.filter((w) => w.text.length > 0)
  if (cleaned.length > 0) {
    cleaned[0].text = cleaned[0].text.replace(/^\s+/, '')
    cleaned[cleaned.length - 1].text = cleaned[cleaned.length - 1].text.replace(/\s+$/, '')
  }
  return {
    text: textPart.replace(WORD_TAG, '').trim(),
    words: cleaned.length > 0 ? cleaned : undefined,
  }
}

export function parseLrc(raw: string): ParsedLrc {
  const timedLines: LrcLine[] = []
  const plainLines: string[] = []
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
      times.push(parseTagTime(m))
      hasTime = true
    }

    if (times.length === 0) {
      // 无时间标签的行先收集；若整份歌词没有任何时间轴，它们会作为纯文本歌词保留
      plainLines.push(trimmed)
      continue
    }

    // 提取行级时间标签后的文本，并解析 <mm:ss.xx> 逐字标签
    const textPart = trimmed.replace(TIME_TAG, '').trim()
    const parsed = parseLineText(textPart, times[0])
    for (const t of times) {
      timedLines.push({
        time: t,
        text: parsed.text,
        isTranslation: false,
        // 多时间标签行共用同一段逐字时间轴，需复制避免 offset 重复应用
        words: parsed.words ? parsed.words.map((w) => ({ ...w })) : undefined,
      })
    }
  }

  // [offset:ms]：正值表示歌词应提前显示（时间戳减小），结果钳制在 0 以上
  const offsetMs = parseInt(meta.offset ?? '', 10)
  const offset = Number.isFinite(offsetMs) ? offsetMs / 1000 : 0
  for (const line of timedLines) {
    line.time = Math.max(0, line.time - offset)
    if (line.words) {
      for (const w of line.words) w.time = Math.max(0, w.time - offset)
    }
  }

  // 没有时间轴：把所有非元数据行保留为纯文本歌词（time=0，供只读展示）
  const lines: LrcLine[] = hasTime
    ? timedLines
    : plainLines.map((text) => ({ time: 0, text, isTranslation: false }))

  // 按时间排序，相同时间保持原序（稳定排序）
  if (hasTime) lines.sort((a, b) => a.time - b.time)

  // 标记翻译行：仅在有时间轴时识别「同一时间戳的多行」为原文 + 翻译，
  // 纯文本歌词每行 time 都是 0，不能据此把所有后续行当成翻译
  if (hasTime) {
    for (let i = 1; i < lines.length; i++) {
      if (lines[i].time === lines[i - 1].time) {
        lines[i].isTranslation = true
      }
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
