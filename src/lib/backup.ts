export const BACKUP_PREFIX = 'aether.'

export interface BackupFile {
  app: 'aether'
  schema: 1
  version: string
  exportedAt: string
  data: Record<string, string>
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

/** 解析并校验备份文件文本，格式非法时抛出 Error */
export function parseBackup(text: string): BackupFile {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new Error('invalid-json')
  }
  if (!raw || typeof raw !== 'object') throw new Error('invalid-backup')
  const obj = raw as Record<string, unknown>
  if (obj.app !== 'aether') throw new Error('invalid-app')
  if (!obj.data || typeof obj.data !== 'object' || Array.isArray(obj.data)) {
    throw new Error('invalid-data')
  }
  const data: Record<string, string> = {}
  for (const [key, value] of Object.entries(obj.data as Record<string, unknown>)) {
    if (!key.startsWith(BACKUP_PREFIX) || typeof value !== 'string') {
      throw new Error('invalid-entry')
    }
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

/** 先移除现有 aether.* 键，再写入备份数据；返回写入数量 */
export function applyBackup(file: BackupFile): number {
  const existing: string[] = []
  for (let i = 0; i < window.localStorage.length; i++) {
    const key = window.localStorage.key(i)
    if (key && key.startsWith(BACKUP_PREFIX)) existing.push(key)
  }
  for (const key of existing) window.localStorage.removeItem(key)
  let count = 0
  for (const [key, value] of Object.entries(file.data)) {
    if (!key.startsWith(BACKUP_PREFIX)) continue
    window.localStorage.setItem(key, value)
    count++
  }
  return count
}
