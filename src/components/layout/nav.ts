import {
  LayoutDashboard, FilePlus2, FileText, Building2, Briefcase, CalendarCheck, UserCircle, Users, BarChart3, FolderOpen, History, Settings, type LucideIcon,
} from 'lucide-react'
import type { Role } from '@/types'

export interface NavItem { to: string; label: string; icon: LucideIcon; end?: boolean }
export interface NavGroup { label: string; items: NavItem[] }

export function navFor(role: Role): NavGroup[] {
  if (role === 'employee') {
    return [
      { label: 'Rad na terenu', items: [
        { to: '/', label: 'Kontrolna tabla', icon: LayoutDashboard, end: true },
        { to: '/novi-izvestaj', label: 'Novi izveštaj', icon: FilePlus2 },
        { to: '/izvestaji', label: 'Moji izveštaji', icon: FileText },
      ] },
      { label: 'Kupci i prodaja', items: [
        { to: '/kupci', label: 'Kupci', icon: Building2 },
        { to: '/prilike', label: 'Poslovne prilike', icon: Briefcase },
        { to: '/obaveze', label: 'Obaveze', icon: CalendarCheck },
      ] },
      { label: 'Nalog', items: [{ to: '/moj-nalog', label: 'Moj nalog', icon: UserCircle }] },
    ]
  }
  return [
    { label: 'Pregled', items: [
      { to: '/', label: 'Kontrolna tabla', icon: LayoutDashboard, end: true },
      { to: '/novi-izvestaj', label: 'Novi izveštaj', icon: FilePlus2 },
      { to: '/izvestaji', label: 'Svi izveštaji', icon: FileText },
    ] },
    { label: 'Kupci i prodaja', items: [
      { to: '/kupci', label: 'Kupci', icon: Building2 },
      { to: '/prilike', label: 'Poslovne prilike', icon: Briefcase },
      { to: '/obaveze', label: 'Obaveze', icon: CalendarCheck },
    ] },
    { label: 'Upravljanje', items: [
      { to: '/zaposleni', label: 'Zaposleni', icon: Users },
      { to: '/analitika', label: 'Analitika', icon: BarChart3 },
      { to: '/dokumenti', label: 'Dokumenti', icon: FolderOpen },
      { to: '/aktivnosti', label: 'Evidencija aktivnosti', icon: History },
      { to: '/podesavanja', label: 'Podešavanja', icon: Settings },
    ] },
  ]
}

export const ADMIN_ONLY = ['/zaposleni', '/analitika', '/dokumenti', '/aktivnosti', '/podesavanja']
