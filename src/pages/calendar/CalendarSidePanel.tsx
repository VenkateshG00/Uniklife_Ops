import { useEffect, useState } from 'react'
import {
  addDays,
  addMonths,
  endOfMonth,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns'
import { ChevronLeft, ChevronRight, Plus, RefreshCw } from 'lucide-react'

import { cn } from '../../lib/utils'

/**
 * Left-rail companion to CalendarPage's main grid (Phase 5 redesign).
 * Presentational + interactive only — no Supabase calls, no routing. The
 * mini date-picker tracks its own visible month independently of
 * `activeDate` (so stepping months with the arrows doesn't jump the main
 * calendar), but re-syncs from `activeDate` when it changes externally
 * (e.g. the header's own prev/next or a "today" button).
 */

export interface CalendarLayer {
  id: string
  label: string
  color: string
  count: number
  checked: boolean
  /** true for layers with no real data source yet (leave, shifts, holidays,
      birthdays, anniversaries) — render these as visibly disabled/greyed
      with a small "Coming soon" tag, not as fake-functional toggles. */
  comingSoon?: boolean
}

export interface CalendarSidePanelProps {
  activeDate: Date
  onNavigate: (date: Date) => void
  onCreateTask: () => void
  layers: CalendarLayer[]
  onToggleLayer: (id: string) => void
  lastSyncedLabel?: string
}

const WEEKDAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

function buildMonthGrid(visibleMonth: Date): Date[] {
  const firstOfMonth = startOfMonth(visibleMonth)
  const lastOfMonth = endOfMonth(visibleMonth)
  const gridStart = startOfWeek(firstOfMonth)
  const gridEnd = startOfWeek(addDays(lastOfMonth, 7))
  const days: Date[] = []
  for (let day = gridStart; day < gridEnd; day = addDays(day, 1)) {
    days.push(day)
  }
  return days
}

export function CalendarSidePanel({
  activeDate,
  onNavigate,
  onCreateTask,
  layers,
  onToggleLayer,
  lastSyncedLabel,
}: CalendarSidePanelProps) {
  const [visibleMonth, setVisibleMonth] = useState(() => startOfMonth(activeDate))

  // Re-sync the mini-calendar's month when activeDate's month changes from
  // outside (header prev/next, "today" button) without clobbering the
  // user's own in-progress month stepping on every re-render.
  useEffect(() => {
    setVisibleMonth((current) => {
      if (isSameMonth(current, activeDate)) return current
      return startOfMonth(activeDate)
    })
  }, [activeDate])

  const days = buildMonthGrid(visibleMonth)

  return (
    <aside className="flex flex-col gap-5 w-full lg:w-64 shrink-0">
      <button
        type="button"
        onClick={onCreateTask}
        className="btn btn-primary w-full justify-center rounded-full"
      >
        <Plus className="w-4 h-4" aria-hidden="true" />
        Create task
      </button>

      <div className="card p-3">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {format(visibleMonth, 'MMMM yyyy')}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setVisibleMonth((month) => subMonths(month, 1))}
              className="btn-icon"
              aria-label="Previous month"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setVisibleMonth((month) => addMonths(month, 1))}
              className="btn-icon"
              aria-label="Next month"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-y-1 text-center">
          {WEEKDAY_LABELS.map((label, index) => (
            <span
              key={`${label}-${index}`}
              className="text-[11px] font-medium text-slate-400 dark:text-slate-500"
            >
              {label}
            </span>
          ))}
          {days.map((day) => {
            const inCurrentMonth = isSameMonth(day, visibleMonth)
            const isActive = isSameDay(day, activeDate)
            const isCurrentDay = isToday(day)
            return (
              <button
                key={day.toISOString()}
                type="button"
                onClick={() => onNavigate(day)}
                aria-label={format(day, 'EEEE, MMMM d, yyyy')}
                aria-current={isActive ? 'date' : undefined}
                className={cn(
                  'mx-auto flex h-7 w-7 items-center justify-center rounded-full text-xs transition-colors',
                  !inCurrentMonth && 'text-slate-300 dark:text-slate-600',
                  inCurrentMonth && !isActive && !isCurrentDay && 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700',
                  isCurrentDay && !isActive && 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900',
                  isActive && 'bg-brand-600 text-white hover:bg-brand-700',
                )}
              >
                {format(day, 'd')}
              </button>
            )
          })}
        </div>
      </div>

      <div className="card p-3">
        <h3 className="section-title text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400 mb-2">
          CALENDARS
        </h3>
        <ul className="flex flex-col gap-2">
          {layers.map((layer) => {
            const checkboxId = `calendar-layer-${layer.id}`
            return (
              <li key={layer.id} className="flex items-center gap-2">
                <input
                  id={checkboxId}
                  type="checkbox"
                  checked={layer.checked}
                  disabled={layer.comingSoon}
                  onChange={() => onToggleLayer(layer.id)}
                  className="rounded border-slate-300 dark:border-slate-600 disabled:cursor-not-allowed"
                />
                <label
                  htmlFor={checkboxId}
                  className={cn(
                    'flex flex-1 items-center gap-2 text-sm min-w-0',
                    layer.comingSoon
                      ? 'text-slate-400 dark:text-slate-500 cursor-not-allowed'
                      : 'text-slate-700 dark:text-slate-200 cursor-pointer',
                  )}
                >
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: layer.color }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{layer.label}</span>
                  {layer.comingSoon && (
                    <span className="badge-pending px-1.5 py-0.5 rounded text-[10px] font-medium shrink-0">
                      Coming soon
                    </span>
                  )}
                </label>
                <span className="text-xs text-slate-400 dark:text-slate-500 shrink-0">
                  {layer.count}
                </span>
              </li>
            )
          })}
        </ul>
      </div>

      {lastSyncedLabel && (
        <div className="flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-500 px-1">
          <RefreshCw className="w-3 h-3" aria-hidden="true" />
          <span>Live workspace data · {lastSyncedLabel}</span>
        </div>
      )}
    </aside>
  )
}
