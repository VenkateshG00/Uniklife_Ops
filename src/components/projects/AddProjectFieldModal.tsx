import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Modal } from '../ui/Modal'
import { cn } from '../../lib/utils'
import {
  OPTION_FIELD_TYPES,
  PROJECT_FIELD_TYPES,
  slugifyProject,
  type ProjectFieldType,
  type WizardField,
  type WizardFieldOption,
} from './types'

const LABEL_MAX = 30

interface AddProjectFieldModalProps {
  open: boolean
  onClose: () => void
  onSubmit: (field: Omit<WizardField, 'id'>) => void
}

export function AddProjectFieldModal({ open, onClose, onSubmit }: AddProjectFieldModalProps) {
  const [label, setLabel] = useState('')
  const [fieldType, setFieldType] = useState<ProjectFieldType>('text')
  const [isRequired, setIsRequired] = useState(false)
  const [options, setOptions] = useState<WizardFieldOption[]>([{ label: '', value: '' }])

  const needsOptions = OPTION_FIELD_TYPES.includes(fieldType)
  const validOptions = options.filter(o => o.label.trim() && o.value.trim())
  const canSubmit = label.trim().length > 0 && (!needsOptions || validOptions.length > 0)

  // Reset on every close path rather than in an effect — the modal stays
  // mounted while closed, so state would otherwise persist into the next open.
  const close = () => {
    setLabel('')
    setFieldType('text')
    setIsRequired(false)
    setOptions([{ label: '', value: '' }])
    onClose()
  }

  const submit = () => {
    if (!canSubmit) return
    onSubmit({
      label: label.trim(),
      fieldKey: slugifyProject(label) || 'field',
      fieldType,
      isRequired,
      options: needsOptions ? validOptions : [],
    })
    close()
  }

  const setOption = (i: number, patch: Partial<WizardFieldOption>) =>
    setOptions(prev => prev.map((o, idx) => (idx === i ? { ...o, ...patch } : o)))

  return (
    <Modal
      open={open}
      onClose={close}
      title="Add Project Custom Field"
      subtitle="Define a custom field for project records."
      size="md"
    >
      <div className="flex flex-col gap-5">

        <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-4 sm:items-start">
          {/* Label */}
          <div className="min-w-0">
            <label htmlFor="pf-label" className="label">
              Field Label <span className="text-red-500">*</span>
            </label>
            <input
              id="pf-label"
              ref={el => el?.focus()}
              value={label}
              maxLength={LABEL_MAX}
              onChange={e => setLabel(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !needsOptions) submit() }}
              className="input"
            />
            <div className="text-right text-xs text-slate-400 dark:text-slate-500 mt-1 tabular-nums">
              {label.length}/{LABEL_MAX}
            </div>
          </div>

          {/* Type */}
          <div className="min-w-0">
            <label htmlFor="pf-type" className="label">
              Field Type <span className="text-red-500">*</span>
            </label>
            <select
              id="pf-type"
              value={fieldType}
              onChange={e => setFieldType(e.target.value as ProjectFieldType)}
              className="input"
            >
              {PROJECT_FIELD_TYPES.map(t => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>

          {/* Required */}
          <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200 sm:mt-7 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isRequired}
              onChange={e => setIsRequired(e.target.checked)}
              className="w-4 h-4 rounded accent-brand-600"
            />
            Required
          </label>
        </div>

        {/* Options repeater */}
        {needsOptions && (
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="label mb-0">
                Options <span className="text-red-500">*</span>
              </span>
              <button
                type="button"
                onClick={() => setOptions(prev => [...prev, { label: '', value: '' }])}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400"
              >
                <Plus className="w-4 h-4" /> Add Option
              </button>
            </div>

            <div className="flex flex-col gap-2">
              {options.map((opt, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input
                    value={opt.label}
                    onChange={e => {
                      const next = e.target.value
                      // Keep value mirrored to label until the user edits it directly.
                      setOption(i, opt.value === opt.label ? { label: next, value: next } : { label: next })
                    }}
                    placeholder="Label"
                    className="input flex-1 min-w-0"
                  />
                  <input
                    value={opt.value}
                    onChange={e => setOption(i, { value: e.target.value })}
                    placeholder="Value"
                    className="input flex-1 min-w-0"
                  />
                  <button
                    type="button"
                    aria-label="Remove option"
                    disabled={options.length === 1}
                    onClick={() => setOptions(prev => prev.filter((_, idx) => idx !== i))}
                    className="w-9 h-9 shrink-0 rounded-xl flex items-center justify-center text-red-500 hover:bg-red-50 disabled:opacity-30 disabled:hover:bg-transparent dark:hover:bg-red-950/40 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-slate-700">
          <button type="button" onClick={close} className="btn btn-ghost">
            Cancel
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={!canSubmit}
            className={cn(
              'btn bg-brand-600 text-white hover:bg-brand-700',
              !canSubmit && 'opacity-50 hover:bg-brand-600',
            )}
          >
            Create Field
          </button>
        </div>

      </div>
    </Modal>
  )
}
