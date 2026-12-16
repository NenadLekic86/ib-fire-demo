import { Link, useNavigate, useParams } from 'react-router'
import { FilePlus2, Paperclip, FileText } from 'lucide-react'
import { useData, useSession, useStoreApi } from '@/hooks/useStore'
import { Button, Card, CardBody, CardHeader, EmptyState } from '@/components/ui'
import { CustomerStatusBadge, KeyValue, ObligationBadge, OppStatusBadge, PageHeader, PotentialBadge } from '@/components/common'
import { obligationBucket } from '@/lib/analytics'
import { str } from '@/features/report/schema'
import { formatDate, formatDateTime, formatMoney, fullName, toLocalInput } from '@/lib/format'

export function CustomerDetailPage() {
  const { id } = useParams()
  const data = useData()
  const api = useStoreApi()
  const { isAdmin, employeeId } = useSession()
  const navigate = useNavigate()
  const c = data.customers.find((x) => x.id === id)
  if (!c) return <EmptyState title="Kupac nije pronađen" action={<Link to="/kupci" className="text-sm text-brand-700">Nazad na kupce</Link>} />

  const allReports = data.reports.filter((r) => r.customerId === c.id).sort((a, b) => b.visitAt.localeCompare(a.visitAt))
  const reports = isAdmin ? allReports : allReports.filter((r) => r.employeeId === employeeId)
  const opps = data.opportunities.filter((o) => o.customerId === c.id)
  const obs = data.obligations.filter((o) => o.customerId === c.id).sort((a, b) => b.dueDate.localeCompare(a.dueDate))
  const docs = data.attachments.filter((a) => a.customerId === c.id)
  const history = [...allReports].reverse().map((r) => ({ at: r.visitAt, potential: str(r.answers, 'q37'), id: r.id }))
  const employee = data.employees.find((e) => e.id === c.assignedEmployeeId)

  const startReport = () => {
    // Pre-select this customer in the employee's draft.
    const eid = employeeId
    api.saveDraft({
      employeeId: eid,
      submissionKey: `sub-${Date.now()}`,
      step: 0,
      updatedAt: new Date().toISOString(),
      answers: { q1: toLocalInput(new Date()), q2: eid, q3: c.id, q4: `${c.city}, ${c.address}`, q5: c.type, q6: c.contactName, q6_phone: c.contactPhone, q6_email: c.contactEmail, q7: c.contactFunction, q39: [] },
    })
    navigate('/novi-izvestaj')
  }

  return (
    <>
      <PageHeader
        back={{ to: '/kupci', label: 'Kupci' }}
        title={<span className="flex flex-wrap items-center gap-2">{c.name} <CustomerStatusBadge status={c.status} /></span>}
        description={`${c.code} · ${c.city} · ${c.type}`}
        actions={
          <>
            {isAdmin && c.status === 'active' && <Button variant="secondary" onClick={() => api.setCustomerActive(c.id, false)}>Označi kao neaktivnog</Button>}
            {isAdmin && c.status === 'inactive' && <Button variant="secondary" onClick={() => api.setCustomerActive(c.id, true)}>Aktiviraj kupca</Button>}
            {(c.status === 'active' || c.status === 'pending') && <Button onClick={startReport}><FilePlus2 />Novi izveštaj za kupca</Button>}
          </>
        }
      />
      {c.status === 'pending' && (
        <div className="mb-4 rounded-md border border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900">
          Zahtev za ovog kupca čeka odobrenje administratora. {isAdmin && <Link to="/kupci" className="font-medium underline">Odobri ili odbij na listi kupaca.</Link>}
        </div>
      )}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card>
          <CardHeader title="Osnovni podaci" />
          <CardBody>
            <KeyValue cols={1} items={[
              ['Šifra kupca', c.code],
              ['Naziv firme', c.name],
              ['Tip kupca', c.type],
              ['Adresa', `${c.address}, ${c.city}`],
              ['Komercijalista', employee ? <Link className="inline-flex min-h-7 items-center text-brand-700 hover:underline" to={isAdmin ? `/zaposleni/${employee.id}` : '/moj-nalog'}>{fullName(employee)}</Link> : '—'],
              ['Ukupan potencijal', <PotentialBadge value={c.potential} />],
              ['U bazi od', formatDate(c.createdAt)],
              ...(c.decisionNote ? [['Napomena administratora', c.decisionNote] as [string, string]] : []),
            ]} />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Kontakt" description="Izmišljeni kontakt podaci" />
          <CardBody>
            <KeyValue cols={1} items={[
              ['Sagovornik', c.contactName],
              ['Funkcija', c.contactFunction],
              ['Telefon', c.contactPhone],
              ['E-mail', c.contactEmail],
            ]} />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Istorija procene potencijala" description="Iz pitanja 37 u izveštajima" />
          <CardBody>
            {history.length ? (
              <ol className="space-y-2">
                {history.slice(-8).map((h) => (
                  <li key={h.id} className="flex items-center justify-between gap-2 text-sm">
                    <Link to={`/izvestaji/${h.id}`} className="inline-flex min-h-7 items-center text-xs text-slate-500 hover:text-brand-700 tabular">{formatDate(h.at)} · {h.id}</Link>
                    <PotentialBadge value={h.potential} />
                  </li>
                ))}
              </ol>
            ) : <p className="text-sm text-slate-500">Još nema procene.</p>}
          </CardBody>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader title={`Istorija poseta (${reports.length})`} description={isAdmin ? undefined : 'Prikazani su samo vaši izveštaji.'} />
          {reports.length ? (
            <ul className="divide-y divide-slate-100">
              {reports.slice(0, 12).map((r) => (
                <li key={r.id}>
                  <Link to={`/izvestaji/${r.id}`} className="flex flex-wrap items-start gap-x-3 gap-y-0.5 px-4 py-2.5 hover:bg-slate-50 sm:px-5">
                    <FileText className="mt-0.5 size-4 text-slate-400" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium">{str(r.answers, 'q32')}</span>
                      <span className="block text-xs text-slate-500">{r.id} · {formatDateTime(r.visitAt)} · {fullName(data.employees.find((e) => e.id === r.employeeId))}</span>
                    </span>
                    <span className="text-xs text-slate-500">{str(r.answers, 'q9')}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <EmptyState title="Nema poseta" description="Za ovog kupca još nije poslat izveštaj." />}
        </Card>
        <Card>
          <CardHeader title={`Obaveze (${obs.length})`} />
          {obs.length ? (
            <ul className="divide-y divide-slate-100">
              {obs.slice(0, 8).map((o) => (
                <li key={o.id} className="px-4 py-2.5 sm:px-5">
                  <div className="flex items-center justify-between gap-2"><span className="truncate text-sm">{o.objective}</span><ObligationBadge bucket={obligationBucket(o)} /></div>
                  <p className="text-xs text-slate-500">{formatDate(o.dueDate)} · {fullName(data.employees.find((e) => e.id === o.employeeId))}</p>
                </li>
              ))}
            </ul>
          ) : <EmptyState title="Nema obaveza" />}
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader title={`Poslovne prilike (${opps.length})`} />
          {opps.length ? (
            <ul className="divide-y divide-slate-100">
              {opps.map((o) => (
                <li key={o.id}>
                  <Link to={`/prilike/${o.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2.5 hover:bg-slate-50 sm:px-5">
                    <span className="text-xs font-semibold text-brand-700">{o.id}</span>
                    <span className="min-w-0 flex-1 truncate text-sm">{o.projectName}</span>
                    <span className="text-xs text-slate-500">{o.stage}</span>
                    <span className="text-sm tabular">{formatMoney(o.value, o.currency)}</span>
                    <OppStatusBadge status={o.status} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : <EmptyState title="Nema poslovnih prilika" />}
        </Card>
        <Card>
          <CardHeader title="Dokumenti" description="Prilozi i PDF izveštaji" />
          <CardBody>
            <ul className="space-y-2 text-sm">
              {docs.map((d) => (
                <li key={d.id} className="flex items-start gap-2"><Paperclip className="mt-0.5 size-4 text-slate-400" /><span className="min-w-0"><span className="block truncate">{d.fileName}</span><span className="text-xs text-slate-500">{d.type} · {d.reportId}</span></span></li>
              ))}
              {reports.slice(0, 3).map((r) => (
                <li key={r.id} className="flex items-start gap-2"><FileText className="mt-0.5 size-4 text-slate-400" /><Link to={`/izvestaji/${r.id}`} className="inline-flex min-h-7 items-center text-brand-700 hover:underline">PDF izveštaja {r.id}</Link></li>
              ))}
              {!docs.length && !reports.length && <li className="text-slate-500">Nema dokumenata.</li>}
            </ul>
          </CardBody>
        </Card>
      </div>
    </>
  )
}
