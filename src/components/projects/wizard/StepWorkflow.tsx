import { useState } from 'react'
import { GripVertical, Plus, Trash2 } from 'lucide-react'
import { cn } from '../../../lib/utils'
import { STEP_COLORS, type WizardState, type WizardStep } from '../types'

interface StepWorkflowProps {
  state: WizardState
  patch: (p: Partial<WizardState>) => void
  /** Set when a template owns the workflow, making these steps a preview. */
  readOnlyReason?: string
}

export function StepWorkflow({ state, patch, readOnlyReason }: StepWorkflowProps) {
  const [dragIndex, setDragIndex] = useState<number | null>(null)

  const setSteps = (steps: WizardStep[]) => patch({ steps })

  const rename = (id: string, name: string) =>
    setSteps(state.steps.map(s => (s.id === id ? { ...s, name } : s)))

  const remove = (id: string) =>
    setSteps(state.steps.filter(s => s.id !== id))

  const add = () =>
    setSteps([
      ...state.steps,
      {
        id: crypto.randomUUID(),
        name: `Step ${state.steps.length + 1}`,
        color: STEP_COLORS[state.steps.length % STEP_COLORS.length],
      },
    ])

  const onDrop = (target: number) => {
    if (dragIndex === null || dragIndex === target) return
    const next = [...state.steps]
    const [moved] = next.splice(dragIndex, 1)
    next.splice(target, 0, moved)
    setSteps(next)
    setDragIndex(null)
  }

  return (
    <div className="flex flex-col gap-4">

      <div>
        <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Steps</h3>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {readOnlyReason ?? 'Define the stages work moves through.'}
        </p>
      </div>

      <div className="flex flex-col gap-2">
        {state.steps.map((step, i) => {
          const isLast = i === state.steps.length - 1
          return (
            <div
              key={step.id}
              draggable={!readOnlyReason}
              onDragStart={() => setDragIndex(i)}
              onDragEnd={() => setDragIndex(null)}
              onDragOver={e => e.preventDefault()}
              onDrop={() => { if (!readOnlyReason) onDrop(i) }}
              className={cn(
                'flex items-center gap-3 p-3 rounded-xl border bg-white dark:bg-slate-800 min-w-0 transition-colors',
                dragIndex === i
                  ? 'border-brand-400 opacity-60'
                  : 'border-slate-200 dark:border-slate-600',
              )}
            >
              <span
                className="shrink-0 text-slate-300 dark:text-slate-500 cursor-grab active:cursor-grabbing"
                aria-hidden="true"
              >
                <GripVertical className="w-4 h-4" />
              </span>

              <span className="shrink-0 text-xs font-semibold text-slate-400 tabular-nums w-4">
                {i + 1}
              </span>

              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: step.color }}
              />

              <input
                value={step.name}
                readOnly={!!readOnlyReason}
                onChange={e => rename(step.id, e.target.value)}
                aria-label={`Step ${i + 1} name`}
                className={cn(
                  'flex-1 min-w-0 bg-transparent text-sm font-semibold text-slate-800 dark:text-slate-100 outline-none rounded px-1 py-0.5',
                  readOnlyReason ? 'cursor-default' : 'focus:ring-2 focus:ring-brand-500/30',
                )}
              />

              {isLast && (
                <span className="shrink-0 text-xs text-slate-400 dark:text-slate-500">end</span>
              )}

              {!readOnlyReason && (
                <button
                  type="button"
                  aria-label={`Delete ${step.name}`}
                  disabled={state.steps.length === 1}
                  onClick={() => remove(step.id)}
                  className="w-8 h-8 shrink-0 rounded-lg flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-slate-400 dark:hover:bg-red-950/40 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          )
        })}
      </div>

      {!readOnlyReason && (
        <button
          type="button"
          onClick={add}
          className="inline-flex items-center gap-1.5 self-start text-sm font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400"
        >
          <Plus className="w-4 h-4" /> Add step
        </button>
      )}

      <p className="text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-700">
        Owners, time limits, approvals and close rules are configured per step in
        project Settings once the project exists.
      </p>

    </div>
  )
}
