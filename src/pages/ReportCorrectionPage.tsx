import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useData, useSession, useStoreApi } from '@/hooks/useStore'
import { Card, CardBody, CardHeader, EmptyState, FieldError, Label, Textarea } from '@/components/ui'
import { PageHeader } from '@/components/common'
import { ReportWizard } from '@/components/forms/ReportWizard'
import { useToast } from '@/components/ui/toast'
import { toLocalInput } from '@/lib/format'
import type { Answers } from '@/types'

export function ReportCorrectionPage() {
  const { id } = useParams()
  const data = useData()
  const api = useStoreApi()
  const { isAdmin, employeeId } = useSession()
  const navigate = useNavigate()
  const toast = useToast()
  const report = data.reports.find((r) => r.id === id)
  const [answers, setAnswers] = useState<Answers>(() => (report ? { ...report.answers, q1: toLocalInput(new Date(report.visitAt)) } : {}))
  const [step, setStep] = useState(0)
  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState('')

  if (!report) return <EmptyState title="Izveštaj nije pronađen" />
  if (!isAdmin && report.employeeId !== employeeId) return <EmptyState title="Ispravku može da uradi autor izveštaja ili administrator (demo pravilo)." />

  const finish = () => {
    if (reason.trim().length < 5) {
      setReasonError('Unesite razlog ispravke (najmanje 5 znakova).')
      document.getElementById('corr-reason')?.focus()
      return
    }
    const res = api.correctReport(report.id, answers, reason.trim())
    if (!res.ok) {
      toast({ tone: 'warning', title: 'Ispravka nije sačuvana', description: 'Proverite obavezna polja.' })
      return
    }
    toast({ tone: 'success', title: 'Ispravka je sačuvana', description: 'Prethodne vrednosti i razlog su evidentirani.' })
    navigate(`/izvestaji/${report.id}`)
  }

  return (
    <>
      <PageHeader
        back={{ to: `/izvestaji/${report.id}`, label: `Izveštaj ${report.id}` }}
        title={`Ispravka izveštaja ${report.id}`}
        description="Demonstracija postupka ispravke: prethodne vrednosti se čuvaju, a razlog ispravke beleži u istoriji aktivnosti. Kupac i komercijalista se ne menjaju."
      />
      <ReportWizard
        answers={answers}
        onChange={setAnswers}
        step={step}
        onStepChange={setStep}
        onFinish={finish}
        finishLabel="Sačuvaj ispravku"
        lockCustomer
        reviewExtra={
          <Card className="mt-4 border-amber-200">
            <CardHeader title="Razlog ispravke *" description="Obavezno za svaku ispravku." />
            <CardBody>
              <Label htmlFor="corr-reason" className="sr-only">Razlog ispravke</Label>
              <Textarea id="corr-reason" rows={3} value={reason} aria-invalid={!!reasonError} onChange={(e) => { setReason(e.target.value); setReasonError('') }} placeholder="npr. Ispravljen datum sledećeg kontakta po dogovoru sa kupcem." />
              <FieldError>{reasonError}</FieldError>
              <p className="mt-2 text-xs text-slate-500"><Link className="text-brand-700 hover:underline" to={`/izvestaji/${report.id}`}>Otkaži ispravku</Link></p>
            </CardBody>
          </Card>
        }
      />
    </>
  )
}
