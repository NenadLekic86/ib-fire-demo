// Pre-deployment regression checks: overlay stability across date changes, consistency of linked
// records, and the PDF document definition (official logo, Serbian characters).
import { createStore } from '@/lib/store'
import { buildAutofill } from '@/features/report/autofill'
import { buildReportDoc } from '@/lib/pdf'
import { MemoryStorage, NOW } from './helpers'

const LATER = new Date(NOW.getTime() + 3 * 24 * 60 * 60_000)

function submit(store: ReturnType<typeof createStore>, customerId: string, project: 'Da' | 'Ne', key: string, now = NOW) {
  const s = store.getState()
  const emp = s.data.employees.find((e) => e.id === s.overlay.session.employeeId)!
  return store.submitReport(buildAutofill(s.data, emp, { q3: customerId }, { seed: 11, now, project }), key)
}

describe('demo changes across a date change', () => {
  it('keeps created records and patches consistent when the app is opened days later', () => {
    const storage = new MemoryStorage()
    const store = createStore({ storage, now: () => NOW })
    store.setSession({ role: 'employee', employeeId: 'EMP-003' })
    const res = submit(store, 'CUS-012', 'Da', 'k-date')
    expect(res.ok).toBe(true)
    if (!res.ok) return
    const open = store.getState().data.obligations.find((o) => o.status === 'open' && o.reportId !== res.report.id)!
    store.completeObligation(open.id, 'QA')

    const later = createStore({ storage, now: () => LATER })
    const d = later.getState().data
    // Seeded IDs are stable, so patches still hit the same records
    expect(d.obligations.find((o) => o.id === open.id)?.status).toBe('done')
    const report = d.reports.find((r) => r.id === res.report.id)!
    expect(report).toBeDefined()
    expect(d.reports.filter((r) => r.id === res.report.id)).toHaveLength(1)
    // Linked opportunity and follow-up still resolve
    expect(report.opportunityId).toBeTruthy()
    expect(d.opportunities.filter((o) => o.id === report.opportunityId)).toHaveLength(1)
    expect(d.obligations.some((o) => o.reportId === report.id)).toBe(true)
  })

  it('every link between seeded records resolves (reports, opportunities, obligations, customers)', () => {
    for (const now of [NOW, LATER]) {
      const d = createStore({ storage: new MemoryStorage(), now: () => now }).getState().data
      const reportIds = new Set(d.reports.map((r) => r.id))
      const oppIds = new Set(d.opportunities.map((o) => o.id))
      const custIds = new Set(d.customers.map((c) => c.id))
      for (const r of d.reports) {
        expect(custIds.has(r.customerId)).toBe(true)
        if (r.opportunityId) expect(oppIds.has(r.opportunityId)).toBe(true)
      }
      for (const o of d.obligations) {
        if (o.reportId) expect(reportIds.has(o.reportId)).toBe(true)
        expect(custIds.has(o.customerId)).toBe(true)
      }
      expect(new Set(d.opportunities.map((o) => o.id)).size).toBe(d.opportunities.length)
    }
  })

  it('a second report on the same opportunity does not create a duplicate', () => {
    const store = createStore({ storage: new MemoryStorage(), now: () => NOW })
    store.setSession({ role: 'employee', employeeId: 'EMP-003' })
    const first = submit(store, 'CUS-012', 'Da', 'k1')
    expect(first.ok).toBe(true)
    if (!first.ok) return
    const n = store.getState().data.opportunities.length
    const s = store.getState()
    const emp = s.data.employees.find((e) => e.id === 'EMP-003')!
    const a = buildAutofill(s.data, emp, { q3: 'CUS-012' }, { seed: 12, now: NOW, project: 'Da' })
    const second = store.submitReport({ ...a, opportunityLink: first.report.opportunityId ?? null }, 'k2')
    expect(second.ok).toBe(true)
    if (!second.ok) return
    expect(second.report.opportunityId).toBe(first.report.opportunityId)
    expect(store.getState().data.opportunities).toHaveLength(n)
  })
})

describe('PDF document', () => {
  const data = createStore({ storage: new MemoryStorage(), now: () => NOW }).getState().data
  const report = data.reports[0]

  it('embeds the official logo in the header when provided', () => {
    const doc = buildReportDoc(report, data, 'data:image/png;base64,AAAA')
    expect(JSON.stringify((doc.header as { stack: unknown[] }).stack[0])).toContain('data:image/png;base64,AAAA')
    expect(doc.pageMargins).toEqual([36, 98, 36, 50])
  })

  it('still builds without the logo and keeps Serbian characters', () => {
    const doc = buildReportDoc(report, data)
    const text = JSON.stringify(doc.content)
    expect(text).toMatch(/[čćšžđ]/)
    expect(JSON.stringify(doc.header)).not.toContain('image')
  })
})

describe('PDF long text', () => {
  it('adds break opportunities only inside very long tokens', async () => {
    const { breakLongTokens } = await import('@/lib/pdf')
    expect(breakLongTokens('kratak tekst bez promene')).toBe('kratak tekst bez promene')
    const out = breakLongTokens('https://example.com/' + 'x'.repeat(70))
    expect(out.replace(/\u200B/g, '')).toBe('https://example.com/' + 'x'.repeat(70))
    expect(out.split('\u200B').every((part) => part.length <= 30)).toBe(true)
  })
})
