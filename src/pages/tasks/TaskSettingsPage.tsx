import { useState } from 'react'
import {
  SlidersHorizontal, Tag, Layers, FolderOpen,
  Bell, FileText, Send, BarChart3, Rows3,
  type LucideIcon,
} from 'lucide-react'

import { Header } from '../../components/layout/Header'
import { PageHeaderCard } from '../../components/ui/PageHeaderCard'
import { cn } from '../../lib/utils'

import { GeneralPanel } from './settings/GeneralPanel'
import { TagsPanel } from './settings/TagsPanel'
import { PriorityPanel } from './settings/PriorityPanel'
import { CategoryPanel } from './settings/CategoryPanel'
import { CustomFieldsPanel } from './settings/CustomFieldsPanel'
import { ComingSoonPanel } from './settings/ComingSoonPanel'

type PanelKey =
  | 'general' | 'tags' | 'priority' | 'category'
  | 'reminder' | 'reminder-templates' | 'master-templates' | 'channel-reports'
  | 'task-fields' | 'project-fields'

interface NavItem {
  key: PanelKey
  label: string
  icon: LucideIcon
}

const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: 'Workflow',
    items: [
      { key: 'general',  label: 'General',  icon: SlidersHorizontal },
      { key: 'tags',     label: 'Tags',     icon: Tag },
      { key: 'priority', label: 'Priority', icon: Layers },
      { key: 'category', label: 'Category', icon: FolderOpen },
    ],
  },
  {
    label: 'Automation',
    items: [
      { key: 'reminder',           label: 'Reminder',           icon: Bell },
      { key: 'reminder-templates', label: 'Reminder Templates', icon: FileText },
      { key: 'master-templates',   label: 'Master Templates',   icon: Send },
      { key: 'channel-reports',    label: 'Channel Reports',    icon: BarChart3 },
    ],
  },
  {
    label: 'Fields',
    items: [
      { key: 'task-fields',    label: 'Task Custom Fields',    icon: Rows3 },
      { key: 'project-fields', label: 'Project Custom Fields', icon: Rows3 },
    ],
  },
]

const COMING_SOON: Record<string, { icon: LucideIcon; title: string; subtitle: string; actionLabel: string }> = {
  'reminder':           { icon: Bell,      title: 'Reminder Settings',    subtitle: 'Automated alerts for due and overdue work',  actionLabel: 'Add Reminder' },
  'reminder-templates': { icon: FileText,  title: 'Reminder Templates',   subtitle: 'Reusable reminder message templates',        actionLabel: 'Add Template' },
  'master-templates':   { icon: Send,      title: 'Master Templates',     subtitle: 'Workspace-wide task blueprints',             actionLabel: 'Add Template' },
  'channel-reports':    { icon: BarChart3, title: 'Channel Reports',      subtitle: 'Scheduled digests to your team channels',    actionLabel: 'Add Report' },
}

export function TaskSettingsPage() {
  const [panel, setPanel] = useState<PanelKey>('general')

  const renderPanel = () => {
    switch (panel) {
      case 'general':        return <GeneralPanel />
      case 'tags':           return <TagsPanel />
      case 'priority':       return <PriorityPanel />
      case 'category':       return <CategoryPanel />
      case 'task-fields':    return <CustomFieldsPanel scope="task" />
      case 'project-fields': return <CustomFieldsPanel scope="project" />
      default: {
        const cfg = COMING_SOON[panel]
        return <ComingSoonPanel {...cfg} />
      }
    }
  }

  return (
    <>
      <Header title="Settings" />

      <main className="p-4 md:p-6 flex flex-col gap-4 max-w-[1600px] w-full mx-auto">

        {/* TODO: wire to the workspace setup journey */}
        <button
          type="button"
          className="self-start text-sm font-semibold text-brand-600 dark:text-brand-400 hover:underline"
        >
          ← Continue workspace setup
        </button>

        <PageHeaderCard
          title="Task Admin Settings"
          description="Configure workspace task governance, priorities and automated alerts."
          onTour={() => {}}
        />

        <div className="grid grid-cols-1 lg:grid-cols-[255px_1fr] gap-5 items-start">

          {/* Left nav */}
          <nav className="bg-white rounded-2xl border border-slate-200 pb-3 dark:bg-slate-800 dark:border-slate-700">
            {NAV_GROUPS.map(group => (
              <div key={group.label}>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 px-4 pt-4 pb-1">
                  {group.label}
                </p>
                {group.items.map(item => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setPanel(item.key)}
                    className={cn(
                      'w-[calc(100%-1rem)] mx-2 px-3 py-2 rounded-lg text-sm flex items-center gap-2.5 text-left transition-colors',
                      panel === item.key
                        ? 'bg-brand-600 text-white font-semibold'
                        : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700',
                    )}
                  >
                    <item.icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                ))}
              </div>
            ))}
          </nav>

          {/* Right panel */}
          <section className="bg-white rounded-2xl border border-slate-200 p-6 min-w-0 dark:bg-slate-800 dark:border-slate-700">
            {renderPanel()}
          </section>

        </div>
      </main>
    </>
  )
}
