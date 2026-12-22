import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertTriangle, CalendarDays, Clock, CheckCircle2,
  ArrowRight, ListChecks, TrendingUp,
} from 'lucide-react'
import { format, isToday, isTomorrow, differenceInDays, isPast } from 'date-fns'
import { cn } from '../../lib/utils'

interface Task {
  id: string
  title: string
  status: string
  priority?: string | null
  deadline?: string | null
  assigned_to_id?: string | null
  events?: { title: string } | null
}

const priorityColor: Record<string, string> = {
  critical: 'bg-red-500',
  high: 'bg-orange-400',
  medium: 'bg-yellow-400',
  low: 'bg-slate-300 dark:bg-slate-600',
}

function deadlineLabel(d: string): string {
  const date = new Date(d)
  if (isPast(date) && !isToday(date)) return 'Overdue'
  if (isToday(date)) return 'Today'
  if (isTomorrow(date)) return 'Tomorrow'
  const days = differenceInDays(date, new Date())
  if (days <= 7) return `${days}d left`
  return format(date, 'MMM d')
}

function deadlineTone(d: string): string {
  const date = new Date(d)
  if (isPast(date) && !isToday(date)) return 'text-red-600 dark:text-red-400'
  if (isToday(date)) return 'text-amber-600 dark:text-amber-400'
  return 'text-slate-500 dark:text-slate-400'
}

function TaskRow({ task }: { task: Task }) {
  const navigate = useNavigate()
  return (
    <button
      onClick={() => navigate('/tasks')}
      className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors text-left group"
    >
      <span className={cn('w-2 h-2 rounded-full shrink-0', priorityColor[task.priority ?? 'medium'])} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">{task.title}</p>
        {task.events?.title && (
          <p className="text-[11px] text-slate-400 dark:text-slate-500 truncate">{task.events.title}</p>
        )}
      </div>
      {task.deadline && (
        <span className={cn('text-xs font-semibold shrink-0', deadlineTone(task.deadline))}>
          {deadlineLabel(task.deadline)}
        </span>
      )}
    </button>
  )
}

export interface TaskWidgetsProps {
  tasks: Task[]
  userId?: string | null
  scope: 'mine' | 'team'
}

export function TaskWidgets({ tasks, userId, scope }: TaskWidgetsProps) {
  const navigate = useNavigate()

  const { overdue, dueToday, upcoming, highPriority, completedThisWeek } = useMemo(() => {
    const now = new Date()
    const scoped = scope === 'mine'
      ? tasks.filter(t => t.assigned_to_id === userId)
      : tasks

    const open = scoped.filter(t => !['completed', 'cancelled'].includes(t.status))
    const ov = open.filter(t => t.deadline && isPast(new Date(t.deadline)) && !isToday(new Date(t.deadline)))
    const today = open.filter(t => t.deadline && isToday(new Date(t.deadline)))
    const up = open
      .filter(t => t.deadline && !isPast(new Date(t.deadline)) && !isToday(new Date(t.deadline)))
      .sort((a, b) => new Date(a.deadline!).getTime() - new Date(b.deadline!).getTime())
      .slice(0, 5)
    const high = open.filter(t => t.priority === 'critical' || t.priority === 'high').slice(0, 5)

    const weekAgo = new Date(now.getTime() - 7 * 86400_000)
    const done = scoped.filter(
      t => t.status === 'completed' && t.deadline && new Date(t.deadline) >= weekAgo
    ).length

    return { overdue: ov, dueToday: today, upcoming: up, highPriority: high, completedThisWeek: done }
  }, [tasks, userId, scope])

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
      {/* Overdue */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-100 dark:border-slate-700">
          <AlertTriangle className="w-4 h-4 text-red-500" />
          <span className="text-sm font-bold text-slate-800 dark:text-slate-200">Overdue</span>
          <span className="ml-auto text-xs font-bold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 px-2 py-0.5 rounded-full">
            {overdue.length}
          </span>
        </div>
        <div className="max-h-48 overflow-y-auto divide-y divide-slate-50 dark:divide-slate-700/50">
          {overdue.length === 0 && (
            <p className="text-xs text-slate-400 text-center py-6">All caught up</p>
          )}
          {overdue.slice(0, 5).map(t => <TaskRow key={t.id} task={t} />)}
        </div>
        {overdue.length > 5 && (
          <button onClick={() => navigate('/tasks')} className="w-full flex items-center justify-center gap-1 py-2 text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline border-t border-slate-100 dark:border-slate-700">
            View all {overdue.length} <ArrowRight className="w-3 h-3" />
          </button>
        )}
      </div>

      {/* Due today */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-100 dark:border-slate-700">
          <CalendarDays className="w-4 h-4 text-amber-500" />
          <span className="text-sm font-bold text-slate-800 dark:text-slate-200">Due Today</span>
          <span className="ml-auto text-xs font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded-full">
            {dueToday.length}
          </span>
        </div>
        <div className="max-h-48 overflow-y-auto divide-y divide-slate-50 dark:divide-slate-700/50">
          {dueToday.length === 0 && (
            <p className="text-xs text-slate-400 text-center py-6">Nothing due today</p>
          )}
          {dueToday.slice(0, 5).map(t => <TaskRow key={t.id} task={t} />)}
        </div>
      </div>

      {/* Upcoming deadlines */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-100 dark:border-slate-700">
          <Clock className="w-4 h-4 text-brand-500" />
          <span className="text-sm font-bold text-slate-800 dark:text-slate-200">Upcoming</span>
          <span className="ml-auto text-xs font-bold text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-950/40 px-2 py-0.5 rounded-full">
            {upcoming.length}
          </span>
        </div>
        <div className="max-h-48 overflow-y-auto divide-y divide-slate-50 dark:divide-slate-700/50">
          {upcoming.length === 0 && (
            <p className="text-xs text-slate-400 text-center py-6">No upcoming deadlines</p>
          )}
          {upcoming.map(t => <TaskRow key={t.id} task={t} />)}
        </div>
      </div>

      {/* This week stats */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-100 dark:border-slate-700">
          <TrendingUp className="w-4 h-4 text-emerald-500" />
          <span className="text-sm font-bold text-slate-800 dark:text-slate-200">This Week</span>
        </div>
        <div className="p-4 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">{completedThisWeek}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Tasks completed</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-50 dark:bg-red-950/40 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-red-500" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">{highPriority.length}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">High/critical open</p>
            </div>
          </div>
          <button
            onClick={() => navigate('/tasks')}
            className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-700/50 text-xs font-semibold text-brand-600 dark:text-brand-400 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
          >
            <ListChecks className="w-3.5 h-3.5" /> Open task board
          </button>
        </div>
      </div>
    </div>
  )
}
