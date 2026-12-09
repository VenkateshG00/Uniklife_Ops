import { useState } from 'react'
import { Layers, Plus, Trash2, Pencil, Loader2 } from 'lucide-react'
import { cn } from '../../../lib/utils'
import { ReorderHandle, moveInList } from '../../../components/ui/ReorderHandle'
import { PanelHeader } from './PanelShell'
import { NewCategoryModal } from './NewCategoryModal'
import { slugify, type ColorEntityDraft } from './types'
import {
  useTaskPriorities, useCreateTaskPriority,
  useUpdateTaskPriority, useDeleteTaskPriority, useReorderTaskPriorities,
} from '../../../hooks/useTaskAdmin'
import type { TaskPriority } from '../../../types'

export function PriorityPanel() {
  const { data: priorities = [], isLoading } = useTaskPriorities()
  const create = useCreateTaskPriority()
  const update = useUpdateTaskPriority()
  const remove = useDeleteTaskPriority()
  const reorder = useReorderTaskPriorities()

  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<TaskPriority | null>(null)
  const [dragId, setDragId] = useState<string | null>(null)

  const nextOrder = priorities.length
    ? Math.max(...priorities.map(p => p.sort_order)) + 1
    : 1

  const submitNew = (draft: ColorEntityDraft) =>
    create.mutate({
      name: draft.name,
      slug: slugify(draft.name),
      color: draft.color,
      sort_order: nextOrder,
    })

  const submitEdit = (draft: ColorEntityDraft) => {
    if (!editing) return
    // Slug is the join key to event_tasks.priority, so renaming a system level
    // must not repoint it. Only user-created levels get a regenerated slug.
    update.mutate({
      id: editing.id,
      payload: editing.is_system
        ? { name: draft.name, color: draft.color }
        : { name: draft.name, color: draft.color, slug: slugify(draft.name) },
    })
  }

  const drop = (targetId: string) => {
    if (!dragId || dragId === targetId) { setDragId(null); return }
    const from = priorities.findIndex(p => p.id === dragId)
    const to = priorities.findIndex(p => p.id === targetId)
    setDragId(null)
    if (from < 0 || to < 0) return
    const next = [...priorities]
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved)
    reorder.mutate(next.map(p => p.id))
  }

  return (
    <>
      <PanelHeader
        icon={Layers}
        title="Priority Settings"
        subtitle="Priority levels & visual branding"
        action={
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="btn bg-brand-600 text-white hover:bg-brand-700"
          >
            <Plus className="w-4 h-4" /> Add Priority
          </button>
        }
      />

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-slate-400 dark:text-slate-500">
          <Loader2 className="w-5 h-5 animate-spin" /> Loading priorities…
        </div>
      ) : (
        <ul className="pt-6 flex flex-col gap-3">
          {priorities.map((p, i) => (
            // Drag listeners are a mouse affordance; the keyboard path is the
            // ReorderHandle below (Alt+Arrow), so they need no key equivalent.
            // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
            <li
              key={p.id}
              draggable
              onDragStart={() => setDragId(p.id)}
              onDragOver={e => e.preventDefault()}
              onDrop={() => drop(p.id)}
              className={cn(
                'rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-3 flex items-center gap-3',
                dragId === p.id && 'opacity-50',
                reorder.isPending && 'pointer-events-none opacity-70',
              )}
            >
              <ReorderHandle
                label={p.name}
                canMoveUp={i > 0}
                canMoveDown={i < priorities.length - 1}
                disabled={reorder.isPending}
                onMove={dir => reorder.mutate(
                  moveInList(priorities.map(x => x.id), p.id, dir),
                )}
              />
              <span
                className="badge shrink-0"
                style={{ backgroundColor: `${p.color}1a`, color: p.color }}
              >
                {p.name}
              </span>
              <span className="flex-1" />
              {p.is_system ? (
                <>
                  <button
                    type="button"
                    aria-label={`Edit ${p.name}`}
                    onClick={() => setEditing(p)}
                    className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <span className="text-xs text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-700/50 rounded-lg px-2.5 py-1">
                    System Default
                  </span>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    aria-label={`Edit ${p.name}`}
                    onClick={() => setEditing(p)}
                    className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${p.name}`}
                    disabled={remove.isPending}
                    onClick={() => remove.mutate(p.id)}
                    className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 disabled:opacity-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}

      <NewCategoryModal
        open={adding}
        onClose={() => setAdding(false)}
        onSubmit={submitNew}
        pending={create.isPending}
        title="New Priority"
        entityLabel="Priority"
        namePlaceholder="e.g. Critical, Blocker"
        submitLabel="Add Priority"
      />

      {editing && (
        <NewCategoryModal
          key={editing.id}
          open
          onClose={() => setEditing(null)}
          onSubmit={submitEdit}
          pending={update.isPending}
          initial={{ name: editing.name, color: editing.color }}
          title="Edit Priority"
          entityLabel="Priority"
          namePlaceholder="e.g. Critical, Blocker"
          submitLabel="Save Priority"
        />
      )}
    </>
  )
}
