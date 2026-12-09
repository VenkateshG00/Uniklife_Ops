import { useState } from 'react'
import { GitBranch, Plus, Trash2, Check, Clock } from 'lucide-react'
import { useSubtasks, useCreateSubtask, useUpdateTaskStatus, useUpdateTaskFromOrg, useDeleteTask } from '../../../hooks/useTasks'
import { DetailSection } from './DetailSection'
import { cn, formatDate, isOverdue } from '../../../lib/utils'

const PRIORITY_DOT: Record<string, string> = {
  critical: 'bg-red-500',
  high: 'bg-orange-500',
  medium: 'bg-amber-400',
  low: 'bg-slate-300 dark:bg-slate-600',
}

function initials(name?: string | null) {
  if (!name) return '?'
  const parts = name.trim().split(/\s+/)
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()
}

export interface TaskSubtasksSectionProps {
  taskId: string
  /** Opens a sub-task in this same panel. */
  onOpenTask?: (id: string) => void
}

export function TaskSubtasksSection({ taskId, onOpenTask }: TaskSubtasksSectionProps) {
  const { data: subtasks = [] } = useSubtasks(taskId)
  const create = useCreateSubtask(taskId)
  const setStatus = useUpdateTaskStatus('')
  const update = useUpdateTaskFromOrg()
  const remove = useDeleteTask('')

  const [draft, setDraft] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editValue, setEditValue] = useState('')

  const rows = subtasks as any[]
  const done = rows.filter(t => t.status === 'completed').length
  const pct = rows.length ? Math.round((done / rows.length) * 100) : 0

  const commitAdd = () => {
    const title = draft.trim()
    if (!title) return
    create.mutate({ title, status: 'pending', priority: 'medium' })
    setDraft('')
  }

  const commitEdit = (id: string) => {
    const title = editValue.trim()
    if (title) update.mutate({ id, title })
    setEditingId(null)
  }

  return (
    <DetailSection
      title="Sub-tasks"
      icon={GitBranch}
      meta={rows.length > 0 && (
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {done} of {rows.length}
          </span>
          <div className="w-16 h-1.5 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
            <div className="h-full bg-emerald-500 rounded-full transition-all" style={{ width: `${pct}%` }} />
          </div>
        </div>
      )}
    >
      <div className="flex flex-col">
        {rows.map(sub => {
          const complete = sub.status === 'completed'
          const late = !complete && sub.deadline && isOverdue(sub.deadline)

          return (
            <div key={sub.id} className="group flex items-center gap-2.5 py-1.5">
              <button
                onClick={() => setStatus.mutate({ id: sub.id, status: complete ? 'pending' : 'completed' })}
                title={complete ? 'Mark as pending' : 'Mark as complete'}
                className={cn(
                  'w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-colors',
                  complete
                    ? 'bg-emerald-500 border-emerald-500 text-white'
                    : 'border-slate-300 hover:border-brand-500 dark:border-slate-600',
                )}
              >
                {complete && <Check className="w-2.5 h-2.5" />}
              </button>

              <span className={cn('w-1.5 h-1.5 rounded-full shrink-0', PRIORITY_DOT[sub.priority] ?? PRIORITY_DOT.medium)} />

              {editingId === sub.id ? (
                <input
                  ref={el => el?.focus()}
                  value={editValue}
                  onChange={e => setEditValue(e.target.value)}
                  onBlur={() => commitEdit(sub.id)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') commitEdit(sub.id)
                    if (e.key === 'Escape') setEditingId(null)
                  }}
                  className="flex-1 min-w-0 bg-transparent text-sm outline-none border-b border-brand-400 text-slate-900 dark:text-slate-100"
                />
              ) : (
                <button
                  onClick={() => onOpenTask?.(sub.id)}
                  onDoubleClick={() => { setEditingId(sub.id); setEditValue(sub.title) }}
                  title="Open sub-task — double-click to rename"
                  className={cn(
                    'flex-1 min-w-0 text-left text-sm truncate hover:text-brand-700 dark:hover:text-brand-300 transition-colors',
                    complete
                      ? 'line-through text-slate-400 dark:text-slate-500'
                      : 'text-slate-700 dark:text-slate-200',
                  )}
                >
                  {sub.title}
                </button>
              )}

              {sub.deadline && (
                <span className={cn(
                  'hidden sm:inline-flex items-center gap-1 text-[11px] shrink-0',
                  late ? 'text-red-500 font-semibold' : 'text-slate-400',
                )}>
                  <Clock className="w-3 h-3" />
                  {late ? 'Overdue' : formatDate(sub.deadline)}
                </span>
              )}

              {sub.profiles?.full_name && (
                <span
                  title={sub.profiles.full_name}
                  className="w-5 h-5 rounded-full bg-slate-400 text-white text-[9px] font-bold flex items-center justify-center shrink-0 dark:bg-slate-600"
                >
                  {initials(sub.profiles.full_name)}
                </span>
              )}

              <button
                onClick={() => remove.mutate(sub.id)}
                title="Move sub-task to trash"
                className="w-6 h-6 rounded flex items-center justify-center text-slate-300 opacity-0 group-hover:opacity-100 hover:text-red-500 hover:bg-red-50 transition-all shrink-0 dark:text-slate-600 dark:hover:bg-red-950/40"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )
        })}

        <div className="flex items-center gap-2.5 py-1.5">
          <Plus className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            value={draft}
            onChange={e => setDraft(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') commitAdd()
              if (e.key === 'Escape') setDraft('')
            }}
            onBlur={commitAdd}
            placeholder="Add a sub-task…"
            className="flex-1 min-w-0 bg-transparent text-sm outline-none text-slate-900 placeholder:text-slate-400 dark:text-slate-100"
          />
        </div>
      </div>
    </DetailSection>
  )
}
