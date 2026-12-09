import { ChevronRight, Inbox } from 'lucide-react'
import { cn } from '../../lib/utils'
import { Activatable } from './Activatable'
import { CollapsibleCard } from './CollapsibleCard'

export interface UpdateItem {
  id: string
  title: string
  body: string
  source?: string
  timeAgo: string
  unread?: boolean
  onClick?: () => void
}

interface ImportantUpdatesProps {
  title?: string
  subtitle?: string
  updates: UpdateItem[]
  filterOptions?: { value: string; label: string }[]
  filterValue?: string
  onFilterChange?: (v: string) => void
  onViewAll?: () => void
  emptyMessage?: string
}

export function ImportantUpdates({
  title = 'Important updates',
  subtitle,
  updates,
  filterOptions,
  filterValue,
  onFilterChange,
  onViewAll,
  emptyMessage = 'No updates.',
}: ImportantUpdatesProps) {
  const filter = filterOptions ? (
    <div className="relative">
      <select
        value={filterValue}
        onChange={e => onFilterChange?.(e.target.value)}
        aria-label="Filter updates"
        className="appearance-none pl-3 pr-7 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-600
                   hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 cursor-pointer
                   dark:bg-slate-800 dark:border-slate-600 dark:text-slate-300 dark:hover:border-slate-500"
      >
        {filterOptions.map(o => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
      <ChevronRight className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 absolute right-2 top-1/2 -translate-y-1/2 rotate-90 pointer-events-none" />
    </div>
  ) : undefined

  return (
    <CollapsibleCard title={title} subtitle={subtitle} headerRight={filter}>
      {updates.length === 0 ? (
        <div className="text-center py-10">
          <Inbox className="w-8 h-8 mx-auto mb-2 text-slate-300 dark:text-slate-600" />
          <p className="text-sm text-slate-400 dark:text-slate-500">{emptyMessage}</p>
        </div>
      ) : (
        <>
          <div className="divide-y divide-slate-100 dark:divide-slate-700">
            {updates.map(item => {
              const clickable = !!item.onClick
              return (
                <Activatable
                  key={item.id}
                  onActivate={item.onClick}
                  label={`${item.title}. ${item.body}`}
                  className={cn(
                    'flex items-start gap-3 py-3 -mx-2 px-2 rounded-lg transition-colors',
                    clickable && 'cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700/50'
                  )}
                >
                  <span
                    className={cn(
                      'w-2 h-2 rounded-full shrink-0 mt-1.5',
                      item.unread ? 'bg-brand-500' : 'bg-slate-300 dark:bg-slate-600'
                    )}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-slate-900 dark:text-slate-100">{item.title}</span>
                      {item.source && (
                        <span className="text-[10px] uppercase tracking-wider bg-slate-100 text-slate-500 rounded px-1.5 py-0.5 dark:bg-slate-700 dark:text-slate-400">
                          {item.source}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 break-words">{item.body}</p>
                  </div>
                  <span className="text-xs text-slate-400 dark:text-slate-500 shrink-0">{item.timeAgo}</span>
                </Activatable>
              )
            })}
          </div>

          {onViewAll && (
            <button
              type="button"
              onClick={onViewAll}
              className="w-full mt-3 pt-3 border-t border-slate-100 dark:border-slate-700 text-xs font-semibold text-brand-600 hover:text-brand-700 hover:underline dark:text-brand-400 dark:hover:text-brand-300"
            >
              View all updates
            </button>
          )}
        </>
      )}
    </CollapsibleCard>
  )
}
