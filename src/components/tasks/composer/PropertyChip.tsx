import { useId, type ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '../../../lib/utils'

export interface PropertyChipProps {
  icon?: LucideIcon
  /** The property name when unset, its value when set. */
  label: string
  /** Drives the whole visual treatment: dashed+muted vs solid+tinted. */
  isSet?: boolean
  open: boolean
  onToggle: () => void
  /** Rendered before the label — an avatar, a colour dot. */
  leading?: ReactNode
  /** The popover. Positioned by this component's relative wrapper. */
  children?: ReactNode
  disabled?: boolean
  /** Full accessible name, e.g. "Priority: High". Falls back to `label`. */
  srLabel?: string
}

/**
 * One property pill in the composer.
 *
 * Set and unset are deliberately different shapes, not just different colours:
 * a dashed outline reads as "empty slot" and a solid tinted fill reads as
 * "has a value" without relying on hue, which matters for colour-blind users
 * and in dark mode where tint alone is weak.
 */
export function PropertyChip({
  icon: Icon, label, isSet, open, onToggle, leading, children, disabled, srLabel,
}: PropertyChipProps) {
  const id = useId()

  return (
    <div className="relative">
      <button
        type="button"
        id={id}
        onClick={onToggle}
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={srLabel ?? label}
        className={cn(
          'inline-flex max-w-[16rem] items-center gap-1.5 rounded-full px-3 py-1.5 text-sm transition-colors',
          'disabled:cursor-not-allowed disabled:opacity-50',
          isSet
            ? 'border border-brand-200 bg-brand-50 font-semibold text-brand-700 hover:bg-brand-100 dark:border-brand-800 dark:bg-brand-950/50 dark:text-brand-300 dark:hover:bg-brand-950'
            : 'border border-dashed border-slate-300 text-slate-500 hover:border-slate-400 hover:text-slate-700 dark:border-slate-600 dark:text-slate-400 dark:hover:text-slate-200',
          open && !isSet && 'border-solid border-slate-400 text-slate-700 dark:text-slate-200',
        )}
      >
        {leading}
        {!leading && Icon && <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
        <span className="truncate">{label}</span>
      </button>
      {children}
    </div>
  )
}
