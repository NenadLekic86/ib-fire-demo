import { useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { useData } from '@/hooks/useStore'
import { Button, Card, CardBody, CardHeader, Segmented } from '@/components/ui'
import { PageHeader, StatCard } from '@/components/common'
import { Donut, HBars, TimeLine, VBars } from '@/components/charts/Charts'
import { DashboardFilters, defaultFilters } from './DashboardPage'
import {
  competitorMentions, countBy, employeeActivity, filterObligations, filterOpportunities, filterReports, isSupportRequest, kpis, potentialDistribution, typeDistribution, visitsOverTime,
  type Filters, type Granularity,
} from '@/lib/analytics'
import { arr, str } from '@/features/report/schema'
import { POTENTIALS, PROJECT_STAGES } from '@/features/report/options'
import { formatDate, formatInt, formatMoney, fullName } from '@/lib/format'
import { downloadCsv, stamp } from '@/utils/download'

export function AnalyticsPage() {
  const data = useData()
  const [filters, setFilters] = useState<Filters>(defaultFilters)
  const [gran, setGran] = useState<Granularity>('week')
  const reports = useMemo(() => filterReports(data, filters), [data, filters])
  const opps = useMemo(() => filterOpportunities(data, filters), [data, filters])
  const obligations = useMemo(() => filterObligations(data, filters), [data, filters])
  const k = useMemo(() => kpis(data, filters), [data, filters])
  const activity = useMemo(() => employeeActivity(data, reports), [data, reports])
  const activeCustomers = data.customers.filter((c) => c.status === 'active' && (!filters.customerType || c.type === filters.customerType) && (!filters.potential || c.potential === filters.potential) && (!filters.customerId || c.id === filters.customerId))
  const visited = new Set(reports.map((r) => r.customerId))
  const coverage = activeCustomers.length ? Math.round((activeCustomers.filter((c) => visited.has(c.id)).length / activeCustomers.length) * 100) : 0
  const support = countBy(reports.filter(isSupportRequest), (r) => arr(r.answers, 'q36').filter((x) => x !== 'Nije potrebna'))
  const products = countBy(opps, (o) => o.product)
  const oppStatus = countBy(opps, (o) => o.status)
  const doneByMonth = useMemo(() => {
    const done = obligations.filter((o) => o.status === 'done' && o.completedAt).map((o) => ({ visitAt: o.completedAt! }))
    return visitsOverTime(done as never, 'month')
  }, [obligations])

  const exportReports = () =>
    downloadCsv(
      reports.map((r) => ({
        'Broj izveštaja': r.id, 'Datum posete': formatDate(r.visitAt), Komercijalista: fullName(data.employees.find((e) => e.id === r.employeeId)),
        'Šifra kupca': data.customers.find((c) => c.id === r.customerId)?.code, 'Tip kupca': str(r.answers, 'q5'), 'Svrha posete': str(r.answers, 'q9'),
        'Glavna tema': arr(r.answers, 'q10').join(', '), 'Reakcija kupca': str(r.answers, 'q15'), 'Projekat (P.17)': str(r.answers, 'q17'),
        'Kriterijumi izbora': arr(r.answers, 'q29').join(', '), 'Rezultat sastanka': str(r.answers, 'q32'), 'Potrebna podrška': arr(r.answers, 'q36').join(', '), Potencijal: str(r.answers, 'q37'),
      })),
      `analitika-izvestaji-demo-${stamp()}.csv`,
    )
  const exportSummary = () =>
    downloadCsv(
      [
        ...activity.map((a) => ({ Kategorija: 'Komercijalista', Naziv: fullName(a.employee), Vrednost: a.reports, Napomena: `kupci: ${a.customers}, otvorene prilike: ${a.openOpps}` })),
        ...countBy(reports, (r) => str(r.answers, 'q32')).map((x) => ({ Kategorija: 'Rezultat sastanka', Naziv: x.name, Vrednost: x.value, Napomena: '' })),
        ...countBy(reports, (r) => arr(r.answers, 'q29')).map((x) => ({ Kategorija: 'Kriterijum izbora', Naziv: x.name, Vrednost: x.value, Napomena: '' })),
        ...competitorMentions(reports).map((x) => ({ Kategorija: 'Konkurent', Naziv: x.name, Vrednost: x.value, Napomena: '' })),
        { Kategorija: 'Vrednost prilika', Naziv: 'EUR', Vrednost: k.value.EUR, Napomena: 'samo otvorene, bez duplikata' },
        { Kategorija: 'Vrednost prilika', Naziv: 'RSD', Vrednost: k.value.RSD, Napomena: 'samo otvorene, bez duplikata' },
      ],
      `analitika-zbirno-demo-${stamp()}.csv`,
    )

  return (
    <>
      <PageHeader
        title="Analitika"
        description="Sve vrednosti se računaju iz izveštaja i drugih demo zapisa, uključujući promene napravljene u ovom pregledaču."
        actions={<><Button variant="secondary" onClick={exportReports}><Download />CSV – izveštaji ({reports.length})</Button><Button variant="secondary" onClick={exportSummary}><Download />CSV – zbirno</Button></>}
      />
      <DashboardFilters filters={filters} setFilters={setFilters} data={data} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Posete" value={formatInt(k.visits)} />
        <StatCard label="Pokrivenost aktivnih kupaca" value={`${coverage}%`} hint={`${activeCustomers.filter((c) => visited.has(c.id)).length} od ${activeCustomers.length}`} />
        <StatCard label="Aktivne prilike" value={k.activeOpps} />
        <StatCard label="Vrednost – EUR" value={formatMoney(k.value.EUR, 'EUR')} />
        <StatCard label="Vrednost – RSD" value={formatMoney(k.value.RSD, 'RSD')} />
        <StatCard label="Izvršenje obaveza" value={`${k.followUpCompletion}%`} hint="završene / dospele" />
      </div>
      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card className="lg:col-span-2">
          <CardHeader title="Komercijalna aktivnost kroz vreme" actions={<Segmented ariaLabel="Granulacija" value={gran} onChange={setGran} options={[{ value: 'day', label: 'Dani' }, { value: 'week', label: 'Nedelje' }, { value: 'month', label: 'Meseci' }]} />} />
          <CardBody><TimeLine data={visitsOverTime(reports, gran)} height={260} /></CardBody>
        </Card>
        <Card>
          <CardHeader title="Aktivnost komercijalista" description="Broj evidentiranih poseta" />
          <CardBody><HBars data={activity.map((a) => ({ name: fullName(a.employee), value: a.reports }))} max={11} /></CardBody>
        </Card>
        <Card>
          <CardHeader title="Pokrivenost kupaca po komercijalisti" description="Broj različitih posećenih kupaca" />
          <CardBody><HBars data={activity.map((a) => ({ name: fullName(a.employee), value: a.customers }))} max={11} /></CardBody>
        </Card>
        <Card>
          <CardHeader title="Potencijal kupaca" description="Aktivni kupci prema filterima (P.37)" />
          <CardBody><Donut data={potentialDistribution(activeCustomers).map((p) => ({ ...p, name: POTENTIALS.find((x) => x.startsWith(p.name))! }))} centerLabel="kupaca" /></CardBody>
        </Card>
        <Card>
          <CardHeader title="Tipovi kupaca" description="Aktivni kupci (P.5)" />
          <CardBody><HBars data={typeDistribution(activeCustomers)} /></CardBody>
        </Card>
        <Card>
          <CardHeader title="Rezultati sastanaka" description="P.32" />
          <CardBody><HBars data={countBy(reports, (r) => str(r.answers, 'q32'))} max={10} /></CardBody>
        </Card>
        <Card>
          <CardHeader title="Reakcija kupaca" description="P.15" />
          <CardBody><HBars data={countBy(reports, (r) => str(r.answers, 'q15'))} max={10} /></CardBody>
        </Card>
        <Card>
          <CardHeader title="Zahtevi za proizvodima / sistemima" description="Poslovne prilike (P.20)" />
          <CardBody><HBars data={products} max={8} /></CardBody>
        </Card>
        <Card>
          <CardHeader title="Glavne teme sastanaka" description="P.10 – više izbora" />
          <CardBody><HBars data={countBy(reports, (r) => arr(r.answers, 'q10'))} max={9} /></CardBody>
        </Card>
        <Card>
          <CardHeader title="Zahtevi za internu podršku" description="P.36 – po službi" />
          <CardBody><HBars data={support} /></CardBody>
        </Card>
        <Card>
          <CardHeader title="Konkurencija" description="P.27 – izmišljeni nazivi konkurenata" />
          <CardBody><HBars data={competitorMentions(reports)} /></CardBody>
        </Card>
        <Card>
          <CardHeader title="Kriterijumi pri izboru dobavljača" description="P.29" />
          <CardBody><HBars data={countBy(reports, (r) => arr(r.answers, 'q29'))} max={8} /></CardBody>
        </Card>
        <Card>
          <CardHeader title="Informacije o konkurenciji" description="P.28" />
          <CardBody><HBars data={countBy(reports, (r) => arr(r.answers, 'q28'))} max={8} /></CardBody>
        </Card>
        <Card>
          <CardHeader title="Poslovne prilike po fazi" description="P.19 – originalna terminologija" />
          <CardBody><VBars data={PROJECT_STAGES.map((s, i) => ({ label: String(i + 1), value: opps.filter((o) => o.stage === s).length }))} valueLabel="Prilike" />
            <ol className="mt-2 grid grid-cols-1 gap-x-4 text-[11px] text-slate-500 sm:grid-cols-2">{PROJECT_STAGES.map((s, i) => <li key={s}>{i + 1}. {s}</li>)}</ol>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Poslovne prilike po statusu" description="Interni status (dodatak prototipa)" />
          <CardBody><Donut data={oppStatus} centerLabel="prilika" /></CardBody>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader title="Završene obaveze po mesecima" description={`Otvorene: ${k.openObligations} · istekao rok: ${k.overdue}`} />
          <CardBody><VBars data={doneByMonth} valueLabel="Završene" /></CardBody>
        </Card>
      </div>
      <p className="mt-4 text-xs text-slate-500">
        Napomena: analitika ne izvodi zaključke o učinku. Izostanak izveštaja ne znači da zaposleni nije radio. Projekcije i ocene uspešnosti nisu deo prototipa.
      </p>
    </>
  )
}
