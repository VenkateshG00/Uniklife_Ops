import { useState } from 'react'
import { Outlet, useNavigate } from 'react-router-dom'
import {
  CheckSquare, BarChart3, CircleCheck, ShieldCheck, ClipboardList,
  Copy, Repeat, FileUp, Settings, Trash2, ArrowRight, X,
} from 'lucide-react'
import { SetupJourney } from '../../components/ui/SetupJourney'
import { useSetupJourney, JOURNEY_OPTIONS, type JourneyKey } from '../../hooks/useSetupJourney'
import {
  ModuleSidebar,
  type ModuleNavItem,
  type ModuleNavSection,
} from '../../components/layout/ModuleSidebar'
import { useTasksByOrg } from '../../hooks/useTasks'
import { useProjects } from '../../hooks/useProjects'
import { useAuthStore } from '../../stores/authStore'
import { CreateProjectModal } from '../../components/projects/CreateProjectModal'

const CLOSED_STATUSES = ['completed', 'cancelled']

export function TasksLayout() {
  const userId = useAuthStore(s => s.user?.id)
  const { data: tasks = [] } = useTasksByOrg()
  const { data: projects = [] } = useProjects()
  const [createOpen, setCreateOpen] = useState(false)

  const myOpenCount = (tasks as { assigned_to_id?: string | null; status: string }[])
    .filter(t => t.assigned_to_id === userId && !CLOSED_STATUSES.includes(t.status))
    .length

  const activeProjects = (projects as { id: string; name: string; color: string; archived_at: string | null }[])
    .filter(p => !p.archived_at)

  const items: ModuleNavItem[] = [
    { id: 'insights',  label: 'Insights',   to: '/tasks/insights',  icon: BarChart3 },
    { id: 'my-tasks',  label: 'My Tasks',   to: '/tasks',           icon: CircleCheck, end: true, badge: myOpenCount },
    { id: 'approvals', label: 'Approvals',  to: '/tasks/approvals', icon: ShieldCheck },
    { id: 'team',      label: 'Team Tasks', to: '/tasks/team',      icon: ClipboardList },
  ]

  // Each project shows its own colour dot rather than a shared icon, so the
  // list reads as instances instead of navigation entries.
  const projectItems: ModuleNavItem[] = activeProjects.map(p => ({
    id: `project-${p.id}`,
    label: p.name,
    to: `/tasks/projects/${p.id}`,
    dot: p.color,
  }))

  projectItems.push({
    id: 'all-projects',
    label: `All projects  ${activeProjects.length}`,
    to: '/tasks/projects',
    icon: ArrowRight,
    end: true,
  })

  const sections: ModuleNavSection[] = [
    {
      id: 'projects',
      label: 'Projects',
      count: activeProjects.length,
      items: activeProjects.length === 0 ? [] : projectItems,
      emptyLabel: 'No projects yet',
      onAdd: () => setCreateOpen(true),
    },
    {
      id: 'more',
      label: 'More',
      items: [
        { id: 'templates',     label: 'Templates',         to: '/tasks/templates',     icon: Copy },
        { id: 'repeated',      label: 'Repeated Tasks',    to: '/tasks/repeated',      icon: Repeat },
        { id: 'import-export', label: 'Import/Export Log', to: '/tasks/import-export', icon: FileUp },
        { id: 'settings',      label: 'Settings',          to: '/tasks/settings',      icon: Settings },
        { id: 'trash',         label: 'Trash',             to: '/tasks/trash',         icon: Trash2, danger: true },
      ],
    },
  ]

  return (
    <div className="flex flex-col lg:flex-row min-h-[calc(100dvh-3.5rem)] bg-slate-50 dark:bg-slate-900">
      <ModuleSidebar title="Tasks" icon={CheckSquare} items={items} sections={sections} />
      <div className="flex-1 min-w-0">
        <TasksSetupJourney />
        <Outlet />
      </div>
      <CreateProjectModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  )
}

const DISMISS_KEY = 'tasks-setup-journey-dismissed'

function readDismissed() {
  try { return localStorage.getItem(DISMISS_KEY) === '1' } catch { return false }
}

/**
 * The onboarding card above every Tasks page.
 *
 * Dismissible on purpose: a permanent banner on the most-visited page in the
 * product becomes noise within a week. It also hides itself once every step
 * is done, so the common end state needs no action from the user.
 */
function TasksSetupJourney() {
  const navigate = useNavigate()
  const [journey, setJourney] = useState<JourneyKey>('tasks')
  const [dismissed, setDismissed] = useState(readDismissed)
  const { steps, allComplete, eyebrow } = useSetupJourney(journey)

  if (dismissed || allComplete) return null

  const dismiss = () => {
    setDismissed(true)
    try { localStorage.setItem(DISMISS_KEY, '1') } catch { /* private mode — hide for this session only */ }
  }

  return (
    <div className="px-4 md:px-6 pt-4 md:pt-6">
      <div className="relative">
        <SetupJourney
          eyebrow={eyebrow}
          title="A few steps to your first win"
          description="Continue where onboarding left off. Progress updates automatically."
          journeyOptions={JOURNEY_OPTIONS}
          journeyValue={journey}
          onJourneyChange={v => setJourney(v as JourneyKey)}
          steps={steps}
          footerNote="Based on activity you can access. Steps and actions follow your permissions."
          primaryAction={{ label: 'Open tasks', onClick: () => navigate('/tasks') }}
          secondaryAction={{ label: 'View setup', onClick: () => navigate('/tasks/settings') }}
        />
        <button
          onClick={dismiss}
          className="absolute top-3 right-3 w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-700 dark:hover:text-slate-200 transition-colors"
          title="Dismiss setup guide"
          aria-label="Dismiss setup guide"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
