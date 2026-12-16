import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { CheckCircle2, RotateCcw } from 'lucide-react'
import { useData, useSession, useStoreApi } from '@/hooks/useStore'
import { Button, Card, ConfirmDialog, EmptyState, Label, Select, Textarea } from '@/components/ui'
import { ObligationBadge, PageHeader } from '@/components/common'
import { useToast } from '@/components/ui/toast'
import { obligationBucket, type ObligationBucket } from '@/lib/analytics'
import { formatDate, formatDateTime, fullName, relativeDays } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { Obligation } from '@/types'

const TABS: { id: ObligationBucket; label: string }[] = [
  { id: 'overdue', label: 'Istekao rok' },
  { id: 'today', label: 'Danas' },
  { id: 'upcoming', label: 'Predstojeće' },
  { id: 'done', label: 'Završene' },
]

export function ObligationsPage() {
  const data = useData()
  const api = useStoreApi()
  const toast = useToast()
  const { isAdmin, employeeId } = useSession()
  const [params] = useSearchParams()
  const highlight = params.get('id')
  const initialTab = (() => {
    const t = params.get('tab') as ObligationBucket | null
    if (t) return t
    const h = data.obligations.find((o) => o.id === highlight)
    return h ? obligationBucket(h) : 'upcoming'
  })()
  const [tab, setTab] = useState<ObligationBucket>(initialTab)
  const [emp, setEmp] = useState('')
  const [completing, setCompleting] = useState<Obligation | null>(null)
  const [note, setNote] = useState('')

  const scoped = useMemo(() => data.obligations.filter((o) => (isAdmin ? !emp || o.employeeId === emp : o.employeeId === employeeId)), [data, isAdmin, emp, employeeId])
  const counts = Object.fromEntries(TABS.map((t) => [t.id, scoped.filter((o) => obligationBucket(o) === t.id).length])) as Record<ObligationBucket, number>
  const list = scoped
    .filter((o) => obligationBucket(o) === tab)
    .sort((a, b) => (tab === 'done' ? (b.completedAt ?? '').localeCompare(a.completedAt ?? '') : a.dueDate.localeCompare(b.dueDate)))

  return (
    <>
      <PageHeader title="Obaveze" description="Sledeći kontakti iz pitanja 35. Svaki poslati izveštaj automatski kreira obavezu." />
      <Card>
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-100 px-3 pt-2">
          <div role="tablist" className="flex gap-1 overflow-x-auto">
            {TABS.map((t) => (
              <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={cn('-mb-px whitespace-nowrap border-b-2 px-3 py-2.5 text-sm', tab === t.id ? 'border-brand-600 font-medium text-brand-700' : 'border-transparent text-slate-500 hover:text-slate-800')}>
                {t.label} <span className={cn('ml-1 rounded px-1.5 text-xs tabular', t.id === 'overdue' && counts.overdue ? 'bg-red-50 text-red-700' : 'bg-slate-100 text-slate-600')}>{counts[t.id]}</span>
              </button>
            ))}
          </div>
          {isAdmin && (
            <div className="mb-2 w-full sm:w-56">
              <Label htmlFor="ob-emp" className="sr-only">Komercijalista</Label>
              <Select id="ob-emp" className="h-8 text-xs" value={emp} onChange={(e) => setEmp(e.target.value)}>
                <option value="">Svi komercijalisti</option>
                {data.employees.filter((e) => e.role === 'employee').map((e) => <option key={e.id} value={e.id}>{fullName(e)}</option>)}
              </Select>
            </div>
          )}
        </div>
        {list.length ? (
          <ul className="divide-y divide-slate-100">
            {list.map((o) => {
              const c = data.customers.find((x) => x.id === o.customerId)
              const opp = data.opportunities.find((x) => x.id === o.opportunityId)
              return (
                <li key={o.id} className={cn('flex flex-wrap items-start gap-3 px-4 py-3 sm:px-5', highlight === o.id && 'bg-brand-50/60')}>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-slate-500 tabular">{o.id}</span>
                      <ObligationBadge bucket={obligationBucket(o)} />
                      <span className="text-sm font-medium text-slate-900">{o.objective}</span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      <Link to={`/kupci/${c?.id}`} className="hover:text-brand-700">{c?.name}</Link>
                      {' · '}{fullName(data.employees.find((e) => e.id === o.employeeId))}
                      {' · '}rok {formatDate(o.dueDate)} ({relativeDays(o.dueDate)})
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {o.reportId && <>Izveštaj <Link to={`/izvestaji/${o.reportId}`} className="text-brand-700 hover:underline">{o.reportId}</Link></>}
                      {opp && <> · Prilika <Link to={`/prilike/${opp.id}`} className="text-brand-700 hover:underline">{opp.id}</Link></>}
                    </p>
                    {o.status === 'done' && <p className="mt-1 text-xs text-emerald-800">Završeno {formatDateTime(o.completedAt)}{o.completionNote ? ` – ${o.completionNote}` : ''}</p>}
                  </div>
                  {o.status === 'open' ? (
                    <Button size="sm" variant="secondary" onClick={() => { setCompleting(o); setNote('') }}><CheckCircle2 />Označi kao završeno</Button>
                  ) : (
                    <Button size="sm" variant="ghost" onClick={() => api.reopenObligation(o.id)}><RotateCcw />Vrati u otvorene</Button>
                  )}
                </li>
              )
            })}
          </ul>
        ) : <EmptyState title="Nema obaveza u ovoj grupi" />}
      </Card>
      <ConfirmDialog
        open={!!completing}
        onOpenChange={(v) => !v && setCompleting(null)}
        title="Označiti obavezu kao završenu?"
        description={completing ? `${completing.objective} – ${data.customers.find((c) => c.id === completing.customerId)?.name}` : ''}
        confirmLabel="Završi obavezu"
        onConfirm={() => {
          if (completing) {
            api.completeObligation(completing.id, note.trim())
            toast({ tone: 'success', title: 'Obaveza je završena', description: 'Kontrolna tabla i evidencija aktivnosti su ažurirani.' })
          }
          setCompleting(null)
        }}
      >
        <Label htmlFor="ob-note">Napomena o završetku</Label>
        <Textarea id="ob-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="npr. Ponuda poslata e-mailom, kupac potvrdio prijem." />
      </ConfirmDialog>
    </>
  )
}
