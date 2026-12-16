import { generateSeed } from '@/data/seed'
import { validateAll } from '@/features/report/validation'
import { searchCustomers } from '@/components/forms/CustomerCombobox'
import { kpis, employeeDashboard, valueByCurrency, filterReports, obligationBucket } from '@/lib/analytics'
import { toISODate, addDays } from '@/lib/format'
import { NOW } from './helpers'

describe('deterministic demo dataset', () => {
  const ds = generateSeed(NOW)

  it('has the required volume of fictional records', () => {
    expect(ds.customers).toHaveLength(40)
    expect(ds.employees.filter((e) => e.role === 'employee')).toHaveLength(10)
    expect(ds.employees.filter((e) => e.role === 'admin')).toHaveLength(1)
    expect(ds.reports).toHaveLength(180)
    expect(ds.opportunities).toHaveLength(25)
    expect(ds.obligations).toHaveLength(40)
    expect(ds.attachments).toHaveLength(20)
    expect(ds.audit).toHaveLength(150)
  })

  it('is identical across generations and stable across days (IDs)', () => {
    const again = generateSeed(NOW)
    expect(JSON.stringify(again)).toBe(JSON.stringify(ds))
    const tomorrow = generateSeed(addDays(NOW, 1))
    expect(tomorrow.reports.map((r) => [r.id, r.customerId])).toEqual(ds.reports.map((r) => [r.id, r.customerId]))
    expect(tomorrow.opportunities.map((o) => o.id)).toEqual(ds.opportunities.map((o) => o.id))
  })

  it('uses only fictional identities and example.com e-mail addresses', () => {
    for (const c of ds.customers) {
      expect(c.name.startsWith('Demo ')).toBe(true)
      expect(c.code).toMatch(/^DEMO-\d{4}$/)
      expect(c.contactEmail).toMatch(/\.example\.com$/)
      expect(c.address).toContain('demo')
    }
    for (const e of ds.employees) expect(e.email).toMatch(/@example\.com$/)
    expect(new Set(ds.customers.map((c) => c.code)).size).toBe(40)
  })

  it('every seeded report is a complete, valid report and links consistently', () => {
    const custIds = new Set(ds.customers.map((c) => c.id))
    for (const r of ds.reports) {
      expect(validateAll(r.answers, NOW)).toEqual({})
      expect(custIds.has(r.customerId)).toBe(true)
      if (r.opportunityId) expect(r.answers.q17).toBe('Da')
      expect(new Date(r.visitAt).getTime()).toBeLessThanOrEqual(NOW.getTime())
    }
  })

  it('has activity today, overdue and upcoming obligations relative to now', () => {
    const today = toISODate(NOW)
    expect(ds.reports.some((r) => toISODate(new Date(r.visitAt)) === today)).toBe(true)
    expect(ds.obligations.some((o) => obligationBucket(o, NOW) === 'overdue')).toBe(true)
    expect(ds.obligations.some((o) => obligationBucket(o, NOW) === 'upcoming')).toBe(true)
    expect(ds.obligations.some((o) => o.status === 'done')).toBe(true)
  })
})

describe('customer search', () => {
  const ds = generateSeed(NOW)
  it('finds by company name (diacritics-insensitive)', () => {
    expect(searchCustomers(ds.customers, 'steel systems').map((c) => c.code)).toEqual(['DEMO-1001'])
    expect(searchCustomers(ds.customers, 'celicne hale')[0].name).toBe('Demo Čelične Hale d.o.o.')
  })
  it('finds by customer code', () => {
    expect(searchCustomers(ds.customers, 'DEMO-1005').map((c) => c.name)).toEqual(['Demo Fire Protection d.o.o.'])
  })
  it('finds by city', () => {
    const res = searchCustomers(ds.customers, 'Čačak')
    expect(res.length).toBeGreaterThan(0)
    expect(res.every((c) => c.city === 'Čačak')).toBe(true)
  })
})

describe('dashboard calculations', () => {
  const ds = generateSeed(NOW)
  it('KPIs are derived from the underlying records', () => {
    const f = { from: toISODate(addDays(NOW, -29)), to: toISODate(NOW) }
    const k = kpis(ds, f, NOW)
    const expected = ds.reports.filter((r) => toISODate(new Date(r.visitAt)) >= f.from && toISODate(new Date(r.visitAt)) <= f.to)
    expect(k.visits).toBe(expected.length)
    expect(k.customersVisited).toBe(new Set(expected.map((r) => r.customerId)).size)
    expect(k.openObligations).toBe(ds.obligations.filter((o) => o.status === 'open').length)
    expect(filterReports(ds, { ...f, employeeId: 'EMP-001' }).every((r) => r.employeeId === 'EMP-001')).toBe(true)
  })
  it('employee dashboard counts only that employee', () => {
    const d = employeeDashboard(ds, 'EMP-001', NOW)
    const mine = ds.reports.filter((r) => r.employeeId === 'EMP-001')
    expect(d.today).toBe(mine.filter((r) => toISODate(new Date(r.visitAt)) === toISODate(NOW)).length)
    expect(d.today).toBeGreaterThan(0)
    expect(d.recent.every((r) => r.employeeId === 'EMP-001')).toBe(true)
  })
  it('keeps EUR and RSD totals separate and ignores duplicates', () => {
    const opps = ds.opportunities.filter((o) => o.status === 'Otvorena')
    const v = valueByCurrency([...opps, ...opps])
    const eur = opps.filter((o) => o.currency === 'EUR').reduce((s, o) => s + (o.value ?? 0), 0)
    const rsd = opps.filter((o) => o.currency === 'RSD').reduce((s, o) => s + (o.value ?? 0), 0)
    expect(v.EUR).toBe(eur)
    expect(v.RSD).toBe(rsd)
    expect(v.EUR + v.RSD).not.toBe(0)
    expect(Object.keys(v)).toEqual(['EUR', 'RSD', 'notEstimated'])
  })
})
