import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button, Dialog, DialogContent, FieldError, Input, Label, Select, Textarea } from '@/components/ui'
import { CONTACT_FUNCTIONS, CUSTOMER_TYPES } from '@/features/report/options'
import { useSession, useStoreApi } from '@/hooks/useStore'
import type { Customer } from '@/types'

export const newCustomerSchema = z.object({
  name: z.string().trim().min(2, 'Unesite naziv firme.'),
  city: z.string().trim().min(2, 'Unesite grad.'),
  address: z.string().trim().max(120).optional().default(''),
  type: z.string().min(1, 'Izaberite tip kupca.'),
  contactName: z.string().trim().min(2, 'Unesite ime i prezime sagovornika (ili „nije identifikovano“).'),
  contactFunction: z.string().min(1, 'Izaberite funkciju.'),
  contactPhone: z.string().trim().max(40).optional().default(''),
  contactEmail: z.union([z.literal(''), z.string().trim().email('Unesite ispravnu e-mail adresu.')]).optional().default(''),
  note: z.string().trim().max(500).optional().default(''),
})
type Form = z.input<typeof newCustomerSchema>

export function NewCustomerDialog({ open, onOpenChange, onCreated }: { open: boolean; onOpenChange: (o: boolean) => void; onCreated?: (c: Customer) => void }) {
  const api = useStoreApi()
  const { isAdmin } = useSession()
  const { register, handleSubmit, reset, formState: { errors } } = useForm<Form>({
    resolver: zodResolver(newCustomerSchema),
    defaultValues: { name: '', city: '', address: '', type: '', contactName: '', contactFunction: '', contactPhone: '', contactEmail: '', note: '' },
  })
  const submit = handleSubmit((f) => {
    const parsed = newCustomerSchema.parse(f)
    const c = api.createCustomer(parsed)
    reset()
    onOpenChange(false)
    onCreated?.(c)
  })
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        wide
        title="Novi kupac"
        description={isAdmin ? 'Kupac se odmah dodaje u bazu (prikaz administratora).' : 'Kreira se zahtev za novog kupca koji odobrava administrator. Izveštaj možete odmah povezati sa ovim kupcem.'}
      >
        <form onSubmit={submit} className="grid grid-cols-1 gap-3 sm:grid-cols-2" noValidate>
          <div className="sm:col-span-2">
            <Label htmlFor="nc-name">Naziv firme *</Label>
            <Input id="nc-name" aria-invalid={!!errors.name} placeholder="npr. Demo Primer Gradnja d.o.o." {...register('name')} />
            <FieldError>{errors.name?.message}</FieldError>
          </div>
          <div>
            <Label htmlFor="nc-city">Grad *</Label>
            <Input id="nc-city" aria-invalid={!!errors.city} {...register('city')} />
            <FieldError>{errors.city?.message}</FieldError>
          </div>
          <div>
            <Label htmlFor="nc-address">Adresa / objekat</Label>
            <Input id="nc-address" placeholder="Demo adresa" {...register('address')} />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="nc-type">Tip kupca *</Label>
            <Select id="nc-type" aria-invalid={!!errors.type} {...register('type')}>
              <option value="">Izaberite…</option>
              {CUSTOMER_TYPES.map((t) => <option key={t}>{t}</option>)}
            </Select>
            <FieldError>{errors.type?.message}</FieldError>
          </div>
          <div>
            <Label htmlFor="nc-contact">Sagovornik – ime i prezime *</Label>
            <Input id="nc-contact" aria-invalid={!!errors.contactName} {...register('contactName')} />
            <FieldError>{errors.contactName?.message}</FieldError>
          </div>
          <div>
            <Label htmlFor="nc-function">Funkcija sagovornika *</Label>
            <Select id="nc-function" aria-invalid={!!errors.contactFunction} {...register('contactFunction')}>
              <option value="">Izaberite…</option>
              {CONTACT_FUNCTIONS.map((t) => <option key={t}>{t}</option>)}
            </Select>
            <FieldError>{errors.contactFunction?.message}</FieldError>
          </div>
          <div>
            <Label htmlFor="nc-phone">Telefon</Label>
            <Input id="nc-phone" {...register('contactPhone')} />
          </div>
          <div>
            <Label htmlFor="nc-email">E-mail</Label>
            <Input id="nc-email" type="email" placeholder="ime@example.com" aria-invalid={!!errors.contactEmail} {...register('contactEmail')} />
            <FieldError>{errors.contactEmail?.message}</FieldError>
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="nc-note">Napomena</Label>
            <Textarea id="nc-note" rows={2} {...register('note')} />
          </div>
          <p className="text-xs text-slate-500 sm:col-span-2">Unosite samo izmišljene podatke – ovo je demonstraciona verzija.</p>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <Button variant="secondary" onClick={() => onOpenChange(false)}>Otkaži</Button>
            <Button type="submit">{isAdmin ? 'Dodaj kupca' : 'Pošalji zahtev'}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
