import { useMemo, useRef, useState } from 'react'
import * as Popover from '@radix-ui/react-popover'
import { Check, ChevronsUpDown, Plus, Search } from 'lucide-react'
import type { Customer } from '@/types'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui'

export function normalize(s: string) {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'dj')
}

/** Search by company name, customer code or city (diacritics-insensitive). */
export function searchCustomers(customers: Customer[], query: string): Customer[] {
  const q = normalize(query.trim())
  if (!q) return customers
  const terms = q.split(/\s+/)
  return customers.filter((c) => {
    const hay = normalize(`${c.code} ${c.name} ${c.city}`)
    return terms.every((t) => hay.includes(t))
  })
}

export function CustomerCombobox({ customers, value, onChange, onCreateNew, invalid, id }: {
  customers: Customer[]; value: string; onChange: (id: string) => void; onCreateNew: () => void; invalid?: boolean; id?: string
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const listRef = useRef<HTMLUListElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const selected = customers.find((c) => c.id === value)
  const results = useMemo(() => searchCustomers(customers, query).slice(0, 50), [customers, query])

  const choose = (c: Customer) => {
    onChange(c.id)
    setOpen(false)
    setQuery('')
  }

  return (
    <Popover.Root
      open={open}
      onOpenChange={(o) => {
        // Short screens (phone landscape, open keyboard): bring the field to the top first so the
        // result list opens below it with room to show several customers.
        if (o && window.innerHeight < 560) triggerRef.current?.scrollIntoView({ block: 'start' })
        setOpen(o)
        setActive(0)
      }}
    >
      <Popover.Trigger asChild>
        <button
          ref={triggerRef}
          id={id}
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-invalid={invalid}
          className={cn('flex min-h-10 w-full scroll-mt-20 items-center justify-between gap-2 rounded-md border bg-white px-3 py-2 text-left text-sm', invalid ? 'border-red-500' : 'border-slate-300', 'focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100')}
        >
          {selected ? (
            <span className="min-w-0">
              <span className="font-medium text-slate-900">{selected.name}</span>
              <span className="ml-2 text-xs text-slate-500">{selected.code} · {selected.city}</span>
            </span>
          ) : (
            <span className="text-slate-400">Pretražite po nazivu, šifri ili gradu…</span>
          )}
          <ChevronsUpDown className="size-4 shrink-0 text-slate-400" />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content align="start" sideOffset={4} collisionPadding={8} className="z-50 flex max-h-[var(--radix-popover-content-available-height)] w-[var(--radix-popover-trigger-width)] min-w-[min(280px,calc(100vw-16px))] flex-col rounded-md border border-slate-200 bg-white shadow-lg">
          <div className="flex shrink-0 items-center gap-2 border-b border-slate-100 px-3">
            <Search className="size-4 text-slate-400" />
            <input
              autoFocus
              aria-label="Pretraga kupaca"
              value={query}
              onChange={(e) => { setQuery(e.target.value); setActive(0) }}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)) }
                if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)) }
                if (e.key === 'Enter' && results[active]) { e.preventDefault(); choose(results[active]) }
              }}
              placeholder="Naziv, šifra (DEMO-1001) ili grad"
              className="h-10 w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
            />
          </div>
          <ul ref={listRef} role="listbox" aria-label="Kupci" className="max-h-72 min-h-0 flex-1 overflow-y-auto overscroll-contain py-1">
            {results.length === 0 && <li className="px-3 py-4 text-center text-sm text-slate-500">Nema kupaca za „{query}“.</li>}
            {results.map((c, i) => (
              <li key={c.id} role="presentation">
                <button
                  type="button"
                  role="option"
                  aria-selected={c.id === value}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => choose(c)}
                  className={cn('flex w-full items-start gap-2 px-3 py-2 text-left', i === active && 'bg-brand-50')}
                >
                  <Check className={cn('mt-0.5 size-4 shrink-0 text-brand-600', c.id === value ? 'opacity-100' : 'opacity-0')} />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-2">
                      <span className="text-xs font-semibold text-brand-700 tabular">{c.code}</span>
                      <span className="text-sm font-medium text-slate-900">{c.name}</span>
                      {c.status === 'pending' && <Badge tone="amber">Čeka odobrenje</Badge>}
                    </span>
                    <span className="block text-xs text-slate-500">{c.city} · {c.type}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <div className="shrink-0 border-t border-slate-100 p-1">
            <button type="button" onClick={() => { setOpen(false); onCreateNew() }} className="flex w-full items-center gap-2 rounded px-3 py-2 text-sm font-medium text-brand-700 hover:bg-brand-50">
              <Plus className="size-4" /> Novi kupac
            </button>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
