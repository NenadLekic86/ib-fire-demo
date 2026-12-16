// Read-only, structured rendering of a report (sections A–G), used by the review step,
// the report detail page and the print view. Styling follows the Excel layout cues.
import type { Answers, AttachmentMeta, DataSet } from '@/types'
import { REPORT_SECTIONS, activeDSubsection, isInputVisible, isQuestionVisible, isSectionVisible, str, type InputDef, type QuestionDef } from '@/features/report/schema'
import { D_TITLES } from '@/features/report/options'
import { formatDate, formatDateTime, formatNumber, fullName } from '@/lib/format'
import { Button } from '@/components/ui'
import { Pencil } from 'lucide-react'

export function formatAnswer(input: InputDef, a: Answers, data: DataSet): string {
  const v = a[input.id]
  if (v === null || v === undefined || v === '' || (Array.isArray(v) && v.length === 0)) return ''
  switch (input.kind) {
    case 'employee': {
      const e = data.employees.find((x) => x.id === v)
      return e ? `${fullName(e)} (${e.id})` : String(v)
    }
    case 'customer': {
      const c = data.customers.find((x) => x.id === v)
      return c ? `${c.name} (${c.code})` : String(v)
    }
    case 'datetime':
      return formatDateTime(String(v))
    case 'date':
      return formatDate(String(v))
    case 'number':
      return formatNumber(Number(String(v).replace(',', '.')))
    case 'multi':
      return (v as string[]).join(' • ')
    case 'attachments':
      return (v as AttachmentMeta[]).map((x) => `${x.fileName} (${x.type})`).join('\n')
    case 'opportunity': {
      const o = data.opportunities.find((x) => x.id === v)
      return o ? `${o.id} – ${o.projectName}` : String(v)
    }
    case 'dsubsection':
      return D_TITLES[v as 'D1'] ?? ''
    default:
      return String(v)
  }
}

export function questionAnswerLines(q: QuestionDef, a: Answers, data: DataSet): { label?: string; value: string }[] {
  return q.inputs
    .filter((i) => isInputVisible(q, i, a))
    .map((i) => ({ label: i.label?.replace(' (opciono)', ''), value: formatAnswer(i, a, data) }))
    .filter((x) => x.value !== '')
}

export function ReportView({ answers, data, onEdit, compact }: { answers: Answers; data: DataSet; onEdit?: (sectionIndex: number) => void; compact?: boolean }) {
  const sections = REPORT_SECTIONS.filter((s) => isSectionVisible(s, answers))
  return (
    <div className="space-y-4">
      {sections.map((s, idx) => {
        const qs = s.questions.filter((q) => isQuestionVisible(q, answers))
        const sub = s.id === 'D' ? activeDSubsection(answers) : null
        return (
          <section key={s.id} className="print-break overflow-hidden rounded-lg border border-slate-200 bg-white">
            <div className="flex items-center justify-between gap-2 bg-navy-600 px-4 py-2 text-white">
              <h3 className="text-sm font-semibold tracking-wide">{s.title}</h3>
              {onEdit && (
                <Button size="sm" variant="ghost" className="no-print h-7 text-white hover:bg-white/15" onClick={() => onEdit(idx)}>
                  <Pencil className="size-3.5" />Izmeni
                </Button>
              )}
            </div>
            {s.id === 'C' && str(answers, 'q17') === 'Ne' && (
              <p className="border-b border-slate-100 bg-slate-50 px-4 py-2 text-xs text-slate-500">Nema konkretnog projekta – pitanja 18–26 su preskočena.</p>
            )}
            {s.id === 'D' && (
              <p className="border-b border-slate-100 bg-slate-50 px-4 py-2 text-xs text-slate-500">
                {sub ? D_TITLES[sub] : 'Za ovaj tip kupca nije primenjen nijedan pododeljak.'}
              </p>
            )}
            <dl className="divide-y divide-slate-100">
              {qs.filter((q) => !(s.id === 'D' && q.id === 'd_manual')).map((q) => {
                const lines = questionAnswerLines(q, answers, data)
                if (compact && !lines.length) return null
                return (
                  <div key={q.id} className="grid grid-cols-1 gap-1 px-4 py-2.5 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:gap-4">
                    <dt className="text-xs font-medium text-slate-600">
                      <span className="mr-1.5 font-semibold text-navy-800 tabular">{q.number.padStart(2, '0')}</span>
                      {q.label}
                    </dt>
                    <dd className="text-sm text-slate-900">
                      {lines.length === 0 ? (
                        <span className="text-slate-400">Nije uneto</span>
                      ) : (
                        lines.map((l, i) => (
                          <div key={i} className="whitespace-pre-wrap break-words">
                            {l.label && lines.length > 1 && <span className="text-xs text-slate-500">{l.label}: </span>}
                            {l.value}
                          </div>
                        ))
                      )}
                    </dd>
                  </div>
                )
              })}
            </dl>
          </section>
        )
      })}
    </div>
  )
}
