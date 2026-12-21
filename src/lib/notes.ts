export interface NoteContent {
  text: string
  pinned?: boolean
  ts: number
  deletedAt?: number
}

const TAG_RE = /#([\p{L}\p{N}_-]+)/gu

/** 提取 #标签（支持中英文、数字、下划线、连字符），去重并保持出现顺序 */
export function extractTags(text: string): string[] {
  const out: string[] = []
  const seen = new Set<string>()
  for (const m of text.matchAll(TAG_RE)) {
    const tag = m[1]
    const key = tag.toLowerCase()
    if (!seen.has(key)) {
      seen.add(key)
      out.push(tag)
    }
  }
  return out
}

/** 非空白字符数（按 Unicode 码点） */
export function countChars(text: string): number {
  return Array.from(text.replace(/\s/g, '')).length
}

/** 字数估算：中文按字计，拉丁/数字按词计 */
export function countWords(text: string): number {
  const cjk = text.match(/[\u3400-\u9fff\uf900-\ufaff]/g)?.length ?? 0
  const latin = text.match(/[A-Za-z0-9]+(?:['’\-][A-Za-z0-9]+)*/g)?.length ?? 0
  return cjk + latin
}

export function filterNotes<T extends NoteContent>(
  notes: T[],
  query: string,
  tag: string | null,
  includeDeleted = false,
): T[] {
  const q = query.trim().toLowerCase()
  const tagKey = tag?.toLowerCase() ?? null
  return notes.filter((n) => {
    if (!includeDeleted && n.deletedAt) return false
    if (includeDeleted && !n.deletedAt) return false
    if (q && !n.text.toLowerCase().includes(q)) return false
    if (tagKey && !extractTags(n.text).some((t) => t.toLowerCase() === tagKey)) return false
    return true
  })
}

export interface HighlightSegment {
  text: string
  match: boolean
}

/** 把文本按查询词拆成可高亮片段（不区分大小写，空查询返回整段） */
export function splitHighlight(text: string, query: string): HighlightSegment[] {
  const q = query.trim()
  if (!q) return [{ text, match: false }]
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  let re: RegExp
  try {
    re = new RegExp(escaped, 'gi')
  } catch {
    return [{ text, match: false }]
  }
  const out: HighlightSegment[] = []
  let last = 0
  for (const m of text.matchAll(re)) {
    if (m.index === undefined) continue
    if (m.index > last) out.push({ text: text.slice(last, m.index), match: false })
    out.push({ text: m[0], match: true })
    last = m.index + m[0].length
  }
  if (last < text.length) out.push({ text: text.slice(last), match: false })
  return out.length > 0 ? out : [{ text, match: false }]
}

/** 导出全部未删除速记为 Markdown */
export function notesToMarkdown(notes: NoteContent[], now: Date = new Date()): string {
  const active = notes
    .filter((n) => !n.deletedAt)
    .sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.ts - a.ts)
  const head = [
    '# AETHER · 速记导出',
    '',
    `> 导出时间：${now.toLocaleString()} · 共 ${active.length} 条`,
    '',
  ]
  const body = active.flatMap((n, idx) => {
    const d = new Date(n.ts)
    const stamp = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
    const lines = [`## ${stamp}${n.pinned ? ' · 置顶' : ''}`, '', n.text, '']
    if (idx < active.length - 1) lines.push('---', '')
    return lines
  })
  return [...head, ...body].join('\n').trimEnd() + '\n'
}
