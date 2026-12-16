import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Plus, CalendarDays, CalendarRange, Building2, Briefcase, CalendarClock, AlertTriangle, FileText, Users, Wallet, LifeBuoy, ArrowRight } from 'lucide-react'
import { useData, useSession } from '@/hooks/useStore'
import { Button, Card, CardBody, CardHeader, EmptyState, Input, Label, Select, Segmented, Badge } from '@/components/ui'
import { PageHeader, StatCard, ObligationBadge, OppStatusBadge } from '@/components/common'
import { HBars, TimeLine, VBars, Donut } from '@/components/charts/Charts'
import {
  employeeDashboard, kpis, filterReports, filterOpportunities, filterObligations, visitsOverTime, employeeActivity, potentialDistribution, typeDistribution,
  countBy, competitorMentions, obligationBucket, isSupportRequest, type Filters, type Granularity,
} from '@/lib/analytics'
import { addDays, formatDate, formatDateTime, formatInt, formatLongDate, formatMoney, fullName, relativeDays, toISODate } from '@/lib/format'
import { arr, str } from '@/features/report/schema'
import { CUSTOMER_TYPES, POTENTIALS, PROJECT_STAGES } from '@/features/report/options'
import type { DataSet, Obligation, Report } from '@/types'

function ReportList({ reports, data, showEmployee }: { reports: Report[]; data: DataSet; showEmployee?: boolean }) {
  if (!reports.length) return <EmptyState title="Još nema izveštaja" />
  return (
    <ul className="divide-y divide-slate-100">
      {reports.map((r) => {
        const c = data.customers.find((x) => x.id === r.customerId)
        const e = data.employees.find((x) => x.id === r.employeeId)
        return (
          <li key={r.id}>
            <Link to={`/izvestaji/${r.id}`} className="flex items-start gap-3 px-4 py-2.5 hover:bg-slate-50 sm:px-5">
              <FileText className="mt-0.5 size-4 shrink-0 text-slate-400" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-900">{c?.name}</p>
                <p className="truncate text-xs text-slate-500">
                  {r.id} · {formatDateTime(r.visitAt)}{showEmployee ? ` · ${fullName(e)}` : ''}
                </p>
              </div>
              <span className="hidden max-w-[45%] truncate text-xs text-slate-600 sm:block">{str(r.answers, 'q32')}</span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

function ObligationList({ items, data, showEmployee }: { items: Obligation[]; data: DataSet; showEmployee?: boolean }) {
  if (!items.length) return <EmptyState title="Nema obaveza" />
  return (
    <ul className="divide-y divide-slate-100">
      {items.map((o) => {
        const c = data.customers.find((x) => x.id === o.customerId)
        const e = data.employees.find((x) => x.id === o.employeeId)
        return (
          <li key={o.id}>
            <Link to={`/obaveze?id=${o.id}`} className="flex items-start gap-3 px-4 py-2.5 hover:bg-slate-50 sm:px-5">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-900">{o.objective}</p>
                <p className="truncate text-xs text-slate-500">{c?.name}{showEmployee ? ` · ${fullName(e)}` : ''}</p>
              </div>
              <div className="shrink-0 text-right">
                <ObligationBadge bucket={obligationBucket(o)} />
                <p className="mt-0.5 text-[11px] text-slate-500">{formatDate(o.dueDate)} · {relativeDays(o.dueDate)}</p>
              </div>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

function EmployeeDashboard() {
  const data = useData()
  const { employee } = useSession()
  const navigate = useNavigate()
  const d = useMemo(() => employeeDashboard(data, employee.id), [data, employee.id])
  const mine = useMemo(() => data.reports.filter((r) => r.employeeId === employee.id), [data, employee.id])
  const weekly = useMemo(() => visitsOverTime(mine, 'week', new Date(), 8), [mine])
  const results = useMemo(() => countBy(mine.filter((r) => new Date(r.visitAt) >= addDays(new Date(), -90)), (r) => str(r.answers, 'q32')), [mine])
  const myOpps = data.opportunities.filter((o) => o.employeeId === employee.id && o.status === 'Otvorena').slice(0, 5)
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Dobro jutro' : hour < 18 ? 'Dobar dan' : 'Dobro veče'

  return (
    <>
      <PageHeader
        title={`${greeting}, ${employee.firstName}`}
        description={`${formatLongDate(new Date())} · ${employee.region}`}
        actions={<Button size="lg" onClick={() => navigate('/novi-izvestaj')}><Plus />Novi izveštaj</Button>}
      />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Posete danas" value={d.today} icon={CalendarDays} to="/izvestaji?period=danas" />
        <StatCard label="Posete ove nedelje" value={d.week} icon={CalendarRange} to="/izvestaji?period=nedelja" />
        <StatCard label="Posete ovog meseca" value={d.month} icon={CalendarRange} to="/izvestaji?period=mesec" />
        <StatCard label="Aktivni kupci" value={d.activeCustomers} icon={Building2} to="/kupci?moji=1" />
        <StatCard label="Otvorene poslovne prilike" value={d.openOpps} icon={Briefcase} to="/prilike" />
        <StatCard label="Predstojeće obaveze" value={d.upcoming.length} icon={CalendarClock} to="/obaveze?tab=upcoming" />
        <StatCard label="Obaveze sa isteklim rokom" value={d.overdue.length} icon={AlertTriangle} tone={d.overdue.length ? 'warning' : 'default'} to="/obaveze?tab=overdue" />
        <StatCard label="Ukupno mojih izveštaja" value={mine.length} icon={FileText} to="/izvestaji" />
      </div>
      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Poslednji poslati izveštaji" actions={<Link to="/izvestaji" className="text-xs font-medium text-brand-700 hover:underline">Svi moji izveštaji</Link>} />
          <ReportList reports={d.recent} data={data} />
        </Card>
        <Card>
          <CardHeader title="Obaveze" description="Istekli rok i predstojeće" actions={<Link to="/obaveze" className="text-xs font-medium text-brand-700 hover:underline">Sve</Link>} />
          <ObligationList items={[...d.overdue, ...d.upcoming.sort((a, b) => a.dueDate.localeCompare(b.dueDate))].slice(0, 7)} data={data} />
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader title="Moje posete po nedeljama" description="Poslednjih 8 nedelja" />
          <CardBody><TimeLine data={weekly} /></CardBody>
        </Card>
        <Card>
          <CardHeader title="Rezultati mojih sastanaka" description="Poslednjih 90 dana (P.32)" />
          <CardBody><HBars data={results} max={5} /></CardBody>
        </Card>
        <Card className="lg:col-span-3">
          <CardHeader title="Moje otvorene poslovne prilike" actions={<Link to="/prilike" className="text-xs font-medium text-brand-700 hover:underline">Sve prilike</Link>} />
          {myOpps.length ? (
            <ul className="divide-y divide-slate-100">
              {myOpps.map((o) => (
                <li key={o.id}>
                  <Link to={`/prilike/${o.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2.5 hover:bg-slate-50 sm:px-5">
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">{o.projectName}</span>
                    <span className="text-xs text-slate-500">{o.stage}</span>
                    <span className="text-sm font-medium tabular">{formatMoney(o.value, o.currency)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <EmptyState title="Nema otvorenih prilika" />}
        </Card>
      </div>
    </>
  )
}

const PERIODS = { '30': 30, '90': 90, '180': 180, '365': 365 } as const

export function DashboardFilters({ filters, setFilters, data, showOppStatus = true }: { filters: Filters; setFilters: (f: Filters) => void; data: DataSet; showOppStatus?: boolean }) {
  const upd = (p: Partial<Filters>) => setFilters({ ...filters, ...p })
  const preset = (days: number) => upd({ from: toISODate(addDays(new Date(), -days + 1)), to: toISODate(new Date()) })
  return (
    <Card className="mb-5">
      <div className="grid grid-cols-2 gap-3 p-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-8 [&>*]:min-w-0">
        <div className="col-span-2 sm:col-span-3 lg:col-span-4 xl:col-span-2">
          <Label>Period</Label>
          <div className="flex gap-2">
            <Input type="date" aria-label="Od datuma" value={filters.from ?? ''} onChange={(e) => upd({ from: e.target.value || undefined })} />
            <Input type="date" aria-label="Do datuma" value={filters.to ?? ''} onChange={(e) => upd({ to: e.target.value || undefined })} />
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1">
            {Object.entries(PERIODS).map(([k, v]) => (
              <button key={k} className="inline-flex min-h-7 items-center rounded border border-slate-200 px-2 text-[11px] text-slate-600 hover:bg-slate-100" onClick={() => preset(v)}>{v} dana</button>
            ))}
          </div>
        </div>
        <div>
          <Label htmlFor="flt-emp">Komercijalista</Label>
          <Select id="flt-emp" value={filters.employeeId ?? ''} onChange={(e) => upd({ employeeId: e.target.value || undefined })}>
            <option value="">Svi</option>
            {data.employees.filter((e) => e.role === 'employee').map((e) => <option key={e.id} value={e.id}>{fullName(e)}</option>)}
          </Select>
        </div>
        <div>
          <Label htmlFor="flt-cust">Kupac</Label>
          <Select id="flt-cust" value={filters.customerId ?? ''} onChange={(e) => upd({ customerId: e.target.value || undefined })}>
            <option value="">Svi</option>
            {[...data.customers].sort((a, b) => a.name.localeCompare(b.name)).map((c) => <option key={c.id} value={c.id}>{c.code} – {c.name}</option>)}
          </Select>
        </div>
        <div>
          <Label htmlFor="flt-type">Tip kupca</Label>
          <Select id="flt-type" value={filters.customerType ?? ''} onChange={(e) => upd({ customerType: e.target.value || undefined })}>
            <option value="">Svi</option>
            {CUSTOMER_TYPES.map((t) => <option key={t}>{t}</option>)}
          </Select>
        </div>
        <div>
          <Label htmlFor="flt-pot">Potencijal</Label>
          <Select id="flt-pot" value={filters.potential ?? ''} onChange={(e) => upd({ potential: e.target.value || undefined })}>
            <option value="">Svi</option>
            {POTENTIALS.map((t) => <option key={t}>{t}</option>)}
          </Select>
        </div>
        {showOppStatus && (
          <div>
            <Label htmlFor="flt-opp">Status prilike</Label>
            <Select id="flt-opp" value={filters.oppStatus ?? ''} onChange={(e) => upd({ oppStatus: (e.target.value || undefined) as Filters['oppStatus'] })}>
              <option value="">Svi</option>
              {['Otvorena', 'Dobijena', 'Izgubljena', 'Odložena'].map((t) => <option key={t}>{t}</option>)}
            </Select>
          </div>
        )}
        <div className="flex items-end">
          <Button variant="ghost" size="sm" onClick={() => setFilters(defaultFilters())}>Poništi filtere</Button>
        </div>
      </div>
    </Card>
  )
}

export const defaultFilters = (): Filters => ({ from: toISODate(addDays(new Date(), -89)), to: toISODate(new Date()) })

function AdminDashboard() {
  const data = useData()
  const navigate = useNavigate()
  const [filters, setFilters] = useState<Filters>(defaultFilters)
  const [gran, setGran] = useState<Granularity>('week')
  const k = useMemo(() => kpis(data, filters), [data, filters])
  const reports = useMemo(() => filterReports(data, filters), [data, filters])
  const opps = useMemo(() => filterOpportunities(data, filters), [data, filters])
  const obligations = useMemo(() => filterObligations(data, filters), [data, filters])
  const visitedCustomers = useMemo(() => data.customers.filter((c) => reports.some((r) => r.customerId === c.id)), [data, reports])
  const activity = useMemo(() => employeeActivity(data, reports), [data, reports])
  const timeline = useMemo(() => visitsOverTime(reports, gran), [reports, gran])
  const recentReports = [...reports].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)).slice(0, 8)
  const upcoming = obligations.filter((o) => ['today', 'upcoming'].includes(obligationBucket(o))).sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 6)
  const overdue = obligations.filter((o) => obligationBucket(o) === 'overdue').sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 6)
  const support = reports.filter(isSupportRequest).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)).slice(0, 6)
  const stages = PROJECT_STAGES.map((s) => ({ name: s, value: opps.filter((o) => o.stage === s).length })).filter((x) => x.value)

  return (
    <>
      <PageHeader
        title="Kontrolna tabla"
        description="Pregled komercijalnih aktivnosti – sve vrednosti su izračunate iz demo izveštaja."
        actions={<Button onClick={() => navigate('/novi-izvestaj')}><Plus />Novi izveštaj</Button>}
      />
      <DashboardFilters filters={filters} setFilters={setFilters} data={data} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Ukupan broj poseta" value={formatInt(k.visits)} icon={FileText} to="/izvestaji" hint="u izabranom periodu" />
        <StatCard label="Broj posećenih kupaca" value={k.customersVisited} icon={Building2} to="/kupci" />
        <StatCard label="Aktivni komercijalisti" value={k.activeEmployees} icon={Users} to="/zaposleni" hint="sa bar jednim izveštajem" />
        <StatCard label="Aktivne poslovne prilike" value={k.activeOpps} icon={Briefcase} to="/prilike" />
        <StatCard
          label="Procenjena vrednost prilika"
          icon={Wallet}
          to="/prilike"
          value={<span className="flex flex-col text-lg leading-tight"><span>{formatMoney(k.value.EUR, 'EUR')}</span><span>{formatMoney(k.value.RSD, 'RSD')}</span></span>}
          hint={`Odvojeno po valuti · ${k.value.notEstimated} bez procene`}
        />
        <StatCard label="Otvorene obaveze" value={k.openObligations} icon={CalendarClock} to="/obaveze" />
        <StatCard label="Obaveze sa isteklim rokom" value={k.overdue} icon={AlertTriangle} tone={k.overdue ? 'warning' : 'default'} to="/obaveze?tab=overdue" />
        <StatCard label="Zahtevi za internu podršku" value={k.supportRequests} icon={LifeBuoy} to="/izvestaji?podrska=1" hint="P.36 – potrebna podrška" />
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Posete kroz vreme"
            actions={<Segmented ariaLabel="Granulacija" value={gran} onChange={setGran} options={[{ value: 'day', label: 'Dani' }, { value: 'week', label: 'Nedelje' }, { value: 'month', label: 'Meseci' }]} />}
          />
          <CardBody><TimeLine data={timeline} height={240} /></CardBody>
        </Card>
        <Card>
          <CardHeader title="Potencijal posećenih kupaca" description="A/B/C/D (P.37)" />
          <CardBody><Donut data={potentialDistribution(visitedCustomers).map((p) => ({ ...p, name: POTENTIALS.find((x) => x.startsWith(p.name))! }))} centerLabel="kupaca" /></CardBody>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader title="Posete po komercijalistima" />
          <CardBody><VBars data={activity.filter((a) => a.reports > 0 || a.employee.active).map((a) => ({ label: a.employee.lastName, value: a.reports }))} valueLabel="Posete" /></CardBody>
        </Card>
        <Card>
          <CardHeader title="Raspodela prema tipu kupca" description="Posećeni kupci" />
          <CardBody><HBars data={typeDistribution(visitedCustomers)} /></CardBody>
        </Card>
        <Card>
          <CardHeader title="Faze poslovnih prilika" description="Originalna terminologija (P.19)" />
          <CardBody><HBars data={stages} max={9} /></CardBody>
        </Card>
        <Card>
          <CardHeader title="Najčešći rezultati sastanaka" description="P.32" />
          <CardBody><HBars data={countBy(reports, (r) => str(r.answers, 'q32'))} max={6} /></CardBody>
        </Card>
        <Card>
          <CardHeader title="Najčešće potrebe kupca" description="Glavna tema sastanka (P.10)" />
          <CardBody><HBars data={countBy(reports, (r) => arr(r.answers, 'q10'))} max={6} /></CardBody>
        </Card>
        <Card>
          <CardHeader title="Kriterijumi pri izboru dobavljača" description="P.29" />
          <CardBody><HBars data={countBy(reports, (r) => arr(r.answers, 'q29'))} max={6} /></CardBody>
        </Card>
        <Card>
          <CardHeader title="Najčešće pominjani konkurenti" description="P.27 – izmišljeni nazivi" />
          <CardBody><HBars data={competitorMentions(reports)} max={6} /></CardBody>
        </Card>
        <Card>
          <CardHeader title="Zahtevi za internu podršku" description="P.36" />
          {support.length ? (
            <ul className="divide-y divide-slate-100">
              {support.map((r) => (
                <li key={r.id}>
                  <Link to={`/izvestaji/${r.id}`} className="block px-4 py-2.5 hover:bg-slate-50 sm:px-5">
                    <p className="truncate text-sm font-medium">{data.customers.find((c) => c.id === r.customerId)?.name}</p>
                    <p className="truncate text-xs text-slate-500">{arr(r.answers, 'q36').join(', ')} · {formatDate(r.submittedAt)}</p>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <EmptyState title="Nema zahteva za podršku" />}
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title="Poslednje posete kupcima" actions={<Link to="/izvestaji" className="text-xs font-medium text-brand-700 hover:underline">Svi izveštaji</Link>} />
          <ReportList reports={recentReports} data={data} showEmployee />
        </Card>
        <Card>
          <CardHeader title="Nedavne poslovne prilike" actions={<Link to="/prilike" className="text-xs font-medium text-brand-700 hover:underline">Sve</Link>} />
          <ul className="divide-y divide-slate-100">
            {[...opps].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 6).map((o) => (
              <li key={o.id}>
                <Link to={`/prilike/${o.id}`} className="block px-4 py-2.5 hover:bg-slate-50 sm:px-5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="min-w-0 truncate text-sm font-medium">{data.customers.find((c) => c.id === o.customerId)?.name}</p>
                    <OppStatusBadge status={o.status} />
                  </div>
                  <p className="truncate text-xs text-slate-500">{o.product} · {formatMoney(o.value, o.currency)}</p>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <CardHeader title="Predstojeće obaveze" />
          <ObligationList items={upcoming} data={data} showEmployee />
        </Card>
        <Card>
          <CardHeader title="Obaveze sa isteklim rokom" />
          <ObligationList items={overdue} data={data} showEmployee />
        </Card>
        <Card>
          <CardHeader title="Napomena o tumačenju" />
          <CardBody className="text-xs leading-relaxed text-slate-600">
            Pokazatelji prikazuju samo evidentirane izveštaje. Izostanak izveštaja ne dokazuje da zaposleni nije radio – može se raditi o odsustvu, kancelarijskom radu ili neevidentiranim kontaktima.
          </CardBody>
        </Card>
        <Card className="lg:col-span-3">
          <CardHeader title="Pregled aktivnosti zaposlenih" description="U izabranom periodu" actions={<Link to="/zaposleni" className="text-xs font-medium text-brand-700 hover:underline">Zaposleni</Link>} />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead><tr className="border-b border-slate-200 bg-slate-50/70 text-left text-xs text-slate-600">
                <th className="px-4 py-2 font-semibold">Komercijalista</th><th className="px-3 py-2 font-semibold">Region</th><th className="px-3 py-2 text-right font-semibold">Posete</th><th className="px-3 py-2 text-right font-semibold">Kupci</th><th className="px-3 py-2 text-right font-semibold">Otvorene prilike</th><th className="px-3 py-2 text-right font-semibold">Predstojeće</th><th className="px-3 py-2 text-right font-semibold">Istekle</th><th className="px-3 py-2 font-semibold">Poslednja aktivnost</th>
              </tr></thead>
              <tbody>
                {activity.map((a) => (
                  <tr key={a.employee.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
                    <td className="px-4 py-2"><Link to={`/zaposleni/${a.employee.id}`} className="font-medium text-slate-900 hover:text-brand-700">{fullName(a.employee)}</Link> {!a.employee.active && <Badge>Neaktivan</Badge>}</td>
                    <td className="px-3 py-2 text-slate-600">{a.employee.region}</td>
                    <td className="px-3 py-2 text-right tabular">{a.reports}</td>
                    <td className="px-3 py-2 text-right tabular">{a.customers}</td>
                    <td className="px-3 py-2 text-right tabular">{a.openOpps}</td>
                    <td className="px-3 py-2 text-right tabular">{a.upcoming}</td>
                    <td className="px-3 py-2 text-right tabular">{a.overdue ? <span className="font-semibold text-amber-700">{a.overdue}</span> : 0}</td>
                    <td className="px-3 py-2 text-slate-600">{a.lastActivity ? formatDateTime(a.lastActivity) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
      <p className="mt-4 text-center text-xs text-slate-400"><ArrowRight className="inline size-3" /> Kartice i stavke su klikabilne i vode do odgovarajućih zapisa.</p>
    </>
  )
}

export function DashboardPage() {
  const { isAdmin } = useSession()
  return isAdmin ? <AdminDashboard /> : <EmployeeDashboard />
}
