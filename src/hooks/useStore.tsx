import { createContext, useContext, useSyncExternalStore, type ReactNode } from 'react'
import { createStore, type Store, type StoreState } from '@/lib/store'
import type { Employee } from '@/types'

const StoreContext = createContext<Store | null>(null)

export function StoreProvider({ store, children }: { store?: Store; children: ReactNode }) {
  const value = store ?? defaultStore()
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

let singleton: Store | null = null
function defaultStore() {
  if (!singleton) singleton = createStore({ storage: typeof window !== 'undefined' ? window.localStorage : undefined })
  return singleton
}

export function useStoreApi(): Store {
  const s = useContext(StoreContext)
  if (!s) throw new Error('StoreProvider missing')
  return s
}

export function useStoreState(): StoreState {
  const s = useStoreApi()
  return useSyncExternalStore(s.subscribe, s.getState, s.getState)
}

export function useData() {
  return useStoreState().data
}

/** Current demo session with resolved employee. */
export function useSession() {
  const { overlay, data } = useStoreState()
  const { role, employeeId } = overlay.session
  const employee = data.employees.find((e) => e.id === employeeId) as Employee
  const admin = data.employees.find((e) => e.role === 'admin') as Employee
  return { role, isAdmin: role === 'admin', employeeId, employee, actor: role === 'admin' ? admin : employee }
}
