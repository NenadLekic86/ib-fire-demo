// Client-side PDF generation with pdfmake (lazy-loaded). pdfmake embeds Roboto, which
// covers Serbian Latin characters (č, ć, š, ž, đ). Nothing leaves the browser.
import type { Content, TDocumentDefinitions } from 'pdfmake/interfaces'
import type { DataSet, Report } from '@/types'
import { REPORT_SECTIONS, activeDSubsection, isQuestionVisible, isSectionVisible } from '@/features/report/schema'
import { D_TITLES } from '@/features/report/options'
import { questionAnswerLines } from '@/components/ReportView'
import { formatDateTime, fullName } from './format'
import { BRANDING } from './branding'

/**
 * pdfmake cannot wrap a single very long token (e.g. a pasted URL), which would push the answer
 * column off the page. Insert zero-width break opportunities into tokens longer than 30 characters.
 */
export function breakLongTokens(text: string) {
  return text.replace(/\S{31,}/g, (token) => token.replace(/(.{30})/g, '$1\u200B'))
}

/** `logoDataUrl` – the official logo as a data URL (optional, so the builder stays pure/testable). */
export function buildReportDoc(report: Report, data: DataSet, logoDataUrl?: string): TDocumentDefinitions {
  const customer = data.customers.find((c) => c.id === report.customerId)
  const employee = data.employees.find((e) => e.id === report.employeeId)
  const a = report.answers
  const body: Content[] = []

  for (const s of REPORT_SECTIONS.filter((x) => isSectionVisible(x, a))) {
    body.push({ table: { widths: ['*'], body: [[{ text: s.title, style: 'section' }]] }, layout: 'noBorders', margin: [0, 10, 0, 0] })
    if (s.id === 'D') {
      const sub = activeDSubsection(a)
      body.push({ text: sub ? D_TITLES[sub] : 'Za ovaj tip kupca nije primenjen nijedan pododeljak.', style: 'note', margin: [0, 4, 0, 2] })
    }
    const rows: Content[][] = []
    for (const q of s.questions.filter((x) => isQuestionVisible(x, a) && x.id !== 'd_manual')) {
      const lines = questionAnswerLines(q, a, data)
      rows.push([
        { text: [{ text: `${q.number.padStart(2, '0')}  `, bold: true, color: '#142C4C' }, q.label], style: 'q' },
        lines.length ? { stack: lines.map((l) => ({ text: breakLongTokens((l.label && lines.length > 1 ? `${l.label}: ` : '') + l.value) })), style: 'a' } : { text: 'Nije uneto', style: 'a', color: '#94a3b8' },
      ])
    }
    if (s.id === 'C' && a.q17 === 'Ne') body.push({ text: 'Nema konkretnog projekta – pitanja 18–26 su preskočena.', style: 'note', margin: [0, 4, 0, 2] })
    if (rows.length) {
      body.push({
        table: { widths: [190, '*'], body: rows },
        layout: { hLineColor: () => '#e2e8f0', vLineColor: () => '#e2e8f0', paddingTop: () => 4, paddingBottom: () => 4 },
        margin: [0, 2, 0, 0],
      })
    }
  }

  return {
    pageSize: 'A4',
    pageMargins: [36, logoDataUrl ? 98 : 70, 36, 50],
    info: { title: `Izveštaj ${report.id} – DEMO`, author: `${BRANDING.appTitle} (demo)`, subject: 'Izveštaj o obilasku kupca' },
    header: {
      margin: [36, logoDataUrl ? 16 : 22, 36, 0],
      stack: [
        ...(logoDataUrl ? [{ image: logoDataUrl, fit: [112, 34] as [number, number], margin: [0, 0, 0, 6] as [number, number, number, number] }] : []),
        {
          table: {
            widths: ['*', 'auto'],
            body: [[
              { text: `${BRANDING.companyName}  /  IZVEŠTAJ O OBILASKU KUPCA`, color: 'white', bold: true, fontSize: 11, margin: [8, 7, 0, 7], fillColor: '#142C4C' },
              { text: 'DEMO – izmišljeni podaci', color: '#fde68a', fontSize: 8, margin: [0, 9, 8, 0], fillColor: '#142C4C' },
            ]],
          },
          layout: 'noBorders',
        },
      ],
    },
    footer: (page, pages) => ({
      margin: [36, 14, 36, 0],
      columns: [
        { text: `${report.id} · generisano ${formatDateTime(new Date())} · demonstracioni dokument, nije zvanični zapis`, fontSize: 7, color: '#64748b' },
        { text: `${page} / ${pages}`, alignment: 'right', fontSize: 7, color: '#64748b' },
      ],
    }),
    content: [
      {
        columns: [
          { stack: [{ text: 'Broj izveštaja', style: 'meta' }, { text: report.id, style: 'metaV' }] },
          { stack: [{ text: 'Kupac', style: 'meta' }, { text: `${customer?.name ?? ''} (${customer?.code ?? ''})`, style: 'metaV' }] },
          { stack: [{ text: 'Komercijalista', style: 'meta' }, { text: `${fullName(employee)} (${employee?.id ?? ''})`, style: 'metaV' }] },
          { stack: [{ text: 'Poslato', style: 'meta' }, { text: formatDateTime(report.submittedAt), style: 'metaV' }] },
        ],
        columnGap: 10,
      },
      report.revisions.length
        ? { text: `Revizije: ${report.revisions.length} (poslednja ${formatDateTime(report.revisions[report.revisions.length - 1].at)})`, style: 'note', margin: [0, 6, 0, 0] }
        : { text: '' },
      ...body,
    ],
    defaultStyle: { font: 'Roboto', fontSize: 9, lineHeight: 1.2, color: '#0f172a' },
    styles: {
      section: { fillColor: '#235B8E', color: 'white', bold: true, fontSize: 9.5, margin: [6, 4, 6, 4] },
      q: { fontSize: 8.5, color: '#334155' },
      a: { fontSize: 9 },
      note: { fontSize: 8, italics: true, color: '#475569' },
      meta: { fontSize: 7.5, color: '#64748b' },
      metaV: { fontSize: 9, bold: true },
    },
  }
}

async function loadPdfMake() {
  const [{ default: pdfMake }, { default: vfs }] = await Promise.all([import('pdfmake/build/pdfmake'), import('pdfmake/build/vfs_fonts')])
  pdfMake.addVirtualFileSystem(vfs)
  return pdfMake
}

/** Reads the bundled official logo (same origin) as a data URL; the PDF is still produced without it on failure. */
async function loadLogoDataUrl(): Promise<string | undefined> {
  if (!BRANDING.horizontalLogoSrc) return undefined
  try {
    const res = await fetch(BRANDING.horizontalLogoSrc)
    if (!res.ok) return undefined
    const blob = await res.blob()
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = () => reject(reader.error)
      reader.readAsDataURL(blob)
    })
  } catch {
    return undefined
  }
}

export async function downloadReportPdf(report: Report, data: DataSet) {
  const [pdfMake, logo] = await Promise.all([loadPdfMake(), loadLogoDataUrl()])
  await pdfMake.createPdf(buildReportDoc(report, data, logo)).download(`${report.id}_izvestaj_o_obilasku_DEMO.pdf`)
}
