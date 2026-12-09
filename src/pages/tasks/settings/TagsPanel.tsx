import { useState } from 'react'
import { Tag, Plus, Trash2, Pencil, Loader2 } from 'lucide-react'
import { PanelHeader, EmptyState } from './PanelShell'
import { NewCategoryModal } from './NewCategoryModal'
import type { ColorEntityDraft } from './types'
import {
  useTaskTags, useCreateTaskTag, useUpdateTaskTag, useDeleteTaskTag,
} from '../../../hooks/useTaskAdmin'
import type { TaskTag } from '../../../types'

export function TagsPanel() {
  const { data: tags = [], isLoading } = useTaskTags()
  const create = useCreateTaskTag()
  const update = useUpdateTaskTag()
  const remove = useDeleteTaskTag()

  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<TaskTag | null>(null)

  const nextOrder = tags.length ? Math.max(...tags.map(t => t.sort_order)) + 1 : 1

  // task_tags has no is_system column — never send one.
  const submitNew = (draft: ColorEntityDraft) =>
    create.mutate({
      name: draft.name,
      description: draft.description ?? null,
      color: draft.color,
      sort_order: nextOrder,
    })

  const submitEdit = (draft: ColorEntityDraft) => {
    if (!editing) return
    update.mutate({
      id: editing.id,
      payload: {
        name: draft.name,
        description: draft.description ?? null,
        color: draft.color,
      },
    })
  }

  return (
    <>
      <PanelHeader
        icon={Tag}
        title="Tags Settings"
        subtitle="Create and configure workspace tags"
        action={
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="btn bg-brand-600 text-white hover:bg-brand-700"
          >
            <Plus className="w-4 h-4" /> Add Tag
          </button>
        }
      />

      <div className="pt-6">
        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-slate-400 dark:text-slate-500">
            <Loader2 className="w-5 h-5 animate-spin" /> Loading tags…
          </div>
        ) : tags.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700">
            <EmptyState icon={Tag} title="No tags found" description="Add a new tag to get started." />
          </div>
        ) : (
          <ul className="rounded-xl border border-slate-200 dark:border-slate-700 divide-y divide-slate-100 dark:divide-slate-700">
            {tags.map(t => (
              <li key={t.id} className="px-4 py-3 flex items-center gap-3">
                <span
                  className="badge shrink-0"
                  style={{ backgroundColor: `${t.color}1a`, color: t.color }}
                >
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: t.color }} />
                  {t.name}
                </span>
                {t.description && (
                  <span className="text-xs text-slate-500 dark:text-slate-400 truncate min-w-0">
                    {t.description}
                  </span>
                )}
                <span className="flex-1" />
                <button
                  type="button"
                  aria-label={`Edit ${t.name}`}
                  onClick={() => setEditing(t)}
                  className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${t.name}`}
                  disabled={remove.isPending}
                  onClick={() => remove.mutate(t.id)}
                  className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 disabled:opacity-50"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <NewCategoryModal
        open={adding}
        onClose={() => setAdding(false)}
        onSubmit={submitNew}
        pending={create.isPending}
        title="New Tag"
        entityLabel="Tag"
        namePlaceholder="e.g. Urgent, Client, Follow-up"
        submitLabel="Add Tag"
        showDescription
      />

      {editing && (
        <NewCategoryModal
          key={editing.id}
          open
          onClose={() => setEditing(null)}
          onSubmit={submitEdit}
          pending={update.isPending}
          initial={{
            name: editing.name,
            description: editing.description ?? '',
            color: editing.color,
          }}
          title="Edit Tag"
          entityLabel="Tag"
          namePlaceholder="e.g. Urgent, Client, Follow-up"
          submitLabel="Save Tag"
          showDescription
        />
      )}
    </>
  )
}
