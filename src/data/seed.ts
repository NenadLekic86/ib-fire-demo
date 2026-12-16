// Deterministic demonstration dataset. All names, companies, contacts and values are fictional.
// Dates are generated relative to `today` so "today", "this week" and overdue states stay meaningful.
// The RNG call sequence never depends on the date, so record IDs and contents are stable.

import type { AttachmentRecord, AuditEvent, Customer, DataSet, Employee, Obligation, Opportunity, OpportunityStatus, Potential, Report } from '@/types'
import * as O from '@/features/report/options'
import { createRng } from '@/utils/rng'
import { addDays, startOfDay, toISODate } from '@/lib/format'
import { generateAnswers, PRODUCTS, profileFor, projectNameFor, randomContactName } from './content'

export const SEED = 20261216
export const ADMIN_ID = 'ADM-001'

const EMPLOYEES: Array<[string, string, string]> = [
  ['Milan', 'Demović', 'Beograd – Centar'],
  ['Jovana', 'Primerić', 'Vojvodina – Sever'],
  ['Aleksandar', 'Testović', 'Beograd – Jug i Podunavlje'],
  ['Teodora', 'Uzorković', 'Vojvodina – Jug'],
  ['Nemanja', 'Probić', 'Šumadija i Pomoravlje'],
  ['Sanja', 'Fiktivić', 'Zapadna Srbija'],
  ['Luka', 'Modelović', 'Južna Srbija'],
  ['Dragana', 'Šablonić', 'Istočna Srbija'],
  ['Petar', 'Ogledić', 'Banat'],
  ['Mina', 'Demonić', 'Srem i Mačva'],
]

const BASE_CUSTOMERS: Array<[string, string, string]> = [
  ['Demo Steel Systems d.o.o.', 'Beograd', 'Čeličara / proizvođač čeličnih konstrukcija'],
  ['Demo Metal Konstrukcije d.o.o.', 'Novi Sad', 'Čeličara / proizvođač čeličnih konstrukcija'],
  ['Demo Gradnja Plus d.o.o.', 'Niš', 'Građevinska firma / izvođač'],
  ['Demo Industrial Coating d.o.o.', 'Pančevo', 'Izvođač AKZ / farbarski pogon'],
  ['Demo Fire Protection d.o.o.', 'Kragujevac', 'Izvođač PP zaštite'],
  ['Demo Tehno Distribucija d.o.o.', 'Subotica', 'Distributer / trgovina'],
  ['Demo Projekt Inženjering d.o.o.', 'Čačak', 'Projektant / konsultant'],
  ['Demo Invest Development d.o.o.', 'Beograd', 'Investitor / vlasnik objekta'],
  ['Demo Metal Processing d.o.o.', 'Smederevo', 'Čeličara / proizvođač čeličnih konstrukcija'],
  ['Demo Industrijska Zaštita d.o.o.', 'Vršac', 'Izvođač AKZ / farbarski pogon'],
  ['Demo Čelik Montaža d.o.o.', 'Šabac', 'Čeličara / proizvođač čeličnih konstrukcija'],
  ['Demo Hala Gradnja d.o.o.', 'Kraljevo', 'Građevinska firma / izvođač'],
  ['Demo Antikor Servis d.o.o.', 'Zrenjanin', 'Izvođač AKZ / farbarski pogon'],
  ['Demo PP Sistemi d.o.o.', 'Beograd', 'Izvođač PP zaštite'],
  ['Demo Boje i Lakovi d.o.o.', 'Novi Sad', 'Distributer / trgovina'],
  ['Demo Konstruktor Biro d.o.o.', 'Niš', 'Projektant / konsultant'],
  ['Demo Logistika Park d.o.o.', 'Stara Pazova', 'Investitor / vlasnik objekta'],
  ['Demo Čelične Hale d.o.o.', 'Valjevo', 'Čeličara / proizvođač čeličnih konstrukcija'],
  ['Demo Niskogradnja d.o.o.', 'Leskovac', 'Građevinska firma / izvođač'],
  ['Demo Farbarski Pogon d.o.o.', 'Kikinda', 'Izvođač AKZ / farbarski pogon'],
  ['Demo Termo Zaštita d.o.o.', 'Zaječar', 'Izvođač PP zaštite'],
  ['Demo Građevinski Centar d.o.o.', 'Užice', 'Distributer / trgovina'],
  ['Demo Energo Montaža d.o.o.', 'Obrenovac', 'Čeličara / proizvođač čeličnih konstrukcija'],
  ['Demo Visokogradnja d.o.o.', 'Beograd', 'Građevinska firma / izvođač'],
  ['Demo Mostogradnja d.o.o.', 'Novi Sad', 'Građevinska firma / izvođač'],
  ['Demo Agro Hale d.o.o.', 'Sombor', 'Čeličara / proizvođač čeličnih konstrukcija'],
  ['Demo Tehnička Roba d.o.o.', 'Kruševac', 'Distributer / trgovina'],
  ['Demo Nadzor Konsalting d.o.o.', 'Beograd', 'Projektant / konsultant'],
  ['Demo Retail Nekretnine d.o.o.', 'Novi Sad', 'Investitor / vlasnik objekta'],
  ['Demo Cink Zaštita d.o.o.', 'Pančevo', 'Izvođač AKZ / farbarski pogon'],
  ['Demo Rezervoari d.o.o.', 'Smederevo', 'Čeličara / proizvođač čeličnih konstrukcija'],
  ['Demo Instal Prodor d.o.o.', 'Kragujevac', 'Izvođač PP zaštite'],
  ['Demo Gradilište Jug d.o.o.', 'Vranje', 'Građevinska firma / izvođač'],
  ['Demo Industrijski Servis d.o.o.', 'Bor', 'Drugo'],
  ['Demo Profil Metal d.o.o.', 'Loznica', 'Čeličara / proizvođač čeličnih konstrukcija'],
  ['Demo Premaz Market d.o.o.', 'Čačak', 'Distributer / trgovina'],
  ['Demo Banat Konstrukcije d.o.o.', 'Zrenjanin', 'Čeličara / proizvođač čeličnih konstrukcija'],
  ['Demo Energetika Invest d.o.o.', 'Kostolac', 'Investitor / vlasnik objekta'],
  ['Demo Sremska Gradnja d.o.o.', 'Sremska Mitrovica', 'Građevinska firma / izvođač'],
  ['Demo Kompozit Tehnika d.o.o.', 'Jagodina', 'Drugo'],
]

/** City → responsible employee (by region). */
const CITY_EMPLOYEE: Record<string, string> = {
  Beograd: 'EMP-001', Obrenovac: 'EMP-001', 'Stara Pazova': 'EMP-010',
  'Novi Sad': 'EMP-004', Subotica: 'EMP-002', Sombor: 'EMP-002', Kikinda: 'EMP-009',
  Smederevo: 'EMP-003', Pančevo: 'EMP-003', Kostolac: 'EMP-003',
  Kragujevac: 'EMP-005', Jagodina: 'EMP-005', Kruševac: 'EMP-005',
  Čačak: 'EMP-006', Kraljevo: 'EMP-006', Užice: 'EMP-006', Valjevo: 'EMP-006',
  Niš: 'EMP-007', Leskovac: 'EMP-007', Vranje: 'EMP-007',
  Zaječar: 'EMP-008', Bor: 'EMP-008',
  Vršac: 'EMP-009', Zrenjanin: 'EMP-009',
  Šabac: 'EMP-010', Loznica: 'EMP-010', 'Sremska Mitrovica': 'EMP-010',
}

const STREETS = ['Industrijska zona bb', 'Bulevar demo 12', 'Fabrička 7', 'Radnička 45', 'Primer ulica 3', 'Zona privrede 21', 'Magistralni put bb', 'Hala 2, Industrijski park']

function slug(name: string) {
  return name.toLowerCase().replace(/demo |d\.o\.o\./g, '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'dj').replace(/[^a-z]+/g, '').slice(0, 14)
}
function ascii(s: string) {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'dj')
}

export function generateSeed(now: Date = new Date()): DataSet {
  const rng = createRng(SEED)
  const today = startOfDay(now)
  const at = (daysAgo: number, hour: number, minute = 0) => {
    const d = addDays(today, -daysAgo)
    d.setHours(hour, minute, 0, 0)
    return d
  }

  // ---- employees -----------------------------------------------------------
  const employees: Employee[] = EMPLOYEES.map(([firstName, lastName, region], i) => ({
    id: `EMP-${String(i + 1).padStart(3, '0')}`,
    firstName,
    lastName,
    role: 'employee',
    title: i === 0 ? 'Viši komercijalista' : 'Komercijalista',
    region,
    email: `${ascii(firstName)}.${ascii(lastName)}@example.com`,
    active: true,
    joinedAt: toISODate(addDays(today, -(400 + i * 37))),
  }))
  employees.push({
    id: ADMIN_ID, firstName: 'Vesna', lastName: 'Administrić', role: 'admin', title: 'Rukovodilac prodaje',
    region: 'Centrala – Beograd', email: 'vesna.administric@example.com', active: true, joinedAt: toISODate(addDays(today, -900)),
  })
  const salesIds = employees.filter((e) => e.role === 'employee').map((e) => e.id)

  // ---- customers -----------------------------------------------------------
  const potentials: Potential[] = [...O.POTENTIALS]
  const customers: Customer[] = BASE_CUSTOMERS.map(([name, city, type], i) => {
    const contactFunction = rng.pick(O.CONTACT_FUNCTIONS.filter((f) => f !== 'Drugo'))
    const contactName = randomContactName(rng)
    const potRoll = rng.next()
    const potential = potRoll < 0.2 ? potentials[0] : potRoll < 0.55 ? potentials[1] : potRoll < 0.85 ? potentials[2] : potentials[3]
    const [cf, cl] = contactName.split(' ')
    return {
      id: `CUS-${String(i + 1).padStart(3, '0')}`,
      code: `DEMO-${1001 + i}`,
      name,
      city,
      address: `${rng.pick(STREETS)} (demo adresa)`,
      type,
      assignedEmployeeId: CITY_EMPLOYEE[city] ?? 'EMP-001',
      contactName,
      contactFunction,
      contactPhone: `+381 6${rng.int(0, 6)} 000 ${String(rng.int(100, 999))}`,
      contactEmail: `${ascii(cf)}.${ascii(cl)}@${slug(name)}.example.com`,
      potential,
      status: 'active' as const,
      createdAt: toISODate(addDays(today, -rng.int(200, 700))),
      createdBy: ADMIN_ID,
    }
  })
  // Two pending requests created by employees, one inactive customer.
  customers[38].status = 'pending'
  customers[38].createdAt = toISODate(addDays(today, -2))
  customers[38].createdBy = customers[38].assignedEmployeeId
  customers[38].note = 'Novi kupac upoznat na sajmu građevinarstva (demo).'
  customers[39].status = 'pending'
  customers[39].createdAt = toISODate(addDays(today, -5))
  customers[39].createdBy = customers[39].assignedEmployeeId
  customers[39].note = 'Preporuka postojećeg kupca (demo).'
  customers[33].status = 'inactive'
  const visitable = customers.filter((c) => c.status === 'active')
  // EMP-010 is deactivated in the demo: its customers were handed over to EMP-009.
  const inactiveEmp = 'EMP-010'

  // ---- opportunities ------------------------------------------------------
  const oppCustomers = rng.sample(visitable.filter((c) => profileFor(c.type) !== 'distributor'), 25)
  const statuses: OpportunityStatus[] = [
    ...Array<OpportunityStatus>(17).fill('Otvorena'), 'Dobijena', 'Dobijena', 'Dobijena', 'Izgubljena', 'Izgubljena', 'Izgubljena', 'Odložena', 'Odložena',
  ]
  const opportunities: Opportunity[] = oppCustomers.map((c, i) => {
    const product = rng.pick(PRODUCTS)
    const unit = product.includes('malter') ? rng.pick(['kg', 't']) : product.includes('prodor') ? 'kom' : rng.pick(['l', 'm²', 'kg'])
    const qty = unit === 't' ? rng.int(5, 80) : unit === 'kom' ? rng.int(200, 2500) : rng.int(8, 120) * 100
    const notEstimated = i % 9 === 4
    const currency = rng.chance(0.5) ? 'EUR' : 'RSD'
    const value = currency === 'EUR' ? rng.int(8, 180) * 1000 : rng.int(9, 220) * 100_000
    const createdDaysAgo = rng.int(15, 110)
    const status = statuses[i]
    return {
      id: `PRL-${String(i + 1).padStart(3, '0')}`,
      customerId: c.id,
      employeeId: c.assignedEmployeeId,
      projectName: projectNameFor(rng, c),
      stage: rng.pick(O.PROJECT_STAGES.slice(0, 8)),
      product,
      quantity: rng.chance(0.85) ? qty : null,
      unit,
      quantityStatus: rng.pick(O.QUANTITY_STATUS),
      valueStatus: notEstimated ? 'Nije procenjeno' : 'Procenjeno',
      value: notEstimated ? null : value,
      currency: notEstimated ? null : currency,
      valueBasis: notEstimated ? '' : rng.pick(['Količina × cenovnik', 'Prethodna slična nabavka', 'Procena kupca']),
      probability: status === 'Dobijena' ? '>75%' : status === 'Izgubljena' ? '<25%' : rng.pick(O.PROBABILITIES),
      expectedDate: toISODate(addDays(today, rng.int(-20, 150))),
      status,
      createdAt: at(createdDaysAgo, 12).toISOString(),
      updatedAt: at(createdDaysAgo, 12).toISOString(),
    } satisfies Opportunity
  })
  for (const o of opportunities) if (o.quantity === null) o.unit = null
  for (const o of opportunities) if (o.quantity === null) o.quantityStatus = null

  // ---- reports -------------------------------------------------------------
  interface Plan { customer: Customer; employeeId: string; daysAgo: number; order: number; hour: number; opp?: Opportunity; project: 'Da' | 'Ne' | 'Još nije utvrđeno' }
  const plans: Plan[] = []
  const empFor = (c: Customer, daysAgo: number) => {
    const own = rng.chance(0.88)
    const other = rng.pick(salesIds)
    let e = own ? c.assignedEmployeeId : other
    if (e === inactiveEmp && daysAgo < 75) e = 'EMP-009'
    if (e !== inactiveEmp && c.assignedEmployeeId === inactiveEmp && daysAgo >= 75) e = inactiveEmp
    return e
  }
  for (const o of opportunities) {
    const c = customers.find((x) => x.id === o.customerId)!
    const created = Math.round((today.getTime() - new Date(o.createdAt).getTime()) / 86_400_000)
    const n = rng.int(1, 3)
    for (let k = 0; k < n; k++) {
      const daysAgo = Math.max(1, created - k * rng.int(8, 25))
      plans.push({ customer: c, employeeId: empFor(c, daysAgo), daysAgo, order: daysAgo, hour: rng.int(8, 16), opp: o, project: 'Da' })
    }
  }
  // Fixed recent visits so the dashboards show "today" and "this week" activity.
  const fixed: Array<[number, number]> = [[0, 0], [0, 3], [0, 8], [1, 1], [1, 4], [2, 6], [2, 11], [3, 15], [3, 2], [4, 19]]
  for (const [daysAgo, ci] of fixed) {
    const c = visitable[ci % visitable.length]
    plans.push({ customer: c, employeeId: c.assignedEmployeeId === inactiveEmp ? 'EMP-009' : c.assignedEmployeeId, daysAgo, order: daysAgo, hour: rng.int(8, 11), project: rng.chance(0.7) ? 'Ne' : 'Još nije utvrđeno' })
  }
  while (plans.length < 180) {
    const c = rng.pick(visitable)
    const order = rng.int(1, 150)
    let daysAgo = order
    const dow = addDays(today, -daysAgo).getDay()
    if (dow === 0) daysAgo += 2
    if (dow === 6) daysAgo += 1
    plans.push({ customer: c, employeeId: empFor(c, order), daysAgo, order, hour: rng.int(8, 16), project: rng.chance(0.72) ? 'Ne' : 'Još nije utvrđeno' })
  }

  const empById = new Map(employees.map((e) => [e.id, e]))
  const drafts = plans.map((p, index) => {
    const minute = rng.pick([0, 15, 30, 45])
    const potentialRoll = rng.next()
    const historicPotential = rng.pick(potentials)
    const offsetHours = rng.int(1, 20)
    let visit = at(p.daysAgo, p.hour, minute)
    if (visit.getTime() > now.getTime() - 60 * 60_000) {
      // Today's visit planned later than "now": move it earlier today (staggered), or to yesterday when it is too early.
      const earlier = new Date(now.getTime() - (75 + (index % 4) * 40) * 60_000)
      earlier.setMinutes(Math.floor(earlier.getMinutes() / 15) * 15, 0, 0)
      visit = earlier.getHours() >= 7 && earlier.getDate() === visit.getDate() ? earlier : at(p.daysAgo + 1, p.hour, minute)
    }
    const employee = empById.get(p.employeeId)!
    const customerView: Customer = { ...p.customer }
    // Older assessments sometimes differ from today's classification (potential history).
    if (p.order > 70 && potentialRoll < 0.35) customerView.potential = historicPotential
    const answers = generateAnswers(rng, customerView, employee, {
      project: p.project,
      visitAt: visit,
      opportunity: p.opp
        ? { ...p.opp, currency: p.opp.currency, id: p.opp.id }
        : undefined,
    })
    const submitted = new Date(Math.min(visit.getTime() + ((offsetHours % 4) + 1) * 60 * 60_000 + minute * 60_000, now.getTime() - 5 * 60_000))
    return { p, index, visit, submitted, answers, employee }
  })
  // Order by planned (date-independent) position so report IDs are stable from day to day.
  drafts.sort((a, b) => b.p.order - a.p.order || a.p.hour - b.p.hour || a.index - b.index)

  const reports: Report[] = drafts.map((d, i) => ({
    id: reportIdFor(i + 1),
    submissionKey: `seed-${i + 1}`,
    employeeId: d.employee.id,
    customerId: d.p.customer.id,
    visitAt: d.visit.toISOString(),
    submittedAt: d.submitted.toISOString(),
    answers: d.answers,
    opportunityId: d.p.opp?.id,
    revisions: [],
  }))
  // Opportunity owner and update timestamps follow their first/last report.
  for (const o of opportunities) {
    const rs = reports.filter((r) => r.opportunityId === o.id)
    if (rs.length) {
      o.employeeId = rs[0].employeeId
      o.createdAt = rs[0].submittedAt
      o.updatedAt = rs[rs.length - 1].submittedAt
    }
  }

  // ---- obligations (from Q35 of the most recent reports) ------------------
  const latestByCustomer = new Map<string, Report>()
  for (const r of reports) latestByCustomer.set(r.customerId, r)
  const chosen = new Set<Report>(latestByCustomer.values())
  for (let i = reports.length - 1; chosen.size < 40 && i >= 0; i--) chosen.add(reports[i])
  const obligations: Obligation[] = [...chosen]
    .sort((a, b) => a.visitAt.localeCompare(b.visitAt))
    .map((r, i) => {
      const due = String(r.answers.q35_date)
      const isPast = due < toISODate(today)
      const roll = rng.next()
      const note = rng.pick(['Ponuda poslata, čeka se odgovor.', 'Sastanak održan, dogovoren naredni korak.', 'Dokumentacija dostavljena kupcu.', 'Kupac potvrdio porudžbinu.'])
      const done = isPast ? roll < 0.55 : roll < 0.08
      const id = `OBV-${String(i + 1).padStart(3, '0')}`
      r.obligationId = id
      return {
        id,
        customerId: r.customerId,
        employeeId: r.employeeId === inactiveEmp ? 'EMP-009' : r.employeeId,
        dueDate: due,
        objective: String(r.answers.q35_goal),
        reportId: r.id,
        opportunityId: r.opportunityId,
        status: done ? 'done' : 'open',
        completedAt: done ? new Date(Math.min(new Date(due).getTime() + 10 * 3_600_000, now.getTime() - 3_600_000)).toISOString() : undefined,
        completionNote: done ? note : undefined,
        createdAt: r.submittedAt,
      } satisfies Obligation
    })

  // ---- attachments -------------------------------------------------------
  const attachmentReports = rng.sample(reports.slice(40), 20)
  const attachments: AttachmentRecord[] = attachmentReports.map((r, i) => {
    const type = rng.pick(O.ATTACHMENT_TYPES)
    const ext = type.startsWith('Fotografije') ? 'jpg' : 'pdf'
    const base = type.split(' ')[0].toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    const meta = { id: `PRI-${String(i + 1).padStart(3, '0')}`, type, fileName: `demo_${base}_${r.id.slice(-4)}.${ext}`, note: 'Demo prilog – fajl ne postoji.' }
    r.answers.q39 = [meta]
    return { ...meta, reportId: r.id, customerId: r.customerId, employeeId: r.employeeId, createdAt: r.submittedAt, sizeKb: rng.int(80, 4200) }
  })

  // ---- employee status ---------------------------------------------------
  // EMP-010 was deactivated ~70 days ago; customers and open opportunities moved to EMP-009.
  employees.find((e) => e.id === inactiveEmp)!.active = false
  for (const c of customers) if (c.assignedEmployeeId === inactiveEmp) c.assignedEmployeeId = 'EMP-009'
  for (const o of opportunities) if (o.employeeId === inactiveEmp && o.status === 'Otvorena') o.employeeId = 'EMP-009'

  // ---- audit events ------------------------------------------------------
  const cName = (id: string) => customers.find((c) => c.id === id)?.name ?? id
  const audit: Omit<AuditEvent, 'id'>[] = []
  for (const r of reports) audit.push({ at: r.submittedAt, actorId: r.employeeId, action: 'Slanje izveštaja', entityType: 'Izveštaj', entityId: r.id, description: `Izveštaj o obilasku kupca ${cName(r.customerId)}`, result: 'Uspešno' })
  for (const o of opportunities) audit.push({ at: o.createdAt, actorId: o.employeeId, action: 'Kreiranje poslovne prilike', entityType: 'Poslovna prilika', entityId: o.id, description: `${o.product} – ${cName(o.customerId)}`, result: 'Uspešno' })
  for (const ob of obligations) if (ob.status === 'done' && ob.completedAt) audit.push({ at: ob.completedAt, actorId: ob.employeeId, action: 'Završetak obaveze', entityType: 'Obaveza', entityId: ob.id, description: `${ob.objective} – ${cName(ob.customerId)}`, result: 'Uspešno' })
  for (const c of customers.filter((x) => x.status === 'pending')) audit.push({ at: at(Math.round((today.getTime() - new Date(c.createdAt).getTime()) / 86_400_000), 10).toISOString(), actorId: c.createdBy, action: 'Kreiranje kupca', entityType: 'Kupac', entityId: c.code, description: `Zahtev za novog kupca: ${c.name}`, result: 'Uspešno' })
  audit.push({ at: at(40, 9).toISOString(), actorId: ADMIN_ID, action: 'Odobrenje kupca', entityType: 'Kupac', entityId: customers[36].code, description: `Odobren novi kupac ${customers[36].name}`, result: 'Uspešno' })
  audit.push({ at: at(70, 8, 30).toISOString(), actorId: ADMIN_ID, action: 'Deaktivacija zaposlenog', entityType: 'Zaposleni', entityId: inactiveEmp, description: 'Nalog deaktiviran, kupci preneti na EMP-009', result: 'Uspešno' })
  audit.push({ at: at(12, 11).toISOString(), actorId: ADMIN_ID, action: 'Zahtev za reset lozinke (simulacija)', entityType: 'Zaposleni', entityId: 'EMP-006', description: 'Simuliran zahtev za reset lozinke – e-mail nije poslat', result: 'Simulirano' })
  audit.push({ at: at(95, 9).toISOString(), actorId: ADMIN_ID, action: 'Aktivacija zaposlenog', entityType: 'Zaposleni', entityId: 'EMP-009', description: 'Nalog aktiviran', result: 'Uspešno' })
  for (const r of rng.sample(reports.slice(-60), 8)) audit.push({ at: new Date(new Date(r.submittedAt).getTime() + 3_600_000).toISOString(), actorId: ADMIN_ID, action: 'Generisanje dokumenta', entityType: 'Dokument', entityId: r.id, description: `PDF izveštaja ${r.id}`, result: 'Uspešno' })
  const auditSorted = audit
    .filter((e) => new Date(e.at).getTime() <= now.getTime())
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 150)
    .map((e, i, all) => ({ ...e, id: `AUD-${String(all.length - i).padStart(4, '0')}` }))

  return { employees, customers, reports, opportunities, obligations, attachments, audit: auditSorted }
}

export const reportIdFor = (n: number) => `IZV-${String(n).padStart(5, '0')}`
