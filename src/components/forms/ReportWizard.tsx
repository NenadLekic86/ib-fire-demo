import { useMemo, useState, type ReactNode } from 'react'
import { AlertCircle, ArrowLeft, ArrowRight, Check, Wand2 } from 'lucide-react'
import type { Answers, AnswerValue, Customer } from '@/types'
import { REPORT_SECTIONS, activeDSubsection, isQuestionVisible, isSectionVisible } from '@/features/report/schema'
import { D_TITLES } from '@/features/report/options'
import { validateAll, validateSection, type FieldErrors } from '@/features/report/validation'
import { useData } from '@/hooks/useStore'
import { Button, Card } from '@/components/ui'
import { QuestionField } from './QuestionField'
import { NewCustomerDialog } from './NewCustomerDialog'
import { ReportView } from '@/components/ReportView'
import { cn } from '@/lib/utils'

export interface WizardProps {
  answers: Answers
  onChange: (a: Answers) => void
  step: number
  onStepChange: (s: number) => void
  onFinish: () => void
  finishLabel: string
  finishing?: boolean
  onAutofill?: () => void
  reviewExtra?: ReactNode
  lockCustomer?: boolean
}

export function ReportWizard({ answers, onChange, step, onStepChange, onFinish, finishLabel, finishing, onAutofill, reviewExtra, lockCustomer }: WizardProps) {
  const data = useData()
  const [errors, setErrors] = useState<FieldErrors>({})
  const [newCustomer, setNewCustomer] = useState(false)
  const [reviewErrors, setReviewErrors] = useState<Record<string, FieldErrors>>({})
  const sections = REPORT_SECTIONS.filter((s) => isSectionVisible(s, answers))
  const total = sections.length + 1
  const isReview = step >= sections.length
  const section = sections[Math.min(step, sections.length - 1)]
  const sectionsWithErrors = useMemo(() => new Set(Object.keys(reviewErrors)), [reviewErrors])

  const customers: Customer[] = useMemo(
    () => data.customers.filter((c) => c.status === 'active' || c.status === 'pending' || c.id === answers.q3),
    [data.customers, answers.q3],
  )

  const set = (id: string, v: AnswerValue) => {
    onChange({ ...answers, [id]: v })
    if (errors[id]) setErrors((e) => { const n = { ...e }; delete n[id]; return n })
  }

  const selectCustomer = (idOrCustomer: string | Customer) => {
    const c = typeof idOrCustomer === 'string' ? data.customers.find((x) => x.id === idOrCustomer) : idOrCustomer
    if (!c) return
    // Autofill known customer data (Q3 → Q4–Q7, contact details).
    onChange({
      ...answers,
      q3: c.id,
      q4: `${c.city}, ${c.address}`,
      q5: c.type,
      q6: c.contactName,
      q6_phone: c.contactPhone,
      q6_email: c.contactEmail,
      q7: c.contactFunction,
      opportunityLink: '',
    })
    setErrors((e) => { const n = { ...e }; for (const k of ['q3', 'q4', 'q5', 'q6', 'q7']) delete n[k]; return n })
  }

  const go = (s: number) => {
    onStepChange(s)
    setErrors({})
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const next = () => {
    const e = validateSection(section, answers)
    setErrors(e)
    if (Object.keys(e).length) {
      const first = Object.keys(e)[0]
      requestAnimationFrame(() => document.getElementById(`f-${first}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }))
      return
    }
    if (step + 1 >= sections.length) setReviewErrors({})
    go(step + 1)
  }

  const finish = () => {
    const all = validateAll(answers)
    setReviewErrors(all)
    const firstBad = sections.findIndex((s) => all[s.id])
    if (firstBad >= 0) {
      onStepChange(firstBad)
      setErrors(all[sections[firstBad].id])
      window.scrollTo({ top: 0 })
      return
    }
    onFinish()
  }

  const errorCount = Object.keys(errors).length

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-[240px_minmax(0,1fr)]">
      {/* Stepper */}
      <nav aria-label="Celine izveštaja" className="xl:sticky xl:top-20 xl:self-start">
        <div className="mb-2 flex items-center justify-between text-xs text-slate-500 xl:hidden">
          <span>Korak {Math.min(step + 1, total)} od {total}</span>
          <span>{isReview ? 'Pregled' : section.shortTitle}</span>
        </div>
        <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={step + 1} aria-label="Napredak">
          <div className="h-full rounded-full bg-brand-600 transition-all" style={{ width: `${((Math.min(step, total - 1) + 1) / total) * 100}%` }} />
        </div>
        <ol className="flex gap-1.5 overflow-x-auto pb-1 xl:flex-col xl:gap-0.5 xl:overflow-visible">
          {[...sections.map((s) => ({ id: s.id, label: s.shortTitle })), { id: 'R', label: 'Pregled i slanje' }].map((s, i) => (
            <li key={s.id} className="shrink-0">
              <button
                type="button"
                onClick={() => go(i)}
                aria-current={i === step ? 'step' : undefined}
                className={cn(
                  'flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs whitespace-nowrap xl:text-sm',
                  i === step ? 'bg-navy-800 text-white' : 'text-slate-600 hover:bg-slate-100',
                )}
              >
                <span className={cn('inline-flex size-5 shrink-0 items-center justify-center rounded text-[11px] font-semibold', i === step ? 'bg-white/15' : sectionsWithErrors.has(s.id) ? 'bg-red-100 text-red-700' : i < step ? 'bg-brand-100 text-brand-700' : 'bg-slate-200 text-slate-600')}>
                  {i < step && !sectionsWithErrors.has(s.id) ? <Check className="size-3" /> : s.id === 'R' ? '✓' : s.id}
                </span>
                {s.label}
              </button>
            </li>
          ))}
        </ol>
        {onAutofill && (
          <div className="mt-3 rounded-md border border-dashed border-amber-300 bg-amber-50/60 p-3">
            <Button variant="secondary" size="sm" className="w-full" onClick={onAutofill}>
              <Wand2 />Popuni demo podacima
            </Button>
            <p className="mt-1.5 text-[11px] leading-snug text-amber-900">Demo funkcija: popunjava izmišljene odgovore prema tipu kupca. Sve vrednosti ostaju izmenljive.</p>
          </div>
        )}
      </nav>

      <div className="min-w-0">
        {!isReview ? (
          <Card>
            <div className="rounded-t-lg bg-navy-600 px-4 py-3 text-white sm:px-5">
              <h2 className="text-sm font-semibold tracking-wide">{section.title}</h2>
              <p className="mt-0.5 text-xs text-white/80">{section.intro}</p>
            </div>
            {errorCount > 0 && (
              <div role="alert" className="mx-4 mt-4 flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 sm:mx-5">
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                Popunite obavezna polja označena crvenom bojom ({errorCount}).
              </div>
            )}
            {section.id === 'D' && (
              <div className="mx-4 mt-4 rounded-md border border-brand-100 bg-brand-50 px-3 py-2 text-sm text-brand-800 sm:mx-5">
                {activeDSubsection(answers) ? (
                  <><span className="font-semibold">{D_TITLES[activeDSubsection(answers)!]}</span><span className="block text-xs text-brand-700/80">Prikazan je pododeljak koji odgovara tipu kupca: {String(answers.q5 ?? '')}. Pitanja nisu obavezna.</span></>
                ) : answers.q5 ? (
                  <>Za tip kupca „{String(answers.q5)}“ izvorni dokument ne definiše dodatna pitanja.</>
                ) : (
                  <>Izaberite tip kupca u celini A da biste videli odgovarajuća pitanja.</>
                )}
              </div>
            )}
            <div className="px-4 sm:px-5">
              {section.questions.filter((q) => isQuestionVisible(q, answers)).map((q) => (
                <QuestionField
                  key={q.id}
                  q={q}
                  answers={answers}
                  set={set}
                  errors={errors}
                  ctx={{ data, customers: lockCustomer ? customers.filter((c) => c.id === answers.q3) : customers, onCustomerSelected: selectCustomer, onCreateCustomer: () => setNewCustomer(true) }}
                />
              ))}
            </div>
          </Card>
        ) : (
          <div>
            <div className="mb-3 rounded-lg border border-slate-200 bg-white px-4 py-3">
              <h2 className="text-sm font-semibold">Pregled izveštaja pre slanja</h2>
              <p className="mt-0.5 text-xs text-slate-500">Proverite sve celine. Klikom na „Izmeni“ vraćate se na celinu i ispravljate podatke; uneti odgovori se čuvaju.</p>
            </div>
            {sectionsWithErrors.size > 0 && (
              <div role="alert" className="mb-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                Neka obavezna polja nisu popunjena: celine {[...sectionsWithErrors].join(', ')}.
              </div>
            )}
            <ReportView answers={answers} data={data} onEdit={(i) => go(i)} />
            {reviewExtra}
          </div>
        )}

        <div className="sticky bottom-0 z-10 -mx-3 mt-4 flex items-center justify-between gap-2 border-t border-slate-200 bg-white/95 px-3 py-3 backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:px-0">
          <Button variant="secondary" onClick={() => go(step - 1)} disabled={step === 0}>
            <ArrowLeft />Prethodno
          </Button>
          {!isReview ? (
            <Button onClick={next}>
              {step + 1 === sections.length ? 'Pregled' : 'Sledeće'}<ArrowRight />
            </Button>
          ) : (
            <Button onClick={finish} disabled={finishing}>
              <Check />{finishLabel}
            </Button>
          )}
        </div>
      </div>
      <NewCustomerDialog open={newCustomer} onOpenChange={setNewCustomer} onCreated={(c) => selectCustomer(c)} />
    </div>
  )
}
