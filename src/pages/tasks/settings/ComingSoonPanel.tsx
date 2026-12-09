// Placeholder for the Automation panels. These have no tables yet — migration
// 029 covers stages, tags, categories, priorities and custom fields only.
import { Plus, type LucideIcon } from 'lucide-react'
import { PanelHeader, EmptyState } from './PanelShell'

interface ComingSoonPanelProps {
  icon: LucideIcon
  title: string
  subtitle: string
  actionLabel: string
}

export function ComingSoonPanel({ icon, title, subtitle, actionLabel }: ComingSoonPanelProps) {
  return (
    <>
      <PanelHeader
        icon={icon}
        title={title}
        subtitle={subtitle}
        action={
          <button type="button" disabled className="btn bg-brand-600 text-white">
            <Plus className="w-4 h-4" aria-hidden="true" /> {actionLabel}
          </button>
        }
      />
      <div className="pt-6">
        <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700">
          <EmptyState icon={icon} title="Coming in a later phase." />
        </div>
      </div>
    </>
  )
}
