import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { KeyRound, Power, FileText } from 'lucide-react'
import { useData, useStoreApi } from '@/hooks/useStore'
import { Avatar, Badge, Button, Card, CardBody, CardHeader, ConfirmDialog, EmptyState } from '@/components/ui'
import { DataTable, KeyValue, PageHeader, StatCard, type Column } from '@/components/common'
import { TimeLine } from '@/components/charts/Charts'
import { useToast } from '@/components/ui/toast'
import { employeeActivity, visitsOverTime } from '@/lib/analytics'
import { formatDate, formatDateTime, fullName, initials } from '@/lib/format'
import type { Employee } from '@/types'

function useEmployeeActions() {
  const api = useStoreApi()
  const toast = useToast()
  const [confirm, setConfirm] = useState<{ e: Employee; kind: 'toggle' | 'reset' } | null>(null)
  const dialog = (
    <ConfirmDialog
      open={!!confirm}
      onOpenChange={(o) => !o && setConfirm(null)}
      title={confirm?.kind === 'reset' ? 'Simulirati reset lozinke?' : confirm?.e.active ? 'Deaktivirati nalog?' : 'Aktivirati nalog?'}
      description={confirm ? `${fullName(confirm.e)} (${confirm.e.id})` : ''}
      confirmLabel={confirm?.kind === 'reset' ? 'Simuliraj reset' : confirm?.e.active ? 'Deaktiviraj' : 'Aktiviraj'}
      destructive={confirm?.kind === 'toggle' && confirm.e.active}
      onConfirm={() => {
        if (!confirm) return
        if (confirm.kind === 'reset') {
          api.requestPasswordReset(confirm.e.id)
          toast({ tone: 'info', title: 'Reset lozinke je samo simuliran', description: 'Nijedan e-mail nije poslat. Demo verzija nema lozinke ni stvarnu prijavu.' })
        } else {
          api.setEmployeeActive(confirm.e.id, !confirm.e.active)
          toast({ tone: 'success', title: confirm.e.active ? 'Nalog je deaktiviran (simulacija)' : 'Nalog je aktiviran (simulacija)' })
        }
        setConfirm(null)
      }}
    >
      <p className="rounded-md bg-slate-50 p-3 text-xs text-slate-600">
        {confirm?.kind === 'reset'
          ? 'Demo: biće zabeležen samo događaj u evidenciji aktivnosti. Ne postoje lozinke, servis za autentifikaciju niti slanje e-pošte.'
          : 'Demo: menja se samo status u ovom pregledaču. Deaktivirani zaposleni se ne nudi u izboru demo zaposlenog; istorija izveštaja ostaje sačuvana.'}
      </p>
    </ConfirmDialog>
  )
  return { dialog, ask: (e: Employee, kind: 'toggle' | 'reset') => setConfirm({ e, kind }) }
}

export function EmployeesPage() {
  const data = useData()
  const navigate = useNavigate()
  const actions = useEmployeeActions()
  const rows = useMemo(() => employeeActivity(data, data.reports), [data])
  type Row = (typeof rows)[number]
  const columns: Column<Row>[] = [
    { key: 'name', header: 'Zaposleni', cell: (r) => <span className="flex items-center gap-2"><Avatar text={initials(r.employee)} /><span><span className="block font-medium text-slate-900">{fullName(r.employee)}</span><span className="text-xs text-slate-500">{r.employee.email}</span></span></span>, sortValue: (r) => r.employee.lastName },
    { key: 'id', header: 'ID', cell: (r) => <span className="tabular">{r.employee.id}</span>, sortValue: (r) => r.employee.id },
    { key: 'region', header: 'Region', cell: (r) => r.employee.region, sortValue: (r) => r.employee.region },
    { key: 'role', header: 'Uloga', cell: (r) => r.employee.title, sortValue: (r) => r.employee.title },
    { key: 'status', header: 'Status naloga', cell: (r) => <Badge tone={r.employee.active ? 'green' : 'neutral'}>{r.employee.active ? 'Aktivan' : 'Neaktivan'}</Badge>, sortValue: (r) => String(r.employee.active) },
    { key: 'rep', header: 'Izveštaji', cell: (r) => <span className="tabular">{r.reports}</span>, sortValue: (r) => r.reports, className: 'text-right' },
    { key: 'cust', header: 'Posećeni kupci', cell: (r) => <span className="tabular">{r.customers}</span>, sortValue: (r) => r.customers, className: 'text-right' },
    { key: 'opp', header: 'Otv. prilike', cell: (r) => <span className="tabular">{r.openOpps}</span>, sortValue: (r) => r.openOpps, className: 'text-right' },
    { key: 'up', header: 'Predstojeće obaveze', cell: (r) => <span className="tabular">{r.upcoming}</span>, sortValue: (r) => r.upcoming, className: 'text-right' },
    { key: 'last', header: 'Poslednja aktivnost', cell: (r) => <span className="tabular">{r.lastActivity ? formatDateTime(r.lastActivity) : '—'}</span>, sortValue: (r) => r.lastActivity ?? '' },
  ]
  return (
    <>
      <PageHeader title="Zaposleni" description="Demonstracioni pregled komercijalista. Nema stvarnih naloga, lozinki ni prijave." />
      <Card>
        <DataTable rows={rows} columns={columns} rowKey={(r) => r.employee.id} initialSort={{ key: 'id', dir: 'asc' }} onRowClick={(r) => navigate(`/zaposleni/${r.employee.id}`)} />
      </Card>
      <p className="mt-3 text-xs text-slate-500">Broj izveštaja prikazuje samo evidentirane posete i nije mera ukupnog rada zaposlenog.</p>
      {actions.dialog}
    </>
  )
}

export function EmployeeDetailPage() {
  const { id } = useParams()
  const data = useData()
  const actions = useEmployeeActions()
  const e = data.employees.find((x) => x.id === id)
  if (!e) return <EmptyState title="Zaposleni nije pronađen" />
  const reports = data.reports.filter((r) => r.employeeId === e.id).sort((a, b) => b.visitAt.localeCompare(a.visitAt))
  const stats = employeeActivity(data, data.reports).find((x) => x.employee.id === e.id)
  const customers = data.customers.filter((c) => c.assignedEmployeeId === e.id)
  const events = data.audit.filter((a) => a.actorId === e.id || a.entityId === e.id).slice(0, 10)
  return (
    <>
      <PageHeader
        back={{ to: '/zaposleni', label: 'Zaposleni' }}
        title={<span className="flex flex-wrap items-center gap-2">{fullName(e)} <Badge tone={e.active ? 'green' : 'neutral'}>{e.active ? 'Aktivan' : 'Neaktivan'}</Badge></span>}
        description={`${e.id} · ${e.title} · ${e.region}`}
        actions={e.role === 'employee' && (
          <>
            <Button variant="secondary" onClick={() => actions.ask(e, 'reset')}><KeyRound />Reset lozinke (demo)</Button>
            <Button variant={e.active ? 'secondary' : 'default'} onClick={() => actions.ask(e, 'toggle')}><Power />{e.active ? 'Deaktiviraj' : 'Aktiviraj'}</Button>
          </>
        )}
      />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Izveštaji (ukupno)" value={reports.length} />
        <StatCard label="Posećeni kupci" value={stats?.customers ?? 0} />
        <StatCard label="Otvorene prilike" value={stats?.openOpps ?? 0} />
        <StatCard label="Predstojeće / istekle obaveze" value={`${stats?.upcoming ?? 0} / ${stats?.overdue ?? 0}`} />
      </div>
      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card>
          <CardHeader title="Podaci" />
          <CardBody>
            <KeyValue cols={1} items={[['Identifikator', e.id], ['E-mail (demo)', e.email], ['Uloga', e.title], ['Region', e.region], ['Zaposlen od', formatDate(e.joinedAt)], ['Dodeljeni kupci', String(customers.length)]]} />
          </CardBody>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader title="Posete po nedeljama" description="Poslednjih 12 nedelja" />
          <CardBody><TimeLine data={visitsOverTime(reports, 'week')} /></CardBody>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader title="Poslednji izveštaji" />
          <ul className="divide-y divide-slate-100">
            {reports.slice(0, 8).map((r) => (
              <li key={r.id}><Link to={`/izvestaji/${r.id}`} className="flex items-start gap-3 px-4 py-2.5 hover:bg-slate-50 sm:px-5"><FileText className="mt-0.5 size-4 text-slate-400" /><span className="min-w-0"><span className="block text-sm font-medium">{data.customers.find((c) => c.id === r.customerId)?.name}</span><span className="text-xs text-slate-500">{r.id} · {formatDateTime(r.visitAt)}</span></span></Link></li>
            ))}
            {!reports.length && <li><EmptyState title="Nema izveštaja" /></li>}
          </ul>
        </Card>
        <Card>
          <CardHeader title="Aktivnosti" />
          <CardBody>
            <ul className="space-y-2 text-sm">
              {events.map((ev) => <li key={ev.id}><p className="font-medium">{ev.action}</p><p className="text-xs text-slate-500">{formatDateTime(ev.at)} · {ev.description}</p></li>)}
            </ul>
          </CardBody>
        </Card>
      </div>
      {actions.dialog}
    </>
  )
}
