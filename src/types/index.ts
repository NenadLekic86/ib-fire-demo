// Domain model for the IB-FIRE demonstration. Business concepts (customer, report,
// opportunity, obligation, audit event) are intentionally close to what a production
// system would need; storage and auth are demo-only.

export type Role = 'employee' | 'admin'
export type Currency = 'RSD' | 'EUR'
export type Potential = 'A – strateški / visok' | 'B – srednji' | 'C – nizak' | 'D – još nije procenjen'

export interface Employee {
  id: string // EMP-001 / ADM-001
  firstName: string
  lastName: string
  role: Role
  title: string
  region: string
  email: string // always @example.com
  active: boolean
  joinedAt: string // ISO date
}

export type CustomerStatus = 'active' | 'inactive' | 'pending' | 'rejected'

export interface Customer {
  id: string
  code: string // DEMO-1001
  name: string
  city: string
  address: string
  type: string // Q5 option
  assignedEmployeeId: string
  contactName: string
  contactFunction: string // Q7 option
  contactPhone: string
  contactEmail: string
  potential: Potential
  status: CustomerStatus
  createdAt: string
  createdBy: string
  note?: string
  decisionNote?: string
}

export type AnswerValue = string | string[] | number | null | AttachmentMeta[]
export type Answers = Record<string, AnswerValue>

export interface AttachmentMeta {
  id: string
  type: string // Q39 option
  fileName: string
  note?: string
}

export interface ReportRevision {
  at: string
  by: string
  reason: string
  changedFields: string[]
  previousAnswers: Answers
}

export interface Report {
  id: string // IZV-2026-0001
  submissionKey: string
  employeeId: string
  customerId: string
  visitAt: string // ISO datetime (Q1)
  submittedAt: string
  answers: Answers
  opportunityId?: string
  obligationId?: string
  revisions: ReportRevision[]
}

export type OpportunityStatus = 'Otvorena' | 'Dobijena' | 'Izgubljena' | 'Odložena'

export interface Opportunity {
  id: string // PRL-001
  customerId: string
  employeeId: string
  projectName: string
  stage: string // Q19 option (original terminology)
  product: string
  quantity: number | null
  unit: string | null
  quantityStatus: string | null // Potvrđena / Okvirna
  valueStatus: 'Procenjeno' | 'Nije procenjeno'
  value: number | null
  currency: Currency | null
  valueBasis: string
  probability: string // Q26 option
  expectedDate: string | null
  status: OpportunityStatus // internal, separate from stage
  createdAt: string
  updatedAt: string
}

export type ObligationStatus = 'open' | 'done'

export interface Obligation {
  id: string // OBV-001
  customerId: string
  employeeId: string
  dueDate: string // ISO date (yyyy-mm-dd)
  objective: string
  reportId?: string
  opportunityId?: string
  status: ObligationStatus
  completedAt?: string
  completionNote?: string
  createdAt: string
}

export interface AttachmentRecord extends AttachmentMeta {
  reportId: string
  customerId: string
  employeeId: string
  createdAt: string
  sizeKb: number
}

export type AuditAction =
  | 'Slanje izveštaja'
  | 'Ispravka izveštaja'
  | 'Kreiranje kupca'
  | 'Odobrenje kupca'
  | 'Odbijanje kupca'
  | 'Kreiranje poslovne prilike'
  | 'Izmena poslovne prilike'
  | 'Završetak obaveze'
  | 'Aktivacija zaposlenog'
  | 'Deaktivacija zaposlenog'
  | 'Zahtev za reset lozinke (simulacija)'
  | 'Generisanje dokumenta'
  | 'Vraćanje demo podataka'

export interface AuditEvent {
  id: string
  at: string
  actorId: string
  action: AuditAction
  entityType: 'Izveštaj' | 'Kupac' | 'Poslovna prilika' | 'Obaveza' | 'Zaposleni' | 'Dokument' | 'Sistem'
  entityId: string
  description: string
  result: 'Uspešno' | 'Odbijeno' | 'Simulirano'
}

export interface Feedback {
  id: string
  at: string
  category: string
  page: string
  text: string
  author?: string
}

export interface Draft {
  employeeId: string
  submissionKey: string
  answers: Answers
  step: number
  updatedAt: string
}

export interface DataSet {
  employees: Employee[]
  customers: Customer[]
  reports: Report[]
  opportunities: Opportunity[]
  obligations: Obligation[]
  attachments: AttachmentRecord[]
  audit: AuditEvent[]
}

export interface Settings {
  defaultCurrency: Currency
}

export interface Session {
  role: Role
  employeeId: string // selected demo employee (employee mode)
}
