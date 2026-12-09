import { useState } from 'react'
import { Rows3, Plus, Trash2, Loader2, Pencil } from 'lucide-react'
import { cn } from '../../../lib/utils'
import { ReorderHandle, moveInList } from '../../../components/ui/ReorderHandle'
import { SettingsCard } from './shared'
import { EmptyState } from '../../tasks/settings/PanelShell'
import { AddProjectFieldModal } from '../../../components/projects/AddProjectFieldModal'
import { PROJECT_FIELD_TYPES } from '../../../components/projects/types'
import {
  useProjectFields, useCreateProjectField,
  useUpdateProjectField, useDeleteProjectField,
} from '../../../hooks/useProjects'
import type { ProjectCustomField, ProjectFieldType } from '../../../types'

const typeLabel = (t: ProjectFieldType) =>
  PROJECT_FIELD_TYPES.find(x => x.value === t)?.label ?? t

export function ProjectFieldsPanel({ projectId }: { projectId: string }) {
  const { data: fields = [], isLoading } = useProjectFields(projectId)
  const createField = useCreateProjectField(projectId)
  const updateField = useUpdateProjectField(projectId)
  const deleteField = useDeleteProjectField(projectId)

  const [adding, setAdding] = useState(false)
  const [dragId, setDragId] = useState<string | null>(null)
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [draftLabel, setDraftLabel] = useState('')

  const addButton = (
    <button
      type="button"
      onClick={() => setAdding(true)}
      className="btn bg-brand-600 text-white hover:bg-brand-700"
    >
      <Plus className="w-4 h-4" /> Add Field
    </button>
  )

  /**
   * Reordering writes a fresh `sort_order` to each row in place — there is no
   * bulk reorder hook for project fields, unlike stages and priorities.
   */
  const persistOrder = (ordered: ProjectCustomField[]) => {
    ordered.forEach((f, i) => {
      if (f.sort_order !== i + 1) {
        updateField.mutate({ id: f.id, payload: { sort_order: i + 1 } })
      }
    })
  }

  const dropField = (targetId: string) => {
    if (!dragId || dragId === targetId) { setDragId(null); return }
    const from = fields.findIndex(f => f.id === dragId)
    const to = fields.findIndex(f => f.id === targetId)
    setDragId(null)
    if (from < 0 || to < 0) return
    const next = [...fields]
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved)
    persistOrder(next)
  }

  /** Keyboard path for reordering — drag alone is unusable without a mouse. */
  const moveField = (id: string, direction: 'up' | 'down') => {
    const orderedIds = moveInList(fields.map(f => f.id), id, direction)
    persistOrder(orderedIds.map(fid => fields.find(f => f.id === fid)!))
  }

  const commitRename = (field: ProjectCustomField) => {
    const label = draftLabel.trim()
    setRenamingId(null)
    if (!label || label === field.label) return
    updateField.mutate({ id: field.id, payload: { label } })
  }

  return (
    <>
      <SettingsCard
        icon={Rows3}
        title="Custom fields"
        info="Extra fields shown on task forms in this project only."
        subtitle="Configure task field requirements"
        action={fields.length > 0 ? addButton : undefined}
      >
        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-slate-400 dark:text-slate-500">
            <Loader2 className="w-5 h-5 animate-spin" /> Loading fields…
          </div>
        ) : fields.length === 0 ? (
          <EmptyState
            icon={Rows3}
            title="No custom fields found"
            description="Add fields that appear on task forms for this project only."
            action={addButton}
          />
        ) : (
          <ul className="rounded-xl border border-slate-200 dark:border-slate-700 divide-y divide-slate-100 dark:divide-slate-700">
            {fields.map((f, i) => (
              // Drag listeners are a mouse affordance; the keyboard path is the
              // ReorderHandle below (Alt+Arrow), so they need no key equivalent.
              // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
              <li
                key={f.id}
                draggable
                onDragStart={() => setDragId(f.id)}
                onDragOver={e => e.preventDefault()}
                onDrop={() => dropField(f.id)}
                className={cn(
                  'px-3 py-3 flex items-center gap-3 flex-wrap',
                  dragId === f.id && 'opacity-50',
                )}
              >
                <ReorderHandle
                  label={f.label}
                  canMoveUp={i > 0}
                  canMoveDown={i < fields.length - 1}
                  disabled={updateField.isPending}
                  onMove={dir => moveField(f.id, dir)}
                />

                {renamingId === f.id ? (
                  <input
                    ref={el => el?.focus()}
                    value={draftLabel}
                    onChange={e => setDraftLabel(e.target.value)}
                    onBlur={() => commitRename(f)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') commitRename(f)
                      if (e.key === 'Escape') setRenamingId(null)
                    }}
                    maxLength={30}
                    className="input py-1 text-sm flex-1 min-w-[8rem]"
                  />
                ) : (
                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex-1 min-w-0 truncate">
                    {f.label}
                  </span>
                )}

                <span className="badge bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300 shrink-0">
                  {typeLabel(f.field_type)}
                </span>

                {f.is_required && (
                  <span className="badge bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300 shrink-0">
                    Required
                  </span>
                )}

                <button
                  type="button"
                  aria-label={`Rename ${f.label}`}
                  onClick={() => { setRenamingId(f.id); setDraftLabel(f.label) }}
                  className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 shrink-0"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${f.label}`}
                  disabled={deleteField.isPending}
                  onClick={() => deleteField.mutate(f.id)}
                  className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 shrink-0 disabled:opacity-50"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </SettingsCard>

      <AddProjectFieldModal
        open={adding}
        onClose={() => setAdding(false)}
        onSubmit={field => {
          createField.mutate({
            label: field.label,
            field_key: field.fieldKey,
            field_type: field.fieldType,
            is_required: field.isRequired,
            options: field.options,
            sort_order: fields.length + 1,
          })
          setAdding(false)
        }}
      />
    </>
  )
}
