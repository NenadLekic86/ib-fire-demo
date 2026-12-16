// Versioned, browser-local demonstration store.
//
// The deterministic seed is regenerated relative to the current date on each load.
// Only the user's demo changes are persisted (an "overlay"): new records, patches to
// seed records, drafts, feedback, settings and the selected demo role. This keeps the
// seed fresh (today/overdue stay meaningful) while every demo change survives a refresh.

import type {
  Answers, AttachmentRecord, AuditEvent, Currency, Customer, DataSet, Draft, Employee, Feedback, Obligation, Opportunity, Report, Session, Settings,
} from '@/types'
import { ADMIN_ID, generateSeed } from '@/data/seed'
import { submitReport, nextId, type SubmitResult } from '@/features/report/submit'
import { pruneHiddenAnswers, validateAll } from '@/features/report/validation'
import { uid } from '@/utils/rng'

export const STORAGE_KEY = 'ib-fire-demo:v1'
export const STORAGE_VERSION = 1

type Coll = 'customers' | 'reports' | 'opportunities' | 'obligations' | 'employees'

export interface Overlay {
  version: number
  created: {
    customers: Customer[]
    reports: Report[]
    opportunities: Opportunity[]
    obligations: Obligation[]
    attachments: AttachmentRecord[]
    audit: AuditEvent[]
  }
  patches: Record<Coll, Record<string, Record<string, unknown>>>
  drafts: Record<string, Draft>
  feedback: Feedback[]
  settings: Settings
  session: Session
}

export const emptyOverlay = (): Overlay => ({
  version: STORAGE_VERSION,
  created: { customers: [], reports: [], opportunities: [], obligations: [], attachments: [], audit: [] },
  patches: { customers: {}, reports: {}, opportunities: {}, obligations: {}, employees: {} },
  drafts: {},
  feedback: [],
  settings: { defaultCurrency: 'EUR' },
  session: { role: 'admin', employeeId: 'EMP-001' },
})

export interface KeyValueStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export type LoadStatus = 'fresh' | 'restored' | 'recovered'

export function loadOverlay(storage: KeyValueStorage | undefined): { overlay: Overlay; status: LoadStatus } {
  if (!storage) return { overlay: emptyOverlay(), status: 'fresh' }
  let raw: string | null
  try {
    raw = storage.getItem(STORAGE_KEY)
  } catch {
    return { overlay: emptyOverlay(), status: 'recovered' }
  }
  if (!raw) return { overlay: emptyOverlay(), status: 'fresh' }
  try {
    const parsed = JSON.parse(raw) as Partial<Overlay>
    if (!parsed || typeof parsed !== 'object' || parsed.version !== STORAGE_VERSION || !parsed.created || !parsed.patches) {
      throw new Error('outdated')
    }
    const base = emptyOverlay()
    const overlay: Overlay = {
      ...base,
      ...parsed,
      created: { ...base.created, ...parsed.created },
      patches: { ...base.patches, ...parsed.patches },
      settings: { ...base.settings, ...parsed.settings },
      session: { ...base.session, ...parsed.session },
    } as Overlay
    for (const k of Object.keys(base.created) as (keyof Overlay['created'])[]) {
      if (!Array.isArray(overlay.created[k])) throw new Error('corrupt')
    }
    return { overlay, status: 'restored' }
  } catch {
    try {
      storage.removeItem(STORAGE_KEY)
    } catch {
      /* ignore */
    }
    return { overlay: emptyOverlay(), status: 'recovered' }
  }
}

function applyPatches<T extends { id: string }>(items: T[], patches: Record<string, Record<string, unknown>>): T[] {
  return items.map((x) => (patches[x.id] ? ({ ...x, ...patches[x.id] } as T) : x))
}

export function mergeDataSet(seed: DataSet, o: Overlay): DataSet {
  const audit = [...o.created.audit, ...seed.audit].sort((a, b) => b.at.localeCompare(a.at))
  return {
    employees: applyPatches(seed.employees, o.patches.employees),
    customers: applyPatches([...seed.customers, ...o.created.customers], o.patches.customers),
    reports: applyPatches([...seed.reports, ...o.created.reports], o.patches.reports),
    opportunities: applyPatches([...seed.opportunities, ...o.created.opportunities], o.patches.opportunities),
    obligations: applyPatches([...seed.obligations, ...o.created.obligations], o.patches.obligations),
    attachments: [...seed.attachments, ...o.created.attachments],
    audit,
  }
}

export interface StoreState {
  data: DataSet
  overlay: Overlay
  loadStatus: LoadStatus
}

export interface NewCustomerInput {
  name: string
  city: string
  address: string
  type: string
  contactName: string
  contactFunction: string
  contactPhone?: string
  contactEmail?: string
  note?: string
}

export function createStore(opts: { storage?: KeyValueStorage; now?: () => Date } = {}) {
  const now = opts.now ?? (() => new Date())
  const storage = opts.storage
  const { overlay: initial, status } = loadOverlay(storage)
  let seed = generateSeed(now())
  let state: StoreState = { overlay: initial, data: mergeDataSet(seed, initial), loadStatus: status }
  const listeners = new Set<() => void>()

  const persist = () => {
    if (!storage) return
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(state.overlay))
    } catch {
      /* quota or privacy mode: demo keeps working in memory */
    }
  }
  const commit = (overlay: Overlay) => {
    state = { ...state, overlay, data: mergeDataSet(seed, overlay) }
    persist()
    listeners.forEach((l) => l())
  }
  const clone = (): Overlay => structuredClone(state.overlay)
  const actorId = () => (state.overlay.session.role === 'admin' ? ADMIN_ID : state.overlay.session.employeeId)
  const auditIds = () => state.data.audit.map((a) => a.id)
  const pushAudit = (o: Overlay, events: Omit<AuditEvent, 'id'>[]) => {
    const ids = [...auditIds(), ...o.created.audit.map((a) => a.id)]
    for (const e of events) {
      const id = nextId(ids, 'AUD-', 4)
      ids.push(id)
      o.created.audit.unshift({ ...e, id })
    }
  }
  const update = (o: Overlay, coll: Coll, id: string, patch: Record<string, unknown>) => {
    const created = (o.created as unknown as Record<string, { id: string }[]>)[coll]
    const idx = created ? created.findIndex((x) => x.id === id) : -1
    if (idx >= 0) created[idx] = { ...created[idx], ...patch }
    else o.patches[coll][id] = { ...(o.patches[coll][id] ?? {}), ...patch }
  }

  const api = {
    getState: () => state,
    subscribe(l: () => void) {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    actorId,

    setSession(session: Partial<Session>) {
      const o = clone()
      o.session = { ...o.session, ...session }
      commit(o)
    },
    setDefaultCurrency(currency: Currency) {
      const o = clone()
      o.settings.defaultCurrency = currency
      commit(o)
    },

    saveDraft(draft: Draft) {
      const o = clone()
      o.drafts[draft.employeeId] = draft
      commit(o)
    },
    discardDraft(employeeId: string) {
      const o = clone()
      delete o.drafts[employeeId]
      commit(o)
    },

    submitReport(answers: Answers, submissionKey: string): SubmitResult {
      const employeeId = state.overlay.session.employeeId
      const res = submitReport(state.data, answers, { employeeId, submissionKey, now: now() })
      if (!res.ok) return res
      const o = clone()
      o.created.reports.push(res.report)
      o.created.obligations.push(res.obligation)
      o.created.attachments.push(...res.attachments)
      if (res.opportunity) {
        if (res.opportunity.created) o.created.opportunities.push(res.opportunity.record)
        else {
          const { id, ...rest } = res.opportunity.record
          update(o, 'opportunities', id, rest)
        }
      }
      update(o, 'customers', res.report.customerId, { potential: res.customerPotential })
      pushAudit(o, res.audit)
      delete o.drafts[employeeId]
      commit(o)
      return res
    },

    correctReport(reportId: string, answers: Answers, reason: string): { ok: boolean; errors?: Record<string, Record<string, string>> } {
      const report = state.data.reports.find((r) => r.id === reportId)
      if (!report) return { ok: false }
      const next = pruneHiddenAnswers({ ...answers, q2: report.employeeId })
      const errors = validateAll(next, new Date(Math.max(now().getTime(), new Date(report.visitAt).getTime())))
      if (Object.keys(errors).length) return { ok: false, errors }
      const changed = [...new Set([...Object.keys(next), ...Object.keys(report.answers)])].filter(
        (k) => JSON.stringify(next[k] ?? null) !== JSON.stringify(report.answers[k] ?? null),
      )
      if (!changed.length) return { ok: true }
      const o = clone()
      const revisions = [...report.revisions, { at: now().toISOString(), by: actorId(), reason, changedFields: changed, previousAnswers: report.answers }]
      update(o, 'reports', reportId, { answers: next, revisions, visitAt: new Date(String(next.q1)).toISOString() })
      pushAudit(o, [{ at: now().toISOString(), actorId: actorId(), action: 'Ispravka izveštaja', entityType: 'Izveštaj', entityId: reportId, description: `Razlog: ${reason} (izmenjeno polja: ${changed.length})`, result: 'Uspešno' }])
      commit(o)
      return { ok: true }
    },

    createCustomer(input: NewCustomerInput): Customer {
      const o = clone()
      const isAdmin = state.overlay.session.role === 'admin'
      const all = state.data.customers
      const maxCode = all.reduce((m, c) => Math.max(m, Number(c.code.replace(/\D/g, '')) || 0), 1000)
      const customer: Customer = {
        id: nextId(all.map((c) => c.id), 'CUS-'),
        code: `DEMO-${maxCode + 1}`,
        name: input.name.trim(),
        city: input.city.trim(),
        address: input.address.trim() || 'Demo adresa',
        type: input.type,
        assignedEmployeeId: isAdmin ? 'EMP-001' : state.overlay.session.employeeId,
        contactName: input.contactName.trim(),
        contactFunction: input.contactFunction,
        contactPhone: input.contactPhone?.trim() ?? '',
        contactEmail: input.contactEmail?.trim() ?? '',
        potential: 'D – još nije procenjen',
        status: isAdmin ? 'active' : 'pending',
        createdAt: now().toISOString().slice(0, 10),
        createdBy: actorId(),
        note: input.note?.trim(),
      }
      o.created.customers.push(customer)
      pushAudit(o, [{ at: now().toISOString(), actorId: actorId(), action: 'Kreiranje kupca', entityType: 'Kupac', entityId: customer.code, description: isAdmin ? `Kreiran kupac ${customer.name}` : `Zahtev za novog kupca: ${customer.name} (čeka odobrenje)`, result: 'Uspešno' }])
      commit(o)
      return customer
    },
    decideCustomer(id: string, approve: boolean, note = '') {
      const c = state.data.customers.find((x) => x.id === id)
      if (!c || c.status !== 'pending') return
      const o = clone()
      update(o, 'customers', id, { status: approve ? 'active' : 'rejected', decisionNote: note })
      pushAudit(o, [{ at: now().toISOString(), actorId: actorId(), action: approve ? 'Odobrenje kupca' : 'Odbijanje kupca', entityType: 'Kupac', entityId: c.code, description: `${approve ? 'Odobren' : 'Odbijen'} zahtev za kupca ${c.name}${note ? ` – ${note}` : ''}`, result: approve ? 'Uspešno' : 'Odbijeno' }])
      commit(o)
    },
    setCustomerActive(id: string, active: boolean) {
      const o = clone()
      update(o, 'customers', id, { status: active ? 'active' : 'inactive' })
      commit(o)
    },

    updateOpportunity(id: string, patch: Partial<Opportunity>, note?: string) {
      const op = state.data.opportunities.find((x) => x.id === id)
      if (!op) return
      const o = clone()
      update(o, 'opportunities', id, { ...patch, updatedAt: now().toISOString() })
      pushAudit(o, [{ at: now().toISOString(), actorId: actorId(), action: 'Izmena poslovne prilike', entityType: 'Poslovna prilika', entityId: id, description: note ?? Object.entries(patch).map(([k, v]) => `${k}: ${String(v)}`).join(', '), result: 'Uspešno' }])
      commit(o)
    },

    completeObligation(id: string, note: string) {
      const ob = state.data.obligations.find((x) => x.id === id)
      if (!ob || ob.status === 'done') return
      const o = clone()
      update(o, 'obligations', id, { status: 'done', completedAt: now().toISOString(), completionNote: note })
      const cust = state.data.customers.find((c) => c.id === ob.customerId)
      pushAudit(o, [{ at: now().toISOString(), actorId: actorId(), action: 'Završetak obaveze', entityType: 'Obaveza', entityId: id, description: `${ob.objective} – ${cust?.name ?? ''}`, result: 'Uspešno' }])
      commit(o)
    },
    reopenObligation(id: string) {
      const o = clone()
      update(o, 'obligations', id, { status: 'open', completedAt: null, completionNote: null })
      commit(o)
    },

    setEmployeeActive(id: string, active: boolean) {
      const e = state.data.employees.find((x) => x.id === id)
      if (!e || e.role === 'admin') return
      const o = clone()
      update(o, 'employees', id, { active })
      pushAudit(o, [{ at: now().toISOString(), actorId: actorId(), action: active ? 'Aktivacija zaposlenog' : 'Deaktivacija zaposlenog', entityType: 'Zaposleni', entityId: id, description: `${e.firstName} ${e.lastName} – nalog ${active ? 'aktiviran' : 'deaktiviran'} (simulacija)`, result: 'Uspešno' }])
      if (!active && o.session.employeeId === id) o.session.employeeId = state.data.employees.find((x) => x.role === 'employee' && x.active && x.id !== id)?.id ?? 'EMP-001'
      commit(o)
    },
    requestPasswordReset(id: string) {
      const e = state.data.employees.find((x) => x.id === id)
      if (!e) return
      const o = clone()
      pushAudit(o, [{ at: now().toISOString(), actorId: actorId(), action: 'Zahtev za reset lozinke (simulacija)', entityType: 'Zaposleni', entityId: id, description: `Simuliran zahtev za reset lozinke za ${e.firstName} ${e.lastName} – e-mail nije poslat`, result: 'Simulirano' }])
      commit(o)
    },

    logDocument(reportId: string, kind: 'PDF' | 'Štampa') {
      const o = clone()
      pushAudit(o, [{ at: now().toISOString(), actorId: actorId(), action: 'Generisanje dokumenta', entityType: 'Dokument', entityId: reportId, description: `${kind} izveštaja ${reportId}`, result: 'Uspešno' }])
      commit(o)
    },

    addFeedback(f: Omit<Feedback, 'id' | 'at'>) {
      const o = clone()
      o.feedback.unshift({ ...f, id: uid('FB-'), at: now().toISOString() })
      commit(o)
    },
    removeFeedback(id: string) {
      const o = clone()
      o.feedback = o.feedback.filter((f) => f.id !== id)
      commit(o)
    },

    /** Restores the original deterministic dataset. Feedback and the demo role are kept. */
    resetDemo() {
      const keep = state.overlay
      const o = emptyOverlay()
      o.feedback = keep.feedback
      o.session = { role: keep.session.role, employeeId: 'EMP-001' }
      seed = generateSeed(now())
      pushAudit(o, [{ at: now().toISOString(), actorId: actorId(), action: 'Vraćanje demo podataka', entityType: 'Sistem', entityId: '—', description: 'Vraćeni početni demo podaci', result: 'Uspešno' }])
      commit(o)
    },
  }
  return api
}

export type Store = ReturnType<typeof createStore>
export const employeeName = (data: DataSet, id: string) => {
  const e: Employee | undefined = data.employees.find((x) => x.id === id)
  return e ? `${e.firstName} ${e.lastName}` : id
}
