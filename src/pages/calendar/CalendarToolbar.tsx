import { format, startOfWeek, endOfWeek } from 'date-fns'
import type { ToolbarProps } from 'react-big-calendar'
import { ChevronLeft, ChevronRight, Search, CalendarClock } from 'lucide-react'

import { cn } from '../../lib/utils'
import type { CalendarItem } from './calendarAdapters'

/**
 * Custom toolbar for CalendarPage's react-big-calendar instance (Phase 5
 * redesign). Replaces the library's default toolbar entirely via
 * `components={{ toolbar: CalendarToolbar }}`.
 *
 * `searchValue`/`onSearchChange` are not part of react-big-calendar's own
 * ToolbarProps — CalendarPage injects them by wrapping this component in a
 * closure, since the library instantiates `components.toolbar` itself and
 * only ever passes it the standard toolbar props.
 */
export interface CalendarToolbarProps extends ToolbarProps<CalendarItem> {
  searchValue: string
  onSearchChange: (value: string) => void
  weeklyPlanningOpen: boolean
  onToggleWeeklyPlanning: () => void
  undatedTaskCount: number
}

// Day/Week/Month only, per the reference design's segmented control — Agenda
// has no pill here, so it is dropped from CalendarPage's `views` list too.
const VIEW_PILLS: { key: 'day' | 'week' | 'month'; label: string }[] = [
  { key: 'day', label: 'Day' },
  { key: 'week', label: 'Week' },
  { key: 'month', label: 'Month' },
]

/** Day/Week/Month each read the active date differently in the reference
 * design (a single full date, a week range, or just the month) — the
 * library's own `label` prop stays fixed to whatever `view` was active when
 * navigation last fired, so the title is computed here from `date`/`view`
 * directly instead. */
function formatToolbarTitle(date: Date, view: string) {
  if (view === 'day') return format(date, 'EEEE, MMMM d, yyyy')
  if (view === 'week') {
    const start = startOfWeek(date)
    const end = endOfWeek(date)
    if (start.getFullYear() !== end.getFullYear()) {
      return `${format(start, 'MMM d, yyyy')} – ${format(end, 'MMM d, yyyy')}`
    }
    if (start.getMonth() !== end.getMonth()) {
      return `${format(start, 'MMM d')} – ${format(end, 'MMM d, yyyy')}`
    }
    return `${format(start, 'MMMM d')} – ${format(end, 'd, yyyy')}`
  }
  return format(date, 'MMMM yyyy')
}

function toolbarSubtitle(view: string) {
  return view === 'month'
    ? 'Events and task deadlines in one place.'
    : 'Tasks assigned to you. Undated tasks are in Weekly planning.'
}

export function CalendarToolbar({
  date, view, onNavigate, onView, searchValue, onSearchChange,
  weeklyPlanningOpen, onToggleWeeklyPlanning, undatedTaskCount,
}: CalendarToolbarProps) {
  return (
    <div className="flex flex-col gap-4 pb-4 md:flex-row md:items-start md:justify-between">
      <div className="flex items-start gap-3">
        <div className="flex items-center gap-1 shrink-0">
          <button type="button" onClick={() => onNavigate('TODAY')} className="btn btn-secondary btn-sm">
            Today
          </button>
          <button
            type="button"
            onClick={() => onNavigate('PREV')}
            className="btn-icon"
            aria-label="Previous period"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('NEXT')}
            className="btn-icon"
            aria-label="Next period"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="min-w-0">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 truncate">
            {formatToolbarTitle(date, view)}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {toolbarSubtitle(view)}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onToggleWeeklyPlanning}
          aria-pressed={weeklyPlanningOpen}
          className={cn(
            'flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition-colors',
            weeklyPlanningOpen
              ? 'bg-brand-600 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600'
          )}
        >
          <CalendarClock className="w-4 h-4" aria-hidden="true" />
          Weekly planning
          {undatedTaskCount > 0 && (
            <span
              className={cn(
                'rounded-full px-1.5 text-xs font-semibold',
                weeklyPlanningOpen ? 'bg-white/20' : 'bg-slate-200 dark:bg-slate-600'
              )}
            >
              {undatedTaskCount}
            </span>
          )}
        </button>

        <div className="relative">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchValue}
            onChange={e => onSearchChange(e.target.value)}
            placeholder="Search"
            aria-label="Search calendar items"
            className="input pl-8 py-1.5 text-sm w-40 md:w-48"
          />
        </div>

        <div className="flex items-center rounded-full bg-slate-100 p-1 dark:bg-slate-700">
          {VIEW_PILLS.map(pill => (
            <button
              key={pill.key}
              type="button"
              onClick={() => onView(pill.key)}
              className={cn(
                'rounded-full px-3 py-1 text-sm font-medium transition-colors',
                view === pill.key
                  ? 'bg-brand-600 text-white'
                  : 'text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-600',
              )}
            >
              {pill.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
