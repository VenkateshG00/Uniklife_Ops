import { cn } from '../../lib/utils'
import type { LucideIcon } from 'lucide-react'

export interface QuickAction {
  icon: LucideIcon
  label: string
  description: string
  onClick: () => void
  color: string
}

interface QuickActionsProps {
  actions: QuickAction[]
  className?: string
}

export function QuickActions({ actions, className }: QuickActionsProps) {
  return (
    <div className={cn('flex gap-3 overflow-x-auto pb-1 md:grid md:grid-cols-4 md:overflow-visible scrollbar-hide', className)}>
      {actions.map((action) => {
        const Icon = action.icon
        return (
          <button
            key={action.label}
            onClick={action.onClick}
            className="card flex-shrink-0 w-[160px] md:w-auto p-4 flex flex-col items-center gap-3 text-center cursor-pointer hover:scale-[1.03] hover:shadow-card-hover transition-all duration-200 group"
          >
            <div className={cn('w-11 h-11 rounded-xl flex items-center justify-center transition-transform duration-200 group-hover:scale-110', action.color)}>
              <Icon className="w-5 h-5 text-white" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-slate-100">{action.label}</p>
              <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 leading-tight">{action.description}</p>
            </div>
          </button>
        )
      })}
    </div>
  )
}
