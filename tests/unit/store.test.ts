import { createStore, STORAGE_KEY, loadOverlay } from '@/lib/store'
import { buildAutofill } from '@/features/report/autofill'
import { applyReportFilter, toRows } from '@/pages/ReportsPage'
import { kpis, obligationBucket } from '@/lib/analytics'
import { MemoryStorage, NOW } from './helpers'

function setup(storage = new MemoryStorage()) {
  const store = createStore({ storage, now: () => NOW })
  store.setSession({ role: 'employee', employeeId: 'EMP-002' })
  return { store, storage }
}
const answersFor = (store: ReturnType<typeof createStore>, customerId: string, project: 'Da' | 'Ne' | 'Još nije utvrđeno', seed = 7) => {
  const s = store.getState()
  const emp = s.data.employees.find((e) => e.id === s.overlay.session.employeeId)!
  return buildAutofill(s.data, emp, { q3: customerId }, { seed, now: NOW, project })
}

describe('report submission', () => {
  it('creates report, obligation and audit event, updates dashboards', () => {
    const { store } = setup()
    const before = store.getState().data
    const k0 = kpis(before, {}, NOW)
    const res = store.submitReport(answersFor(store, 'CUS-015', 'Ne'), 'key-1')
    expect(res.ok).toBe(true)
    if (!res.ok) return
    const after = store.getState().data
    expect(after.reports).toHaveLength(181)
    expect(res.report.id).toBe('IZV-00181')
    expect(res.report.employeeId).toBe('EMP-002')
    expect(res.report.submittedAt).toBe(NOW.toISOString())
    expect(res.report.answers.q18).toBeUndefined()
    // Q35 → follow-up obligation
    const ob = after.obligations.find((o) => o.reportId === res.report.id)!
    expect(ob.dueDate).toBe(res.report.answers.q35_date)
    expect(ob.status).toBe('open')
    // Audit + dashboards
    expect(after.audit[0].action).toBe('Slanje izveštaja')
    expect(after.audit[0].entityId).toBe(res.report.id)
    expect(kpis(after, {}, NOW).visits).toBe(k0.visits + 1)
    expect(after.opportunities).toHaveLength(25)
  })

  it('prevents duplicate submissions with the same submission key', () => {
    const { store } = setup()
    const a = answersFor(store, 'CUS-015', 'Ne')
    expect(store.submitReport(a, 'dup').ok).toBe(true)
    const second = store.submitReport(a, 'dup')
    expect(second.ok).toBe(false)
    if (!second.ok) expect(second.reason).toBe('duplicate')
    expect(store.getState().data.reports).toHaveLength(181)
  })

  it('rejects incomplete reports', () => {
    const { store } = setup()
    const res = store.submitReport({ q3: 'CUS-001' }, 'x')
    expect(res.ok).toBe(false)
    if (!res.ok) expect(res.reason).toBe('invalid')
    expect(store.getState().data.reports).toHaveLength(180)
  })

  it('creates a new opportunity when Q17 = Da and none is linked', () => {
    const { store } = setup()
    const a = { ...answersFor(store, 'CUS-015', 'Da'), opportunityLink: '' }
    const res = store.submitReport(a, 'k-new')
    expect(res.ok && res.opportunity?.created).toBe(true)
    expect(store.getState().data.opportunities).toHaveLength(26)
  })

  it('links an existing opportunity instead of duplicating it', () => {
    const { store } = setup()
    const opp = store.getState().data.opportunities.find((o) => o.status === 'Otvorena')!
    const linkedBefore = store.getState().data.reports.filter((r) => r.opportunityId === opp.id).length
    const a = { ...answersFor(store, opp.customerId, 'Da'), opportunityLink: opp.id, q19: 'Ugovaranje' }
    const res = store.submitReport(a, 'k-link')
    expect(res.ok).toBe(true)
    const d = store.getState().data
    expect(d.opportunities).toHaveLength(25)
    expect(d.opportunities.find((o) => o.id === opp.id)!.stage).toBe('Ugovaranje')
    expect(d.reports.filter((r) => r.opportunityId === opp.id)).toHaveLength(linkedBefore + 1)
    // Opportunity counted once in KPIs
    const k = kpis(d, {}, NOW)
    expect(k.activeOpps).toBe(d.opportunities.filter((o) => o.status === 'Otvorena').length)
  })

  it('does not create an opportunity for "Još nije utvrđeno"', () => {
    const { store } = setup()
    const res = store.submitReport(answersFor(store, 'CUS-015', 'Još nije utvrđeno'), 'k-unk')
    expect(res.ok && res.opportunity).toBeFalsy()
    expect(store.getState().data.opportunities).toHaveLength(25)
  })
})

describe('follow-up obligations', () => {
  it('can be completed and are reflected in buckets and audit', () => {
    const { store } = setup()
    const ob = store.getState().data.obligations.find((o) => o.status === 'open' && obligationBucket(o, NOW) === 'overdue')!
    const overdue0 = kpis(store.getState().data, {}, NOW).overdue
    store.completeObligation(ob.id, 'Ponuda poslata')
    const d = store.getState().data
    const updated = d.obligations.find((o) => o.id === ob.id)!
    expect(updated.status).toBe('done')
    expect(updated.completionNote).toBe('Ponuda poslata')
    expect(kpis(d, {}, NOW).overdue).toBe(overdue0 - 1)
    expect(d.audit[0].action).toBe('Završetak obaveze')
  })
})

describe('persistence', () => {
  it('survives a reload (new store on the same storage)', () => {
    const { store, storage } = setup()
    const res = store.submitReport(answersFor(store, 'CUS-015', 'Ne'), 'persist')
    expect(res.ok).toBe(true)
    store.saveDraft({ employeeId: 'EMP-002', submissionKey: 'd', answers: { q4: 'x' }, step: 2, updatedAt: NOW.toISOString() })
    const reloaded = createStore({ storage, now: () => NOW })
    expect(reloaded.getState().loadStatus).toBe('restored')
    expect(reloaded.getState().data.reports.some((r) => r.submissionKey === 'persist')).toBe(true)
    expect(reloaded.getState().overlay.session).toEqual({ role: 'employee', employeeId: 'EMP-002' })
    expect(reloaded.getState().overlay.drafts['EMP-002'].step).toBe(2)
  })

  it('recovers gracefully from corrupted or outdated data', () => {
    const s = new MemoryStorage()
    s.setItem(STORAGE_KEY, '{not json')
    expect(loadOverlay(s).status).toBe('recovered')
    expect(s.getItem(STORAGE_KEY)).toBeNull()
    s.setItem(STORAGE_KEY, JSON.stringify({ version: 0, created: {} }))
    const store = createStore({ storage: s, now: () => NOW })
    expect(store.getState().loadStatus).toBe('recovered')
    expect(store.getState().data.reports).toHaveLength(180)
  })

  it('reset restores the original dataset but keeps feedback', () => {
    const { store } = setup()
    store.submitReport(answersFor(store, 'CUS-015', 'Ne'), 'r1')
    store.setEmployeeActive('EMP-003', false)
    store.addFeedback({ category: 'Dizajn', text: 'Odlično', page: '/' })
    store.resetDemo()
    const d = store.getState().data
    expect(d.reports).toHaveLength(180)
    expect(d.employees.find((e) => e.id === 'EMP-003')!.active).toBe(true)
    expect(store.getState().overlay.feedback).toHaveLength(1)
    expect(d.audit[0].action).toBe('Vraćanje demo podataka')
  })
})

describe('customers, employees and corrections', () => {
  it('employee creates a pending customer that the administrator approves', () => {
    const { store } = setup()
    const c = store.createCustomer({ name: 'Demo Test Gradnja d.o.o.', city: 'Niš', address: '', type: 'Građevinska firma / izvođač', contactName: 'Pera Demić', contactFunction: 'Nabavka' })
    expect(c.status).toBe('pending')
    expect(c.code).toBe('DEMO-1041')
    store.setSession({ role: 'admin' })
    store.decideCustomer(c.id, true)
    expect(store.getState().data.customers.find((x) => x.id === c.id)!.status).toBe('active')
    expect(store.getState().data.audit[0].action).toBe('Odobrenje kupca')
  })

  it('records corrections with previous values and reason', () => {
    const { store } = setup()
    const r = store.getState().data.reports.find((x) => x.employeeId === 'EMP-002')!
    const res = store.correctReport(r.id, { ...r.answers, q16: 'Ispravljen sažetak sastanka.' }, 'Greška u unosu')
    expect(res.ok).toBe(true)
    const updated = store.getState().data.reports.find((x) => x.id === r.id)!
    expect(updated.answers.q16).toBe('Ispravljen sažetak sastanka.')
    expect(updated.revisions).toHaveLength(1)
    expect(updated.revisions[0].previousAnswers.q16).toBe(r.answers.q16)
    expect(updated.revisions[0].changedFields).toContain('q16')
    expect(updated.revisions[0].reason).toBe('Greška u unosu')
  })

  it('simulates employee deactivation and password reset', () => {
    const { store } = setup()
    store.setSession({ role: 'admin' })
    store.setEmployeeActive('EMP-004', false)
    expect(store.getState().data.employees.find((e) => e.id === 'EMP-004')!.active).toBe(false)
    store.requestPasswordReset('EMP-004')
    expect(store.getState().data.audit[0].result).toBe('Simulirano')
  })
})

describe('report filtering', () => {
  it('filters by search text, employee and result', () => {
    const { store } = setup()
    const d = store.getState().data
    const rows = toRows(d, d.reports)
    const base = { q: '', employeeId: '', type: '', result: '', potential: '', from: '', to: '', support: false }
    expect(applyReportFilter(rows, { ...base, q: 'DEMO-1001' }).every((x) => x.customerCode === 'DEMO-1001')).toBe(true)
    expect(applyReportFilter(rows, { ...base, employeeId: 'EMP-003' }).every((x) => x.r.employeeId === 'EMP-003')).toBe(true)
    const res = applyReportFilter(rows, { ...base, result: 'Zatražena ponuda' })
    expect(res.length).toBeGreaterThan(0)
    expect(res.every((x) => x.result === 'Zatražena ponuda')).toBe(true)
    expect(applyReportFilter(rows, { ...base, q: 'nepostojeci-kupac-xyz' })).toHaveLength(0)
  })
})
