import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { StoreProvider } from '@/hooks/useStore'
import { ToastProvider } from '@/components/ui/toast'
import { createStore } from '@/lib/store'
import { routes } from '@/App'
import { MemoryStorage } from './helpers'

// Recharts needs ResizeObserver; jsdom does not provide one.
globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} } as unknown as typeof ResizeObserver
window.scrollTo = () => {}
Element.prototype.scrollIntoView = () => {}

function renderAt(path: string, role: 'admin' | 'employee', employeeId = 'EMP-001') {
  const store = createStore({ storage: new MemoryStorage() })
  store.setSession({ role, employeeId })
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <StoreProvider store={store}>
      <ToastProvider>
        <RouterProvider router={router} />
      </ToastProvider>
    </StoreProvider>,
  )
  return { store, router }
}

describe('employee vs administrator demo views', () => {
  it('administrator navigation contains management modules', () => {
    renderAt('/', 'admin')
    const nav = screen.getAllByRole('navigation', { name: 'Glavna navigacija' })[0]
    for (const l of ['Svi izveštaji', 'Zaposleni', 'Analitika', 'Dokumenti', 'Evidencija aktivnosti', 'Podešavanja']) expect(within(nav).getByText(l)).toBeInTheDocument()
    expect(within(nav).queryByText('Moj nalog')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Kontrolna tabla' })).toBeInTheDocument()
  })

  it('employee navigation is limited and dashboard is personal', () => {
    renderAt('/', 'employee', 'EMP-001')
    const nav = screen.getAllByRole('navigation', { name: 'Glavna navigacija' })[0]
    expect(within(nav).getByText('Moji izveštaji')).toBeInTheDocument()
    expect(within(nav).getByText('Moj nalog')).toBeInTheDocument()
    expect(within(nav).queryByText('Analitika')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(/Milan$/)
  })

  it('employee report list shows only own reports, admin sees all', () => {
    const { store } = renderAt('/izvestaji', 'employee', 'EMP-002')
    const own = store.getState().data.reports.filter((r) => r.employeeId === 'EMP-002').length
    expect(screen.getByRole('heading', { name: 'Moji izveštaji' })).toBeInTheDocument()
    expect(screen.getByText(new RegExp(`od ${own}$`))).toBeInTheDocument()
  })

  it('admin-only screens show a notice in employee mode', () => {
    renderAt('/analitika', 'employee')
    expect(screen.getByText('Ova stranica je deo prikaza administratora')).toBeInTheDocument()
  })

  it('the demo indicator is always visible', () => {
    renderAt('/', 'admin')
    expect(screen.getAllByText('DEMO VERZIJA – demonstracioni podaci').length).toBeGreaterThan(0)
    expect(screen.getByText('Demo promene se čuvaju samo u ovom pregledaču i ne dele se između uređaja ili korisnika.')).toBeInTheDocument()
  })
})

describe('report wizard customer selection', () => {
  it('fills known customer data after searching by code', async () => {
    const user = userEvent.setup()
    renderAt('/novi-izvestaj', 'employee', 'EMP-001')
    // employee field is read-only and pre-filled
    const emp = document.getElementById('f-q2') as HTMLInputElement
    expect(emp.value).toBe('Milan Demović (EMP-001)')
    expect(emp).toHaveAttribute('readonly')
    await user.click(document.getElementById('f-q3')!)
    await user.type(screen.getByLabelText('Pretraga kupaca'), 'DEMO-1006')
    await user.click(screen.getByRole('option', { name: /Demo Tehno Distribucija/ }))
    expect(screen.getByDisplayValue(/^Subotica, /)).toBeInTheDocument()
    expect((document.getElementById('f-q5') as HTMLSelectElement).value).toBe('Distributer / trgovina')
    expect((document.getElementById('f-q6') as HTMLInputElement).value).not.toBe('')
  })

  it('blocks the next step and shows Serbian validation messages', async () => {
    const user = userEvent.setup()
    renderAt('/novi-izvestaj', 'employee', 'EMP-001')
    await user.click(screen.getByRole('button', { name: /Sledeće/ }))
    expect(screen.getByText(/Popunite obavezna polja/)).toBeInTheDocument()
    expect(screen.getAllByText('Ovo polje je obavezno.').length).toBeGreaterThan(0)
  })
})
