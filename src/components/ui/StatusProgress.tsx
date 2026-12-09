import type { LucideIcon } from 'lucide-react'
import { CalendarDays, ChevronRight } from 'lucide-react'
import { cn } from '../../lib/utils'
import { Activatable } from './Activatable'
import { CollapsibleCard } from './CollapsibleCard'

export type StatTone = 'blue' | 'green' | 'amber' | 'purple' | 'slate'

const TONE_TILE: Record<StatTone, string> = {
  blue:   'bg-brand-50 text-brand-600 dark:bg-brand-950 dark:text-brand-400',
  green:  'bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400',
  amber:  'bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-400',
  purple: 'bg-purple-50 text-purple-600 dark:bg-purple-950 dark:text-purple-400',
  slate:  'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
}

export interface StatusStat {
  id: string
  label: string
  value: string | number
  caption: string
  icon: LucideIcon
  tone?: StatTone
  onClick?: () => void
}

interface StatusProgressProps {
  title?: string
  subtitle?: string
  stats: StatusStat[]
  rangeOptions?: { value: string; label: string }[]
  rangeValue?: string
  onRangeChange?: (v: string) => void
  footerNote?: string
}

export function StatusProgress({
  title = 'Status & progress',
  subtitle,
  stats,
  rangeOptions,
  rangeValue,
  onRangeChange,
  footerNote,
}: StatusProgressProps) {
  const rangePicker = rangeOptions ? (
    <div className="relative">
      <CalendarDays className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
      <select
        value={rangeValue}
        onChange={e => onRangeChange?.(e.target.value)}
        aria-label="Date range"
        className="appearance-none pl-7 pr-7 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-600
                   hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 cursor-pointer
                   dark:bg-slate-800 dark:border-slate-600 dark:text-slate-300 dark:hover:border-slate-500"
      >
        {rangeOptions.map(o => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
      <ChevronRight className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 absolute right-2 top-1/2 -translate-y-1/2 rotate-90 pointer-events-none" />
    </div>
  ) : undefined

  return (
    <CollapsibleCard
      title={title}
      subtitle={subtitle}
      headerRight={rangePicker}
      footer={footerNote ? <p className="text-xs text-slate-500 dark:text-slate-400">{footerNote}</p> : undefined}
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-slate-100 dark:lg:divide-slate-700">
        {stats.map(stat => {
          const Icon = stat.icon
          const clickable = !!stat.onClick
          return (
            <Activatable
              key={stat.id}
              onActivate={stat.onClick}
              label={`${stat.label}: ${stat.value}. ${stat.caption}`}
              className={cn(
                'relative min-w-0 p-4 lg:px-5 rounded-xl transition-colors',
                clickable && 'cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700/50'
              )}
            >
              {clickable && (
                <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600 absolute top-4 right-3" />
              )}
              <div className={cn('w-9 h-9 rounded-lg flex items-center justify-center', TONE_TILE[stat.tone ?? 'blue'])}>
                <Icon className="w-[18px] h-[18px]" />
              </div>
              <p className="mt-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 truncate">
                {stat.label}
              </p>
              <p className="mt-0.5 text-2xl font-bold text-slate-900 dark:text-slate-100 truncate">
                {stat.value}
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                {stat.caption}
              </p>
            </Activatable>
          )
        })}
      </div>
    </CollapsibleCard>
  )
}
