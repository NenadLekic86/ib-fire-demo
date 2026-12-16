import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { CheckCircle2, Download, Eye, FilePlus2, LayoutDashboard, Save, Trash2 } from 'lucide-react'
import { useData, useSession, useStoreApi, useStoreState } from '@/hooks/useStore'
import { PageHeader } from '@/components/common'
import { Button, Card, ConfirmDialog, Select, Label } from '@/components/ui'
import { ReportWizard } from '@/components/forms/ReportWizard'
import { useToast } from '@/components/ui/toast'
import { buildAutofill } from '@/features/report/autofill'
import { formatDate, formatDateTime, toLocalInput } from '@/lib/format'
import { downloadReportPdf } from '@/lib/pdf'
import { uid } from '@/utils/rng'
import type { Answers, Report } from '@/types'

const freshAnswers = (employeeId: string): Answers => ({ q1: toLocalInput(new Date()), q2: employeeId, q39: [] })

function SuccessScreen({ report, onNew }: { report: Report; onNew: () => void }) {
  const data = useData()
  const api = useStoreApi()
  const navigate = useNavigate()
  const toast = useToast()
  const customer = data.customers.find((c) => c.id === report.customerId)
  const opp = data.opportunities.find((o) => o.id === report.opportunityId)
  const ob = data.obligations.find((o) => o.id === report.obligationId)
  const pdf = async () => {
    await downloadReportPdf(report, data)
    api.logDocument(report.id, 'PDF')
    toast({ tone: 'success', title: 'PDF je preuzet', description: `${report.id}_izvestaj_o_obilasku_DEMO.pdf` })
  }
  return (
    <Card className="mx-auto max-w-2xl">
      <div className="px-6 py-8 text-center">
        <CheckCircle2 className="mx-auto size-12 text-emerald-600" />
        <h1 className="mt-3 text-lg font-semibold">Izveštaj je uspešno poslat</h1>
        <p className="mt-1 text-sm text-slate-500">Broj izveštaja <span className="font-semibold text-slate-900">{report.id}</span> · {formatDateTime(report.submittedAt)}</p>
        <div className="mx-auto mt-5 max-w-md rounded-md border border-slate-200 bg-slate-50 p-4 text-left text-sm">
          <p><span className="text-slate-500">Kupac:</span> {customer?.name} ({customer?.code})</p>
          {opp && <p className="mt-1"><span className="text-slate-500">Poslovna prilika:</span> <Link className="text-brand-700 hover:underline" to={`/prilike/${opp.id}`}>{opp.id}</Link> – {opp.projectName}</p>}
          {ob && <p className="mt-1"><span className="text-slate-500">Kreirana obaveza:</span> {ob.objective} do {formatDate(ob.dueDate)}</p>}
          <p className="mt-2 text-xs text-slate-500">Izveštaj je odmah vidljiv u listi izveštaja, kod kupca, na kontrolnoj tabli i u analitici. Podaci su sačuvani samo u ovom pregledaču.</p>
        </div>
        <div className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Button variant="secondary" onClick={() => navigate(`/izvestaji/${report.id}`)}><Eye />Pregled izveštaja</Button>
          <Button variant="secondary" onClick={pdf}><Download />Preuzmi PDF</Button>
          <Button variant="secondary" onClick={onNew}><FilePlus2 />Novi izveštaj</Button>
          <Button onClick={() => navigate('/')}><LayoutDashboard />Povratak na kontrolnu tablu</Button>
        </div>
      </div>
    </Card>
  )
}

export function NewReportPage() {
  const api = useStoreApi()
  const { overlay } = useStoreState()
  const data = useData()
  const { isAdmin, employeeId, employee } = useSession()
  const toast = useToast()
  const draft = overlay.drafts[employeeId]
  const [answers, setAnswers] = useState<Answers>(() => (draft ? { ...draft.answers, q2: employeeId } : freshAnswers(employeeId)))
  const [step, setStep] = useState(draft?.step ?? 0)
  const [key, setKey] = useState(() => draft?.submissionKey ?? uid('sub-'))
  const [submitted, setSubmitted] = useState<Report | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const submittingRef = useRef(false)
  const restoredRef = useRef(!!draft)
  const [prevEmployee, setPrevEmployee] = useState(employeeId)

  // Switching the demo employee loads that employee's own draft.
  if (prevEmployee !== employeeId) {
    setPrevEmployee(employeeId)
    const d = overlay.drafts[employeeId]
    setAnswers(d ? { ...d.answers, q2: employeeId } : freshAnswers(employeeId))
    setStep(d?.step ?? 0)
    setKey(d?.submissionKey ?? uid('sub-'))
    setSubmitted(null)
  }

  // Draft autosave (debounced).
  useEffect(() => {
    if (submitted) return
    const hasContent = Object.keys(answers).some((k) => !['q1', 'q2', 'q39'].includes(k))
    if (!hasContent) return
    const t = setTimeout(() => api.saveDraft({ employeeId, submissionKey: key, answers, step, updatedAt: new Date().toISOString() }), 500)
    return () => clearTimeout(t)
  }, [answers, step, key, employeeId, submitted, api])

  useEffect(() => {
    if (restoredRef.current) {
      restoredRef.current = false
      toast({ tone: 'info', title: 'Nastavljate sačuvanu skicu', description: 'Skica izveštaja je automatski sačuvana u ovom pregledaču.' })
    }
  }, [toast])

  const reset = () => {
    api.discardDraft(employeeId)
    setAnswers(freshAnswers(employeeId))
    setStep(0)
    setKey(uid('sub-'))
    setSubmitted(null)
    submittingRef.current = false
  }

  const submit = () => {
    if (submittingRef.current) return // guards against double clicks
    submittingRef.current = true
    setSubmitting(true)
    const res = api.submitReport(answers, key)
    setSubmitting(false)
    if (res.ok) {
      setSubmitted(res.report)
      toast({ tone: 'success', title: `Izveštaj ${res.report.id} je poslat` })
      window.scrollTo({ top: 0 })
      return
    }
    submittingRef.current = false
    if (res.reason === 'duplicate') {
      toast({ tone: 'warning', title: 'Izveštaj je već poslat', description: `Isti izveštaj je ranije sačuvan kao ${res.existingId}. Duplikat nije kreiran.` })
    } else if (res.reason === 'customer') {
      toast({ tone: 'warning', title: 'Izaberite kupca' })
    } else {
      toast({ tone: 'warning', title: 'Izveštaj nije potpun', description: 'Proverite obavezna polja.' })
    }
  }

  const autofill = () => {
    setAnswers((a) => buildAutofill(data, employee, a, { defaultCurrency: overlay.settings.defaultCurrency }))
    toast({ tone: 'info', title: 'Popunjeno demo podacima', description: 'Izmišljeni odgovori su uneti i mogu se menjati.' })
  }

  if (submitted) return <SuccessScreen report={data.reports.find((r) => r.id === submitted.id) ?? submitted} onNew={reset} />

  return (
    <>
      <PageHeader
        title="Novi izveštaj o obilasku kupca"
        description="Cilj forme: da osoba koja nije prisustvovala sastanku može jasno da utvrdi ko je posećen, šta je kupcu potrebno, koja poslovna prilika postoji, šta je dogovoreno i ko preuzima sledeći korak."
        actions={
          <>
            {draft && <span className="inline-flex items-center gap-1 text-xs text-slate-500"><Save className="size-3.5" />Skica sačuvana {formatDateTime(draft.updatedAt)}</span>}
            <Button variant="ghost" size="sm" onClick={() => setConfirmDiscard(true)}><Trash2 />Odbaci skicu</Button>
          </>
        }
      />
      {isAdmin && (
        <Card className="mb-4 flex flex-wrap items-center gap-3 border-amber-200 bg-amber-50/50 px-4 py-3">
          <p className="min-w-0 flex-[1_1_16rem] text-sm text-amber-900">Izveštaj podnosi komercijalista. U prikazu administratora izaberite u čije ime se demonstrira unos:</p>
          <div className="flex w-full items-center gap-2 sm:w-auto">
            <Label htmlFor="adm-emp" className="mb-0 shrink-0">Komercijalista</Label>
            <Select id="adm-emp" className="h-9 flex-1 text-xs sm:w-56 sm:flex-none" value={employeeId} onChange={(e) => api.setSession({ employeeId: e.target.value })}>
              {data.employees.filter((e) => e.role === 'employee' && e.active).map((e) => <option key={e.id} value={e.id}>{e.firstName} {e.lastName}</option>)}
            </Select>
          </div>
        </Card>
      )}
      <ReportWizard
        answers={answers}
        onChange={setAnswers}
        step={step}
        onStepChange={setStep}
        onFinish={submit}
        finishLabel="Pošalji izveštaj"
        finishing={submitting}
        onAutofill={autofill}
      />
      <ConfirmDialog
        open={confirmDiscard}
        onOpenChange={setConfirmDiscard}
        title="Odbaciti skicu izveštaja?"
        description="Svi uneti odgovori biće obrisani iz ovog pregledača."
        confirmLabel="Odbaci skicu"
        destructive
        onConfirm={() => { reset(); setConfirmDiscard(false) }}
      />
    </>
  )
}
