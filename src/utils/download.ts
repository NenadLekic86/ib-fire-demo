// Browser-only file helpers. Nothing is uploaded anywhere.

export function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function toCsv(rows: Record<string, unknown>[], columns?: string[]): string {
  const cols = columns ?? (rows[0] ? Object.keys(rows[0]) : [])
  const esc = (v: unknown) => {
    const s = v === null || v === undefined ? '' : Array.isArray(v) ? v.join(', ') : String(v)
    return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  return [cols.map(esc).join(';'), ...rows.map((r) => cols.map((c) => esc(r[c])).join(';'))].join('\r\n')
}

/** CSV with UTF-8 BOM and semicolon separator so Excel (sr-Latn) opens č/ć/š/ž/đ correctly. */
export function downloadCsv(rows: Record<string, unknown>[], fileName: string, columns?: string[]) {
  downloadBlob(new Blob(['﻿' + toCsv(rows, columns)], { type: 'text/csv;charset=utf-8' }), fileName)
}

export const stamp = () => new Date().toISOString().slice(0, 10)
