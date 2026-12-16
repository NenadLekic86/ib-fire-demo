import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { Download, Plus, Search } from 'lucide-react'
import { useData, useSession } from '@/hooks/useStore'
import { Button, Card, EmptyState, Input, Label, Select } from '@/components/ui'
import { DataTable, PageHeader, PotentialBadge, OppStatusBadge, type Column } from '@/components/common'
import { normalize } from '@/components/forms/CustomerCombobox'
import { CUSTOMER_TYPES, MEETING_RESULTS, POTENTIALS } from '@/features/report/options'
import { str } from '@/features/report/schema'
import { isSupportRequest } from '@/lib/analytics'
import { addDays, formatDate, formatDateTime, fullName, startOfMonth, startOfWeek, toISODate } from '@/lib/format'
import { downloadCsv, stamp } from '@/utils/download'
import type { DataSet, Report } from '@/types'

export interface ReportRow {
  r: Report
  customerCode: string
  customerName: string
  employee: string
  type: string
  result: string
  potential: string
  oppStatus: string
  followUp: string
}

export function toRows(data: DataSet, reports: Report[]): ReportRow[] {
  const cust = new Map(data.customers.map((c) => [c.id, c]))
  const emp = new Map(data.employees.map((e) => [e.id, e]))
  const opp = new Map(data.opportunities.map((o) => [o.id, o]))
  return reports.map((r) => {
    const c = cust.get(r.customerId)
    return {
      r,
      customerCode: c?.code ?? '',
      customerName: c?.name ?? '',
      employee: fullName(emp.get(r.employeeId)),
      type: str(r.answers, 'q5'),
      result: str(r.answers, 'q32'),
      potential: str(r.answers, 'q37'),
      oppStatus: r.opportunityId ? opp.get(r.opportunityId)?.status ?? '' : '',
      followUp: str(r.answers, 'q35_date'),
    }
  })
}

export interface ReportFilter { q: string; employeeId: string; type: string; result: string; potential: string; from: string; to: string; support: boolean }

export function applyReportFilter(rows: ReportRow[], f: ReportFilter): ReportRow[] {
  const q = normalize(f.q.trim())
  return rows.filter((x) => {
    if (q && !normalize(`${x.r.id} ${x.customerCode} ${x.customerName} ${x.employee}`).includes(q)) return false
    if (f.employeeId && x.r.employeeId !== f.employeeId) return false
    if (f.type && x.type !== f.type) return false
    if (f.result && x.result !== f.result) return false
    if (f.potential && x.potential !== f.potential) return false
    const d = toISODate(new Date(x.r.visitAt))
    if (f.from && d < f.from) return false
    if (f.to && d > f.to) return false
    if (f.support && !isSupportRequest(x.r)) return false
    return true
  })
}

function initialPeriod(p: string | null): { from: string; to: string } {
  const now = new Date()
  if (p === 'danas') return { from: toISODate(now), to: toISODate(now) }
  if (p === 'nedelja') return { from: toISODate(startOfWeek(now)), to: toISODate(now) }
  if (p === 'mesec') return { from: toISODate(startOfMonth(now)), to: toISODate(now) }
  return { from: '', to: '' }
}

export function ReportsPage() {
  const data = useData()
  const { isAdmin, employeeId } = useSession()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [f, setF] = useState<ReportFilter>(() => ({ q: params.get('q') ?? '', employeeId: '', type: '', result: '', potential: '', support: params.get('podrska') === '1', ...initialPeriod(params.get('period')) }))
  const upd = (p: Partial<ReportFilter>) => setF((x) => ({ ...x, ...p }))

  const scoped = useMemo(() => (isAdmin ? data.reports : data.reports.filter((r) => r.employeeId === employeeId)), [data.reports, isAdmin, employeeId])
  const rows = useMemo(() => applyReportFilter(toRows(data, scoped), f), [data, scoped, f])

  const columns: Column<ReportRow>[] = [
    { key: 'id', header: 'Broj', cell: (x) => <Link to={`/izvestaji/${x.r.id}`} className="font-medium text-brand-700 hover:underline tabular" onClick={(e) => e.stopPropagation()}>{x.r.id}</Link>, sortValue: (x) => x.r.id },
    { key: 'visit', header: 'Datum posete', cell: (x) => <span className="tabular">{formatDateTime(x.r.visitAt)}</span>, sortValue: (x) => x.r.visitAt },
    { key: 'sub', header: 'Poslato', cell: (x) => <span className="tabular">{formatDateTime(x.r.submittedAt)}</span>, sortValue: (x) => x.r.submittedAt },
    { key: 'code', header: 'Šifra', cell: (x) => <span className="tabular">{x.customerCode}</span>, sortValue: (x) => x.customerCode },
    { key: 'cust', header: 'Kupac', cell: (x) => <span className="font-medium text-slate-900">{x.customerName}</span>, sortValue: (x) => x.customerName },
    ...(isAdmin ? [{ key: 'emp', header: 'Komercijalista', cell: (x: ReportRow) => x.employee, sortValue: (x: ReportRow) => x.employee }] : []),
    { key: 'type', header: 'Tip kupca', cell: (x) => <span className="text-xs">{x.type}</span>, sortValue: (x) => x.type },
    { key: 'res', header: 'Rezultat sastanka', cell: (x) => <span className="text-xs">{x.result}</span>, sortValue: (x) => x.result },
    { key: 'pot', header: 'Potencijal', cell: (x) => <PotentialBadge value={x.potential} />, sortValue: (x) => x.potential },
    { key: 'opp', header: 'Prilika', cell: (x) => (x.oppStatus ? <OppStatusBadge status={x.oppStatus as never} /> : <span className="text-slate-400">—</span>), sortValue: (x) => x.oppStatus },
    { key: 'fu', header: 'Sledeći kontakt', cell: (x) => <span className="tabular">{formatDate(x.followUp)}</span>, sortValue: (x) => x.followUp },
  ]

  const exportCsv = () =>
    downloadCsv(
      rows.map((x) => ({
        'Broj izveštaja': x.r.id, 'Datum posete': formatDateTime(x.r.visitAt), 'Datum slanja': formatDateTime(x.r.submittedAt), 'Šifra kupca': x.customerCode, Kupac: x.customerName,
        Komercijalista: x.employee, 'Tip kupca': x.type, 'Rezultat sastanka': x.result, 'Potencijal kupca': x.potential, 'Status prilike': x.oppStatus, 'Sledeći kontakt': formatDate(x.followUp),
      })),
      `izvestaji-demo-${stamp()}.csv`,
    )

  return (
    <>
      <PageHeader
        title={isAdmin ? 'Svi izveštaji' : 'Moji izveštaji'}
        description={isAdmin ? 'Svi izveštaji o obilasku kupaca (demo podaci).' : 'Izveštaji koje ste vi poslali.'}
        actions={
          <>
            <Button variant="secondary" onClick={exportCsv} disabled={!rows.length}><Download />Izvoz CSV ({rows.length})</Button>
            <Button onClick={() => navigate('/novi-izvestaj')}><Plus />Novi izveštaj</Button>
          </>
        }
      />
      <Card>
        <div className="grid grid-cols-1 gap-3 border-b border-slate-100 p-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <Label htmlFor="rep-q">Pretraga</Label>
            <div className="relative">
              <Search className="absolute left-3 top-3 size-4 text-slate-400" />
              <Input id="rep-q" className="pl-9" placeholder="Broj, kupac, šifra ili komercijalista" value={f.q} onChange={(e) => upd({ q: e.target.value })} />
            </div>
          </div>
          {isAdmin && (
            <div>
              <Label htmlFor="rep-emp">Komercijalista</Label>
              <Select id="rep-emp" value={f.employeeId} onChange={(e) => upd({ employeeId: e.target.value })}>
                <option value="">Svi</option>
                {data.employees.filter((e) => e.role === 'employee').map((e) => <option key={e.id} value={e.id}>{fullName(e)}</option>)}
              </Select>
            </div>
          )}
          <div>
            <Label htmlFor="rep-type">Tip kupca</Label>
            <Select id="rep-type" value={f.type} onChange={(e) => upd({ type: e.target.value })}>
              <option value="">Svi</option>
              {CUSTOMER_TYPES.map((t) => <option key={t}>{t}</option>)}
            </Select>
          </div>
          <div>
            <Label htmlFor="rep-res">Rezultat sastanka</Label>
            <Select id="rep-res" value={f.result} onChange={(e) => upd({ result: e.target.value })}>
              <option value="">Svi</option>
              {MEETING_RESULTS.map((t) => <option key={t}>{t}</option>)}
            </Select>
          </div>
          <div>
            <Label htmlFor="rep-pot">Potencijal</Label>
            <Select id="rep-pot" value={f.potential} onChange={(e) => upd({ potential: e.target.value })}>
              <option value="">Svi</option>
              {POTENTIALS.map((t) => <option key={t}>{t}</option>)}
            </Select>
          </div>
          <div className="sm:col-span-2">
            <Label>Period posete</Label>
            <div className="flex gap-1">
              <Input type="date" aria-label="Od" value={f.from} onChange={(e) => upd({ from: e.target.value })} />
              <Input type="date" aria-label="Do" value={f.to} onChange={(e) => upd({ to: e.target.value })} />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 sm:col-span-2 lg:col-span-4">
            <label className="inline-flex min-h-8 cursor-pointer items-center gap-2 text-xs text-slate-600">
              <input type="checkbox" className="size-4" checked={f.support} onChange={(e) => upd({ support: e.target.checked })} /> Samo sa zahtevom za internu podršku
            </label>
            {[['Danas', 0], ['7 dana', 6], ['30 dana', 29]].map(([l, d]) => (
              <button key={l} className="inline-flex min-h-7 items-center rounded border border-slate-200 px-2 text-xs text-slate-600 hover:bg-slate-100" onClick={() => upd({ from: toISODate(addDays(new Date(), -Number(d))), to: toISODate(new Date()) })}>{l}</button>
            ))}
            <button className="inline-flex min-h-7 items-center text-xs font-medium text-brand-700 hover:underline" onClick={() => setF({ q: '', employeeId: '', type: '', result: '', potential: '', from: '', to: '', support: false })}>Poništi filtere</button>
          </div>
        </div>
        <DataTable
          rows={rows}
          columns={columns}
          rowKey={(x) => x.r.id}
          initialSort={{ key: 'visit', dir: 'desc' }}
          onRowClick={(x) => navigate(`/izvestaji/${x.r.id}`)}
          empty={<EmptyState title="Nema izveštaja za izabrane filtere" description="Promenite ili poništite filtere." />}
        />
      </Card>
    </>
  )
}
