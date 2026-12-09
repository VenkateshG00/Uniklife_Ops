import { useRef, useState } from 'react'
import { Check, Plus } from 'lucide-react'
import { Modal } from '../../../components/ui/Modal'
import { cn } from '../../../lib/utils'
import { SWATCHES, type ColorEntityDraft } from './types'

const NAME_MAX = 50
const DESC_MAX = 75

interface NewCategoryModalProps {
  open: boolean
  onClose: () => void
  onSubmit: (entity: ColorEntityDraft) => void
  /** Modal heading, e.g. "New Category" */
  title: string
  /** Field label prefix, e.g. "Category" */
  entityLabel: string
  namePlaceholder: string
  submitLabel: string
  /** Category has a description field; Tag does not. */
  showDescription?: boolean
  /** Prefill for edit mode. Keyed by the caller so a fresh mount resets state. */
  initial?: ColorEntityDraft
  pending?: boolean
}

export function NewCategoryModal({
  open,
  onClose,
  onSubmit,
  title,
  entityLabel,
  namePlaceholder,
  submitLabel,
  showDescription = false,
  initial,
  pending = false,
}: NewCategoryModalProps) {
  const [name, setName] = useState(initial?.name ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [color, setColor] = useState<string>(initial?.color ?? SWATCHES[0])
  const colorInputRef = useRef<HTMLInputElement>(null)

  const canSubmit = name.trim().length > 0 && !pending

  // Clearing here rather than in an effect keeps the form fresh on reopen
  // without a second render pass. Covers every close path: X, Escape,
  // backdrop, Cancel and submit.
  const close = () => {
    setName(initial?.name ?? '')
    setDescription(initial?.description ?? '')
    setColor(initial?.color ?? SWATCHES[0])
    onClose()
  }

  const submit = () => {
    if (!canSubmit) return
    onSubmit({
      name: name.trim(),
      description: showDescription ? description.trim() || undefined : undefined,
      color,
    })
    close()
  }

  const isCustom = !SWATCHES.includes(color as (typeof SWATCHES)[number])

  return (
    <Modal open={open} onClose={close} title={title} size="sm">
      <div className="flex flex-col gap-5">

        {/* Name */}
        <div>
          <label htmlFor="ce-name" className="label">
            {entityLabel} Name <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <input
              id="ce-name"
              ref={el => el?.focus()}
              value={name}
              maxLength={NAME_MAX}
              onChange={e => setName(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') submit() }}
              placeholder={namePlaceholder}
              className="input pr-14"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 dark:text-slate-500 pointer-events-none tabular-nums">
              {name.length}/{NAME_MAX}
            </span>
          </div>
        </div>

        {/* Description */}
        {showDescription && (
          <div>
            <label htmlFor="ce-desc" className="label">
              Description <span className="text-slate-400 font-normal">(optional)</span>
            </label>
            <div className="relative">
              <textarea
                id="ce-desc"
                rows={3}
                value={description}
                maxLength={DESC_MAX}
                onChange={e => setDescription(e.target.value)}
                placeholder={`Briefly describe this ${entityLabel.toLowerCase()}...`}
                className="input resize-none pb-7"
              />
              <span className="absolute right-3 bottom-2.5 text-xs text-slate-400 dark:text-slate-500 pointer-events-none tabular-nums">
                {description.length}/{DESC_MAX}
              </span>
            </div>
          </div>
        )}

        {/* Colour */}
        <div>
          <span className="label">Color</span>
          <div className="flex items-center gap-2.5 flex-wrap rounded-xl border border-slate-200 dark:border-slate-600 p-3">
            {SWATCHES.map(sw => (
              <button
                key={sw}
                type="button"
                aria-label={`Select colour ${sw}`}
                aria-pressed={color === sw}
                onClick={() => setColor(sw)}
                style={{ backgroundColor: sw }}
                className={cn(
                  'w-7 h-7 rounded-full flex items-center justify-center transition-all',
                  color === sw
                    ? 'ring-2 ring-offset-2 ring-slate-400 dark:ring-offset-slate-800'
                    : 'hover:scale-110',
                )}
              >
                {color === sw && <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />}
              </button>
            ))}

            {/* Custom colour */}
            <button
              type="button"
              aria-label="Choose a custom colour"
              onClick={() => colorInputRef.current?.click()}
              style={isCustom ? { backgroundColor: color } : undefined}
              className={cn(
                'w-7 h-7 rounded-full flex items-center justify-center transition-all',
                isCustom
                  ? 'ring-2 ring-offset-2 ring-slate-400 dark:ring-offset-slate-800'
                  : 'border-2 border-dashed border-slate-300 dark:border-slate-500 text-slate-400 hover:border-slate-400',
              )}
            >
              {isCustom
                ? <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />
                : <Plus className="w-3.5 h-3.5" />}
            </button>
            <input
              ref={colorInputRef}
              type="color"
              value={color}
              onChange={e => setColor(e.target.value)}
              className="sr-only"
              tabIndex={-1}
              aria-hidden="true"
            />
          </div>
        </div>

        {/* Preview */}
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: color }} />
          <span className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate">
            {name.trim() || `${entityLabel} Preview`}
          </span>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-700">
          <button type="button" onClick={close} className="btn btn-secondary">
            Cancel
          </button>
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
