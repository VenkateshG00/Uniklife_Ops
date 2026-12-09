import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '../../../lib/utils'

interface PanelHeaderProps {
  icon: LucideIcon
  title: string
  subtitle: string
  action?: ReactNode
}

export function PanelHeader({ icon: Icon, title, subtitle, action }: PanelHeaderProps) {
  return (
    <div className="flex items-start justify-between gap-4 flex-wrap pb-5 border-b border-slate-100 dark:border-slate-700">
      <div className="flex items-center gap-3 min-w-0">
        <span className="w-11 h-11 rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950 dark:text-brand-400 flex items-center justify-center shrink-0">
          <Icon className="w-5 h-5" />
        </span>
        <span className="min-w-0">
          <span className="block text-xl font-bold text-slate-900 dark:text-slate-100 truncate">{title}</span>
          <span className="block text-sm text-slate-500 dark:text-slate-400">{subtitle}</span>
        </span>
      </div>
      {action}
    </div>
  )
}

interface SectionHeadingProps {
  icon?: LucideIcon
  label: string
  subline?: string
  action?: ReactNode
  rightNote?: string
}

export function SectionHeading({ icon: Icon, label, subline, action, rightNote }: SectionHeadingProps) {
  return (
    <div className="flex items-start justify-between gap-4 flex-wrap mb-3">
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          {Icon && <Icon className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400 shrink-0" />}
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {label}
          </h3>
        </div>
        {subline && <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{subline}</p>}
      </div>
      {rightNote && <span className="text-xs text-slate-400 dark:text-slate-500">{rightNote}</span>}
      {action}
    </div>
  )
}

interface ToggleProps {
  checked: boolean
  onChange: (v: boolean) => void
  label: string
}

export function Toggle({ checked, onChange, label }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative w-11 h-6 rounded-full shrink-0 transition-colors',
        checked ? 'bg-brand-600' : 'bg-slate-300 dark:bg-slate-600',
      )}
    >
      <span
        className={cn(
          'absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform',
          checked && 'translate-x-5',
        )}
      />
    </button>
  )
}

interface EmptyStateProps {
  icon: LucideIcon
  title: string
  description?: string
  action?: ReactNode
}

export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-16 px-4">
      <span className="w-16 h-16 rounded-2xl bg-slate-50 dark:bg-slate-700/50 flex items-center justify-center mb-4">
        <Icon className="w-7 h-7 text-slate-300 dark:text-slate-500" />
      </span>
      <p className="text-base font-bold text-slate-900 dark:text-slate-100">{title}</p>
      {description && (
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-sm">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
