// Pure report-submission logic: turns validated answers into a report plus the
// related opportunity, follow-up obligation, attachment records and audit events.

import type { Answers, AttachmentMeta, AttachmentRecord, AuditEvent, Currency, DataSet, Obligation, Opportunity, Potential, Report } from '@/types'
import { reportIdFor } from '@/data/seed'
import { arr, str } from './schema'
import { pruneHiddenAnswers, validateAll } from './validation'

export interface SubmitContext {
  employeeId: string
  submissionKey: string
  now: Date
}

export type SubmitResult =
  | {
      ok: true
      report: Report
      opportunity?: { record: Opportunity; created: boolean }
      obligation: Obligation
      attachments: AttachmentRecord[]
      audit: Omit<AuditEvent, 'id'>[]
      customerPotential: Potential
    }
  | { ok: false; reason: 'duplicate' | 'invalid' | 'customer'; errors?: Record<string, Record<string, string>>; existingId?: string }

const nextNumber = (ids: string[], prefix: string) =>
  ids.reduce((max, id) => {
    const m = id.startsWith(prefix) ? Number(id.slice(prefix.length)) : NaN
    return Number.isFinite(m) && m > max ? m : max
  }, 0) + 1

export const nextId = (ids: string[], prefix: string, width = 3) => `${prefix}${String(nextNumber(ids, prefix)).padStart(width, '0')}`

const num = (v: unknown): number | null => {
  if (v === null || v === undefined || v === '') return null
  const n = typeof v === 'number' ? v : Number(String(v).replace(/\./g, '').replace(',', '.'))
  return Number.isFinite(n) ? n : null
}

export function opportunityFieldsFromAnswers(a: Answers) {
  const estimated = str(a, 'q25_status') === 'Procenjeno'
  const qty = num(a.q21_qty)
  return {
    projectName: str(a, 'q18') || 'Projekat bez naziva',
    stage: str(a, 'q19') || 'Drugo / nije poznato',
    product: str(a, 'q20'),
    quantity: qty,
    unit: qty === null ? null : str(a, 'q21_unit') || null,
    quantityStatus: qty === null ? null : str(a, 'q21_status') || null,
    valueStatus: (estimated ? 'Procenjeno' : 'Nije procenjeno') as Opportunity['valueStatus'],
    value: estimated ? num(a.q25_value) : null,
    currency: estimated ? ((str(a, 'q25_currency') || null) as Currency | null) : null,
    valueBasis: estimated ? str(a, 'q25_basis') : '',
    probability: str(a, 'q26') || 'Nije moguće proceniti',
    expectedDate: str(a, 'q24') || null,
  }
}

export function submitReport(ds: DataSet, rawAnswers: Answers, ctx: SubmitContext): SubmitResult {
  const existing = ds.reports.find((r) => r.submissionKey === ctx.submissionKey)
  if (existing) return { ok: false, reason: 'duplicate', existingId: existing.id }

  const answers = pruneHiddenAnswers({ ...rawAnswers, q2: ctx.employeeId })
  const errors = validateAll(answers, ctx.now)
  if (Object.keys(errors).length) return { ok: false, reason: 'invalid', errors }

  const customer = ds.customers.find((c) => c.id === str(answers, 'q3'))
  if (!customer) return { ok: false, reason: 'customer' }

  const nowIso = ctx.now.toISOString()
  const reportNo = ds.reports.reduce((m, r) => Math.max(m, Number(r.id.replace(/\D/g, '')) || 0), 0) + 1
  const reportId = reportIdFor(reportNo)
  const audit: Omit<AuditEvent, 'id'>[] = []

  // Opportunity: link an existing one of the same customer or create one (Q17 = Da only).
  let opportunity: { record: Opportunity; created: boolean } | undefined
  if (str(answers, 'q17') === 'Da') {
    const fields = opportunityFieldsFromAnswers(answers)
    const linkId = str(answers, 'opportunityLink')
    const linked = ds.opportunities.find((o) => o.id === linkId && o.customerId === customer.id)
    if (linked) {
      opportunity = { record: { ...linked, ...fields, updatedAt: nowIso }, created: false }
      audit.push({ at: nowIso, actorId: ctx.employeeId, action: 'Izmena poslovne prilike', entityType: 'Poslovna prilika', entityId: linked.id, description: `Ažurirano iz izveštaja ${reportId}`, result: 'Uspešno' })
    } else {
      const record: Opportunity = {
        id: nextId(ds.opportunities.map((o) => o.id), 'PRL-'),
        customerId: customer.id,
        employeeId: ctx.employeeId,
        ...fields,
        status: 'Otvorena',
        createdAt: nowIso,
        updatedAt: nowIso,
      }
      opportunity = { record, created: true }
      audit.push({ at: nowIso, actorId: ctx.employeeId, action: 'Kreiranje poslovne prilike', entityType: 'Poslovna prilika', entityId: record.id, description: `${record.product || record.projectName} – ${customer.name}`, result: 'Uspešno' })
    }
    answers.opportunityLink = opportunity.record.id
  }

  const obligation: Obligation = {
    id: nextId(ds.obligations.map((o) => o.id), 'OBV-'),
    customerId: customer.id,
    employeeId: ctx.employeeId,
    dueDate: str(answers, 'q35_date'),
    objective: str(answers, 'q35_goal'),
    reportId,
    opportunityId: opportunity?.record.id,
    status: 'open',
    createdAt: nowIso,
  }

  const metas = (Array.isArray(answers.q39) ? answers.q39 : []) as AttachmentMeta[]
  const attBase = nextNumber(ds.attachments.map((x) => x.id), 'PRI-')
  const attachments: AttachmentRecord[] = metas.map((m, i) => ({
    ...m,
    id: `PRI-${String(attBase + i).padStart(3, '0')}`,
    reportId,
    customerId: customer.id,
    employeeId: ctx.employeeId,
    createdAt: nowIso,
    sizeKb: 0,
  }))
  // Keep ids in answers consistent with attachment records.
  answers.q39 = attachments.map(({ id, type, fileName, note }) => ({ id, type, fileName, note }))

  const report: Report = {
    id: reportId,
    submissionKey: ctx.submissionKey,
    employeeId: ctx.employeeId,
    customerId: customer.id,
    visitAt: new Date(str(answers, 'q1')).toISOString(),
    submittedAt: nowIso,
    answers,
    opportunityId: opportunity?.record.id,
    obligationId: obligation.id,
    revisions: [],
  }

  audit.unshift({ at: nowIso, actorId: ctx.employeeId, action: 'Slanje izveštaja', entityType: 'Izveštaj', entityId: reportId, description: `Izveštaj o obilasku kupca ${customer.name}`, result: 'Uspešno' })
  const supportNeeded = arr(answers, 'q36').filter((x) => x !== 'Nije potrebna')
  if (supportNeeded.length) {
    audit.push({ at: nowIso, actorId: ctx.employeeId, action: 'Slanje izveštaja', entityType: 'Izveštaj', entityId: reportId, description: `Zahtev za internu podršku: ${supportNeeded.join(', ')}`, result: 'Uspešno' })
  }

  return { ok: true, report, opportunity, obligation, attachments, audit, customerPotential: str(answers, 'q37') as Potential }
}
