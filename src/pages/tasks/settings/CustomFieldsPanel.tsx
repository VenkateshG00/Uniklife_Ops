import { useState } from 'react'
import { Rows3, Plus, Trash2, Pencil, Loader2, X } from 'lucide-react'
import { Modal } from '../../../components/ui/Modal'
import { cn } from '../../../lib/utils'
import { PanelHeader, EmptyState } from './PanelShell'
import { slugify } from './types'
import {
  useTaskCustomFields, useCreateTaskCustomField,
  useUpdateTaskCustomField, useDeleteTaskCustomField,
} from '../../../hooks/useTaskAdmin'
import type { CustomFieldScope, CustomFieldType, TaskCustomField } from '../../../types'

const FIELD_TYPES: { value: CustomFieldType; label: string }[] = [
  { value: 'text',        label: 'Text' },
  { value: 'number',      label: 'Number' },
  { value: 'date',        label: 'Date' },
  { value: 'select',      label: 'Select' },
  { value: 'multiselect', label: 'Multi-select' },
  { value: 'checkbox',    label: 'Checkbox' },
  { value: 'url',         label: 'URL' },
]

const TYPE_LABEL = Object.fromEntries(FIELD_TYPES.map(t => [t.value, t.label])) as Record<CustomFieldType, string>

const needsOptions = (t: CustomFieldType) => t === 'select' || t === 'multiselect'

/** options is a jsonb column, so it arrives as `unknown`. */
function readOptions(raw: unknown): string[] {
  return Array.isArray(raw) ? raw.filter((o): o is string => typeof o === 'string') : []
}

interface Draft {
  label: string
  field_key: string
  field_type: CustomFieldType
  is_required_on_close: boolean
  options: string[]
}

const EMPTY: Draft = {
  label: '',
  field_key: '',
  field_type: 'text',
  is_required_on_close: false,
  options: [],
}

interface FieldModalProps {
  open: boolean
  onClose: () => void
  onSubmit: (d: Draft) => void
  initial?: Draft
  pending?: boolean
  title: string
  submitLabel: string
  /** Editing an existing field: the key is the storage path, so lock it. */
  lockKey?: boolean
}

function FieldModal({
  open, onClose, onSubmit, initial, pending = false, title, submitLabel, lockKey = false,
}: FieldModalProps) {
  const [d, setD] = useState<Draft>(initial ?? EMPTY)
  // Once the user edits the key by hand, stop deriving it from the label.
  const [keyTouched, setKeyTouched] = useState(Boolean(initial))

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD(p => ({ ...p, [k]: v }))

  const setLabel = (label: string) =>
    setD(p => ({ ...p, label, field_key: keyTouched ? p.field_key : slugify(label).replace(/-/g, '_') }))

  const close = () => {
    setD(initial ?? EMPTY)
    setKeyTouched(Boolean(initial))
    onClose()
  }

  const optionsOk = !needsOptions(d.field_type) || d.options.some(o => o.trim())
  const canSubmit = d.label.trim().length > 0 && d.field_key.trim().length > 0 && optionsOk && !pending

  const submit = () => {
    if (!canSubmit) return
    onSubmit({
      ...d,
      label: d.label.trim(),
      field_key: d.field_key.trim(),
      options: needsOptions(d.field_type) ? d.options.map(o => o.trim()).filter(Boolean) : [],
    })
    close()
  }

  return (
    <Modal open={open} onClose={close} title={title} size="sm">
      <div className="flex flex-col gap-5">

        <div>
          <label htmlFor="cf-label" className="label">
            Label <span className="text-red-500">*</span>
          </label>
          <input
            id="cf-label"
            ref={el => el?.focus()}
            value={d.label}
            onChange={e => setLabel(e.target.value)}
            placeholder="e.g. Client reference"
            className="input"
          />
        </div>

        <div>
          <label htmlFor="cf-key" className="label">
            Field key <span className="text-red-500">*</span>
          </label>
          <input
            id="cf-key"
            value={d.field_key}
            disabled={lockKey}
            onChange={e => { setKeyTouched(true); set('field_key', e.target.value) }}
            placeholder="client_reference"
            className="input disabled:opacity-60 font-mono text-xs"
          />
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
            {lockKey
              ? 'The key is how existing values are stored, so it cannot change.'
              : 'Derived from the label until you edit it.'}
          </p>
        </div>

        <div>
          <label htmlFor="cf-type" className="label">Type</label>
          <select
            id="cf-type"
            value={d.field_type}
            onChange={e => set('field_type', e.target.value as CustomFieldType)}
            className="input"
          >
            {FIELD_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </div>

        {needsOptions(d.field_type) && (
          <div>
            <span className="label">Options <span className="text-red-500">*</span></span>
            <div className="flex flex-col gap-2">
              {d.options.map((opt, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input
                    value={opt}
                    onChange={e => set('options', d.options.map((o, oi) => (oi === i ? e.target.value : o)))}
                    placeholder={`Option ${i + 1}`}
                    className="input flex-1"
                  />
                  <button
                    type="button"
                    aria-label={`Remove option ${i + 1}`}
                    onClick={() => set('options', d.options.filter((_, oi) => oi !== i))}
                    className="p-2 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => set('options', [...d.options, ''])}
                className="btn btn-secondary btn-sm self-start"
              >
                <Plus className="w-3.5 h-3.5" /> Add option
              </button>
            </div>
          </div>
        )}

        <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
          <input
            type="checkbox"
            checked={d.is_required_on_close}
            onChange={e => set('is_required_on_close', e.target.checked)}
            className="rounded border-slate-300 dark:border-slate-600"
          />
          Required before a task can close
        </label>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-700">
          <button type="button" onClick={close} className="btn btn-secondary">Cancel</button>
          <button
            type="button"
            onClick={submit}
            disabled={!canSubmit}
            className="btn bg-brand-600 text-white hover:bg-brand-700 disabled:hover:bg-brand-600"
          >
            {submitLabel}
          </button>
        </div>

      </div>
    </Modal>
  )
}

interface CustomFieldsPanelProps {
  scope: CustomFieldScope
}

export function CustomFieldsPanel({ scope }: CustomFieldsPanelProps) {
  const { data: fields = [], isLoading } = useTaskCustomFields(scope)
  const create = useCreateTaskCustomField()
  const update = useUpdateTaskCustomField()
  const remove = useDeleteTaskCustomField()

  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<TaskCustomField | null>(null)

  const noun = scope === 'task' ? 'task' : 'project'
  const nextOrder = fields.length ? Math.max(...fields.map(f => f.sort_order)) + 1 : 1

  const submitNew = (d: Draft) =>
    create.mutate({
      scope,
      label: d.label,
      field_key: d.field_key,
      field_type: d.field_type,
      is_required_on_close: d.is_required_on_close,
      options: d.options,
      sort_order: nextOrder,
    })

  const submitEdit = (d: Draft) => {
    if (!editing) return
    update.mutate({
      id: editing.id,
      payload: {
        label: d.label,
        field_type: d.field_type,
        is_required_on_close: d.is_required_on_close,
        options: d.options,
      },
    })
  }

  return (
    <>
      <PanelHeader
        icon={Rows3}
        title={scope === 'task' ? 'Task Custom Fields' : 'Project Custom Fields'}
        subtitle={`Extra fields captured on every ${noun}`}
        action={
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="btn bg-brand-600 text-white hover:bg-brand-700"
          >
            <Plus className="w-4 h-4" /> Add Field
          </button>
        }
      />

      <div className="pt-6">
        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-slate-400 dark:text-slate-500">
            <Loader2 className="w-5 h-5 animate-spin" /> Loading fields…
          </div>
        ) : fields.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700">
            <EmptyState
              icon={Rows3}
              title="No custom fields yet"
              description={`Add a field to capture extra information on every ${noun}.`}
            />
          </div>
        ) : (
          <ul className="rounded-xl border border-slate-200 dark:border-slate-700 divide-y divide-slate-100 dark:divide-slate-700">
            {fields.map(f => {
              const opts = readOptions(f.options)
              return (
                <li key={f.id} className="px-4 py-3 flex items-center gap-3">
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {f.label}
                      </span>
                      <span className="badge bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                        {TYPE_LABEL[f.field_type] ?? f.field_type}
                      </span>
                      {f.is_required_on_close && (
                        <span className="badge bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                          Required on close
                        </span>
                      )}
                    </span>
                    <span className="block text-xs text-slate-400 dark:text-slate-500 font-mono mt-0.5 truncate">
                      {f.field_key}
                      {opts.length > 0 && (
                        <span className="font-sans"> · {opts.join(', ')}</span>
                      )}
                    </span>
                  </span>
                  <button
                    type="button"
                    aria-label={`Edit ${f.label}`}
                    onClick={() => setEditing(f)}
                    className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 shrink-0"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${f.label}`}
                    disabled={remove.isPending}
                    onClick={() => remove.mutate(f.id)}
                    className={cn(
                      'p-1.5 rounded-lg text-red-500 hover:bg-red-50 shrink-0',
                      'dark:hover:bg-red-950/40 disabled:opacity-50',
                    )}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      {/* Keyed by scope so switching panels resets the form */}
      <FieldModal
        key={`new-${scope}`}
        open={adding}
        onClose={() => setAdding(false)}
        onSubmit={submitNew}
        pending={create.isPending}
        title="New Custom Field"
        submitLabel="Add Field"
      />

      {editing && (
        <FieldModal
          key={editing.id}
          open
          onClose={() => setEditing(null)}
          onSubmit={submitEdit}
          pending={update.isPending}
          lockKey
          initial={{
            label: editing.label,
            field_key: editing.field_key,
            field_type: editing.field_type,
            is_required_on_close: editing.is_required_on_close,
            options: readOptions(editing.options),
          }}
          title="Edit Custom Field"
          submitLabel="Save Field"
        />
      )}
    </>
  )
}
