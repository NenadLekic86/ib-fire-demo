import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useLocation } from 'react-router'
import { Download, Trash2 } from 'lucide-react'
import { Button, Dialog, DialogContent, FieldError, Input, Label, Select, Textarea } from '@/components/ui'
import { useStoreApi, useStoreState } from '@/hooks/useStore'
import { useToast } from '@/components/ui/toast'
import { formatDateTime } from '@/lib/format'
import { downloadBlob, stamp } from '@/utils/download'

export const FEEDBACK_CATEGORIES = ['Dizajn', 'Navigacija', 'Pitanja u izveštaju', 'Upravljanje kupcima', 'Analitika', 'Funkcionalnost koja nedostaje', 'Ostali predlozi']

const schema = z.object({
  category: z.string().min(1, 'Izaberite kategoriju.'),
  text: z.string().trim().min(5, 'Unesite komentar (najmanje 5 znakova).').max(2000, 'Komentar je predugačak.'),
  author: z.string().trim().max(80).optional(),
})
type Form = z.infer<typeof schema>

export function exportFeedback(items: { at: string; category: string; page: string; text: string; author?: string }[], kind: 'json' | 'txt') {
  if (kind === 'json') {
    downloadBlob(new Blob([JSON.stringify({ aplikacija: 'Komercijalni CRM – DEMO', izvezeno: new Date().toISOString(), komentari: items }, null, 2)], { type: 'application/json' }), `predlozi-i-komentari-${stamp()}.json`)
  } else {
    const body = items.map((f, i) => `#${i + 1} [${formatDateTime(f.at)}] ${f.category} – stranica: ${f.page}${f.author ? ` – ${f.author}` : ''}\n${f.text}\n`).join('\n')
    downloadBlob(new Blob([`PREDLOZI I KOMENTARI – Komercijalni CRM (DEMO)\nIzvezeno: ${formatDateTime(new Date())}\n\n${body}`], { type: 'text/plain;charset=utf-8' }), `predlozi-i-komentari-${stamp()}.txt`)
  }
}

export function FeedbackDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const api = useStoreApi()
  const { overlay } = useStoreState()
  const toast = useToast()
  const location = useLocation()
  const [tab, setTab] = useState<'new' | 'list'>('new')
  const { register, handleSubmit, reset, formState: { errors } } = useForm<Form>({ resolver: zodResolver(schema), defaultValues: { category: FEEDBACK_CATEGORIES[0], text: '', author: '' } })

  const onSubmit = (f: Form) => {
    api.addFeedback({ category: f.category, text: f.text, author: f.author || undefined, page: location.pathname })
    reset({ category: f.category, text: '', author: f.author })
    toast({ tone: 'success', title: 'Komentar je sačuvan', description: 'Sačuvan je samo u ovom pregledaču.' })
    setTab('list')
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title="Predlozi i komentari" description="Komentari se čuvaju samo lokalno u ovom pregledaču i NE šalju se automatski. Izvezite ih i prosledite timu za razvoj.">
        <div className="mb-4 flex gap-1 border-b border-slate-200">
          {(['new', 'list'] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`-mb-px border-b-2 px-3 py-2 text-sm ${tab === t ? 'border-brand-600 font-medium text-brand-700' : 'border-transparent text-slate-500'}`}>
              {t === 'new' ? 'Novi komentar' : `Sačuvani (${overlay.feedback.length})`}
            </button>
          ))}
        </div>
        {tab === 'new' ? (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
            <div>
              <Label htmlFor="fb-cat">Oblast</Label>
              <Select id="fb-cat" {...register('category')}>
                {FEEDBACK_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </Select>
              <FieldError>{errors.category?.message}</FieldError>
            </div>
            <div>
              <Label htmlFor="fb-text">Komentar</Label>
              <Textarea id="fb-text" rows={5} placeholder="Šta biste promenili, dodali ili uklonili?" aria-invalid={!!errors.text} {...register('text')} />
              <FieldError>{errors.text?.message}</FieldError>
            </div>
            <div>
              <Label htmlFor="fb-author">Ime (opciono)</Label>
              <Input id="fb-author" {...register('author')} />
            </div>
            <p className="text-xs text-slate-500">Trenutna stranica ({location.pathname}) biće zabeležena uz komentar.</p>
            <div className="flex justify-end">
              <Button type="submit">Sačuvaj komentar</Button>
            </div>
          </form>
        ) : (
          <div>
            <div className="mb-3 flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" disabled={!overlay.feedback.length} onClick={() => exportFeedback(overlay.feedback, 'json')}><Download />Izvezi JSON</Button>
              <Button variant="secondary" size="sm" disabled={!overlay.feedback.length} onClick={() => exportFeedback(overlay.feedback, 'txt')}><Download />Izvezi TXT</Button>
            </div>
            {overlay.feedback.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">Još nema sačuvanih komentara.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {overlay.feedback.map((f) => (
                  <li key={f.id} className="flex gap-3 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-slate-500">{formatDateTime(f.at)} · {f.category} · {f.page}{f.author ? ` · ${f.author}` : ''}</p>
                      <p className="mt-0.5 whitespace-pre-wrap text-sm text-slate-800">{f.text}</p>
                    </div>
                    <button aria-label="Obriši komentar" className="self-start rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-red-700" onClick={() => api.removeFeedback(f.id)}>
                      <Trash2 className="size-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
