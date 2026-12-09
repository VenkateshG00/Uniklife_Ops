import { Layers, Plus, Trash2 } from 'lucide-react'
import { cn } from '../../../lib/utils'
import type { TaskDraft } from './types'

export interface SubtaskRailProps {
  parent: TaskDraft
  subtasks: TaskDraft[]
  /** null = the parent is selected. */
  activeIndex: number | null
  onSelect: (index: number | null) => void
  onAdd: () => void
  onRemove: (index: number) => void
}

/**
 * Left rail listing the parent and its sub-tasks.
 *
 * Only mounts once a sub-task exists — a rail holding a single row would be
 * chrome with no purpose. Below `lg` it becomes a horizontal strip above the
 * composer, because a 230px column leaves nothing for the editor on a phone.
 */
export function SubtaskRail({
  parent, subtasks, activeIndex, onSelect, onAdd, onRemove,
}: SubtaskRailProps) {
  const parentLabel = parent.title.trim() || 'Untitled task'

  return (
    <aside
      aria-label="Task and sub-tasks"
      className="shrink-0 border-slate-100 dark:border-slate-700 lg:w-[230px] lg:border-r
                 border-b lg:border-b-0"
    >
      <div className="flex items-center gap-2 px-4 py-3">
        <Layers className="h-4 w-4 text-brand-600 dark:text-brand-400" aria-hidden="true" />
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          Tasks
        </span>
      </div>

      <div className="flex gap-1 overflow-x-auto px-2 pb-2 lg:flex-col lg:overflow-visible">
        <button
          type="button"
          onClick={() => onSelect(null)}
          aria-current={activeIndex === null}
          className={cn(
            'flex shrink-0 items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm lg:w-full',
            activeIndex === null
              ? 'bg-brand-50 font-semibold text-brand-700 dark:bg-brand-950/40 dark:text-brand-300'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700',
          )}
        >
          <span className="h-2 w-2 shrink-0 rounded-full bg-brand-500" aria-hidden="true" />
          <span className="truncate">{parentLabel}</span>
        </button>

        {subtasks.map((s, i) => (
          <div key={i} className="group flex shrink-0 items-center gap-1 lg:w-full">
            <button
              type="button"
              onClick={() => onSelect(i)}
              aria-current={activeIndex === i}
              className={cn(
                'flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm',
                activeIndex === i
                  ? 'bg-brand-50 font-semibold text-brand-700 dark:bg-brand-950/40 dark:text-brand-300'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700',
              )}
            >
              <span className="h-2 w-2 shrink-0 rounded-full bg-slate-300 dark:bg-slate-600" aria-hidden="true" />
              <span className="truncate">{s.title.trim() || `Sub task ${i + 1}`}</span>
            </button>
            <button
              type="button"
              onClick={() => onRemove(i)}
              aria-label={`Remove ${s.title.trim() || `sub task ${i + 1}`}`}
              className="rounded p-1.5 text-red-500 opacity-0 hover:bg-red-50 group-hover:opacity-100 focus-visible:opacity-100 dark:hover:bg-red-950/40"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ))}

        <button
          type="button"
          onClick={onAdd}
          className="flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-dashed
                     border-slate-300 px-2.5 py-2 text-sm text-slate-500 hover:border-slate-400
                     hover:text-slate-700 lg:w-full dark:border-slate-600 dark:text-slate-400
                     dark:hover:text-slate-200"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Add Sub Task
        </button>
      </div>
    </aside>
  )
}
