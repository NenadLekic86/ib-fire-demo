import { useEffect, useRef } from 'react'
import { Link, useParams } from 'react-router'
import { ArrowLeft, Printer } from 'lucide-react'
import { useData, useStoreApi } from '@/hooks/useStore'
import { Button } from '@/components/ui'
import { ReportView } from '@/components/ReportView'
import { formatDateTime, fullName } from '@/lib/format'
import { BRANDING } from '@/lib/branding'
import { Logo } from '@/components/layout/Logo'

/** Print-ready layout (browser "Štampaj" / "Sačuvaj kao PDF"). */
export function ReportPrintPage() {
  const { id } = useParams()
  const data = useData()
  const api = useStoreApi()
  const report = data.reports.find((r) => r.id === id)
  const logged = useRef(false)
  useEffect(() => {
    document.title = report ? `${report.id} – Izveštaj o obilasku (DEMO)` : 'Izveštaj'
    return () => { document.title = 'Komercijalni CRM – DEMO' }
  }, [report])
  if (!report) return <p className="p-6">Izveštaj nije pronađen.</p>
  const customer = data.customers.find((c) => c.id === report.customerId)
  const employee = data.employees.find((e) => e.id === report.employeeId)
  const print = () => {
    if (!logged.current) {
      api.logDocument(report.id, 'Štampa')
      logged.current = true
    }
    window.print()
  }
  return (
    <div className="min-h-dvh bg-slate-100 py-6 print:bg-white print:py-0">
      <div className="no-print mx-auto mb-4 flex max-w-[210mm] flex-wrap items-center justify-between gap-2 px-3">
        <Link to={`/izvestaji/${report.id}`} className="inline-flex items-center gap-1 text-sm text-slate-600 hover:text-brand-700"><ArrowLeft className="size-4" />Nazad na izveštaj</Link>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500">Za PDF izaberite „Sačuvaj kao PDF“ u dijalogu za štampu.</span>
          <Button onClick={print}><Printer />Štampaj</Button>
        </div>
      </div>
      <article className="mx-auto max-w-[210mm] bg-white p-6 shadow-sm print:max-w-none print:p-0 print:shadow-none">
        <div className="mb-3">
          <Logo variant="horizontal" tone="light" className="h-11" />
        </div>
        <header className="mb-4 flex items-center justify-between bg-navy-800 px-4 py-3 text-white print:[print-color-adjust:exact]">
          <h1 className="text-sm font-bold tracking-wide">{BRANDING.companyName} / IZVEŠTAJ O OBILASKU KUPCA</h1>
          <span className="text-[10px] font-semibold uppercase text-amber-200">DEMO – izmišljeni podaci</span>
        </header>
        <div className="mb-4 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
          <div><p className="text-slate-500">Broj izveštaja</p><p className="font-semibold">{report.id}</p></div>
          <div><p className="text-slate-500">Kupac</p><p className="font-semibold">{customer?.name} ({customer?.code})</p></div>
          <div><p className="text-slate-500">Komercijalista</p><p className="font-semibold">{fullName(employee)}</p></div>
          <div><p className="text-slate-500">Poslato</p><p className="font-semibold">{formatDateTime(report.submittedAt)}</p></div>
        </div>
        <div className="print:[print-color-adjust:exact]">
          <ReportView answers={report.answers} data={data} />
        </div>
        <footer className="mt-4 border-t border-slate-200 pt-2 text-[10px] text-slate-500">
          Demonstracioni dokument · generisano {formatDateTime(new Date())} · nije zvanični poslovni zapis.
        </footer>
      </article>
    </div>
  )
}
