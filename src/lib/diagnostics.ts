export interface DiagnosticRow {
  label: string
  value: string
  sub?: string
}

export interface DiagnosticsInput {
  generatedAt: string
  rows: DiagnosticRow[]
}

export function buildDiagnosticsText(input: DiagnosticsInput): string {
  const lines: string[] = ['# AETHER · DIAGNOSTICS', `generatedAt: ${input.generatedAt}`, '']
  for (const row of input.rows) {
    lines.push(`${row.label}: ${row.value}`)
    if (row.sub) lines.push(`  ${row.sub}`)
  }
  lines.push('', 'note: all probes are local; browser values may be estimates.')
  return lines.join('\n') + '\n'
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let value = bytes
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit++
  }
  const digits = unit === 0 ? 0 : value >= 10 ? 1 : 2
  return `${value.toFixed(digits)} ${units[unit]}`
}
