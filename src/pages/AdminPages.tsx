import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { Download, FileText, Paperclip, Search, RotateCcw, Info } from 'lucide-react'
import { useData, useSession, useStoreApi, useStoreState } from '@/hooks/useStore'
import { Badge, Button, Card, CardBody, CardHeader, ConfirmDialog, EmptyState, Input, Label, Select } from '@/components/ui'
import { DataTable, KeyValue, PageHeader, StatCard, type Column } from '@/components/common'
import { Logo } from '@/components/layout/Logo'
import { normalize } from '@/components/forms/CustomerCombobox'
import { exportFeedback } from '@/components/FeedbackDialog'
import { useToast } from '@/components/ui/toast'
import { BRANDING } from '@/lib/branding'
import { STORAGE_KEY } from '@/lib/store'
import { employeeDashboard } from '@/lib/analytics'
import { downloadReportPdf } from '@/lib/pdf'
import { formatDate, formatDateTime, fullName } from '@/lib/format'
import { downloadCsv, stamp } from '@/utils/download'
import type { AuditEvent } from '@/types'

// ---- Documents ------------------------------------------------------------------
interface DocRow { id: string; kind: 'PDF izveštaja' | 'Prilog'; name: string; type: string; customerId: string; employeeId: string; createdAt: string; reportId: string }

export function DocumentsPage() {
  const data = useData()
  const api = useStoreApi()
  const toast = useToast()
  const [q, setQ] = useState('')
  const [kind, setKind] = useState('')
  const [emp, setEmp] = useState('')
  const rows = useMemo<DocRow[]>(() => {
    const all: DocRow[] = [
      ...data.reports.map((r) => ({ id: `PDF-${r.id}`, kind: 'PDF izveštaja' as const, name: `${r.id}_izvestaj_o_obilasku_DEMO.pdf`, type: 'Izveštaj o obilasku kupca', customerId: r.customerId, employeeId: r.employeeId, createdAt: r.submittedAt, reportId: r.id })),
      ...data.attachments.map((a) => ({ id: a.id, kind: 'Prilog' as const, name: a.fileName, type: a.type, customerId: a.customerId, employeeId: a.employeeId, createdAt: a.createdAt, reportId: a.reportId })),
    ]
    const qq = normalize(q.trim())
    return all.filter((d) => {
      const c = data.customers.find((x) => x.id === d.customerId)
      if (qq && !normalize(`${d.name} ${d.reportId} ${c?.name} ${c?.code}`).includes(qq)) return false
      if (kind && d.kind !== kind) return false
      if (emp && d.employeeId !== emp) return false
      return true
    })
  }, [data, q, kind, emp])

  const download = async (reportId: string) => {
    const r = data.reports.find((x) => x.id === reportId)
    if (!r) return
    await downloadReportPdf(r, data)
    api.logDocument(r.id, 'PDF')
    toast({ tone: 'success', title: 'PDF je preuzet' })
  }

  const columns: Column<DocRow>[] = [
    { key: 'name', header: 'Dokument', cell: (d) => <span className="flex items-center gap-2">{d.kind === 'Prilog' ? <Paperclip className="size-4 text-slate-400" /> : <FileText className="size-4 text-slate-400" />}<span className="font-medium text-slate-900">{d.name}</span></span>, sortValue: (d) => d.name },
    { key: 'kind', header: 'Vrsta', cell: (d) => <Badge tone={d.kind === 'Prilog' ? 'neutral' : 'blue'}>{d.kind}</Badge>, sortValue: (d) => d.kind },
    { key: 'type', header: 'Tip dokumenta', cell: (d) => <span className="text-xs">{d.type}</span>, sortValue: (d) => d.type },
    { key: 'cust', header: 'Kupac', cell: (d) => data.customers.find((c) => c.id === d.customerId)?.name, sortValue: (d) => data.customers.find((c) => c.id === d.customerId)?.name ?? '' },
    { key: 'emp', header: 'Zaposleni', cell: (d) => fullName(data.employees.find((e) => e.id === d.employeeId)), sortValue: (d) => d.employeeId },
    { key: 'date', header: 'Datum', cell: (d) => <span className="tabular">{formatDate(d.createdAt)}</span>, sortValue: (d) => d.createdAt },
    { key: 'rep', header: 'Izveštaj', cell: (d) => <Link to={`/izvestaji/${d.reportId}`} className="text-brand-700 hover:underline tabular">{d.reportId}</Link>, sortValue: (d) => d.reportId },
    { key: 'act', header: '', cell: (d) => (d.kind === 'PDF izveštaja' ? <Button size="sm" variant="secondary" onClick={() => download(d.reportId)}><Download />PDF</Button> : <span className="text-xs text-slate-400">samo metapodaci</span>) },
  ]
  return (
    <>
      <PageHeader title="Dokumenti" description="Demo arhiva: PDF izveštaji se generišu u pregledaču na zahtev; prilozi su izmišljeni zapisi bez stvarnih fajlova. Ništa se ne arhivira na eksternim servisima." />
      <Card>
        <div className="grid grid-cols-1 gap-3 border-b border-slate-100 p-3 sm:grid-cols-4">
          <div className="sm:col-span-2">
            <Label htmlFor="doc-q">Pretraga</Label>
            <div className="relative"><Search className="absolute left-3 top-3 size-4 text-slate-400" /><Input id="doc-q" className="pl-9" placeholder="Naziv fajla, izveštaj ili kupac" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          </div>
          <div><Label htmlFor="doc-kind">Vrsta</Label><Select id="doc-kind" value={kind} onChange={(e) => setKind(e.target.value)}><option value="">Sve</option><option>PDF izveštaja</option><option>Prilog</option></Select></div>
          <div><Label htmlFor="doc-emp">Zaposleni</Label><Select id="doc-emp" value={emp} onChange={(e) => setEmp(e.target.value)}><option value="">Svi</option>{data.employees.filter((e) => e.role === 'employee').map((e) => <option key={e.id} value={e.id}>{fullName(e)}</option>)}</Select></div>
        </div>
        <DataTable rows={rows} columns={columns} rowKey={(d) => d.id} initialSort={{ key: 'date', dir: 'desc' }} empty={<EmptyState title="Nema dokumenata" />} />
      </Card>
    </>
  )
}

// ---- Audit log ------------------------------------------------------------------
export function AuditPage() {
  const data = useData()
  const [q, setQ] = useState('')
  const [action, setAction] = useState('')
  const [actor, setActor] = useState('')
  const actions = [...new Set(data.audit.map((a) => a.action))].sort()
  const rows = useMemo(() => {
    const qq = normalize(q.trim())
    return data.audit.filter((a) => (!action || a.action === action) && (!actor || a.actorId === actor) && (!qq || normalize(`${a.entityId} ${a.description}`).includes(qq)))
  }, [data.audit, q, action, actor])
  const columns: Column<AuditEvent>[] = [
    { key: 'at', header: 'Vreme', cell: (a) => <span className="whitespace-nowrap tabular">{formatDateTime(a.at)}</span>, sortValue: (a) => a.at },
    { key: 'actor', header: 'Zaposleni / administrator', cell: (a) => fullName(data.employees.find((e) => e.id === a.actorId)), sortValue: (a) => a.actorId },
    { key: 'action', header: 'Radnja', cell: (a) => <span className="font-medium text-slate-900">{a.action}</span>, sortValue: (a) => a.action },
    { key: 'entity', header: 'Zapis', cell: (a) => <span className="whitespace-nowrap text-xs">{a.entityType} · <span className="tabular">{a.entityId}</span></span>, sortValue: (a) => a.entityId },
    { key: 'desc', header: 'Opis', cell: (a) => <span className="text-xs">{a.description}</span> },
    { key: 'res', header: 'Rezultat', cell: (a) => <Badge tone={a.result === 'Uspešno' ? 'green' : a.result === 'Odbijeno' ? 'red' : 'amber'}>{a.result}</Badge>, sortValue: (a) => a.result },
  ]
  return (
    <>
      <PageHeader
        title="Evidencija aktivnosti"
        description="Demo evidencija čuva se samo u ovom pregledaču. Nije bezbedan niti nepromenljiv revizorski trag i može se obrisati vraćanjem demo podataka."
        actions={<Button variant="secondary" onClick={() => downloadCsv(rows.map((a) => ({ Vreme: formatDateTime(a.at), Korisnik: fullName(data.employees.find((e) => e.id === a.actorId)), Radnja: a.action, Zapis: `${a.entityType} ${a.entityId}`, Opis: a.description, Rezultat: a.result })), `evidencija-aktivnosti-demo-${stamp()}.csv`)}><Download />Izvoz CSV</Button>}
      />
      <Card>
        <div className="grid grid-cols-1 gap-3 border-b border-slate-100 p-3 sm:grid-cols-4">
          <div className="sm:col-span-2"><Label htmlFor="aud-q">Pretraga</Label><Input id="aud-q" placeholder="Zapis ili opis" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <div><Label htmlFor="aud-act">Radnja</Label><Select id="aud-act" value={action} onChange={(e) => setAction(e.target.value)}><option value="">Sve</option>{actions.map((a) => <option key={a}>{a}</option>)}</Select></div>
          <div><Label htmlFor="aud-user">Korisnik</Label><Select id="aud-user" value={actor} onChange={(e) => setActor(e.target.value)}><option value="">Svi</option>{data.employees.map((e) => <option key={e.id} value={e.id}>{fullName(e)}</option>)}</Select></div>
        </div>
        <DataTable rows={rows} columns={columns} rowKey={(a) => a.id} initialSort={{ key: 'at', dir: 'desc' }} pageSize={25} dense empty={<EmptyState title="Nema događaja" />} />
      </Card>
    </>
  )
}

// ---- Settings ---------------------------------------------------------------------
export function SettingsPage() {
  const api = useStoreApi()
  const { overlay, data } = useStoreState()
  const toast = useToast()
  const [confirm, setConfirm] = useState(false)
  const changes = overlay.created.reports.length + overlay.created.customers.length + overlay.created.audit.length + Object.values(overlay.patches).reduce((s, p) => s + Object.keys(p).length, 0)
  return (
    <>
      <PageHeader title="Podešavanja" description="Podešavanja demonstracione verzije." />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title="O aplikaciji" />
          <CardBody>
            <KeyValue items={[['Naziv', `${BRANDING.appTitle} (${BRANDING.companyName})`], ['Interna oznaka projekta', BRANDING.codename], ['Verzija', `${BRANDING.version} – interaktivni prikaz za klijenta`], ['Tehnologija', 'React, TypeScript, Vite – radi u potpunosti u pregledaču']]} />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Demonstracioni režim" />
          <CardBody className="space-y-2 text-sm text-slate-700">
            <p className="flex gap-2"><Info className="mt-0.5 size-4 shrink-0 text-brand-600" />Svi kupci, zaposleni, izveštaji i vrednosti su izmišljeni.</p>
            <p>Nema prijave, lozinki ni stvarne kontrole pristupa – prekidač prikaza u zaglavlju služi samo za demonstraciju.</p>
            <p>Promene se čuvaju samo u ovom pregledaču (LocalStorage, ključ <code className="rounded bg-slate-100 px-1 text-xs">{STORAGE_KEY}</code>) i ne dele se između uređaja ili korisnika.</p>
            <p>Nema slanja podataka na servere, e-pošte, Google servisa, Firebase-a ni drugih spoljnih servisa.</p>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Brending" description="Zvanični logo kompanije" />
          <CardBody>
            <div className="flex flex-wrap items-center gap-4 rounded-md bg-navy-900 p-4">
              <Logo variant="horizontal" />
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-4 rounded-md border border-slate-200 bg-white p-4">
              <Logo variant="horizontal" tone="light" />
            </div>
            <p className="mt-3 text-xs text-slate-600">Zvanični logo se prikazuje u originalnim bojama i proporcijama. Na tamnoj pozadini koristi se bela podloga radi čitljivosti. Logo se nalazi u direktorijumu <code className="rounded bg-slate-100 px-1">public/branding</code>, a podešava se u <code className="rounded bg-slate-100 px-1">src/lib/branding.ts</code>.</p>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Podrazumevana valuta" description="Koristi se kao predlog pri automatskom popunjavanju demo podacima" />
          <CardBody>
            <Label htmlFor="set-cur">Valuta</Label>
            <Select id="set-cur" className="w-40" value={overlay.settings.defaultCurrency} onChange={(e) => { api.setDefaultCurrency(e.target.value as 'EUR' | 'RSD'); toast({ tone: 'success', title: 'Podešavanje je sačuvano' }) }}>
              <option>EUR</option>
              <option>RSD</option>
            </Select>
            <p className="mt-2 text-xs text-slate-500">Iznosi u EUR i RSD prikazuju se i sabiraju odvojeno; ne vrši se konverzija.</p>
          </CardBody>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader title="Upravljanje demo podacima" />
          <CardBody>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <StatCard label="Novi izveštaji u ovom pregledaču" value={overlay.created.reports.length} />
              <StatCard label="Novi kupci" value={overlay.created.customers.length} />
              <StatCard label="Ukupno lokalnih promena" value={changes} />
              <StatCard label="Sačuvani komentari" value={overlay.feedback.length} />
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant="destructive" onClick={() => setConfirm(true)}><RotateCcw />Vrati početne demo podatke</Button>
              <Button variant="secondary" disabled={!overlay.feedback.length} onClick={() => exportFeedback(overlay.feedback, 'json')}><Download />Izvezi komentare (JSON)</Button>
            </div>
            <p className="mt-2 text-xs text-slate-500">Vraćanje briše sve demo promene (izveštaje, kupce, statuse, evidenciju) i obnavlja početni skup od {data.customers.length - overlay.created.customers.length} kupaca. Sačuvani komentari klijenta se zadržavaju.</p>
          </CardBody>
        </Card>
      </div>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Vratiti početne demo podatke?"
        description="Sve promene napravljene u ovom pregledaču biće obrisane. Ova radnja se ne može poništiti."
        confirmLabel="Vrati početne podatke"
        destructive
        onConfirm={() => { api.resetDemo(); setConfirm(false); toast({ tone: 'success', title: 'Početni demo podaci su vraćeni' }) }}
      />
    </>
  )
}

// ---- Employee account ---------------------------------------------------------------
export function AccountPage() {
  const data = useData()
  const { employee } = useSession()
  const d = employeeDashboard(data, employee.id)
  const customers = data.customers.filter((c) => c.assignedEmployeeId === employee.id)
  return (
    <>
      <PageHeader title="Moj nalog" description="Podaci o demo zaposlenom. Nalog nije stvaran i nema lozinku." />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card>
          <CardHeader title="Profil" />
          <CardBody>
            <KeyValue cols={1} items={[['Ime i prezime', fullName(employee)], ['Identifikator', employee.id], ['Uloga', employee.title], ['Region', employee.region], ['E-mail (demo)', employee.email], ['Status naloga', employee.active ? 'Aktivan' : 'Neaktivan']]} />
          </CardBody>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader title="Moja aktivnost" />
          <CardBody>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <StatCard label="Posete ovog meseca" value={d.month} />
              <StatCard label="Ukupno izveštaja" value={data.reports.filter((r) => r.employeeId === employee.id).length} to="/izvestaji" />
              <StatCard label="Otvorene obaveze" value={d.upcoming.length + d.overdue.length} to="/obaveze" />
              <StatCard label="Otvorene prilike" value={d.openOpps} to="/prilike" />
            </div>
          </CardBody>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader title={`Moji kupci (${customers.length})`} actions={<Link to="/kupci?moji=1" className="text-xs font-medium text-brand-700 hover:underline">Svi</Link>} />
          <ul className="divide-y divide-slate-100">
            {customers.slice(0, 10).map((c) => <li key={c.id}><Link to={`/kupci/${c.id}`} className="flex justify-between gap-3 px-4 py-2 text-sm hover:bg-slate-50 sm:px-5"><span className="truncate">{c.name}</span><span className="text-xs text-slate-500">{c.code} · {c.city}</span></Link></li>)}
          </ul>
        </Card>
        <Card>
          <CardHeader title="Bezbednost" />
          <CardBody className="space-y-2 text-sm text-slate-600">
            <p>U produkcionoj verziji prijava će se vršiti preko odabranog servisa za autentifikaciju.</p>
            <p>U ovoj demo verziji ne postoje lozinke, prijava ni promena lozinke.</p>
          </CardBody>
        </Card>
      </div>
    </>
  )
}

export function NotFoundPage() {
  return <EmptyState title="Stranica nije pronađena" description="Proverite adresu ili se vratite na kontrolnu tablu." action={<Link className="text-sm font-medium text-brand-700" to="/">Kontrolna tabla</Link>} />
}
