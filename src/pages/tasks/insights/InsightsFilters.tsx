import { CalendarDays } from 'lucide-react'
import { cn } from '../../../lib/utils'
import { RANGES } from './types'
import type { RangeKey } from './types'

const SELECT =
  'rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-600 ' +
  'focus:outline-none focus:ring-2 focus:ring-brand-500/30 ' +
  'dark:bg-slate-800 dark:border-slate-600 dark:text-slate-300'

export interface InsightsFiltersProps {
  range: RangeKey
  onRangeChange: (r: RangeKey) => void
  customStart: string
  customEnd: string
  onCustomStart: (v: string) => void
  onCustomEnd: (v: string) => void
  priority: string
  onPriorityChange: (v: string) => void
  person: string
  onPersonChange: (v: string) => void
  people: string[]
  description: string
}

export function InsightsFilters({
  range, onRangeChange,
  customStart, customEnd, onCustomStart, onCustomEnd,
  priority, onPriorityChange,
  person, onPersonChange, people,
  description,
}: InsightsFiltersProps) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        {RANGES.map(r => {
          const active = r.key === range
          return (
            <button
              key={r.key}
              type="button"
              onClick={() => onRangeChange(r.key)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors whitespace-nowrap',
                active
                  ? 'bg-brand-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 dark:bg-slate-800 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700',
              )}
            >
              {r.key === 'custom' && <CalendarDays className="w-3.5 h-3.5" />}
              {r.label}
            </button>
          )
        })}

        <select
          aria-label="Priority"
          value={priority}
          onChange={e => onPriorityChange(e.target.value)}
          className={SELECT}
        >
          <option value="all">Any priority</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>

        <select
          aria-label="Assignee"
          value={person}
          onChange={e => onPersonChange(e.target.value)}
          className={cn(SELECT, 'max-w-[11rem] truncate')}
        >
          <option value="all">Everyone</option>
          {people.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>

      {range === 'custom' && (
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            aria-label="Start date"
            value={customStart}
            onChange={e => onCustomStart(e.target.value)}
            className={SELECT}
          />
          <span className="text-sm text-slate-400">to</span>
          <input
            type="date"
            aria-label="End date"
            value={customEnd}
            onChange={e => onCustomEnd(e.target.value)}
            className={SELECT}
          />
        </div>
      )}

      <p className="text-sm text-slate-500 dark:text-slate-400">{description}</p>
    </div>
  )
}
