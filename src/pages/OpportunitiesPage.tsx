import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Download, Search, LayoutList, Columns3, FileText } from 'lucide-react'
import { useData, useSession, useStoreApi } from '@/hooks/useStore'
import { Button, Card, CardBody, CardHeader, EmptyState, Input, Label, Segmented, Select } from '@/components/ui'
import { DataTable, KeyValue, OppStatusBadge, PageHeader, type Column } from '@/components/common'
import { normalize } from '@/components/forms/CustomerCombobox'
import { useToast } from '@/components/ui/toast'
import { PROJECT_STAGES } from '@/features/report/options'
import { valueByCurrency } from '@/lib/analytics'
import { formatDate, formatDateTime, formatMoney, formatQuantity, fullName } from '@/lib/format'
import { downloadCsv, stamp } from '@/utils/download'
import type { Opportunity, OpportunityStatus } from '@/types'

const STATUSES: OpportunityStatus[] = ['Otvorena', 'Dobijena', 'Izgubljena', 'Odložena']

export function OpportunitiesPage() {
  const data = useData()
  const { isAdmin, employeeId } = useSession()
  const navigate = useNavigate()
  const [view, setView] = useState<'table' | 'kanban'>('table')
  const [q, setQ] = useState('')
  const [stage, setStage] = useState('')
  const [status, setStatus] = useState('')
  const [currency, setCurrency] = useState('')
  const [emp, setEmp] = useState('')

  const list = useMemo(() => {
    const qq = normalize(q.trim())
    return data.opportunities.filter((o) => {
      if (!isAdmin && o.employeeId !== employeeId) return false
      const c = data.customers.find((x) => x.id === o.customerId)
      if (qq && !normalize(`${o.id} ${o.projectName} ${o.product} ${c?.name} ${c?.code}`).includes(qq)) return false
      if (stage && o.stage !== stage) return false
      if (status && o.status !== status) return false
      if (emp && o.employeeId !== emp) return false
      if (currency === 'none' ? o.valueStatus === 'Procenjeno' : currency && o.currency !== currency) return false
      return true
    })
  }, [data, q, stage, status, currency, emp, isAdmin, employeeId])
  const totals = valueByCurrency(list.filter((o) => o.status === 'Otvorena'))
  const cName = (o: Opportunity) => data.customers.find((c) => c.id === o.customerId)?.name ?? ''
  const reportsFor = (o: Opportunity) => data.reports.filter((r) => r.opportunityId === o.id).length

  const columns: Column<Opportunity>[] = [
    { key: 'id', header: 'Broj', cell: (o) => <span className="font-medium text-brand-700 tabular">{o.id}</span>, sortValue: (o) => o.id },
    { key: 'cust', header: 'Kupac', cell: (o) => <span className="font-medium text-slate-900">{cName(o)}</span>, sortValue: cName },
    { key: 'proj', header: 'Projekat', cell: (o) => <span className="line-clamp-2 text-xs">{o.projectName}</span>, sortValue: (o) => o.projectName },
    { key: 'prod', header: 'Proizvod / sistem', cell: (o) => <span className="text-xs">{o.product}</span>, sortValue: (o) => o.product },
    { key: 'stage', header: 'Faza projekta', cell: (o) => <span className="text-xs">{o.stage}</span>, sortValue: (o) => o.stage },
    { key: 'qty', header: 'Količina', cell: (o) => <span className="tabular">{formatQuantity(o.quantity, o.unit)}</span>, sortValue: (o) => o.quantity ?? -1 },
    { key: 'val', header: 'Vrednost', cell: (o) => <span className="whitespace-nowrap tabular">{formatMoney(o.value, o.currency)}</span>, sortValue: (o) => `${o.currency ?? 'Z'}${String(o.value ?? 0).padStart(12, '0')}` },
    { key: 'prob', header: 'Verovatnoća', cell: (o) => o.probability, sortValue: (o) => o.probability },
    { key: 'date', header: 'Očekivano', cell: (o) => <span className="tabular">{formatDate(o.expectedDate)}</span>, sortValue: (o) => o.expectedDate ?? '' },
    ...(isAdmin ? [{ key: 'emp', header: 'Odgovoran', cell: (o: Opportunity) => fullName(data.employees.find((e) => e.id === o.employeeId)), sortValue: (o: Opportunity) => o.employeeId }] : []),
    { key: 'rep', header: 'Posete', cell: (o) => <span className="tabular">{reportsFor(o)}</span>, sortValue: reportsFor, className: 'text-right' },
    { key: 'status', header: 'Status', cell: (o) => <OppStatusBadge status={o.status} />, sortValue: (o) => o.status },
  ]

  return (
    <>
      <PageHeader
        title="Poslovne prilike"
        description="Jedna prilika može biti povezana sa više izveštaja – u zbirovima se računa samo jednom. Faza projekta (P.19) je odvojena od internog statusa prilike."
        actions={
          <>
            <Segmented ariaLabel="Prikaz" value={view} onChange={setView} options={[{ value: 'table', label: <span className="inline-flex items-center gap-1"><LayoutList className="size-3.5" />Tabela</span> }, { value: 'kanban', label: <span className="inline-flex items-center gap-1"><Columns3 className="size-3.5" />Kanban</span> }]} />
            <Button variant="secondary" onClick={() => downloadCsv(list.map((o) => ({ Broj: o.id, Kupac: cName(o), Projekat: o.projectName, Proizvod: o.product, 'Faza projekta': o.stage, Količina: o.quantity ?? '', Jedinica: o.unit ?? '', 'Status količine': o.quantityStatus ?? '', Vrednost: o.value ?? '', Valuta: o.currency ?? '', 'Status procene': o.valueStatus, Verovatnoća: o.probability, 'Očekivani termin': formatDate(o.expectedDate), Status: o.status, 'Broj poseta': reportsFor(o) })), `poslovne-prilike-demo-${stamp()}.csv`)}><Download />Izvoz CSV</Button>
          </>
        }
      />
      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Card className="p-4"><p className="text-xs text-slate-500">Otvorene prilike (filtrirano)</p><p className="mt-1 text-2xl font-semibold tabular">{list.filter((o) => o.status === 'Otvorena').length}</p></Card>
        <Card className="p-4"><p className="text-xs text-slate-500">Procenjena vrednost – EUR</p><p className="mt-1 text-2xl font-semibold tabular">{formatMoney(totals.EUR, 'EUR')}</p></Card>
        <Card className="p-4"><p className="text-xs text-slate-500">Procenjena vrednost – RSD</p><p className="mt-1 text-2xl font-semibold tabular">{formatMoney(totals.RSD, 'RSD')}</p><p className="text-xs text-slate-500">{totals.notEstimated} otvorenih bez procene · valute se ne sabiraju</p></Card>
      </div>
      <Card>
        <div className="grid grid-cols-1 gap-3 border-b border-slate-100 p-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="sm:col-span-2">
            <Label htmlFor="opp-q">Pretraga</Label>
            <div className="relative"><Search className="absolute left-3 top-3 size-4 text-slate-400" /><Input id="opp-q" className="pl-9" placeholder="Projekat, proizvod, kupac ili šifra" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          </div>
          <div><Label htmlFor="opp-stage">Faza projekta</Label><Select id="opp-stage" value={stage} onChange={(e) => setStage(e.target.value)}><option value="">Sve</option>{PROJECT_STAGES.map((s) => <option key={s}>{s}</option>)}</Select></div>
          <div><Label htmlFor="opp-status">Status</Label><Select id="opp-status" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">Svi</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</Select></div>
          <div><Label htmlFor="opp-cur">Valuta</Label><Select id="opp-cur" value={currency} onChange={(e) => setCurrency(e.target.value)}><option value="">Sve</option><option>EUR</option><option>RSD</option><option value="none">Nije procenjeno</option></Select></div>
          {isAdmin && <div><Label htmlFor="opp-emp">Odgovoran</Label><Select id="opp-emp" value={emp} onChange={(e) => setEmp(e.target.value)}><option value="">Svi</option>{data.employees.filter((e) => e.role === 'employee').map((e) => <option key={e.id} value={e.id}>{fullName(e)}</option>)}</Select></div>}
        </div>
        {view === 'table' ? (
          <DataTable rows={list} columns={columns} rowKey={(o) => o.id} initialSort={{ key: 'id', dir: 'desc' }} onRowClick={(o) => navigate(`/prilike/${o.id}`)} empty={<EmptyState title="Nema prilika za izabrane filtere" />} />
        ) : (
          <div className="grid grid-cols-1 gap-3 p-3 md:grid-cols-2 xl:grid-cols-4">
            {STATUSES.map((s) => {
              const col = list.filter((o) => o.status === s)
              const t = valueByCurrency(col)
              return (
                <div key={s} className="rounded-md bg-slate-50 p-2">
                  <div className="mb-2 flex items-center justify-between px-1">
                    <OppStatusBadge status={s} />
                    <span className="text-xs text-slate-500 tabular">{col.length} · {formatMoney(t.EUR, 'EUR')} · {formatMoney(t.RSD, 'RSD')}</span>
                  </div>
                  <div className="space-y-2">
                    {col.map((o) => (
                      <Link key={o.id} to={`/prilike/${o.id}`} className="block rounded-md border border-slate-200 bg-white p-3 hover:border-brand-200">
                        <p className="text-xs font-semibold text-brand-700">{o.id} · {cName(o)}</p>
                        <p className="mt-0.5 line-clamp-2 text-sm">{o.product}</p>
                        <p className="mt-1 text-xs text-slate-500">{o.stage}</p>
                        <p className="mt-1 text-sm font-medium tabular">{formatMoney(o.value, o.currency)}</p>
                      </Link>
                    ))}
                    {!col.length && <p className="px-1 py-4 text-center text-xs text-slate-400">Nema prilika</p>}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </Card>
    </>
  )
}

export function OpportunityDetailPage() {
  const { id } = useParams()
  const data = useData()
  const api = useStoreApi()
  const toast = useToast()
  const { isAdmin, employeeId } = useSession()
  const o = data.opportunities.find((x) => x.id === id)
  if (!o) return <EmptyState title="Poslovna prilika nije pronađena" action={<Link to="/prilike" className="text-sm text-brand-700">Nazad</Link>} />
  const c = data.customers.find((x) => x.id === o.customerId)
  const reports = data.reports.filter((r) => r.opportunityId === o.id).sort((a, b) => b.visitAt.localeCompare(a.visitAt))
  const obs = data.obligations.filter((x) => x.opportunityId === o.id)
  const canEdit = isAdmin || o.employeeId === employeeId
  return (
    <>
      <PageHeader back={{ to: '/prilike', label: 'Poslovne prilike' }} title={<span className="flex flex-wrap items-center gap-2">{o.id} <OppStatusBadge status={o.status} /></span>} description={o.projectName} />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Detalji prilike" description="Podaci iz pitanja 18–26 poslednjeg povezanog izveštaja" />
          <CardBody>
            <KeyValue items={[
              ['Kupac', c ? <Link className="text-brand-700 hover:underline" to={`/kupci/${c.id}`}>{c.name} ({c.code})</Link> : '—'],
              ['Odgovoran komercijalista', fullName(data.employees.find((e) => e.id === o.employeeId))],
              ['Naziv projekta, investitor i lokacija (18)', o.projectName],
              ['Faza projekta (19)', o.stage],
              ['Traženi proizvod, sistem i namena (20)', o.product],
              ['Procena količine / površine (21)', o.quantity !== null ? `${formatQuantity(o.quantity, o.unit)} (${o.quantityStatus ?? '—'})` : 'Nije procenjeno'],
              ['Očekivani termin nabavke / primene (24)', formatDate(o.expectedDate)],
              ['Procena vrednosti i valuta (25)', o.valueStatus === 'Procenjeno' ? `${formatMoney(o.value, o.currency)} · osnov: ${o.valueBasis || '—'}` : 'Nije procenjeno'],
              ['Verovatnoća realizacije (26)', o.probability],
              ['Kreirano / ažurirano', `${formatDateTime(o.createdAt)} / ${formatDateTime(o.updatedAt)}`],
            ]} />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Interni status prilike" description="Dodatak prototipa – odvojeno od faze projekta" />
          <CardBody>
            <div className="grid grid-cols-2 gap-2">
              {STATUSES.map((s) => (
                <Button key={s} variant={o.status === s ? 'default' : 'secondary'} size="sm" disabled={!canEdit} onClick={() => { if (o.status !== s) { api.updateOpportunity(o.id, { status: s }, `Status promenjen: ${o.status} → ${s}`); toast({ tone: 'success', title: `Status prilike: ${s}` }) } }}>
                  {s}
                </Button>
              ))}
            </div>
            <p className="mt-3 text-xs text-slate-500">Promena se beleži u evidenciji aktivnosti i odmah utiče na kontrolnu tablu i analitiku.</p>
          </CardBody>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader title={`Povezane posete (${reports.length})`} />
          {reports.length ? (
            <ul className="divide-y divide-slate-100">
              {reports.map((r) => (
                <li key={r.id}>
                  <Link to={`/izvestaji/${r.id}`} className="flex items-start gap-3 px-4 py-2.5 hover:bg-slate-50 sm:px-5">
                    <FileText className="mt-0.5 size-4 text-slate-400" />
                    <span className="min-w-0 flex-1"><span className="block text-sm font-medium">{r.id} · {formatDateTime(r.visitAt)}</span><span className="block truncate text-xs text-slate-500">{String(r.answers.q32 ?? '')} · {fullName(data.employees.find((e) => e.id === r.employeeId))}</span></span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <EmptyState title="Nema povezanih poseta" />}
        </Card>
        <Card>
          <CardHeader title="Obaveze" />
          <CardBody>
            {obs.length ? <ul className="space-y-2 text-sm">{obs.map((x) => <li key={x.id}><Link to={`/obaveze?id=${x.id}`} className="text-brand-700 hover:underline">{x.objective}</Link> <span className="text-xs text-slate-500">· {formatDate(x.dueDate)} · {x.status === 'done' ? 'završena' : 'otvorena'}</span></li>)}</ul> : <p className="text-sm text-slate-500">Nema obaveza.</p>}
          </CardBody>
        </Card>
      </div>
    </>
  )
}
