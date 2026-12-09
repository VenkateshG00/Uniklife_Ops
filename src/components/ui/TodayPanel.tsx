import { format } from 'date-fns'
import { ArrowRight, ChevronRight } from 'lucide-react'
import { cn } from '../../lib/utils'
import { Activatable } from './Activatable'

export interface TodayItem {
  id: string
  label: string
  sublabel?: string
  /** `accent` draws a left blue bar instead of a dot. */
  tone?: 'default' | 'accent' | 'muted'
  actionLabel?: string
  onAction?: () => void
  onClick?: () => void
}

export interface TodayPanelProps {
  date: Date
  description?: string
  items: TodayItem[]
  onOpenCalendar?: () => void
  emptyMessage?: string
  className?: string
}

export function TodayPanel({
  date,
  description,
  items,
  onOpenCalendar,
  emptyMessage = 'Nothing scheduled today.',
  className,
}: TodayPanelProps) {
  return (
    <div
      className={cn(
        'bg-white rounded-2xl border border-slate-200 dark:bg-slate-800 dark:border-slate-700 p-5',
        className
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          Today
        </p>
        {onOpenCalendar && (
          <button
            type="button"
            onClick={onOpenCalendar}
            className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400 dark:hover:text-brand-300 transition-colors"
          >
            Calendar
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 mt-1">
        {format(date, 'EEEE, d MMM')}
      </h2>
      {description && (
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{description}</p>
      )}

      <div className="border-t border-slate-100 dark:border-slate-700 mt-4" />

      {items.length === 0 ? (
        <p className="text-sm text-slate-400 dark:text-slate-500 text-center py-8">
          {emptyMessage}
        </p>
      ) : (
        <div>
          {items.map((item, i) => {
            const accent = item.tone === 'accent'
            const clickable = !item.onAction && !!item.onClick

            return (
              <Activatable
                key={item.id}
                /* `clickable` already excludes items carrying an onAction link,
                   so this never wraps a nested interactive element. */
                onActivate={clickable ? item.onClick : undefined}
                label={item.sublabel ? `${item.label}. ${item.sublabel}` : item.label}
                className={cn(
                  'flex items-start gap-3 py-3',
                  i > 0 && 'border-t border-slate-100 dark:border-slate-700',
                  clickable &&
                    'cursor-pointer -mx-2 px-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors'
                )}
              >
                {accent ? (
                  <span
                    aria-hidden
                    className="w-[3px] self-stretch rounded-full bg-brand-500 shrink-0"
                  />
                ) : (
                  <span
                    aria-hidden
                    className="w-2 h-2 rounded-full bg-slate-300 dark:bg-slate-600 shrink-0 mt-1.5"
                  />
                )}

                <div className="flex-1 min-w-0">
                  <p
                    className={cn(
                      'text-sm font-semibold',
                      item.tone === 'muted'
                        ? 'text-slate-500 dark:text-slate-400'
                        : 'text-slate-900 dark:text-slate-100'
                    )}
                  >
                    {item.label}
                  </p>
                  {item.sublabel && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {item.sublabel}
                    </p>
                  )}
                </div>

                {item.actionLabel && item.onAction ? (
                  <button
                    type="button"
                    onClick={e => {
                      e.stopPropagation()
                      item.onAction?.()
                    }}
                    className="text-sm font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400 dark:hover:text-brand-300 shrink-0 transition-colors"
                  >
                    {item.actionLabel}
                  </button>
                ) : clickable ? (
                  <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0 mt-0.5" />
                ) : null}
              </Activatable>
            )
          })}
        </div>
      )}
    </div>
  )
}
