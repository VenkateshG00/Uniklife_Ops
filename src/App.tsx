import React from 'react'
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'react-hot-toast'
import { useAuthInit } from './hooks/useAuth'
import { useAuthStore } from './stores/authStore'
import { ErrorBoundary } from './components/ErrorBoundary'
import { ModuleErrorBoundary } from './components/ModuleErrorBoundary'
import { PwaUpdatePrompt } from './components/PwaUpdatePrompt'
import { ErrorLogPanel } from './components/ErrorLogPanel'
import { useRecurrenceExecutor } from './hooks/useRecurrenceExecutor'
import { useOfflineSync } from './hooks/useOfflineSync'
import { RoleGuard } from './components/RoleGuard'
import { ADMIN_ROLES, FIELD_ROLES } from './lib/rbac'

// Layouts
import { AppLayout } from './components/layout/AppLayout'

// Auth
import { LoginPage } from './pages/auth/LoginPage'
import { JoinPage }  from './pages/join/JoinPage'

// Eager: pages needed immediately
import { DashboardPage }           from './pages/dashboard/DashboardPage'
import { CreateOperationPlanModal }from './pages/operations/CreateOperationPlanModal'


// Lazy-loaded pages
const MastersPage           = React.lazy(() => import('./pages/masters/MastersPage').then(m => ({ default: m.MastersPage })))
const EventsPage            = React.lazy(() => import('./pages/events/EventsPage').then(m => ({ default: m.EventsPage })))
const CalendarPage          = React.lazy(() => import('./pages/calendar/CalendarPage').then(m => ({ default: m.CalendarPage })))
const OperationsListPage    = React.lazy(() => import('./pages/operations/OperationsListPage').then(m => ({ default: m.OperationsListPage })))
const EventControlCenter    = React.lazy(() => import('./pages/operations/EventControlCenter').then(m => ({ default: m.EventControlCenter })))
const TourPnLPage           = React.lazy(() => import('./pages/operations/TourPnLPage').then(m => ({ default: m.TourPnLPage })))
const ShortageRequestPage   = React.lazy(() => import('./pages/operations/ShortageRequestPage').then(m => ({ default: m.ShortageRequestPage })))
const ChecklistManagerPage  = React.lazy(() => import('./pages/operations/ChecklistManagerPage').then(m => ({ default: m.ChecklistManagerPage })))
const OperationTasksPage    = React.lazy(() => import('./pages/operations/OperationTasksPage').then(m => ({ default: m.OperationTasksPage })))
const OfficePage            = React.lazy(() => import('./pages/office/OfficePage').then(m => ({ default: m.OfficePage })))
const InventoryPage         = React.lazy(() => import('./pages/inventory/InventoryPage').then(m => ({ default: m.InventoryPage })))
const StaffPage             = React.lazy(() => import('./pages/staff/StaffPage').then(m => ({ default: m.StaffPage })))
const AttendeesPage         = React.lazy(() => import('./pages/attendees/AttendeesPage').then(m => ({ default: m.AttendeesPage })))
const QRScannerPage         = React.lazy(() => import('./pages/scanner/QRScannerPage').then(m => ({ default: m.QRScannerPage })))
const PaymentsPage          = React.lazy(() => import('./pages/payments/PaymentsPage').then(m => ({ default: m.PaymentsPage })))
const HrmsPage               = React.lazy(() => import('./pages/hrms/HrmsPage').then(m => ({ default: m.HrmsPage })))
const CareersPage            = React.lazy(() => import('./pages/careers/CareersPage').then(m => ({ default: m.CareersPage })))
const CareersApplyPage       = React.lazy(() => import('./pages/careers/CareersApplyPage').then(m => ({ default: m.CareersApplyPage })))
const SettingsPage          = React.lazy(() => import('./pages/settings/SettingsPage').then(m => ({ default: m.SettingsPage })))
const TemplatesPage         = React.lazy(() => import('./pages/templates/TemplatesPage').then(m => ({ default: m.TemplatesPage })))
const VendorsPage           = React.lazy(() => import('./pages/vendors/VendorsPage').then(m => ({ default: m.VendorsPage })))
const DocsPage              = React.lazy(() => import('./pages/docs/DocsPage').then(m => ({ default: m.DocsPage })))
const ReportsPage           = React.lazy(() => import('./pages/reports/ReportsPage').then(m => ({ default: m.ReportsPage })))
const ProgramHistoryPage    = React.lazy(() => import('./pages/reports/ProgramHistoryPage').then(m => ({ default: m.ProgramHistoryPage })))
const ShortagesPage         = React.lazy(() => import('./pages/shortages/ShortagesPage').then(m => ({ default: m.ShortagesPage })))
const InboxPage             = React.lazy(() => import('./pages/inbox/InboxPage').then(m => ({ default: m.InboxPage })))
const LmsPage               = React.lazy(() => import('./pages/lms/LmsPage').then(m => ({ default: m.LmsPage })))
const SupportPage           = React.lazy(() => import('./pages/support/SupportPage').then(m => ({ default: m.SupportPage })))

// Tasks module — second-level nav + its pages
const TasksLayout           = React.lazy(() => import('./pages/tasks/TasksLayout').then(m => ({ default: m.TasksLayout })))
const MyTasksPage           = React.lazy(() => import('./pages/tasks/MyTasksPage').then(m => ({ default: m.MyTasksPage })))
const TeamTasksPage         = React.lazy(() => import('./pages/tasks/TeamTasksPage').then(m => ({ default: m.TeamTasksPage })))
const TaskApprovalsPage     = React.lazy(() => import('./pages/tasks/TaskApprovalsPage').then(m => ({ default: m.TaskApprovalsPage })))
const TaskInsightsPage      = React.lazy(() => import('./pages/tasks/TaskInsightsPage').then(m => ({ default: m.TaskInsightsPage })))
const TaskTemplatesPage     = React.lazy(() => import('./pages/tasks/TaskTemplatesPage').then(m => ({ default: m.TaskTemplatesPage })))
const RepeatedTasksPage     = React.lazy(() => import('./pages/tasks/RepeatedTasksPage').then(m => ({ default: m.RepeatedTasksPage })))
const TaskImportExportPage  = React.lazy(() => import('./pages/tasks/TaskImportExportPage').then(m => ({ default: m.TaskImportExportPage })))
const TaskSettingsPage      = React.lazy(() => import('./pages/tasks/TaskSettingsPage').then(m => ({ default: m.TaskSettingsPage })))
const TaskTrashPage         = React.lazy(() => import('./pages/tasks/TaskTrashPage').then(m => ({ default: m.TaskTrashPage })))

// Projects — a second-level entity inside the Tasks module
const ProjectsListPage      = React.lazy(() => import('./pages/projects/ProjectsListPage').then(m => ({ default: m.ProjectsListPage })))
const ProjectLayout         = React.lazy(() => import('./pages/projects/ProjectLayout').then(m => ({ default: m.ProjectLayout })))
const ProjectTasksPage      = React.lazy(() => import('./pages/projects/ProjectTasksPage').then(m => ({ default: m.ProjectTasksPage })))
const ProjectChatPage       = React.lazy(() => import('./pages/projects/ProjectChatPage').then(m => ({ default: m.ProjectChatPage })))
const ProjectFilesPage      = React.lazy(() => import('./pages/projects/ProjectFilesPage').then(m => ({ default: m.ProjectFilesPage })))
const ProjectInsightsPage   = React.lazy(() => import('./pages/projects/ProjectInsightsPage').then(m => ({ default: m.ProjectInsightsPage })))
const ProjectSettingsPage   = React.lazy(() => import('./pages/projects/ProjectSettingsPage').then(m => ({ default: m.ProjectSettingsPage })))

// Role-based landing redirect
function RoleLanding() {
  const role = useAuthStore(s => s.profile?.role)
  if (role === 'office_staff' || role === 'onsite_staff' || role === 'procurement_staff') return <Navigate to="/office" replace />
  return <DashboardPage />
}

// /operations/new modal
function NewOperationPlanRedirect() {
  const [open, setOpen] = React.useState(true)
  const navigate = useNavigate()
  return (
    <CreateOperationPlanModal
      open={open}
      onClose={() => { setOpen(false); navigate('/operations', { replace: true }) }}
      onCreated={(id) => { setOpen(false); navigate(`/operations/${id}`, { replace: true }) }}
    />
  )
}

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 60_000, retry: 1 } },
})

// Keeps the Supabase auth listener alive for the whole app lifetime.
// It must NOT live inside AuthGate: that unmounts on redirect to /login and
// tears down the listener, so a fresh sign-in was never seen by the store.
function AuthBootstrap() {
  useAuthInit()
  return null
}

function AuthGate({ children }: { children: React.ReactNode }) {
  const { loading, initialized, isAuthenticated } = useAuthStore()

  if (!initialized || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900">
        <div className="text-center">
          <div className="w-12 h-12 rounded-2xl bg-brand-600 flex items-center justify-center mx-auto mb-3 animate-pulse">
            <span className="text-white font-bold text-lg">U</span>
          </div>
          <p className="text-slate-400 text-sm">Loading…</p>
        </div>
      </div>
    )
  }

  if (!isAuthenticated()) return <Navigate to="/login" replace />
  return <RecurrenceRunner>{children}</RecurrenceRunner>
}

function RecurrenceRunner({ children }: { children: React.ReactNode }) {
  useRecurrenceExecutor()
  useOfflineSync()
  return <>{children}</>
}

export default function App() {
  return (
    <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <AuthBootstrap />
      <BrowserRouter>
        <Routes>
          {/* Public */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/join"  element={<JoinPage />} />
          <Route path="/careers/:orgSlug" element={<React.Suspense fallback={null}><CareersPage /></React.Suspense>} />
          <Route path="/careers/:orgSlug/apply/:openingId" element={<React.Suspense fallback={null}><CareersApplyPage /></React.Suspense>} />

          {/* /onsite legacy redirect → office prep */}
          <Route path="/onsite" element={<Navigate to="/office" replace />} />

          {/* Main app */}
          <Route element={<AuthGate><React.Suspense fallback={<div className="min-h-screen flex items-center justify-center"><div className="w-8 h-8 border-2 border-brand-600 border-t-transparent rounded-full animate-spin" /></div>}><AppLayout /></React.Suspense></AuthGate>}>
            {/* Index: role-based landing */}
            <Route index element={<RoleLanding />} />

            <Route path="events" element={<ModuleErrorBoundary module="Events"><EventsPage /></ModuleErrorBoundary>} />

            <Route path="operations">
              <Route index element={<ModuleErrorBoundary module="Operations"><OperationsListPage /></ModuleErrorBoundary>} />
              <Route path="new" element={<NewOperationPlanRedirect />} />
              <Route path=":id" element={<ModuleErrorBoundary module="Operations"><EventControlCenter /></ModuleErrorBoundary>} />
              <Route path=":id/shortage" element={<ModuleErrorBoundary module="Operations"><ShortageRequestPage /></ModuleErrorBoundary>} />
              <Route path=":id/checklist" element={<ModuleErrorBoundary module="Operations"><ChecklistManagerPage /></ModuleErrorBoundary>} />
              <Route path=":id/tasks" element={<ModuleErrorBoundary module="Operations"><OperationTasksPage /></ModuleErrorBoundary>} />
            </Route>

            <Route path="tours/:tourId" element={<RoleGuard roles={ADMIN_ROLES}><TourPnLPage /></RoleGuard>} />

            <Route path="office"    element={<RoleGuard roles={FIELD_ROLES}><OfficePage /></RoleGuard>} />
            <Route path="inventory" element={<RoleGuard roles={FIELD_ROLES}><InventoryPage /></RoleGuard>} />
            <Route path="staff"     element={<RoleGuard roles={ADMIN_ROLES}><StaffPage /></RoleGuard>} />
            <Route path="payments"  element={<RoleGuard roles={['super_admin','event_manager','office_staff','onsite_staff']}><PaymentsPage /></RoleGuard>} />

            <Route path="attendees" element={<AttendeesPage />} />
            <Route path="scanner"   element={<QRScannerPage />} />
            {/* Tasks module — second-level nav */}
            <Route path="tasks" element={<ModuleErrorBoundary module="Tasks"><TasksLayout /></ModuleErrorBoundary>}>
              <Route index                 element={<MyTasksPage />} />
              <Route path="insights"       element={<TaskInsightsPage />} />
              <Route path="approvals"      element={<TaskApprovalsPage />} />
              <Route path="team"           element={<TeamTasksPage />} />
              <Route path="templates"      element={<TaskTemplatesPage />} />
              <Route path="repeated"       element={<RepeatedTasksPage />} />
              <Route path="import-export"  element={<TaskImportExportPage />} />
              <Route path="settings"       element={<TaskSettingsPage />} />
              <Route path="trash"          element={<TaskTrashPage />} />

              {/* Projects live inside the Tasks module so the rail stays visible */}
              <Route path="projects"       element={<ProjectsListPage />} />
              <Route path="projects/:projectId" element={<ProjectLayout />}>
                <Route index            element={<ProjectTasksPage />} />
                <Route path="chat"      element={<ProjectChatPage />} />
                <Route path="files"     element={<ProjectFilesPage />} />
                <Route path="insights"  element={<ProjectInsightsPage />} />
                <Route path="settings"  element={<ProjectSettingsPage />} />
              </Route>
            </Route>

            {/* Task templates now live inside the Tasks module */}
            <Route path="task-templates" element={<Navigate to="/tasks/templates" replace />} />

            <Route path="vendors"        element={<RoleGuard roles={ADMIN_ROLES}><VendorsPage /></RoleGuard>} />
            <Route path="templates" element={<RoleGuard roles={ADMIN_ROLES}><TemplatesPage /></RoleGuard>} />
            <Route path="shortages" element={<RoleGuard roles={FIELD_ROLES}><ShortagesPage /></RoleGuard>} />
            <Route path="reports"   element={<RoleGuard roles={['super_admin','event_manager','office_staff','onsite_staff']}><ModuleErrorBoundary module="Reports"><ReportsPage /></ModuleErrorBoundary></RoleGuard>} />
            <Route path="reports/program-history" element={<RoleGuard roles={['super_admin','event_manager','office_staff','onsite_staff']}><ModuleErrorBoundary module="Reports"><ProgramHistoryPage /></ModuleErrorBoundary></RoleGuard>} />
            <Route path="settings"  element={<SettingsPage />} />

            {/* Rail destinations shipping in later phases. Phases 1-4 (Dashboard
                Redesign, Dark Mode, Kanban Board, Global Search) are done;
                these pick up the numbering from 5. */}
            <Route path="calendar" element={<ModuleErrorBoundary module="Calendar"><CalendarPage /></ModuleErrorBoundary>} />
            <Route path="inbox"    element={<ModuleErrorBoundary module="Inbox"><InboxPage /></ModuleErrorBoundary>} />
            <Route path="docs"     element={<ModuleErrorBoundary module="Docs"><DocsPage /></ModuleErrorBoundary>} />
            <Route path="hrms"     element={<ModuleErrorBoundary module="HRMS"><HrmsPage /></ModuleErrorBoundary>} />
            <Route path="lms"      element={<ModuleErrorBoundary module="LMS"><LmsPage /></ModuleErrorBoundary>} />
            <Route path="masters"  element={<ModuleErrorBoundary module="Masters"><MastersPage /></ModuleErrorBoundary>} />
            <Route path="support"  element={<ModuleErrorBoundary module="Support"><SupportPage /></ModuleErrorBoundary>} />
          </Route>

          {/* 404 */}
          <Route path="*" element={
            <div className="min-h-screen flex items-center justify-center bg-slate-50">
              <div className="text-center">
                <h1 className="text-6xl font-bold text-slate-300">404</h1>
                <p className="text-slate-500 mt-2">Page not found</p>
                <a href="/" className="mt-4 inline-block text-brand-600 hover:underline text-sm">Go to Dashboard</a>
              </div>
            </div>
          } />
        </Routes>
      </BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: { borderRadius: '12px', fontSize: '14px', fontFamily: 'Urbanist, sans-serif' },
        }}
      />
      <PwaUpdatePrompt />
      <ErrorLogPanel />
    </QueryClientProvider>
    </ErrorBoundary>
  )
}
