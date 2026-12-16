import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { Check, Download, Plus, Search, X } from 'lucide-react'
import { useData, useSession, useStoreApi } from '@/hooks/useStore'
import { Button, Card, CardHeader, ConfirmDialog, EmptyState, Input, Label, Select, Textarea } from '@/components/ui'
import { CustomerStatusBadge, DataTable, PageHeader, PotentialBadge, type Column } from '@/components/common'
import { NewCustomerDialog } from '@/components/forms/NewCustomerDialog'
import { searchCustomers } from '@/components/forms/CustomerCombobox'
import { useToast } from '@/components/ui/toast'
import { CUSTOMER_TYPES, POTENTIALS } from '@/features/report/options'
import { formatDate, fullName } from '@/lib/format'
import { downloadCsv, stamp } from '@/utils/download'
import type { Customer, DataSet } from '@/types'

export interface CustomerRow { c: Customer; employee: string; lastVisit: string; visits: number; openOpps: number }

export function customerRows(data: DataSet, customers: Customer[]): CustomerRow[] {
  return customers.map((c) => {
    const rs = data.reports.filter((r) => r.customerId === c.id)
    return {
      c,
      employee: fullName(data.employees.find((e) => e.id === c.assignedEmployeeId)),
      lastVisit: rs.reduce((m, r) => (r.visitAt > m ? r.visitAt : m), ''),
      visits: rs.length,
      openOpps: data.opportunities.filter((o) => o.customerId === c.id && o.status === 'Otvorena').length,
    }
  })
}

function PendingRequests() {
  const data = useData()
  const api = useStoreApi()
  const toast = useToast()
  const pending = data.customers.filter((c) => c.status === 'pending')
  const [reject, setReject] = useState<Customer | null>(null)
  const [note, setNote] = useState('')
  if (!pending.length) return null
  return (
    <Card className="mb-5 border-amber-200">
      <CardHeader title={`Zahtevi za nove kupce (${pending.length})`} description="Kupci koje su dodali komercijalisti čekaju odobrenje administratora." />
      <ul className="divide-y divide-slate-100">
        {pending.map((c) => (
          <li key={c.id} className="flex flex-wrap items-center gap-3 px-4 py-3 sm:px-5">
            <div className="min-w-0 flex-1">
              <Link to={`/kupci/${c.id}`} className="text-sm font-medium hover:text-brand-700">{c.name}</Link>
              <p className="text-xs text-slate-500">{c.code} · {c.city} · {c.type} · zahtev podneo {fullName(data.employees.find((e) => e.id === c.createdBy))}, {formatDate(c.createdAt)}</p>
              {c.note && <p className="text-xs text-slate-600">{c.note}</p>}
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="secondary" onClick={() => { setReject(c); setNote('') }}><X />Odbij</Button>
              <Button size="sm" onClick={() => { api.decideCustomer(c.id, true); toast({ tone: 'success', title: `Kupac ${c.name} je odobren` }) }}><Check />Odobri</Button>
            </div>
          </li>
        ))}
      </ul>
      <ConfirmDialog
        open={!!reject}
        onOpenChange={(o) => !o && setReject(null)}
        title="Odbiti zahtev za kupca?"
        description={reject?.name}
        confirmLabel="Odbij zahtev"
        destructive
        onConfirm={() => { if (reject) { api.decideCustomer(reject.id, false, note); toast({ tone: 'info', title: 'Zahtev je odbijen' }) } setReject(null) }}
      >
        <Label htmlFor="rej-note">Razlog (opciono)</Label>
        <Textarea id="rej-note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="npr. Kupac već postoji pod šifrom DEMO-1003." />
      </ConfirmDialog>
    </Card>
  )
}

export function CustomersPage() {
  const data = useData()
  const { isAdmin, employeeId } = useSession()
  const navigate = useNavigate()
  const toast = useToast()
  const [params] = useSearchParams()
  const [q, setQ] = useState('')
  const [type, setType] = useState('')
  const [potential, setPotential] = useState('')
  const [status, setStatus] = useState('')
  const [mineOnly, setMineOnly] = useState(params.get('moji') === '1' || !isAdmin)
  const [open, setOpen] = useState(false)

  const rows = useMemo(() => {
    let list = searchCustomers(data.customers, q)
    if (mineOnly && !isAdmin) list = list.filter((c) => c.assignedEmployeeId === employeeId || c.createdBy === employeeId)
    if (type) list = list.filter((c) => c.type === type)
    if (potential) list = list.filter((c) => c.potential === potential)
    if (status) list = list.filter((c) => c.status === status)
    return customerRows(data, list)
  }, [data, q, type, potential, status, mineOnly, isAdmin, employeeId])

  const columns: Column<CustomerRow>[] = [
    { key: 'code', header: 'Šifra', cell: (x) => <span className="font-medium text-brand-700 tabular">{x.c.code}</span>, sortValue: (x) => x.c.code },
    { key: 'name', header: 'Naziv firme', cell: (x) => <span className="font-medium text-slate-900">{x.c.name}</span>, sortValue: (x) => x.c.name },
    { key: 'type', header: 'Tip kupca', cell: (x) => <span className="text-xs">{x.c.type}</span>, sortValue: (x) => x.c.type },
    { key: 'city', header: 'Grad', cell: (x) => x.c.city, sortValue: (x) => x.c.city },
    { key: 'emp', header: 'Komercijalista', cell: (x) => x.employee, sortValue: (x) => x.employee },
    { key: 'pot', header: 'Potencijal', cell: (x) => <PotentialBadge value={x.c.potential} />, sortValue: (x) => x.c.potential },
    { key: 'last', header: 'Poslednja poseta', cell: (x) => <span className="tabular">{formatDate(x.lastVisit)}</span>, sortValue: (x) => x.lastVisit },
    { key: 'visits', header: 'Posete', cell: (x) => <span className="tabular">{x.visits}</span>, sortValue: (x) => x.visits, className: 'text-right' },
    { key: 'opps', header: 'Otv. prilike', cell: (x) => <span className="tabular">{x.openOpps}</span>, sortValue: (x) => x.openOpps, className: 'text-right' },
    { key: 'status', header: 'Status', cell: (x) => <CustomerStatusBadge status={x.c.status} />, sortValue: (x) => x.c.status },
  ]

  return (
    <>
      <PageHeader
        title="Kupci"
        description="Baza kupaca – svi nazivi, adrese i kontakti su izmišljeni."
        actions={
          <>
            <Button variant="secondary" onClick={() => downloadCsv(rows.map((x) => ({ Šifra: x.c.code, Naziv: x.c.name, 'Tip kupca': x.c.type, Grad: x.c.city, Komercijalista: x.employee, Potencijal: x.c.potential, 'Poslednja poseta': formatDate(x.lastVisit), Posete: x.visits, 'Otvorene prilike': x.openOpps, Status: x.c.status })), `kupci-demo-${stamp()}.csv`)}><Download />Izvoz CSV</Button>
            <Button onClick={() => setOpen(true)}><Plus />Novi kupac</Button>
          </>
        }
      />
      {isAdmin && <PendingRequests />}
      <Card>
        <div className="grid grid-cols-1 gap-3 border-b border-slate-100 p-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="sm:col-span-2">
            <Label htmlFor="cust-q">Pretraga</Label>
            <div className="relative">
              <Search className="absolute left-3 top-3 size-4 text-slate-400" />
              <Input id="cust-q" className="pl-9" placeholder="Naziv, šifra (DEMO-1001) ili grad" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
          </div>
          <div>
            <Label htmlFor="cust-type">Tip kupca</Label>
            <Select id="cust-type" value={type} onChange={(e) => setType(e.target.value)}>
              <option value="">Svi</option>
              {CUSTOMER_TYPES.map((t) => <option key={t}>{t}</option>)}
            </Select>
          </div>
          <div>
            <Label htmlFor="cust-pot">Potencijal</Label>
            <Select id="cust-pot" value={potential} onChange={(e) => setPotential(e.target.value)}>
              <option value="">Svi</option>
              {POTENTIALS.map((t) => <option key={t}>{t}</option>)}
            </Select>
          </div>
          <div>
            <Label htmlFor="cust-status">Status</Label>
            <Select id="cust-status" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">Svi</option>
              <option value="active">Aktivan</option>
              <option value="pending">Čeka odobrenje</option>
              <option value="inactive">Neaktivan</option>
              <option value="rejected">Odbijen</option>
            </Select>
          </div>
          {!isAdmin && (
            <label className="inline-flex min-h-8 cursor-pointer items-center gap-2 text-xs text-slate-600 sm:col-span-2">
              <input type="checkbox" className="size-4" checked={mineOnly} onChange={(e) => setMineOnly(e.target.checked)} /> Samo moji kupci
            </label>
          )}
        </div>
        <DataTable rows={rows} columns={columns} rowKey={(x) => x.c.id} initialSort={{ key: 'name', dir: 'asc' }} onRowClick={(x) => navigate(`/kupci/${x.c.id}`)} empty={<EmptyState title="Nema kupaca za zadatu pretragu" />} />
      </Card>
      <NewCustomerDialog
        open={open}
        onOpenChange={setOpen}
        onCreated={(c) => {
          toast({ tone: 'success', title: c.status === 'pending' ? 'Zahtev za novog kupca je poslat' : 'Kupac je dodat', description: `${c.code} – ${c.name}` })
          navigate(`/kupci/${c.id}`)
        }}
      />
    </>
  )
}
