import type { LucideIcon } from 'lucide-react'
import { ChevronDown, LayoutGrid } from 'lucide-react'
import { cn } from '../../lib/utils'
import { CollapsibleCard } from './CollapsibleCard'

export interface AppShortcut {
  id: string
  name: string
  icon: LucideIcon
  tag?: string
  disabled?: boolean
  onClick?: () => void
}

interface AppsGridProps {
  title?: string
  subtitle?: string
  apps: AppShortcut[]
  totalCount?: number
  onOpenCatalogue?: () => void
  onShowAll?: () => void
}

export function AppsGrid({
  title = 'Apps',
  subtitle,
  apps,
  totalCount,
  onOpenCatalogue,
  onShowAll,
}: AppsGridProps) {
  const catalogueLink = onOpenCatalogue ? (
    <button
      type="button"
      onClick={onOpenCatalogue}
      className="text-xs font-semibold text-brand-600 hover:text-brand-700 hover:underline dark:text-brand-400 dark:hover:text-brand-300"
    >
      Open catalogue
    </button>
  ) : undefined

  const footer = totalCount !== undefined ? (
    <button
      type="button"
      onClick={onShowAll}
      className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
    >
      <LayoutGrid className="w-3.5 h-3.5" />
      All apps ({totalCount})
      <ChevronDown className="w-3.5 h-3.5" />
    </button>
  ) : undefined

  return (
    <CollapsibleCard title={title} subtitle={subtitle} headerRight={catalogueLink} footer={footer}>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {apps.map(app => {
          const Icon = app.icon
          return (
            <button
              key={app.id}
              type="button"
              onClick={app.onClick}
              disabled={app.disabled}
              className={cn(
                'min-w-0 text-left rounded-xl border border-slate-200 p-3 flex items-center gap-3 transition-colors',
                'hover:border-brand-300 hover:bg-brand-50/30',
                'dark:border-slate-700 dark:hover:border-brand-700 dark:hover:bg-brand-950/30',
                app.disabled && 'opacity-50 pointer-events-none'
              )}
            >
              <span className="w-8 h-8 shrink-0 rounded-lg border border-slate-200 dark:border-slate-600 flex items-center justify-center">
                <Icon className="w-4 h-4 text-slate-600 dark:text-slate-300" />
              </span>
              <span className="min-w-0 flex flex-col">
                <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {app.name}
                </span>
                {app.tag && (
                  <span className="text-[10px] uppercase tracking-wider text-slate-400 dark:text-slate-500 truncate">
                    {app.tag}
                  </span>
                )}
              </span>
            </button>
          )
        })}
      </div>
    </CollapsibleCard>
  )
}
