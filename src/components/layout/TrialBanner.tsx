import { AlertTriangle, CreditCard, X } from 'lucide-react'

interface TrialBannerProps {
  title: string
  description: string
  actionLabel?: string
  onAction?: () => void
  onDismiss?: () => void
}

export function TrialBanner({ title, description, actionLabel, onAction, onDismiss }: TrialBannerProps) {
  return (
    <div className="flex items-center gap-3 px-4 md:px-6 py-2.5 bg-amber-50 border-b border-amber-200 dark:bg-amber-950/30 dark:border-amber-900">
      <div className="w-9 h-9 shrink-0 rounded-lg bg-amber-100 dark:bg-amber-900/50 flex items-center justify-center">
        <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">{title}</p>
        <p className="text-xs text-slate-600 dark:text-slate-400 truncate">{description}</p>
      </div>

      {actionLabel && (
        <button
          onClick={onAction}
          className="shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold transition-colors"
          /* The label is hidden below `sm`, so the name has to come from here. */
          aria-label={actionLabel}
        >
          <CreditCard className="w-4 h-4" aria-hidden="true" />
          <span className="hidden sm:inline">{actionLabel}</span>
        </button>
      )}

      {onDismiss && (
        <button
          onClick={onDismiss}
          className="shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-amber-700/70 hover:bg-amber-100 dark:text-amber-400/70 dark:hover:bg-amber-900/50 transition-colors"
          aria-label="Dismiss"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  )
}
