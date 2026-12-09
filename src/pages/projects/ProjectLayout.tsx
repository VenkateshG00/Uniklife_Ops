import { useState } from 'react'
import { NavLink, Outlet, useParams, Link } from 'react-router-dom'
import {
  ListChecks, MessageSquare, Paperclip, BarChart3, Settings,
  ChevronRight, HelpCircle, Plus, Mic, ChevronDown, FolderX, type LucideIcon,
} from 'lucide-react'
import { cn } from '../../lib/utils'
import { neutral } from '../../lib/tokens'
import { useProject } from '../../hooks/useProjects'
import { TaskComposer } from '../../components/tasks/composer/TaskComposer'

interface ProjectTab {
  id: string
  label: string
  icon: LucideIcon
  /** Relative to /tasks/projects/:projectId */
  to: string
  end?: boolean
}

const TABS: ProjectTab[] = [
  { id: 'tasks',    label: 'Tasks',        icon: ListChecks,    to: '.',         end: true },
  { id: 'chat',     label: 'Chat',         icon: MessageSquare, to: 'chat' },
  { id: 'files',    label: 'Files & Docs', icon: Paperclip,     to: 'files' },
  { id: 'insights', label: 'Insights',     icon: BarChart3,     to: 'insights' },
  { id: 'settings', label: 'Settings',     icon: Settings,      to: 'settings' },
]

export function ProjectLayout() {
  const { projectId = '' } = useParams()
  const { data: project, isLoading, isError } = useProject(projectId)
  const [addOpen, setAddOpen] = useState(false)

  if (isLoading) {
    return (
      <div className="p-4 md:p-6">
        <div className="animate-pulse flex flex-col gap-4">
          <div className="h-7 w-64 rounded-lg bg-slate-200 dark:bg-slate-700" />
          <div className="h-5 w-96 rounded-lg bg-slate-200 dark:bg-slate-700" />
          <div className="h-64 rounded-2xl bg-slate-200 dark:bg-slate-700" />
        </div>
      </div>
    )
  }

  if (isError || !project) {
    return (
      <div className="p-4 md:p-6">
        <div className="bg-white rounded-2xl border border-slate-200 dark:bg-slate-800 dark:border-slate-700 p-16 text-center">
          <FolderX className="w-10 h-10 mx-auto mb-3 text-slate-300 dark:text-slate-600" />
          <p className="font-semibold text-slate-700 dark:text-slate-200">Project not found</p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            It may have been deleted, or you may not have access to it.
          </p>
          <Link
            to="/tasks"
            className="inline-flex items-center gap-2 mt-4 px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold transition-colors"
          >
            Back to Tasks
          </Link>
        </div>
      </div>
    )
  }

  return (
    <>
      {/* Header bar */}
      <div className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
        <div className="px-4 md:px-6 py-3 flex items-center gap-4 flex-wrap">

          {/* Breadcrumb */}
          <div className="flex items-center gap-1.5 min-w-0">
            <Link
              to="/tasks"
              className="text-sm text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 transition-colors"
            >
              Projects
            </Link>
            <ChevronRight className="w-4 h-4 shrink-0 text-slate-300 dark:text-slate-600" />
            <span className="flex items-center gap-2 min-w-0">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: project.color ?? neutral[500] }}
              />
              <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 truncate">
                {project.name}
              </h1>
            </span>
            {/* TODO: contextual help for projects */}
            <button className="w-6 h-6 shrink-0 rounded-md flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700" title="About projects" aria-label="About projects">
              <HelpCircle className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {/* Tabs */}
          <nav className="flex items-center gap-5 flex-1 min-w-0 overflow-x-auto scrollbar-hide">
            {TABS.map(tab => (
              <NavLink
                key={tab.id}
                to={tab.to}
                end={tab.end}
                className={({ isActive }) => cn(
                  'flex items-center gap-2 pb-1 pt-1 border-b-2 text-sm whitespace-nowrap transition-colors',
                  isActive
                    ? 'border-brand-600 text-brand-600 font-semibold dark:border-brand-400 dark:text-brand-300'
                    : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200',
                )}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </NavLink>
            ))}
          </nav>

          {/* Add task split button */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={() => setAddOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-l-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold transition-colors"
            >
              <Plus className="w-4 h-4" /> Add task
            </button>
            {/* TODO: voice capture */}
            <button
              title="Dictate a task" aria-label="Dictate a task"
              className="w-9 h-9 flex items-center justify-center bg-brand-600 hover:bg-brand-700 text-white transition-colors"
            >
              <Mic className="w-4 h-4" aria-hidden="true" />
            </button>
            {/* TODO: add-task split menu */}
            <button
              title="More create options" aria-label="More create options" aria-haspopup="menu"
              className="w-9 h-9 flex items-center justify-center rounded-r-lg bg-brand-600 hover:bg-brand-700 text-white transition-colors"
            >
              <ChevronDown className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <Outlet context={{ project }} />

      <TaskComposer open={addOpen} onClose={() => setAddOpen(false)} projectId={projectId ?? null} />
    </>
  )
}
