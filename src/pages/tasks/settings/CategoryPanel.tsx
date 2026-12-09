import { useState } from 'react'
import { FolderOpen, Plus, Trash2, Pencil, Loader2 } from 'lucide-react'
import { PanelHeader, EmptyState } from './PanelShell'
import { NewCategoryModal } from './NewCategoryModal'
import type { ColorEntityDraft } from './types'
import {
  useTaskCategories, useCreateTaskCategory,
  useUpdateTaskCategory, useDeleteTaskCategory,
} from '../../../hooks/useTaskAdmin'
import type { TaskCategory } from '../../../types'

export function CategoryPanel() {
  const { data: categories = [], isLoading } = useTaskCategories()
  const create = useCreateTaskCategory()
  const update = useUpdateTaskCategory()
  const remove = useDeleteTaskCategory()

  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<TaskCategory | null>(null)

  const nextOrder = categories.length
    ? Math.max(...categories.map(c => c.sort_order)) + 1
    : 1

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
        icon={FolderOpen}
        title="Category Settings"
        subtitle="Organise tasks into categories"
        action={
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="btn bg-brand-600 text-white hover:bg-brand-700"
          >
            <Plus className="w-4 h-4" /> Add Category
          </button>
        }
      />

      <div className="pt-6">
        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-slate-400 dark:text-slate-500">
            <Loader2 className="w-5 h-5 animate-spin" /> Loading categories…
          </div>
        ) : categories.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700">
            <EmptyState
              icon={FolderOpen}
              title="No categories found"
              description="Add a new category to get started."
            />
          </div>
        ) : (
          <ul className="rounded-xl border border-slate-200 dark:border-slate-700 divide-y divide-slate-100 dark:divide-slate-700">
            {categories.map(c => (
              <li key={c.id} className="px-4 py-3 flex items-center gap-3">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: c.color }} />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {c.name}
                  </span>
                  {c.description && (
                    <span className="block text-xs text-slate-500 dark:text-slate-400 truncate">
                      {c.description}
                    </span>
                  )}
                </span>
                <span className="flex-1" />
                {c.is_system ? (
                  <span className="text-xs text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-700/50 rounded-lg px-2.5 py-1">
                    System Default
                  </span>
                ) : (
                  <>
                    <button
                      type="button"
                      aria-label={`Edit ${c.name}`}
                      onClick={() => setEditing(c)}
                      className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${c.name}`}
                      disabled={remove.isPending}
                      onClick={() => remove.mutate(c.id)}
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
      </div>

      <NewCategoryModal
        open={adding}
        onClose={() => setAdding(false)}
        onSubmit={submitNew}
        pending={create.isPending}
        title="New Category"
        entityLabel="Category"
        namePlaceholder="e.g. Bug, Feature, Improvement"
        submitLabel="Add Category"
        showDescription
      />

      {/* Keyed so each edit target mounts fresh with its own initial values */}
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
          title="Edit Category"
          entityLabel="Category"
          namePlaceholder="e.g. Bug, Feature, Improvement"
          submitLabel="Save Category"
          showDescription
        />
      )}
    </>
  )
}
