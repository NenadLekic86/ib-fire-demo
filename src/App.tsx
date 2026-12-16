import { createBrowserRouter, RouterProvider } from 'react-router'
import { AppShell } from '@/components/layout/AppShell'
import { DashboardPage } from '@/pages/DashboardPage'
import { NewReportPage } from '@/pages/NewReportPage'
import { ReportsPage } from '@/pages/ReportsPage'
import { ReportDetailPage } from '@/pages/ReportDetailPage'
import { ReportCorrectionPage } from '@/pages/ReportCorrectionPage'
import { ReportPrintPage } from '@/pages/ReportPrintPage'
import { CustomersPage } from '@/pages/CustomersPage'
import { CustomerDetailPage } from '@/pages/CustomerDetailPage'
import { OpportunitiesPage, OpportunityDetailPage } from '@/pages/OpportunitiesPage'
import { ObligationsPage } from '@/pages/ObligationsPage'
import { EmployeesPage, EmployeeDetailPage } from '@/pages/EmployeesPage'
import { AnalyticsPage } from '@/pages/AnalyticsPage'
import { AccountPage, AuditPage, DocumentsPage, NotFoundPage, SettingsPage } from '@/pages/AdminPages'

export const routes = [
  { path: '/izvestaji/:id/stampa', element: <ReportPrintPage /> },
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'novi-izvestaj', element: <NewReportPage /> },
      { path: 'izvestaji', element: <ReportsPage /> },
      { path: 'izvestaji/:id', element: <ReportDetailPage /> },
      { path: 'izvestaji/:id/ispravka', element: <ReportCorrectionPage /> },
      { path: 'kupci', element: <CustomersPage /> },
      { path: 'kupci/:id', element: <CustomerDetailPage /> },
      { path: 'prilike', element: <OpportunitiesPage /> },
      { path: 'prilike/:id', element: <OpportunityDetailPage /> },
      { path: 'obaveze', element: <ObligationsPage /> },
      { path: 'zaposleni', element: <EmployeesPage /> },
      { path: 'zaposleni/:id', element: <EmployeeDetailPage /> },
      { path: 'analitika', element: <AnalyticsPage /> },
      { path: 'dokumenti', element: <DocumentsPage /> },
      { path: 'aktivnosti', element: <AuditPage /> },
      { path: 'podesavanja', element: <SettingsPage /> },
      { path: 'moj-nalog', element: <AccountPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]

const router = createBrowserRouter(routes)

export function App() {
  return <RouterProvider router={router} />
}
