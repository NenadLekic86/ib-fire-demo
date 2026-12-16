import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Download, Pencil, Printer, Paperclip, History, Lock } from 'lucide-react'
import { useData, useSession, useStoreApi } from '@/hooks/useStore'
import { Badge, Button, Card, CardBody, CardHeader, EmptyState } from '@/components/ui'
import { KeyValue, ObligationBadge, OppStatusBadge, PageHeader } from '@/components/common'
import { ReportView, formatAnswer } from '@/components/ReportView'
import { useToast } from '@/components/ui/toast'
import { ALL_QUESTIONS } from '@/features/report/schema'
import { obligationBucket } from '@/lib/analytics'
import { formatDate, formatDateTime, formatMoney, fullName } from '@/lib/format'
import { downloadReportPdf } from '@/lib/pdf'
import type { Answers, DataSet } from '@/types'

function fieldLabel(id: string) {
  for (const q of ALL_QUESTIONS) {
    const i = q.inputs.find((x) => x.id === id)
    if (i) return `${q.number}. ${q.label}${i.label && q.inputs.length > 1 ? ` – ${i.label}` : ''}`
  }
  return id
}
function fieldValue(id: string, a: Answers, data: DataSet) {
  for (const q of ALL_QUESTIONS) {
    const i = q.inputs.find((x) => x.id === id)
    if (i) return formatAnswer(i, a, data) || '—'
  }
  return String(a[id] ?? '—')
}

export function ReportDetailPage() {
  const { id } = useParams()
  const data = useData()
  const api = useStoreApi()
  const { isAdmin, employeeId } = useSession()
  const navigate = useNavigate()
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const report = data.reports.find((r) => r.id === id)
  if (!report) return <EmptyState title="Izveštaj nije pronađen" action={<Link className="text-sm text-brand-700" to="/izvestaji">Nazad na izveštaje</Link>} />
  if (!isAdmin && report.employeeId !== employeeId) {
    return (
      <Card className="mx-auto max-w-lg p-6 text-center">
        <Lock className="mx-auto mb-2 size-6 text-slate-400" />
        <p className="text-sm font-medium">Ovaj izveštaj je podneo drugi komercijalista.</p>
        <p className="mt-1 text-xs text-slate-500">U prikazu komercijaliste vidljivi su samo sopstveni izveštaji (demo pravilo, ne sigurnosna kontrola).</p>
      </Card>
    )
  }
  const customer = data.customers.find((c) => c.id === report.customerId)
  const employee = data.employees.find((e) => e.id === report.employeeId)
  const opp = data.opportunities.find((o) => o.id === report.opportunityId)
  const ob = data.obligations.find((o) => o.id === report.obligationId)
  const atts = data.attachments.filter((a) => a.reportId === report.id)
  const events = data.audit.filter((e) => e.entityId === report.id || (opp && e.entityId === opp.id) || (ob && e.entityId === ob.id))

  const pdf = async () => {
    setBusy(true)
    try {
      await downloadReportPdf(report, data)
      api.logDocument(report.id, 'PDF')
      toast({ tone: 'success', title: 'PDF je preuzet' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader
        back={{ to: '/izvestaji', label: isAdmin ? 'Svi izveštaji' : 'Moji izveštaji' }}
        title={<span className="flex flex-wrap items-center gap-2">Izveštaj {report.id} {report.revisions.length > 0 && <Badge tone="amber">Ispravljen ({report.revisions.length})</Badge>}</span>}
        description={`${customer?.name} · poseta ${formatDateTime(report.visitAt)}`}
        actions={
          <>
            <Button variant="secondary" onClick={() => navigate(`/izvestaji/${report.id}/stampa`)}><Printer />Pregled za štampu</Button>
            <Button variant="secondary" onClick={pdf} disabled={busy}><Download />Preuzmi PDF</Button>
            <Button onClick={() => navigate(`/izvestaji/${report.id}/ispravka`)}><Pencil />Ispravka</Button>
          </>
        }
      />
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          <ReportView answers={report.answers} data={data} />
        </div>
        <div className="space-y-5">
          <Card>
            <CardHeader title="Podaci o izveštaju" />
            <CardBody>
              <KeyValue cols={1} items={[
                ['Broj izveštaja', report.id],
                ['Komercijalista', `${fullName(employee)} (${employee?.id})`],
                ['Kupac', customer ? <Link className="text-brand-700 hover:underline" to={`/kupci/${customer.id}`}>{customer.name} ({customer.code})</Link> : '—'],
                ['Datum i vreme posete', formatDateTime(report.visitAt)],
                ['Vreme slanja', formatDateTime(report.submittedAt)],
                ['Revizija', report.revisions.length ? `${report.revisions.length + 1}. verzija · poslednja izmena ${formatDateTime(report.revisions[report.revisions.length - 1].at)}` : 'Originalna verzija'],
              ]} />
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Povezana poslovna prilika" />
            <CardBody>
              {opp ? (
                <Link to={`/prilike/${opp.id}`} className="block rounded-md border border-slate-200 p-3 hover:border-brand-200">
                  <div className="flex items-center justify-between gap-2"><span className="text-xs font-semibold text-brand-700">{opp.id}</span><OppStatusBadge status={opp.status} /></div>
                  <p className="mt-1 text-sm font-medium">{opp.projectName}</p>
                  <p className="text-xs text-slate-500">{opp.stage} · {formatMoney(opp.value, opp.currency)}</p>
                </Link>
              ) : <p className="text-sm text-slate-500">Nema povezane prilike (P.17: {String(report.answers.q17 ?? '—')}).</p>}
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Sledeći kontakt / obaveza" />
            <CardBody>
              {ob ? (
                <Link to={`/obaveze?id=${ob.id}`} className="block rounded-md border border-slate-200 p-3 hover:border-brand-200">
                  <div className="flex items-center justify-between gap-2"><span className="text-xs font-semibold text-brand-700">{ob.id}</span><ObligationBadge bucket={obligationBucket(ob)} /></div>
                  <p className="mt-1 text-sm font-medium">{ob.objective}</p>
                  <p className="text-xs text-slate-500">Rok: {formatDate(ob.dueDate)}{ob.completionNote ? ` · ${ob.completionNote}` : ''}</p>
                </Link>
              ) : <p className="text-sm text-slate-500">Obaveza nije evidentirana za ovaj (stariji) izveštaj.</p>}
            </CardBody>
          </Card>
          <Card>
            <CardHeader title={`Prilozi (${atts.length})`} />
            <CardBody>
              {atts.length ? (
                <ul className="space-y-2">
                  {atts.map((a) => (
                    <li key={a.id} className="flex items-start gap-2 text-sm">
                      <Paperclip className="mt-0.5 size-4 text-slate-400" />
                      <div className="min-w-0"><p className="truncate">{a.fileName}</p><p className="text-xs text-slate-500">{a.type} · samo metapodaci (demo)</p></div>
                    </li>
                  ))}
                </ul>
              ) : <p className="text-sm text-slate-500">Nema priloga.</p>}
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Istorija aktivnosti" />
            <CardBody>
              <ol className="space-y-3">
                {events.map((e) => (
                  <li key={e.id} className="flex gap-2 text-sm">
                    <History className="mt-0.5 size-4 shrink-0 text-slate-400" />
                    <div className="min-w-0">
                      <p className="font-medium text-slate-800">{e.action}</p>
                      <p className="text-xs text-slate-500">{formatDateTime(e.at)} · {fullName(data.employees.find((x) => x.id === e.actorId))}</p>
                      <p className="text-xs text-slate-600">{e.description}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </CardBody>
          </Card>
        </div>
      </div>
      {report.revisions.length > 0 && (
        <Card className="mt-5">
          <CardHeader title="Ispravke izveštaja" description="Prethodne vrednosti su sačuvane (demo evidencija u pregledaču)." />
          <div className="divide-y divide-slate-100">
            {[...report.revisions].reverse().map((rev, i) => (
              <div key={rev.at} className="px-4 py-3 sm:px-5">
                <p className="text-sm font-medium">Ispravka {report.revisions.length - i} · {formatDateTime(rev.at)} · {fullName(data.employees.find((x) => x.id === rev.by))}</p>
                <p className="text-xs text-slate-600">Razlog: {rev.reason}</p>
                <div className="mt-2 overflow-x-auto">
                  <table className="w-full min-w-[560px] text-xs">
                    <thead><tr className="text-left text-slate-500"><th className="py-1 pr-3 font-medium">Polje</th><th className="py-1 pr-3 font-medium">Prethodna vrednost</th><th className="py-1 font-medium">Nova vrednost</th></tr></thead>
                    <tbody>
                      {rev.changedFields.map((f) => {
                        const nextAnswers = report.revisions[report.revisions.length - i]?.previousAnswers ?? report.answers
                        return (
                          <tr key={f} className="border-t border-slate-100 align-top">
                            <td className="py-1 pr-3 text-slate-700">{fieldLabel(f)}</td>
                            <td className="py-1 pr-3 text-red-800 line-through decoration-red-300">{fieldValue(f, rev.previousAnswers, data)}</td>
                            <td className="py-1 text-emerald-800">{fieldValue(f, nextAnswers, data)}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </>
  )
}
