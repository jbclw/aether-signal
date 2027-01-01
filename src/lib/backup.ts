export const BACKUP_PREFIX = 'aether.'

export interface BackupFile {
  app: 'aether'
  schema: 1
  version: string
  exportedAt: string
  data: Record<string, string>
}

export type BackupErrorCode =
  | 'invalid-json'
  | 'invalid-backup'
  | 'invalid-app'
  | 'invalid-data'
  | 'invalid-entry'
  | 'quota'
  | 'write'

/** 备份相关错误：message 直接使用错误码，方便调用方区分 */
export class BackupError extends Error {
  code: BackupErrorCode
  constructor(code: BackupErrorCode) {
    super(code)
    this.name = 'BackupError'
    this.code = code
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

function isStringArray(value: unknown): boolean {
  return Array.isArray(value) && value.every((item) => typeof item === 'string')
}

const VALIDATORS: Record<string, (value: unknown) => boolean> = {
  'aether.notes': (v) =>
    Array.isArray(v) &&
    v.every(
      (n) => isRecord(n) && typeof n.id === 'string' && typeof n.text === 'string' && typeof n.ts === 'number',
    ),
  'aether.tasks.v1': (v) =>
    Array.isArray(v) &&
    v.every((t) => isRecord(t) && typeof t.id === 'string' && typeof t.title === 'string'),
  'aether.tasks.active': (v) => v === null || typeof v === 'string',
  'aether.orbit.v1': (v) => isRecord(v) && Array.isArray(v.habits) && isRecord(v.checkins),
  'aether.focus.history': (v) => isRecord(v),
  'aether.focus.session.v1': (v) => isRecord(v),
  'aether.ambient.scenes.v1': (v) => Array.isArray(v),
  'aether.mobilebar.v1': isStringArray,
  'aether.layout.v1': (v) => isRecord(v) && Array.isArray(v.order) && Array.isArray(v.hidden),
  'aether.ambient.v1': isRecord,
  'aether.synth.v1': isRecord,
  'aether.sound.v1': isRecord,
  'aether.prism.v1': isRecord,
  'aether.chronos.zones': isStringArray,
  'aether.chronos.countdown.v1': isRecord,
  'aether.cmd.recent': isStringArray,
  'aether.cmd.searchHistory': isStringArray,
  'aether.term.history': isStringArray,
}

/** 校验单个备份条目：已知 JSON 键必须能解析并符合结构，未知键按原样字符串保留 */
function validateEntry(key: string, value: string): void {
  if (!key.startsWith(BACKUP_PREFIX)) throw new BackupError('invalid-entry')
  const validator = VALIDATORS[key]
  if (!validator) return
  let parsed: unknown
  try {
    parsed = JSON.parse(value)
  } catch {
    throw new BackupError('invalid-data')
  }
  if (!validator(parsed)) throw new BackupError('invalid-data')
}

export function createBackup(): BackupFile {
  const data: Record<string, string> = {}
  for (let i = 0; i < window.localStorage.length; i++) {
    const key = window.localStorage.key(i)
    if (!key || !key.startsWith(BACKUP_PREFIX)) continue
    const value = window.localStorage.getItem(key)
    if (value !== null) data[key] = value
  }
  return {
    app: 'aether',
    schema: 1,
    version: typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'dev',
    exportedAt: new Date().toISOString(),
    data,
  }
}

function triggerDownload(filename: string, content: string) {
  const blob = new Blob([content], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** 导出所有 aether.* 本地数据，返回导出的键数量 */
export function downloadBackup(): number {
  const backup = createBackup()
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  triggerDownload(`aether-backup-${stamp}.json`, JSON.stringify(backup, null, 2))
  return Object.keys(backup.data).length
}

/** 解析并校验备份文件文本，格式非法时抛出 BackupError */
export function parseBackup(text: string): BackupFile {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new BackupError('invalid-json')
  }
  if (!isRecord(raw)) throw new BackupError('invalid-backup')
  const obj = raw
  if (obj.app !== 'aether') throw new BackupError('invalid-app')
  if (!isRecord(obj.data)) throw new BackupError('invalid-data')
  const data: Record<string, string> = {}
  for (const [key, value] of Object.entries(obj.data)) {
    if (typeof value !== 'string') throw new BackupError('invalid-entry')
    validateEntry(key, value)
    data[key] = value
  }
  return {
    app: 'aether',
    schema: 1,
    version: typeof obj.version === 'string' ? obj.version : 'unknown',
    exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : '',
    data,
  }
}

function listAetherKeys(): string[] {
  const keys: string[] = []
  for (let i = 0; i < window.localStorage.length; i++) {
    const key = window.localStorage.key(i)
    if (key && key.startsWith(BACKUP_PREFIX)) keys.push(key)
  }
  return keys
}

/**
 * 原子替换所有 aether.* 数据：先快照现有键值，写入失败时完整回滚并抛出
 * BackupError('quota' | 'write')，保证原数据不会被半途清空。
 */
export function applyBackup(file: BackupFile): number {
  const snapshot = new Map<string, string>()
  for (const key of listAetherKeys()) {
    const value = window.localStorage.getItem(key)
    if (value !== null) snapshot.set(key, value)
  }
  const entries = Object.entries(file.data).filter(([key]) => key.startsWith(BACKUP_PREFIX))
  try {
    for (const key of listAetherKeys()) window.localStorage.removeItem(key)
    for (const [key, value] of entries) window.localStorage.setItem(key, value)
  } catch (err) {
    // 回滚：清掉任何已写入的新键，恢复全部旧键
    try {
      for (const key of listAetherKeys()) window.localStorage.removeItem(key)
      for (const [key, value] of snapshot) window.localStorage.setItem(key, value)
    } catch {
      /* 回滚也失败时至少保留原错误 */
    }
    const name = (err as { name?: string } | null)?.name ?? ''
    throw new BackupError(name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED' ? 'quota' : 'write')
  }
  return entries.length
}
