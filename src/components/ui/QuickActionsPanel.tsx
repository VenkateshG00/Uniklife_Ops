import type { LucideIcon } from 'lucide-react'
import { ChevronRight, MoreHorizontal } from 'lucide-react'
import { cn } from '../../lib/utils'
import { CollapsibleCard } from './CollapsibleCard'

export type QuickActionTone = 'blue' | 'green' | 'amber' | 'purple' | 'slate'

const TONE_TILE: Record<QuickActionTone, string> = {
  blue:   'bg-brand-50 text-brand-600 dark:bg-brand-950 dark:text-brand-400',
  green:  'bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400',
  amber:  'bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-400',
  purple: 'bg-purple-50 text-purple-600 dark:bg-purple-950 dark:text-purple-400',
  slate:  'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
}

export interface QuickActionItem {
  id: string
  label: string
  description: string
  icon: LucideIcon
  tone?: QuickActionTone
  onClick: () => void
}

interface QuickActionsPanelProps {
  title?: string
  subtitle?: string
  actions: QuickActionItem[]
  totalCount?: number
  onShowAll?: () => void
}

export function QuickActionsPanel({
  title = 'Quick actions',
  subtitle = 'Shortcuts available for your role.',
  actions,
  totalCount,
  onShowAll,
}: QuickActionsPanelProps) {
  const footer = onShowAll && totalCount !== undefined ? (
    <button
      type="button"
      onClick={onShowAll}
      className="w-full inline-flex items-center justify-center gap-2 text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
    >
      <MoreHorizontal className="w-4 h-4" />
      All actions ({totalCount})
    </button>
  ) : undefined

  return (
    <CollapsibleCard title={title} subtitle={subtitle} footer={footer}>
      <div className="divide-y divide-slate-100 dark:divide-slate-700">
        {actions.map(action => {
          const Icon = action.icon
          return (
            <button
              key={action.id}
              type="button"
              onClick={action.onClick}
              className="w-full text-left flex items-center gap-3 py-3 -mx-2 px-2 rounded-lg transition-colors hover:bg-slate-50 dark:hover:bg-slate-700/50"
            >
              <span className={cn('w-9 h-9 shrink-0 rounded-lg flex items-center justify-center', TONE_TILE[action.tone ?? 'blue'])}>
                <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
              </span>
              <span className="flex-1 min-w-0 flex flex-col">
                <span className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">{action.label}</span>
                <span className="text-xs text-slate-500 dark:text-slate-400 truncate">{action.description}</span>
              </span>
              <ChevronRight className="w-4 h-4 shrink-0 text-slate-300 dark:text-slate-600" aria-hidden="true" />
            </button>
          )
        })}
      </div>
    </CollapsibleCard>
  )
}
