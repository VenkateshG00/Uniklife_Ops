import { Plus } from 'lucide-react'
import { cn } from '../../lib/utils'
import type { EventTask } from '../../types'

export interface UndatedTask extends Pick<EventTask, 'id' | 'title' | 'category' | 'priority'> {
  color: string
}

export interface WeeklyPlanningPanelProps {
  tasks: UndatedTask[]
  onOpenTask: (id: string) => void
  onAddTask: () => void
}

const PRIORITY_LABEL: Record<string, string> = {
  critical: 'Critical',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
}

/**
 * The reference design's "Weekly planning" toggle shows undated tasks
 * assigned to the signed-in user — ones with no deadline, which never
 * appear on the Day/Week/Month grid itself (calendarAdapters.ts only ever
 * places a task on a specific day via its deadline). This panel is the one
 * place those tasks are visible at all on this page; clicking one opens the
 * existing quick-view drawer, where the deadline chip already supports
 * setting a date (see PropertyChips.tsx) — reused rather than building a
 * second, parallel way to schedule a task.
 */
export function WeeklyPlanningPanel({ tasks, onOpenTask, onAddTask }: WeeklyPlanningPanelProps) {
  return (
    <div data-testid="weekly-planning-panel" className="mb-4 rounded-xl border border-slate-200 dark:border-slate-700 p-3">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
          Weekly planning — undated tasks
        </h3>
        <button
          type="button"
          onClick={onAddTask}
          className="flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" /> Add task
        </button>
      </div>

      {tasks.length === 0 ? (
        <p className="text-sm text-slate-400 py-2">
          Nothing undated right now — every task you own has a deadline.
        </p>
      ) : (
        <ul className="flex flex-col gap-1">
          {tasks.map(task => (
            <li key={task.id}>
              <button
                type="button"
                onClick={() => onOpenTask(task.id)}
                className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm
                  hover:bg-slate-50 dark:hover:bg-slate-700/60"
              >
                <span
                  className="h-1.5 w-1.5 shrink-0 rounded-full"
                  style={{ backgroundColor: task.color }}
                  aria-hidden="true"
                />
                <span className="truncate flex-1 text-slate-700 dark:text-slate-200">{task.title}</span>
                <span
                  className={cn(
                    'shrink-0 text-xs font-medium px-1.5 py-0.5 rounded',
                    task.priority === 'critical' || task.priority === 'high'
                      ? 'bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-400'
                      : 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400'
                  )}
                >
                  {PRIORITY_LABEL[task.priority] ?? task.priority}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
