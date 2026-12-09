import { useRef, useState } from 'react'
import { Check, Plus } from 'lucide-react'
import { cn } from '../../../lib/utils'
import { PROJECT_SWATCHES, deriveCode, type WizardState } from '../types'

const NAME_MAX = 30
const CODE_MAX = 30
const DESC_MAX = 100

interface StepBasicDetailsProps {
  state: WizardState
  patch: (p: Partial<WizardState>) => void
  /** Set when the wizard was opened from an event, which the project attaches to. */
  eventTitle?: string
}

export function StepBasicDetails({ state, patch, eventTitle }: StepBasicDetailsProps) {
  const [pickerOpen, setPickerOpen] = useState(false)
  const colorInputRef = useRef<HTMLInputElement>(null)
  const isCustom = !PROJECT_SWATCHES.includes(state.color as (typeof PROJECT_SWATCHES)[number])

  const onNameChange = (name: string) => {
    patch({
      name,
      // Stop mirroring once the user has typed their own code.
      ...(state.codeTouched ? {} : { code: deriveCode(name) }),
    })
  }

  return (
    <div className="flex flex-col gap-5">

      {eventTitle && (
        <div className="rounded-xl border border-brand-200 bg-brand-50/60 px-4 py-3 dark:border-brand-900 dark:bg-brand-950/20">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-600 dark:text-brand-400">
            Event
          </p>
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5 truncate">
            {eventTitle}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            This project will be attached to the event. You can change it later in project Settings.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Name + colour */}
        <div className="min-w-0">
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="pw-name" className="label mb-0">
              Project Name <span className="text-red-500">*</span>
            </label>
            <span className="text-xs text-slate-400 dark:text-slate-500 tabular-nums">
              {state.name.length}/{NAME_MAX}
            </span>
          </div>

          <div className="flex items-start gap-2">
            <div className="relative shrink-0">
              <button
                type="button"
                aria-label="Choose project colour"
                onClick={() => setPickerOpen(o => !o)}
                className="w-11 h-11 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-600 transition-colors"
              >
                <span className="w-4 h-4 rounded-full" style={{ backgroundColor: state.color }} />
              </button>

              {pickerOpen && (
                <div className="absolute z-10 mt-2 p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 shadow-lg flex items-center gap-2.5 flex-wrap w-56">
                  {PROJECT_SWATCHES.map(sw => (
                    <button
                      key={sw}
                      type="button"
                      aria-label={`Select colour ${sw}`}
                      onClick={() => { patch({ color: sw }); setPickerOpen(false) }}
                      style={{ backgroundColor: sw }}
                      className={cn(
                        'w-7 h-7 rounded-full flex items-center justify-center transition-all',
                        state.color === sw
                          ? 'ring-2 ring-offset-2 ring-slate-400 dark:ring-offset-slate-800'
                          : 'hover:scale-110',
                      )}
                    >
                      {state.color === sw && <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />}
                    </button>
                  ))}
                  <button
                    type="button"
                    aria-label="Choose a custom colour"
                    onClick={() => colorInputRef.current?.click()}
                    style={isCustom ? { backgroundColor: state.color } : undefined}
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
                    value={state.color}
                    onChange={e => patch({ color: e.target.value })}
                    className="sr-only"
                    tabIndex={-1}
                    aria-hidden="true"
                  />
                </div>
              )}
            </div>

            <input
              id="pw-name"
              ref={el => el?.focus()}
              value={state.name}
              maxLength={NAME_MAX}
              onChange={e => onNameChange(e.target.value)}
              placeholder="Website redesign"
              className="input"
            />
          </div>
        </div>

        {/* Code */}
        <div className="min-w-0">
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="pw-code" className="label mb-0">Project Code</label>
            <span className="text-xs text-slate-400 dark:text-slate-500 tabular-nums">
              {state.code.length}/{CODE_MAX}
            </span>
          </div>
          <input
            id="pw-code"
            value={state.code}
            maxLength={CODE_MAX}
            onChange={e => patch({ code: e.target.value.toUpperCase(), codeTouched: true })}
            placeholder="AUTO"
            className="input"
          />
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
            Auto-generated from the name. You can override it.
          </p>
        </div>
      </div>

      {/* Description */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <label htmlFor="pw-desc" className="label mb-0">Description</label>
          <span className="text-xs text-slate-400 dark:text-slate-500 tabular-nums">
            {state.description.length}/{DESC_MAX}
          </span>
        </div>
        <textarea
          id="pw-desc"
          rows={4}
          value={state.description}
          maxLength={DESC_MAX}
          onChange={e => patch({ description: e.target.value })}
          placeholder="Add the project objective, scope, or context."
          className="input resize-none"
        />
      </div>

    </div>
  )
}
