// Serbian (Latin) formatting helpers. Dates use dd.MM.yyyy. and 24-hour time.

import type { Currency } from '@/types'

const pad = (n: number) => String(n).padStart(2, '0')

export function toDate(v: string | Date): Date {
  if (v instanceof Date) return v
  // Plain yyyy-mm-dd is interpreted as a local date (not UTC).
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) {
    const [y, m, d] = v.split('-').map(Number)
    return new Date(y, m - 1, d)
  }
  return new Date(v)
}

export function formatDate(v?: string | Date | null): string {
  if (!v) return '—'
  const d = toDate(v)
  if (Number.isNaN(d.getTime())) return '—'
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}.`
}

export function formatTime(v?: string | Date | null): string {
  if (!v) return ''
  const d = toDate(v)
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function formatDateTime(v?: string | Date | null): string {
  if (!v) return '—'
  return `${formatDate(v)} ${formatTime(v)}`
}

const MONTHS = ['januar', 'februar', 'mart', 'april', 'maj', 'jun', 'jul', 'avgust', 'septembar', 'oktobar', 'novembar', 'decembar']
const MONTHS_SHORT = ['jan', 'feb', 'mar', 'apr', 'maj', 'jun', 'jul', 'avg', 'sep', 'okt', 'nov', 'dec']
const DAYS = ['nedelja', 'ponedeljak', 'utorak', 'sreda', 'četvrtak', 'petak', 'subota']

export function formatLongDate(v: string | Date): string {
  const d = toDate(v)
  return `${DAYS[d.getDay()]}, ${d.getDate()}. ${MONTHS[d.getMonth()]} ${d.getFullYear()}.`
}
export const monthLabel = (year: number, month: number) => `${MONTHS_SHORT[month]} ${String(year).slice(2)}`
export const dayLabel = (d: Date) => `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.`

const numberFmt = new Intl.NumberFormat('sr-Latn-RS', { maximumFractionDigits: 2 })
const intFmt = new Intl.NumberFormat('sr-Latn-RS', { maximumFractionDigits: 0 })

export const formatNumber = (n: number | null | undefined) => (n === null || n === undefined ? '—' : numberFmt.format(n))
export const formatInt = (n: number) => intFmt.format(n)

export function formatMoney(n: number | null | undefined, currency: Currency | null | undefined): string {
  if (n === null || n === undefined || !currency) return 'Nije procenjeno'
  // Explicit currency code suffix keeps RSD and EUR unambiguous in tables and PDFs.
  return `${intFmt.format(Math.round(n))} ${currency}`
}

export function formatQuantity(q: number | null | undefined, unit: string | null | undefined): string {
  if (q === null || q === undefined || !unit) return '—'
  return `${numberFmt.format(q)} ${unit}`
}

export function toISODate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
/** Value for <input type="datetime-local"> */
export function toLocalInput(d: Date): string {
  return `${toISODate(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}
export function addDays(d: Date, n: number): Date {
  const r = new Date(d)
  r.setDate(r.getDate() + n)
  return r
}
/** Monday-based week start. */
export function startOfWeek(d: Date): Date {
  const s = startOfDay(d)
  const day = (s.getDay() + 6) % 7
  return addDays(s, -day)
}
export function startOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1)
}
export function daysBetween(a: Date, b: Date): number {
  return Math.round((startOfDay(b).getTime() - startOfDay(a).getTime()) / 86_400_000)
}

export function relativeDays(v: string): string {
  const n = daysBetween(new Date(), toDate(v))
  if (n === 0) return 'danas'
  if (n === 1) return 'sutra'
  if (n === -1) return 'juče'
  if (n > 1) return `za ${n} ${n % 10 === 1 && n % 100 !== 11 ? 'dan' : 'dana'}`
  const m = -n
  return `pre ${m} ${m % 10 === 1 && m % 100 !== 11 ? 'dan' : 'dana'}`
}

export const fullName = (e?: { firstName: string; lastName: string } | null) => (e ? `${e.firstName} ${e.lastName}` : '—')
export const initials = (e?: { firstName: string; lastName: string } | null) => (e ? `${e.firstName[0]}${e.lastName[0]}` : '?')

export function plural(n: number, one: string, few: string, many: string): string {
  const m10 = n % 10
  const m100 = n % 100
  if (m10 === 1 && m100 !== 11) return one
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few
  return many
}
