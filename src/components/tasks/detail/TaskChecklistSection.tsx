import { useState } from 'react'
import { ListChecks, Plus, Trash2, Check } from 'lucide-react'
import {
  useTaskChecklist, useAddChecklistItem, useToggleChecklistItem,
  useUpdateChecklistItem, useDeleteChecklistItem,
} from '../../../hooks/useTaskContent'
import { DetailSection } from './DetailSection'
import { cn } from '../../../lib/utils'

export interface TaskChecklistSectionProps {
  taskId: string
}

export function TaskChecklistSection({ taskId }: TaskChecklistSectionProps) {
  const { data: items = [] } = useTaskChecklist(taskId)
  const add = useAddChecklistItem(taskId)
  const toggle = useToggleChecklistItem(taskId)
  const update = useUpdateChecklistItem(taskId)
  const remove = useDeleteChecklistItem(taskId)

  const [draft, setDraft] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editValue, setEditValue] = useState('')

  const done = items.filter(i => i.is_done).length
  const pct = items.length ? Math.round((done / items.length) * 100) : 0

  const commitAdd = () => {
    const title = draft.trim()
    if (!title) return
    add.mutate({ title, sort_order: items.length + 1 })
    setDraft('')
  }

  const commitEdit = (id: string) => {
    const title = editValue.trim()
    if (title) update.mutate({ id, payload: { title } })
    setEditingId(null)
  }

  return (
    <DetailSection
      title="Checklist"
      icon={ListChecks}
      meta={items.length > 0 && (
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {done} of {items.length}
          </span>
          <div className="w-16 h-1.5 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
            <div className="h-full bg-emerald-500 rounded-full transition-all" style={{ width: `${pct}%` }} />
          </div>
        </div>
      )}
    >
      <div className="flex flex-col">
        {items.map(item => (
          <div key={item.id} className="group flex items-center gap-2.5 py-1.5">
            <button
              onClick={() => toggle.mutate({ id: item.id, isDone: !item.is_done })}
              className={cn(
                'w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors',
                item.is_done
                  ? 'bg-emerald-500 border-emerald-500 text-white'
                  : 'border-slate-300 hover:border-brand-500 dark:border-slate-600',
              )}
            >
              {item.is_done && <Check className="w-3 h-3" />}
            </button>

            {editingId === item.id ? (
              <input
                ref={el => el?.focus()}
                value={editValue}
                onChange={e => setEditValue(e.target.value)}
                onBlur={() => commitEdit(item.id)}
                onKeyDown={e => {
                  if (e.key === 'Enter') commitEdit(item.id)
                  if (e.key === 'Escape') setEditingId(null)
                }}
                className="flex-1 min-w-0 bg-transparent text-sm outline-none border-b border-brand-400 text-slate-900 dark:text-slate-100"
              />
            ) : (
              <button
                onClick={() => { setEditingId(item.id); setEditValue(item.title) }}
                className={cn(
                  'flex-1 min-w-0 text-left text-sm truncate',
                  item.is_done
                    ? 'line-through text-slate-400 dark:text-slate-500'
                    : 'text-slate-700 dark:text-slate-200',
                )}
              >
                {item.title}
              </button>
            )}

            <button
              onClick={() => remove.mutate(item.id)}
              title="Remove step"
              className="w-6 h-6 rounded flex items-center justify-center text-slate-300 opacity-0 group-hover:opacity-100 hover:text-red-500 hover:bg-red-50 transition-all shrink-0 dark:text-slate-600 dark:hover:bg-red-950/40"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}

        <div className="flex items-center gap-2.5 py-1.5">
          <Plus className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            value={draft}
            onChange={e => setDraft(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') commitAdd() }}
            onBlur={commitAdd}
            placeholder="Add a step…"
            className="flex-1 min-w-0 bg-transparent text-sm outline-none text-slate-900 placeholder:text-slate-400 dark:text-slate-100"
          />
        </div>
      </div>
    </DetailSection>
  )
}
