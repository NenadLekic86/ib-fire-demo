// All dashboard and analytics figures are computed here from the (merged) dataset.
// Nothing is hard-coded; charts receive the output of these pure functions.

import type { Currency, Customer, DataSet, Obligation, Opportunity, OpportunityStatus, Report } from '@/types'
import { COMPETITORS } from '@/data/content'
import { arr, str } from '@/features/report/schema'
import { POTENTIAL_SHORT, CUSTOMER_TYPES } from '@/features/report/options'
import { addDays, dayLabel, monthLabel, startOfDay, startOfMonth, startOfWeek, toISODate } from './format'

export interface Filters {
  from?: string // yyyy-mm-dd inclusive
  to?: string // yyyy-mm-dd inclusive
  employeeId?: string
  customerId?: string
  customerType?: string
  potential?: string
  oppStatus?: OpportunityStatus | ''
}

const inRange = (iso: string, f: Filters) => {
  const d = iso.slice(0, 10)
  if (f.from && d < f.from) return false
  if (f.to && d > f.to) return false
  return true
}
// Report ISO strings are UTC; compare local dates.
const localDate = (iso: string) => toISODate(new Date(iso))

export function customerMatches(c: Customer | undefined, f: Filters) {
  if (!c) return false
  if (f.customerId && c.id !== f.customerId) return false
  if (f.customerType && c.type !== f.customerType) return false
  if (f.potential && c.potential !== f.potential) return false
  return true
}

export function filterReports(ds: DataSet, f: Filters): Report[] {
  const cust = new Map(ds.customers.map((c) => [c.id, c]))
  return ds.reports.filter(
    (r) => inRange(localDate(r.visitAt), f) && (!f.employeeId || r.employeeId === f.employeeId) && customerMatches(cust.get(r.customerId), f),
  )
}

export function filterOpportunities(ds: DataSet, f: Filters): Opportunity[] {
  const cust = new Map(ds.customers.map((c) => [c.id, c]))
  return ds.opportunities.filter((o) => {
    if (f.employeeId && o.employeeId !== f.employeeId) return false
    if (f.oppStatus && o.status !== f.oppStatus) return false
    if (!customerMatches(cust.get(o.customerId), f)) return false
    // In range when the opportunity was active during the period.
    if (f.to && localDate(o.createdAt) > f.to) return false
    if (f.from && localDate(o.updatedAt) < f.from && o.status !== 'Otvorena') return false
    return true
  })
}

export function filterObligations(ds: DataSet, f: Filters): Obligation[] {
  const cust = new Map(ds.customers.map((c) => [c.id, c]))
  return ds.obligations.filter((o) => (!f.employeeId || o.employeeId === f.employeeId) && customerMatches(cust.get(o.customerId), f))
}

export type ObligationBucket = 'overdue' | 'today' | 'upcoming' | 'done'
export function obligationBucket(o: Obligation, today = new Date()): ObligationBucket {
  if (o.status === 'done') return 'done'
  const t = toISODate(today)
  if (o.dueDate < t) return 'overdue'
  if (o.dueDate === t) return 'today'
  return 'upcoming'
}

/** Sum per currency over DISTINCT opportunities. EUR and RSD are never added together. */
export function valueByCurrency(opps: Opportunity[]): Record<Currency, number> & { notEstimated: number } {
  const seen = new Set<string>()
  const out = { EUR: 0, RSD: 0, notEstimated: 0 }
  for (const o of opps) {
    if (seen.has(o.id)) continue
    seen.add(o.id)
    if (o.valueStatus !== 'Procenjeno' || o.value === null || !o.currency) out.notEstimated++
    else out[o.currency] += o.value
  }
  return out
}

export const isSupportRequest = (r: Report) => arr(r.answers, 'q36').some((x) => x !== 'Nije potrebna')

export function countBy<T>(items: T[], key: (x: T) => string | string[] | null | undefined): { name: string; value: number }[] {
  const m = new Map<string, number>()
  for (const it of items) {
    const k = key(it)
    const keys = Array.isArray(k) ? k : k ? [k] : []
    for (const kk of keys) m.set(kk, (m.get(kk) ?? 0) + 1)
  }
  return [...m.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value)
}

export function competitorMentions(reports: Report[]) {
  return countBy(reports, (r) => {
    const text = str(r.answers, 'q27')
    const found = COMPETITORS.filter((c) => text.includes(c))
    if (found.length) return found
    if (!text || /nije pomenut|nije poznat/i.test(text)) return null
    return 'Ostali (slobodan unos)'
  })
}

export type Granularity = 'day' | 'week' | 'month'
export function visitsOverTime(reports: Report[], granularity: Granularity, now = new Date(), periods?: number) {
  const n = periods ?? (granularity === 'day' ? 30 : granularity === 'week' ? 12 : 6)
  const buckets: { key: string; label: string; start: Date; value: number }[] = []
  const today = startOfDay(now)
  for (let i = n - 1; i >= 0; i--) {
    let start: Date
    let label: string
    if (granularity === 'day') {
      start = addDays(today, -i)
      label = dayLabel(start)
    } else if (granularity === 'week') {
      start = addDays(startOfWeek(today), -7 * i)
      label = `ned. ${dayLabel(start)}`
    } else {
      start = startOfMonth(new Date(today.getFullYear(), today.getMonth() - i, 1))
      label = monthLabel(start.getFullYear(), start.getMonth())
    }
    buckets.push({ key: toISODate(start), label, start, value: 0 })
  }
  for (const r of reports) {
    const d = new Date(r.visitAt)
    for (let i = buckets.length - 1; i >= 0; i--) {
      if (d >= buckets[i].start) {
        const end = i + 1 < buckets.length ? buckets[i + 1].start : addDays(today, 1)
        if (d < end) buckets[i].value++
        break
      }
    }
  }
  return buckets.map(({ key, label, value }) => ({ key, label, value }))
}

export function employeeActivity(ds: DataSet, reports: Report[], today = new Date()) {
  return ds.employees
    .filter((e) => e.role === 'employee')
    .map((e) => {
      const rs = reports.filter((r) => r.employeeId === e.id)
      const last = ds.reports.filter((r) => r.employeeId === e.id).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))[0]
      const obs = ds.obligations.filter((o) => o.employeeId === e.id)
      return {
        employee: e,
        reports: rs.length,
        customers: new Set(rs.map((r) => r.customerId)).size,
        openOpps: ds.opportunities.filter((o) => o.employeeId === e.id && o.status === 'Otvorena').length,
        upcoming: obs.filter((o) => ['today', 'upcoming'].includes(obligationBucket(o, today))).length,
        overdue: obs.filter((o) => obligationBucket(o, today) === 'overdue').length,
        lastActivity: last?.submittedAt ?? null,
      }
    })
}

export function potentialDistribution(customers: Customer[]) {
  const order = ['A', 'B', 'C', 'D']
  const counts = countBy(customers, (c) => POTENTIAL_SHORT[c.potential])
  return order.map((k) => ({ name: k, value: counts.find((c) => c.name === k)?.value ?? 0 }))
}

export function typeDistribution(customers: Customer[]) {
  const counts = countBy(customers, (c) => c.type)
  return CUSTOMER_TYPES.map((t) => ({ name: t, value: counts.find((c) => c.name === t)?.value ?? 0 })).filter((x) => x.value > 0)
}

export function kpis(ds: DataSet, f: Filters, today = new Date()) {
  const reports = filterReports(ds, f)
  const opps = filterOpportunities(ds, f)
  const obligations = filterObligations(ds, f)
  const activeOpps = opps.filter((o) => o.status === 'Otvorena')
  return {
    visits: reports.length,
    customersVisited: new Set(reports.map((r) => r.customerId)).size,
    activeEmployees: new Set(reports.map((r) => r.employeeId)).size,
    activeOpps: activeOpps.length,
    value: valueByCurrency(activeOpps),
    openObligations: obligations.filter((o) => o.status === 'open').length,
    overdue: obligations.filter((o) => obligationBucket(o, today) === 'overdue').length,
    supportRequests: reports.filter(isSupportRequest).length,
    followUpCompletion: (() => {
      const due = obligations.filter((o) => o.status === 'done' || o.dueDate <= toISODate(today))
      return due.length ? Math.round((due.filter((o) => o.status === 'done').length / due.length) * 100) : 0
    })(),
  }
}

export function employeeDashboard(ds: DataSet, employeeId: string, now = new Date()) {
  const mine = ds.reports.filter((r) => r.employeeId === employeeId)
  const today = toISODate(now)
  const week = startOfWeek(now)
  const month = startOfMonth(now)
  const obs = ds.obligations.filter((o) => o.employeeId === employeeId)
  return {
    today: mine.filter((r) => localDate(r.visitAt) === today).length,
    week: mine.filter((r) => new Date(r.visitAt) >= week).length,
    month: mine.filter((r) => new Date(r.visitAt) >= month).length,
    activeCustomers: ds.customers.filter((c) => c.assignedEmployeeId === employeeId && c.status === 'active').length,
    openOpps: ds.opportunities.filter((o) => o.employeeId === employeeId && o.status === 'Otvorena').length,
    upcoming: obs.filter((o) => ['today', 'upcoming'].includes(obligationBucket(o, now))),
    overdue: obs.filter((o) => obligationBucket(o, now) === 'overdue'),
    recent: [...mine].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)).slice(0, 6),
  }
}

export const latestReportFor = (ds: DataSet, customerId: string) =>
  ds.reports.filter((r) => r.customerId === customerId).sort((a, b) => b.visitAt.localeCompare(a.visitAt))[0]
