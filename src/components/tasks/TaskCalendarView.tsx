import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import {
  startOfMonth, endOfMonth, startOfWeek, endOfWeek, eachDayOfInterval,
  format, isSameMonth, isToday, parseISO, isSameDay, addMonths, subMonths,
} from 'date-fns'
import { cn } from '../../lib/utils'

interface CalendarTask {
  id: string
  title: string
  status: string
  priority: string
  deadline?: string | null
}

interface Props {
  tasks: CalendarTask[]
  isLoading?: boolean
  onOpenTask?: (task: CalendarTask) => void
}

const PRIORITY_DOT: Record<string, string> = {
  critical: 'bg-red-500',
  high: 'bg-orange-500',
  medium: 'bg-blue-500',
  low: 'bg-slate-400',
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export function TaskCalendarView({ tasks, isLoading, onOpenTask }: Props) {
  const [currentMonth, setCurrentMonth] = useState(new Date())

  const calendarDays = useMemo(() => {
    const monthStart = startOfMonth(currentMonth)
    const monthEnd = endOfMonth(currentMonth)
    const calStart = startOfWeek(monthStart)
    const calEnd = endOfWeek(monthEnd)
    return eachDayOfInterval({ start: calStart, end: calEnd })
  }, [currentMonth])

  const tasksByDate = useMemo(() => {
    const map = new Map<string, CalendarTask[]>()
    for (const t of tasks) {
      if (!t.deadline) continue
      const key = format(parseISO(t.deadline), 'yyyy-MM-dd')
      const existing = map.get(key) ?? []
      existing.push(t)
      map.set(key, existing)
    }
    return map
  }, [tasks])

  if (isLoading) {
    return <div className="text-center py-16 text-slate-400 text-sm">Loading calendar…</div>
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 dark:bg-slate-800 dark:border-slate-700 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-700">
        <button
          onClick={() => setCurrentMonth(m => subMonths(m, 1))}
          className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500"
          aria-label="Previous month"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <div className="flex items-center gap-3">
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
            {format(currentMonth, 'MMMM yyyy')}
          </h3>
          <button
            onClick={() => setCurrentMonth(new Date())}
            className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-brand-50 text-brand-700 hover:bg-brand-100 dark:bg-brand-950/40 dark:text-brand-300"
          >
            Today
          </button>
        </div>
        <button
          onClick={() => setCurrentMonth(m => addMonths(m, 1))}
          className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500"
          aria-label="Next month"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Weekday headers */}
      <div className="grid grid-cols-7 border-b border-slate-100 dark:border-slate-700">
        {WEEKDAYS.map(d => (
          <div key={d} className="text-center text-[11px] font-semibold text-slate-500 dark:text-slate-400 py-2 uppercase tracking-wide">
            {d}
          </div>
        ))}
      </div>

      {/* Days grid */}
      <div className="grid grid-cols-7">
        {calendarDays.map((day, i) => {
          const key = format(day, 'yyyy-MM-dd')
          const dayTasks = tasksByDate.get(key) ?? []
          const inMonth = isSameMonth(day, currentMonth)
          const today = isToday(day)

          return (
            <div
              key={i}
              className={cn(
                'min-h-[80px] sm:min-h-[100px] border-b border-r border-slate-50 dark:border-slate-700/50 p-1',
                !inMonth && 'bg-slate-50/50 dark:bg-slate-900/30',
                today && 'bg-brand-50/40 dark:bg-brand-950/20',
              )}
            >
              <span className={cn(
                'inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-medium mb-0.5',
                today
                  ? 'bg-brand-600 text-white'
                  : inMonth
                    ? 'text-slate-700 dark:text-slate-300'
                    : 'text-slate-400 dark:text-slate-600',
              )}>
                {format(day, 'd')}
              </span>
              <div className="space-y-0.5">
                {dayTasks.slice(0, 3).map(t => (
                  <button
                    key={t.id}
                    onClick={() => onOpenTask?.(t)}
                    className={cn(
                      'w-full text-left text-[10px] sm:text-[11px] leading-tight px-1.5 py-0.5 rounded truncate',
                      'hover:ring-1 hover:ring-brand-300 dark:hover:ring-brand-600 transition-all',
                      t.status === 'completed'
                        ? 'bg-emerald-50 text-emerald-700 line-through dark:bg-emerald-950/30 dark:text-emerald-400'
                        : 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300',
                    )}
                  >
                    <span className={cn('inline-block w-1.5 h-1.5 rounded-full mr-1 align-middle', PRIORITY_DOT[t.priority] ?? 'bg-slate-400')} />
                    {t.title}
                  </button>
                ))}
                {dayTasks.length > 3 && (
                  <span className="text-[10px] text-slate-400 pl-1">+{dayTasks.length - 3} more</span>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
