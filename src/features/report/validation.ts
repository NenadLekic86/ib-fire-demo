import type { Answers, AttachmentMeta } from '@/types'
import { toISODate } from '@/lib/format'
import { REPORT_SECTIONS, isInputRequired, isInputVisible, isSectionVisible, str, visibleInputIds, type InputDef, type SectionDef } from './schema'

export type FieldErrors = Record<string, string>

export const MSG = {
  required: 'Ovo polje je obavezno.',
  requiredChoice: 'Izaberite jednu opciju.',
  requiredMulti: 'Izaberite najmanje jednu opciju.',
  number: 'Unesite ispravan pozitivan broj.',
  email: 'Unesite ispravnu e-mail adresu.',
  date: 'Unesite ispravan datum.',
  nextBeforeVisit: 'Datum sledećeg kontakta ne može biti pre datuma posete.',
  futureVisit: 'Datum posete ne može biti u budućnosti.',
}

function isEmpty(input: InputDef, v: unknown): boolean {
  if (v === null || v === undefined) return true
  if (typeof v === 'string') return v.trim() === ''
  if (Array.isArray(v)) return v.length === 0
  if (typeof v === 'number') return Number.isNaN(v)
  return input.kind === 'attachments' ? (v as AttachmentMeta[]).length === 0 : false
}

function requiredMessage(input: InputDef) {
  if (input.kind === 'multi') return MSG.requiredMulti
  if (input.kind === 'single' || input.kind === 'customer') return MSG.requiredChoice
  return MSG.required
}

export function validateSection(section: SectionDef, a: Answers, now = new Date()): FieldErrors {
  const errors: FieldErrors = {}
  if (!isSectionVisible(section, a)) return errors
  for (const q of section.questions) {
    for (const input of q.inputs) {
      if (!isInputVisible(q, input, a)) continue
      const v = a[input.id]
      if (isInputRequired(input, a) && isEmpty(input, v)) {
        errors[input.id] = requiredMessage(input)
        continue
      }
      if (isEmpty(input, v)) continue
      if (input.kind === 'number') {
        const n = typeof v === 'number' ? v : Number(String(v).replace(',', '.'))
        if (!Number.isFinite(n) || n < 0) errors[input.id] = MSG.number
      }
      if (input.id === 'q6_email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(str(a, input.id))) errors[input.id] = MSG.email
      if ((input.kind === 'date' || input.kind === 'datetime') && Number.isNaN(new Date(str(a, input.id)).getTime())) {
        errors[input.id] = MSG.date
      }
    }
  }
  // Cross-field rules
  if (section.id === 'A' && !errors.q1) {
    const visit = new Date(str(a, 'q1'))
    if (visit.getTime() - now.getTime() > 5 * 60_000) errors.q1 = MSG.futureVisit
  }
  if (section.id === 'F' && !errors.q35_date && str(a, 'q35_date') && str(a, 'q1')) {
    const visitDay = toISODate(new Date(str(a, 'q1')))
    if (!Number.isNaN(new Date(str(a, 'q1')).getTime()) && str(a, 'q35_date') < visitDay) errors.q35_date = MSG.nextBeforeVisit
  }
  return errors
}

export function validateAll(a: Answers, now = new Date()): Record<string, FieldErrors> {
  const result: Record<string, FieldErrors> = {}
  for (const s of REPORT_SECTIONS) {
    const e = validateSection(s, a, now)
    if (Object.keys(e).length) result[s.id] = e
  }
  return result
}

/** Removes answers to questions that are hidden by conditional rules. */
export function pruneHiddenAnswers(a: Answers): Answers {
  const visible = visibleInputIds(a)
  const out: Answers = {}
  for (const [k, v] of Object.entries(a)) if (visible.has(k)) out[k] = v
  return out
}
