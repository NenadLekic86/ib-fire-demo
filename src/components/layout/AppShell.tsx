import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import { Menu, X, MessageSquarePlus, FlaskConical, Info } from 'lucide-react'
import { Logo } from './Logo'
import { navFor, ADMIN_ONLY } from './nav'
import { useData, useSession, useStoreApi, useStoreState } from '@/hooks/useStore'
import { Avatar, Button, Select, Segmented } from '@/components/ui'
import { FeedbackDialog } from '@/components/FeedbackDialog'
import { BRANDING } from '@/lib/branding'
import { fullName, initials } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { Role } from '@/types'

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { role, actor } = useSession()
  return (
    <div className="flex h-full flex-col bg-navy-900 text-slate-300">
      <div className="flex h-[4.5rem] shrink-0 items-center gap-3 border-b border-white/10 px-4">
        <Logo variant="horizontal" />
      </div>
      <div className="px-4 pb-1 pt-4">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{BRANDING.appTitle}</p>
      </div>
      <nav aria-label="Glavna navigacija" className="flex-1 overflow-y-auto px-2 pb-4">
        {navFor(role).map((g) => (
          <div key={g.label} className="mt-3">
            <p className="px-2 pb-1 text-[11px] font-medium uppercase tracking-wider text-slate-500">{g.label}</p>
            <ul className="space-y-0.5">
              {g.items.map((it) => (
                <li key={it.to}>
                  <NavLink
                    to={it.to}
                    end={it.end}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      cn('flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm transition-colors', isActive ? 'bg-white/10 font-medium text-white' : 'hover:bg-white/5 hover:text-white')
                    }
                  >
                    <it.icon className="size-4 shrink-0" />
                    {it.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="border-t border-white/10 p-3">
        <div className="flex items-center gap-2.5">
          <Avatar text={initials(actor)} className="bg-white/10 text-white" />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-white">{fullName(actor)}</p>
            <p className="truncate text-xs text-slate-400">{actor?.title} · {actor?.id}</p>
          </div>
        </div>
        <p className="mt-3 text-[11px] leading-snug text-slate-500">
          {BRANDING.codename} · v{BRANDING.version} · Demo podaci se čuvaju samo u ovom pregledaču.
        </p>
      </div>
    </div>
  )
}

function RoleControls({ compact }: { compact?: boolean }) {
  const api = useStoreApi()
  const data = useData()
  const { role, employeeId } = useSession()
  const navigate = useNavigate()
  const employees = data.employees.filter((e) => e.role === 'employee' && e.active)
  const setRole = (r: Role) => {
    api.setSession({ role: r })
    navigate('/')
  }
  return (
    <div className={cn('flex flex-wrap items-center gap-2', compact && 'flex-col items-stretch')}>
      <Segmented
        ariaLabel="Demo prikaz"
        value={role}
        onChange={setRole}
        options={[
          { value: 'employee', label: 'Prikaz komercijaliste' },
          { value: 'admin', label: 'Prikaz administratora' },
        ]}
      />
      {role === 'employee' && (
        <Select
          aria-label="Demo zaposleni"
          value={employeeId}
          onChange={(e) => api.setSession({ employeeId: e.target.value })}
          className={cn('h-8 text-xs', compact ? 'w-full' : 'w-60')}
        >
          {employees.map((e) => (
            <option key={e.id} value={e.id}>
              {e.firstName} {e.lastName} ({e.id})
            </option>
          ))}
        </Select>
      )}
    </div>
  )
}

export function DemoBadge({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded border border-amber-300 bg-amber-50 px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-amber-900', className)}>
      <FlaskConical className="size-3.5" />
      <span>DEMO VERZIJA – demonstracioni podaci</span>
    </span>
  )
}

function AdminOnlyNotice() {
  const api = useStoreApi()
  return (
    <div className="mx-auto max-w-lg rounded-lg border border-slate-200 bg-white p-6 text-center">
      <Info className="mx-auto mb-2 size-6 text-brand-600" />
      <h1 className="text-base font-semibold">Ova stranica je deo prikaza administratora</h1>
      <p className="mt-1 text-sm text-slate-500">U demo verziji prikaz se menja prekidačem u zaglavlju. Ovo nije sigurnosna kontrola pristupa.</p>
      <Button className="mt-4" onClick={() => api.setSession({ role: 'admin' })}>Pređi na prikaz administratora</Button>
    </div>
  )
}

export function AppShell() {
  const [open, setOpen] = useState(false)
  const [feedback, setFeedback] = useState(false)
  const { role } = useSession()
  const { loadStatus } = useStoreState()
  const location = useLocation()
  const adminOnly = ADMIN_ONLY.some((p) => location.pathname.startsWith(p))
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [location.pathname])

  return (
    <div className="min-h-dvh">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">
        <SidebarContent />
      </aside>

      <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-slate-900/50 lg:hidden" />
          <DialogPrimitive.Content className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] shadow-xl lg:hidden">
            <DialogPrimitive.Title className="sr-only">Navigacija</DialogPrimitive.Title>
            <DialogPrimitive.Description className="sr-only">Glavni meni aplikacije</DialogPrimitive.Description>
            <DialogPrimitive.Close className="absolute right-3 top-4 z-10 rounded p-1 text-slate-300 hover:bg-white/10" aria-label="Zatvori meni">
              <X className="size-5" />
            </DialogPrimitive.Close>
            <SidebarContent onNavigate={() => setOpen(false)} />
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="flex h-14 items-center gap-2 px-3 sm:px-5">
            <button className="rounded p-2 text-slate-600 hover:bg-slate-100 lg:hidden" aria-label="Otvori meni" onClick={() => setOpen(true)}>
              <Menu className="size-5" />
            </button>
            <div className="lg:hidden">
              <Logo variant="compact" tone="light" />
            </div>
            <DemoBadge className="hidden md:inline-flex" />
            <span className="inline-flex rounded border border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-900 md:hidden">DEMO</span>
            <div className="ml-auto flex items-center gap-2">
              <div className="hidden xl:block">
                <RoleControls />
              </div>
              <Button variant="ghost" size="sm" onClick={() => setFeedback(true)} aria-label="Predlozi i komentari">
                <MessageSquarePlus />
                <span className="hidden sm:inline">Predlozi i komentari</span>
              </Button>
            </div>
          </div>
        </header>
        {/* Demo role switcher below xl: scrolls with the page so the sticky bar stays compact on phones. */}
        <div className="border-b border-slate-200 bg-white px-3 py-2 sm:px-5 xl:hidden">
          <RoleControls compact={false} />
        </div>
        <div className="border-b border-amber-200 bg-amber-50/70 px-3 py-1.5 text-[11px] leading-snug text-amber-900 sm:px-5">
          <span className="font-semibold md:hidden">DEMO VERZIJA – demonstracioni podaci</span>
          <span className="md:hidden"> · </span>
          <span>Demo promene se čuvaju samo u ovom pregledaču i ne dele se između uređaja ili korisnika.</span>
          {loadStatus === 'recovered' && <span className="font-medium"> Lokalni demo podaci su bili oštećeni ili zastareli pa su vraćeni početni podaci.</span>}
        </div>
        <main className="mx-auto max-w-[1440px] px-3 py-5 sm:px-5 lg:px-6">
          {adminOnly && role !== 'admin' ? <AdminOnlyNotice /> : <Outlet />}
        </main>
      </div>
      <FeedbackDialog open={feedback} onOpenChange={setFeedback} />
    </div>
  )
}
