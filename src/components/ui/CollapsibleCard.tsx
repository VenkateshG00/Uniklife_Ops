import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '../../lib/utils'

export interface CollapsibleCardProps {
  title: string
  subtitle?: string
  icon?: LucideIcon
  /** Rendered in the header, to the left of the collapse chevron. */
  headerRight?: React.ReactNode
  collapsible?: boolean
  defaultOpen?: boolean
  /** Rendered below a top border, hidden while collapsed. */
  footer?: React.ReactNode
  children: React.ReactNode
  className?: string
}

export function CollapsibleCard({
  title,
  subtitle,
  icon: Icon,
  headerRight,
  collapsible = true,
  defaultOpen = true,
  footer,
  children,
  className,
}: CollapsibleCardProps) {
  const [open, setOpen] = useState(defaultOpen)
  const isOpen = collapsible ? open : true

  return (
    <div
      className={cn(
        'bg-white rounded-2xl border border-slate-200 dark:bg-slate-800 dark:border-slate-700',
        className
      )}
    >
      <div className="flex items-start justify-between gap-3 p-5 pb-4">
        <div className="flex items-start gap-3 min-w-0">
          {Icon && (
            <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-700 flex items-center justify-center shrink-0">
              <Icon className="w-4 h-4 text-slate-600 dark:text-slate-300" />
            </div>
          )}
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">{title}</h2>
            {subtitle && (
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {headerRight}
          {collapsible && (
            <button
              type="button"
              onClick={() => setOpen(o => !o)}
              aria-expanded={isOpen}
              aria-label={isOpen ? `Collapse ${title}` : `Expand ${title}`}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-700 dark:hover:text-slate-200 transition-colors"
            >
              <ChevronDown
                className={cn('w-4 h-4 transition-transform duration-200', isOpen && 'rotate-180')}
              />
            </button>
          )}
        </div>
      </div>

      {isOpen && (
        <>
          <div className="px-5 pb-5">{children}</div>
          {footer && (
            <div className="border-t border-slate-100 dark:border-slate-700 px-5 py-3">
              {footer}
            </div>
          )}
        </>
      )}
    </div>
  )
}
