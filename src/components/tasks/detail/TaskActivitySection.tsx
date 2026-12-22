import { History, ArrowRight } from 'lucide-react'
import { useTaskActivity } from '../../../hooks/useTaskActivity'
import { timeAgo } from '../../../lib/utils'
import { cn } from '../../../lib/utils'
import { DetailSection } from './DetailSection'

const ACTION_STYLES: Record<string, { dot: string; label?: string }> = {
  created:   { dot: 'bg-emerald-500' },
  completed: { dot: 'bg-emerald-500' },
  updated:   { dot: 'bg-blue-500' },
  assigned:  { dot: 'bg-purple-500' },
  commented: { dot: 'bg-amber-500' },
  deleted:   { dot: 'bg-red-500' },
  restored:  { dot: 'bg-teal-500' },
}

function actionStyle(action: string) {
  const lower = action.toLowerCase()
  for (const [key, style] of Object.entries(ACTION_STYLES)) {
    if (lower.includes(key)) return style
  }
  return { dot: 'bg-slate-400' }
}

const FIELD_LABELS: Record<string, string> = {
  status: 'Status',
  priority: 'Priority',
  assigned_to_id: 'Assignee',
  due_date: 'Due date',
  title: 'Title',
  description: 'Description',
  project_id: 'Project',
  category: 'Category',
  estimated_minutes: 'Estimate',
}

function fieldLabel(field: string | null) {
  if (!field) return null
  return FIELD_LABELS[field] ?? field.replace(/_/g, ' ')
}

export function TaskActivitySection({ taskId }: { taskId: string }) {
  const { data: items = [], isLoading } = useTaskActivity(taskId)

  return (
    <DetailSection title="Activity" icon={History} count={items.length} defaultOpen={false}>
      {isLoading && (
        <p className="text-xs text-slate-400 py-3 text-center">Loading activity…</p>
      )}

      {!isLoading && items.length === 0 && (
        <p className="text-xs text-slate-400 py-4 text-center">No activity recorded yet</p>
      )}

      {!isLoading && items.length > 0 && (
        <div className="relative pl-4 space-y-0">
          <div className="absolute left-[7px] top-2 bottom-2 w-px bg-slate-200 dark:bg-slate-700" />
          {items.map(item => {
            const style = actionStyle(item.action)
            const field = fieldLabel(item.field_changed)
            return (
              <div key={item.id} className="relative flex items-start gap-3 py-2">
                <div className={cn('w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ring-2 ring-white dark:ring-slate-800 z-10', style.dot)} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-snug">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {item.actor_name}
                    </span>
                    {' '}{item.action}
                    {field && (
                      <span className="text-slate-500 dark:text-slate-400"> {field}</span>
                    )}
                  </p>
                  {item.old_value && item.new_value && (
                    <p className="flex items-center gap-1.5 mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      <span className="line-through">{item.old_value}</span>
                      <ArrowRight className="w-3 h-3 shrink-0" />
                      <span className="font-medium text-slate-700 dark:text-slate-300">{item.new_value}</span>
                    </p>
                  )}
                  {!item.old_value && item.new_value && (
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      → <span className="font-medium text-slate-700 dark:text-slate-300">{item.new_value}</span>
                    </p>
                  )}
                  <p className="text-[11px] text-slate-400 mt-0.5">{timeAgo(item.created_at)}</p>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </DetailSection>
  )
}
