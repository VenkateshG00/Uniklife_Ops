import { Check, CircleCheck, Users, ArrowRight } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '../../lib/utils'

export type JourneyStepStatus = 'complete' | 'current' | 'waiting' | 'upcoming'

export interface JourneyStep {
  id: string
  title: string
  description: string
  status: JourneyStepStatus
  /** e.g. "Complete", "Waiting for teammate", "Up next" */
  badgeLabel: string
  /** Optional override; defaults are derived from status. */
  icon?: LucideIcon
}

export interface SetupJourneyProps {
  eyebrow: string
  title: string
  description: string
  journeyOptions: { value: string; label: string }[]
  journeyValue: string
  onJourneyChange: (v: string) => void
  steps: JourneyStep[]
  footerNote: string
  primaryAction: { label: string; onClick: () => void }
  secondaryAction?: { label: string; onClick: () => void }
  className?: string
}

const DEFAULT_ICON: Record<JourneyStepStatus, LucideIcon> = {
  complete: Check,
  current: CircleCheck,
  upcoming: CircleCheck,
  waiting: Users,
}

const CIRCLE_STYLE: Record<JourneyStepStatus, string> = {
  complete: 'bg-brand-600 text-white border-2 border-brand-600',
  current: 'border-2 border-brand-500 text-brand-500 bg-white dark:bg-slate-800',
  upcoming: 'border-2 border-brand-500 text-brand-500 bg-white dark:bg-slate-800',
  waiting:
    'border-2 border-slate-300 text-slate-400 bg-white dark:bg-slate-800 dark:border-slate-600',
}

const BADGE_STYLE: Record<JourneyStepStatus, string> = {
  complete: 'bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300',
  current: 'bg-brand-50 text-brand-600 dark:bg-brand-950 dark:text-brand-300',
  upcoming: 'bg-brand-50 text-brand-600 dark:bg-brand-950 dark:text-brand-300',
  waiting: 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400',
}

export function SetupJourney({
  eyebrow,
  title,
  description,
  journeyOptions,
  journeyValue,
  onJourneyChange,
  steps,
  footerNote,
  primaryAction,
  secondaryAction,
  className,
}: SetupJourneyProps) {
  const completeCount = steps.filter(s => s.status === 'complete').length

  return (
    <div
      className={cn(
        'bg-white rounded-2xl border border-slate-200 dark:bg-slate-800 dark:border-slate-700',
        className
      )}
    >
      <div className="p-5 md:p-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-600 dark:text-brand-400">
            {eyebrow}
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {completeCount} of {steps.length} complete
          </p>
        </div>

        <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 mt-1">{title}</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{description}</p>

        <div className="mt-4 max-w-xs">
          <label
            htmlFor="setup-journey-select"
            className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-1 block"
          >
            Setup journey
          </label>
          <select
            id="setup-journey-select"
            className="input"
            value={journeyValue}
            onChange={e => onJourneyChange(e.target.value)}
          >
            {journeyOptions.map(o => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        {/* Stepper */}
        <div className="mt-7 flex flex-col md:flex-row gap-5 md:gap-0">
          {steps.map((step, i) => {
            const Icon = step.icon ?? DEFAULT_ICON[step.status]
            const prevComplete = i > 0 && steps[i - 1]!.status === 'complete'
            const lineColor = prevComplete
              ? 'bg-brand-500'
              : 'bg-slate-200 dark:bg-slate-600'

            return (
              <div
                key={step.id}
                className="relative flex md:flex-col items-start md:items-center gap-3 md:gap-0 md:flex-1 md:min-w-0"
              >
                {i > 0 && (
                  <>
                    {/* mobile: vertical connector spanning the gap above */}
                    <span
                      aria-hidden
                      className={cn(
                        'md:hidden absolute left-5 -top-5 h-5 w-0.5 -translate-x-1/2',
                        lineColor
                      )}
                    />
                    {/* desktop: horizontal connector reaching back to the previous circle */}
                    <span
                      aria-hidden
                      className={cn(
                        'hidden md:block absolute top-5 right-1/2 w-full h-0.5 -translate-y-1/2',
                        lineColor
                      )}
                    />
                  </>
                )}

                <div
                  className={cn(
                    'relative z-10 w-10 h-10 rounded-full flex items-center justify-center shrink-0',
                    CIRCLE_STYLE[step.status]
                  )}
                >
                  <Icon className="w-5 h-5" />
                </div>

                <div className="min-w-0 md:mt-3 md:px-2 md:text-center">
                  <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {step.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {step.description}
                  </p>
                  <span
                    className={cn(
                      'inline-flex items-center mt-2 px-2.5 py-0.5 rounded-full text-xs font-semibold',
                      BADGE_STYLE[step.status]
                    )}
                  >
                    {step.badgeLabel}
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <div className="border-t border-slate-100 dark:border-slate-700 px-5 md:px-6 py-4 flex items-center justify-between gap-4 flex-wrap">
        <p className="text-sm text-slate-500 dark:text-slate-400">{footerNote}</p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={primaryAction.onClick}
            className="inline-flex items-center gap-2 bg-brand-600 hover:bg-brand-700 text-white rounded-lg px-4 py-2 text-sm font-semibold transition-colors"
          >
            {primaryAction.label}
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
          {secondaryAction && (
            <button
              type="button"
              onClick={secondaryAction.onClick}
              className="bg-white border border-slate-200 text-slate-700 rounded-lg px-4 py-2 text-sm font-semibold hover:bg-slate-50 dark:bg-slate-800 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              {secondaryAction.label}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
