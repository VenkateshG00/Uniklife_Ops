import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { AddProjectFieldModal } from '../AddProjectFieldModal'
import type { WizardField, WizardState } from '../types'

interface StepCustomFieldsProps {
  state: WizardState
  patch: (p: Partial<WizardState>) => void
}

/** Renders the control a field type would show on the real task form. */
function FieldPreview({ field }: { field: WizardField }) {
  const common = 'input'

  switch (field.fieldType) {
    case 'yes_no':
      return (
        <select className={common} defaultValue="">
          <option value="">Select {field.label.toLowerCase()}…</option>
          <option value="yes">Yes</option>
          <option value="no">No</option>
        </select>
      )
    case 'dropdown':
      return (
        <select className={common} defaultValue="">
          <option value="">Select {field.label.toLowerCase()}…</option>
          {field.options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      )
    case 'multiple_choice':
      return (
        <select className={common} multiple size={Math.min(field.options.length || 1, 4)}>
          {field.options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      )
    case 'date':
      return <input type="date" className={common} />
    case 'date_time':
      return <input type="datetime-local" className={common} />
    case 'number':
      return <input type="number" className={common} placeholder="0" />
    case 'decimal':
      return <input type="number" step="0.01" className={common} placeholder="0.00" />
    case 'link':
    case 'link_with_master':
      return <input type="url" className={common} placeholder="https://" />
    case 'upload':
      return <input type="file" className={`${common} py-2`} />
    default:
      return <input type="text" className={common} placeholder={`Enter ${field.label.toLowerCase()}`} />
  }
}

export function StepCustomFields({ state, patch }: StepCustomFieldsProps) {
  const [modalOpen, setModalOpen] = useState(false)

  const addField = (draft: Omit<WizardField, 'id'>) => {
    // Keys must be unique within the project; suffix on collision.
    const taken = new Set(state.fields.map(f => f.fieldKey))
    let key = draft.fieldKey
    let n = 2
    while (taken.has(key)) key = `${draft.fieldKey}-${n++}`

    patch({ fields: [...state.fields, { ...draft, fieldKey: key, id: crypto.randomUUID() }] })
  }

  const remove = (id: string) =>
    patch({ fields: state.fields.filter(f => f.id !== id) })

  return (
    <div className="flex flex-col gap-4">

      <div className="flex items-center justify-between gap-3">
        <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
          Custom Fields{state.fields.length > 0 && ` (${state.fields.length})`}
        </h3>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-50 text-brand-700 text-sm font-semibold hover:bg-brand-100 dark:bg-brand-950/40 dark:text-brand-300 dark:hover:bg-brand-950/70 transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" /> Add New
        </button>
      </div>

      {state.fields.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-600 p-12 text-center">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No custom fields created yet. Click{' '}
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="font-semibold text-brand-600 hover:underline dark:text-brand-400"
            >
              Add New
            </button>{' '}
            to create one.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4">
          {state.fields.map(f => (
            <div key={f.id} className="min-w-0">
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-sm font-medium text-slate-600 dark:text-slate-300 truncate">
                  {f.label}
                  {f.isRequired && <span className="text-red-500 ml-0.5">*</span>}
                </span>
                <button
                  type="button"
                  aria-label={`Remove ${f.label}`}
                  onClick={() => remove(f.id)}
                  className="w-6 h-6 shrink-0 rounded flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <FieldPreview field={f} />
            </div>
          ))}
        </div>
      )}

      <AddProjectFieldModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={addField}
      />

    </div>
  )
}
