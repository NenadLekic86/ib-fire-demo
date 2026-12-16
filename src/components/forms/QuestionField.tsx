// Renders one schema question (with all its inputs). No business rules live here.
import { useState } from 'react'
import { Paperclip, Plus, Trash2 } from 'lucide-react'
import type { Answers, AnswerValue, AttachmentMeta, Customer, DataSet } from '@/types'
import { isInputRequired, isInputVisible, str, type InputDef, type QuestionDef } from '@/features/report/schema'
import { D_TITLES } from '@/features/report/options'
import { Badge, Button, FieldError, Input, Label, Select, Textarea } from '@/components/ui'
import { CustomerCombobox } from './CustomerCombobox'
import { cn } from '@/lib/utils'
import { formatMoney, fullName } from '@/lib/format'
import { uid } from '@/utils/rng'

export interface FieldContext {
  data: DataSet
  customers: Customer[]
  onCustomerSelected: (id: string) => void
  onCreateCustomer: () => void
}

function ChoiceButton({ selected, onClick, children, multi, invalid }: { selected: boolean; onClick: () => void; children: React.ReactNode; multi?: boolean; invalid?: boolean }) {
  return (
    <button
      type="button"
      role={multi ? 'checkbox' : 'radio'}
      aria-checked={selected}
      onClick={onClick}
      className={cn(
        'min-h-10 rounded-md border px-3 py-2 text-left text-sm transition-colors cursor-pointer',
        selected ? 'border-brand-600 bg-brand-50 font-medium text-brand-800 ring-1 ring-brand-600' : invalid ? 'border-red-300 bg-white text-slate-700' : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400',
      )}
    >
      {children}
    </button>
  )
}

function AttachmentsInput({ value, onChange, options }: { value: AttachmentMeta[]; onChange: (v: AttachmentMeta[]) => void; options: readonly string[] }) {
  const [type, setType] = useState(options[0])
  const [name, setName] = useState('')
  const add = () => {
    const fileName = name.trim() || `demo_prilog_${value.length + 1}.pdf`
    onChange([...value, { id: uid('tmp-'), type, fileName, note: 'Demo prilog – fajl nije otpremljen.' }])
    setName('')
  }
  return (
    <div className="rounded-md border border-dashed border-slate-300 bg-slate-50/50 p-3">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_auto]">
        <Select aria-label="Vrsta priloga" value={type} onChange={(e) => setType(e.target.value)}>
          {options.map((o) => <option key={o}>{o}</option>)}
        </Select>
        <Input aria-label="Naziv fajla" placeholder="Naziv fajla (npr. predmer_hala.pdf)" value={name} onChange={(e) => setName(e.target.value)} />
        <Button variant="secondary" onClick={add}><Plus />Dodaj prilog</Button>
      </div>
      <p className="mt-2 text-xs text-slate-500">Demo: beleže se samo podaci o prilogu. Nijedan fajl se ne otprema niti šalje na eksterne servise.</p>
      {value.length > 0 && (
        <ul className="mt-3 divide-y divide-slate-200 rounded-md border border-slate-200 bg-white">
          {value.map((a) => (
            <li key={a.id} className="flex items-center gap-2 px-3 py-2 text-sm">
              <Paperclip className="size-4 text-slate-400" />
              <span className="min-w-0 flex-1 truncate">{a.fileName}</span>
              <Badge>{a.type}</Badge>
              <button type="button" aria-label={`Ukloni ${a.fileName}`} className="rounded p-1 text-slate-400 hover:text-red-700" onClick={() => onChange(value.filter((x) => x.id !== a.id))}>
                <Trash2 className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function InputControl({ input, answers, set, error, ctx, q }: { input: InputDef; answers: Answers; set: (id: string, v: AnswerValue) => void; error?: string; ctx: FieldContext; q: QuestionDef }) {
  const id = `f-${input.id}`
  const v = answers[input.id]
  const invalid = !!error
  const common = { id, 'aria-invalid': invalid, 'aria-describedby': error ? `${id}-err` : undefined }
  const estimate = ['q21_qty', 'q25_value'].includes(input.id) ? 'bg-estimate' : ''

  switch (input.kind) {
    case 'employee': {
      const e = ctx.data.employees.find((x) => x.id === str(answers, input.id))
      return <Input {...common} readOnly value={e ? `${fullName(e)} (${e.id})` : ''} className="bg-slate-100" />
    }
    case 'customer':
      return <CustomerCombobox id={id} invalid={invalid} customers={ctx.customers} value={str(answers, input.id)} onChange={ctx.onCustomerSelected} onCreateNew={ctx.onCreateCustomer} />
    case 'datetime':
      return <Input {...common} type="datetime-local" value={str(answers, input.id).slice(0, 16)} onChange={(e) => set(input.id, e.target.value)} />
    case 'date':
      return <Input {...common} type="date" value={str(answers, input.id).slice(0, 10)} onChange={(e) => set(input.id, e.target.value)} />
    case 'text':
      return <Input {...common} value={str(answers, input.id)} placeholder={input.placeholder} onChange={(e) => set(input.id, e.target.value)} />
    case 'textarea':
      return <Textarea {...common} rows={3} value={str(answers, input.id)} onChange={(e) => set(input.id, e.target.value)} />
    case 'number':
      return <Input {...common} inputMode="decimal" className={estimate} value={v === null || v === undefined ? '' : String(v)} onChange={(e) => set(input.id, e.target.value.replace(/[^\d.,]/g, ''))} />
    case 'single':
      if (input.layout === 'select') {
        return (
          <Select {...common} value={str(answers, input.id)} onChange={(e) => set(input.id, e.target.value)}>
            <option value="">Izaberite…</option>
            {input.options!.map((o) => <option key={o}>{o}</option>)}
          </Select>
        )
      }
      return (
        <div role="radiogroup" aria-labelledby={`q-${q.id}`} aria-invalid={invalid} className={cn('grid gap-2', input.layout === 'chips' ? 'grid-cols-2 sm:flex sm:flex-wrap' : 'grid-cols-1 sm:grid-cols-2')}>
          {input.options!.map((o) => (
            <ChoiceButton key={o} invalid={invalid} selected={str(answers, input.id) === o} onClick={() => set(input.id, str(answers, input.id) === o && !isInputRequired(input, answers) ? '' : o)}>{o}</ChoiceButton>
          ))}
        </div>
      )
    case 'multi': {
      const current = Array.isArray(v) ? (v as string[]) : []
      const toggle = (o: string) => {
        if (current.includes(o)) return set(input.id, current.filter((x) => x !== o))
        if (input.exclusive?.includes(o)) return set(input.id, [o])
        set(input.id, [...current.filter((x) => !input.exclusive?.includes(x)), o])
      }
      return (
        <div aria-labelledby={`q-${q.id}`} className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap">
          {input.options!.map((o) => <ChoiceButton key={o} multi invalid={invalid} selected={current.includes(o)} onClick={() => toggle(o)}>{o}</ChoiceButton>)}
        </div>
      )
    }
    case 'opportunity': {
      const customerId = str(answers, 'q3')
      const opps = ctx.data.opportunities.filter((o) => o.customerId === customerId && o.status === 'Otvorena')
      return (
        <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
          <Select {...common} value={str(answers, input.id) || 'new'} onChange={(e) => set(input.id, e.target.value === 'new' ? '' : e.target.value)}>
            <option value="new">Nova poslovna prilika (kreira se pri slanju)</option>
            {opps.map((o) => (
              <option key={o.id} value={o.id}>
                Postojeća: {o.id} – {o.projectName.slice(0, 60)} ({formatMoney(o.value, o.currency)})
              </option>
            ))}
          </Select>
          <p className="mt-1.5 text-xs text-slate-500">
            {opps.length ? `Kupac ima ${opps.length} otvorenu(e) priliku(e). Povezivanjem se postojeća prilika ažurira umesto da se pravi duplikat.` : 'Kupac nema otvorenih prilika – biće kreirana nova.'}
          </p>
        </div>
      )
    }
    case 'attachments':
      return <AttachmentsInput value={(Array.isArray(v) ? v : []) as AttachmentMeta[]} onChange={(x) => set(input.id, x)} options={input.options!} />
    case 'dsubsection':
      return (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <ChoiceButton selected={!str(answers, 'd_manual')} onClick={() => set('d_manual', '')}>Bez dodatnih pitanja</ChoiceButton>
          {(['D1', 'D2', 'D3'] as const).map((d) => <ChoiceButton key={d} selected={str(answers, 'd_manual') === d} onClick={() => set('d_manual', d)}>{D_TITLES[d]}</ChoiceButton>)}
        </div>
      )
  }
}

export function QuestionField({ q, answers, set, errors, ctx }: { q: QuestionDef; answers: Answers; set: (id: string, v: AnswerValue) => void; errors: Record<string, string>; ctx: FieldContext }) {
  const inputs = q.inputs.filter((i) => isInputVisible(q, i, answers))
  const requiredNow = inputs.some((i) => isInputRequired(i, answers))
  return (
    <fieldset className="print-break border-b border-slate-100 py-5 first:pt-1 last:border-0" data-question={q.id}>
      <legend id={`q-${q.id}`} className="contents">
        <span className="flex items-start gap-3">
          <span className="mt-0.5 inline-flex h-6 min-w-8 shrink-0 items-center justify-center rounded bg-navy-800 px-1.5 text-xs font-semibold text-white tabular">{q.number.padStart(2, '0')}</span>
          <span className="min-w-0 flex-1">
            <span className="text-sm font-semibold text-slate-900">{q.label}</span>
            {requiredNow ? <span className="ml-1 text-red-700" aria-label="obavezno">*</span> : <span className="ml-2 text-xs font-normal text-slate-400">opciono</span>}
            <span className="ml-2 hidden text-[11px] uppercase tracking-wide text-slate-400 sm:inline">{q.status} · {q.typeHint}</span>
          </span>
        </span>
      </legend>
      {q.help && <p className="mt-1.5 pl-11 text-xs leading-relaxed text-slate-500"><span className="font-medium text-slate-600">Uputstvo:</span> {q.help}</p>}
      {q.source && <p className="mt-1 pl-11 text-[11px] text-slate-400">Izvor: {q.source}</p>}
      <div className="mt-3 grid grid-cols-6 gap-3 sm:pl-11">
        {inputs.map((input) => (
          <div key={input.id} className={cn('col-span-6', input.width === 'half' && 'sm:col-span-3', input.width === 'third' && 'sm:col-span-2')}>
            {input.label && <Label htmlFor={`f-${input.id}`}>{input.label}{isInputRequired(input, answers) && <span className="text-red-700"> *</span>}</Label>}
            <InputControl input={input} answers={answers} set={set} error={errors[input.id]} ctx={ctx} q={q} />
            <FieldError id={`f-${input.id}-err`}>{errors[input.id]}</FieldError>
          </div>
        ))}
      </div>
    </fieldset>
  )
}
