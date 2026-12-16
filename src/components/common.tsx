// Shared page-level building blocks.
import { useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { ChevronDown, ChevronUp, ChevronsUpDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { Badge, Button, Select } from '@/components/ui'
import { cn } from '@/lib/utils'
import { POTENTIAL_SHORT } from '@/features/report/options'
import type { CustomerStatus, OpportunityStatus } from '@/types'
import type { ObligationBucket } from '@/lib/analytics'

export function PageHeader({ title, description, actions, back }: { title: ReactNode; description?: ReactNode; actions?: ReactNode; back?: { to: string; label: string } }) {
  return (
    <div className="mb-5">
      {back && (
        <Link to={back.to} className="mb-1 inline-flex min-h-7 items-center gap-1 text-xs font-medium text-slate-500 hover:text-brand-700">
          <ChevronLeft className="size-3.5" />
          {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">{title}</h1>
          {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  )
}

export function StatCard({ label, value, hint, to, icon: Icon, tone = 'default' }: { label: string; value: ReactNode; hint?: ReactNode; to?: string; icon?: React.ComponentType<{ className?: string }>; tone?: 'default' | 'warning' }) {
  const body = (
    <div className={cn('h-full rounded-lg border bg-white p-4 transition-colors', to && 'hover:border-brand-200', tone === 'warning' ? 'border-amber-200' : 'border-slate-200')}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-slate-500">{label}</p>
        {Icon && <Icon className={cn('size-4', tone === 'warning' ? 'text-amber-600' : 'text-slate-400')} />}
      </div>
      <div className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 tabular">{value}</div>
      {hint && <div className="mt-1 text-xs text-slate-500">{hint}</div>}
    </div>
  )
  return to ? <Link to={to} className="block h-full">{body}</Link> : body
}

export function PotentialBadge({ value }: { value?: string }) {
  if (!value) return <span className="text-slate-400">—</span>
  const k = POTENTIAL_SHORT[value] ?? value
  const tone = k === 'A' ? 'navy' : k === 'B' ? 'blue' : 'neutral'
  return <Badge tone={tone} title={value}>{k === 'D' ? 'D – nije procenjen' : value}</Badge>
}

export function CustomerStatusBadge({ status }: { status: CustomerStatus }) {
  const map = { active: ['Aktivan', 'green'], inactive: ['Neaktivan', 'neutral'], pending: ['Čeka odobrenje', 'amber'], rejected: ['Odbijen', 'red'] } as const
  const [label, tone] = map[status]
  return <Badge tone={tone}>{label}</Badge>
}

export function OppStatusBadge({ status }: { status: OpportunityStatus }) {
  const tone = status === 'Otvorena' ? 'blue' : status === 'Dobijena' ? 'green' : status === 'Izgubljena' ? 'red' : 'neutral'
  return <Badge tone={tone}>{status}</Badge>
}

export function ObligationBadge({ bucket }: { bucket: ObligationBucket }) {
  const map = { overdue: ['Istekao rok', 'red'], today: ['Danas', 'amber'], upcoming: ['Predstojeća', 'blue'], done: ['Završena', 'green'] } as const
  const [label, tone] = map[bucket]
  return <Badge tone={tone}>{label}</Badge>
}

// ---- Data table ---------------------------------------------------------------
export interface Column<T> {
  key: string
  header: string
  cell: (row: T) => ReactNode
  sortValue?: (row: T) => string | number
  className?: string
}

export function DataTable<T>({ rows, columns, rowKey, initialSort, pageSize = 15, empty, onRowClick, dense }: {
  rows: T[]; columns: Column<T>[]; rowKey: (r: T) => string; initialSort?: { key: string; dir: 'asc' | 'desc' }; pageSize?: number; empty?: ReactNode; onRowClick?: (r: T) => void; dense?: boolean
}) {
  const [sort, setSort] = useState(initialSort)
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(pageSize)
  const sorted = useMemo(() => {
    if (!sort) return rows
    const col = columns.find((c) => c.key === sort.key)
    if (!col?.sortValue) return rows
    const sv = col.sortValue
    return [...rows].sort((a, b) => {
      const x = sv(a), y = sv(b)
      const r = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'sr-Latn')
      return sort.dir === 'asc' ? r : -r
    })
  }, [rows, sort, columns])
  const pages = Math.max(1, Math.ceil(sorted.length / size))
  const current = Math.min(page, pages - 1)
  const visible = sorted.slice(current * size, current * size + size)

  if (!rows.length) return <>{empty}</>
  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/70">
              {columns.map((c) => (
                <th key={c.key} scope="col" className={cn('whitespace-nowrap px-3 py-2 text-xs font-semibold text-slate-600', c.className)}>
                  {c.sortValue ? (
                    <button
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                      onClick={() => setSort((s) => ({ key: c.key, dir: s?.key === c.key && s.dir === 'asc' ? 'desc' : 'asc' }))}
                    >
                      {c.header}
                      {sort?.key === c.key ? (sort.dir === 'asc' ? <ChevronUp className="size-3" /> : <ChevronDown className="size-3" />) : <ChevronsUpDown className="size-3 text-slate-300" />}
                    </button>
                  ) : (
                    c.header
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((r) => (
              <tr key={rowKey(r)} onClick={onRowClick ? () => onRowClick(r) : undefined} className={cn('border-b border-slate-100 last:border-0', onRowClick && 'cursor-pointer hover:bg-brand-50/40')}>
                {columns.map((c) => (
                  <td key={c.key} className={cn('px-3 align-top text-slate-700', dense ? 'py-1.5' : 'py-2.5', c.className)}>{c.cell(r)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-3 py-2 text-xs text-slate-500">
        <span>
          Prikazano {current * size + 1}–{Math.min(sorted.length, current * size + size)} od {sorted.length}
        </span>
        <div className="flex items-center gap-2">
          <Select aria-label="Broj redova po stranici" className="h-8 w-20 text-xs" value={size} onChange={(e) => { setSize(Number(e.target.value)); setPage(0) }}>
            {[10, 15, 25, 50].map((n) => <option key={n} value={n}>{n}</option>)}
          </Select>
          <Button variant="secondary" size="icon" aria-label="Prethodna stranica" disabled={current === 0} onClick={() => setPage(current - 1)}><ChevronLeft /></Button>
          <span className="tabular">{current + 1} / {pages}</span>
          <Button variant="secondary" size="icon" aria-label="Sledeća stranica" disabled={current >= pages - 1} onClick={() => setPage(current + 1)}><ChevronRight /></Button>
        </div>
      </div>
    </div>
  )
}

export function FilterBar({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-1 gap-2 border-b border-slate-100 p-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">{children}</div>
}

export function KeyValue({ items, cols = 2 }: { items: [string, ReactNode][]; cols?: 1 | 2 | 3 }) {
  return (
    <dl className={cn('grid gap-x-6 gap-y-3', cols === 1 ? 'grid-cols-1' : cols === 2 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3')}>
      {items.map(([k, v]) => (
        <div key={k} className="min-w-0">
          <dt className="text-xs text-slate-500">{k}</dt>
          <dd className="mt-0.5 break-words text-sm text-slate-900">{v || <span className="text-slate-400">—</span>}</dd>
        </div>
      ))}
    </dl>
  )
}
