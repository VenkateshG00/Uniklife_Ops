import { Play, type LucideIcon } from 'lucide-react'
import { cn } from '../../lib/utils'

export interface PageHeaderCardProps {
  title: string
  description?: string
  /** Optional tinted icon tile on the left. */
  icon?: LucideIcon
  /** Renders a small green play triangle after the title. */
  onTour?: () => void
  actions?: React.ReactNode
  className?: string
}

export function PageHeaderCard({
  title,
  description,
  icon: Icon,
  onTour,
  actions,
  className,
}: PageHeaderCardProps) {
  return (
    <div
      className={cn(
        'bg-white rounded-2xl border border-slate-200 px-6 py-5',
        'dark:bg-slate-800 dark:border-slate-700',
        'flex items-start justify-between gap-4 flex-wrap',
        className
      )}
    >
      <div className="flex items-start gap-3 min-w-0">
        {Icon && (
          <span className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950 dark:text-brand-400 flex items-center justify-center shrink-0">
            <Icon className="w-5 h-5" />
          </span>
        )}
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 truncate">
              {title}
            </h2>
            {onTour && (
              <button
                type="button"
                onClick={onTour}
                aria-label={`Watch a tour of ${title}`}
                className="shrink-0 text-emerald-500 hover:text-emerald-600 transition-colors"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
              </button>
            )}
          </div>
          {description && (
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{description}</p>
          )}
        </div>
      </div>

      {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
    </div>
  )
}
