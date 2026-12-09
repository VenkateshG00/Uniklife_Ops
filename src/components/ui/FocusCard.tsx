import { Sparkles, ArrowRight, HelpCircle, X, CheckCircle2 } from 'lucide-react'
import { cn } from '../../lib/utils'

export interface FocusSuggestion {
  id: string
  /** e.g. "DO THIS NEXT · NEXT STEP" */
  eyebrow: string
  title: string
  description: string
  why?: string
  primaryAction: { label: string; onClick: () => void }
  onWhy?: () => void
  onRemindLater?: () => void
  onDismiss?: () => void
}

export interface FocusCardProps {
  eyebrow?: string
  title?: string
  description?: string
  sourceOptions?: { value: string; label: string }[]
  sourceValue?: string
  onSourceChange?: (v: string) => void
  suggestions: FocusSuggestion[]
  emptyMessage?: string
  className?: string
}

const GHOST_BTN =
  'inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-200 transition-colors'

export function FocusCard({
  eyebrow = 'YOUR NEXT MOVE',
  title = 'Focus',
  description,
  sourceOptions,
  sourceValue,
  onSourceChange,
  suggestions,
  emptyMessage = 'Nothing needs your attention right now.',
  className,
}: FocusCardProps) {
  return (
    <div
      className={cn(
        'bg-white rounded-2xl border border-slate-200 dark:bg-slate-800 dark:border-slate-700 p-5',
        className
      )}
    >
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-600 dark:text-brand-400">
            {eyebrow}
          </p>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 mt-0.5">{title}</h2>
          {description && (
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{description}</p>
          )}
        </div>

        {sourceOptions && sourceOptions.length > 0 && (
          <select
            aria-label="Filter sources"
            value={sourceValue}
            onChange={e => onSourceChange?.(e.target.value)}
            className="bg-white border border-slate-200 text-slate-700 rounded-lg px-3 py-2 text-sm font-semibold hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-brand-500/30 dark:bg-slate-800 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-700 transition-colors"
          >
            {sourceOptions.map(o => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        )}
      </div>

      {suggestions.length === 0 ? (
        <div className="text-center py-10">
          <CheckCircle2 className="w-9 h-9 mx-auto text-slate-300 dark:text-slate-600" />
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">{emptyMessage}</p>
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {suggestions.map(s => (
            <div
              key={s.id}
              className="relative rounded-xl border border-brand-100 bg-brand-50/40 p-4 dark:border-brand-900 dark:bg-brand-950/20"
            >
              {s.onDismiss && (
                <button
                  type="button"
                  onClick={s.onDismiss}
                  aria-label="Dismiss suggestion"
                  className="absolute top-3 right-3 w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:bg-white hover:text-slate-600 dark:hover:bg-slate-700 dark:hover:text-slate-200 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              )}

              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-brand-100 dark:bg-brand-900 flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4 text-brand-600 dark:text-brand-300" />
                </div>

                <div className="flex-1 min-w-0 pr-6">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-600 dark:text-brand-400">
                    {s.eyebrow}
                  </p>
                  <h3 className="font-bold text-slate-900 dark:text-slate-100 mt-0.5">{s.title}</h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{s.description}</p>

                  <div className="flex items-center gap-1 flex-wrap mt-3">
                    <button
                      type="button"
                      onClick={s.primaryAction.onClick}
                      className="inline-flex items-center gap-2 bg-brand-600 hover:bg-brand-700 text-white rounded-lg px-4 py-2 text-sm font-semibold transition-colors"
                    >
                      {s.primaryAction.label}
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                    {s.onWhy && (
                      <button type="button" onClick={s.onWhy} className={GHOST_BTN}>
                        <HelpCircle className="w-4 h-4" />
                        Why this?
                      </button>
                    )}
                    {s.onRemindLater && (
                      <button type="button" onClick={s.onRemindLater} className={GHOST_BTN}>
                        Remind me later
                      </button>
                    )}
                  </div>

                  {s.why && (
                    <>
                      <div className="border-t border-brand-100 dark:border-brand-900 mt-3 pt-3" />
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-bold">Why:</span> {s.why}
                      </p>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
