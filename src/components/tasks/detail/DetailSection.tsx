import { useState } from 'react'
import { ChevronDown, type LucideIcon } from 'lucide-react'
import { cn } from '../../../lib/utils'

export interface DetailSectionProps {
  title: string
  icon: LucideIcon
  count?: number
  /** Rendered to the left of the chevron, e.g. a progress figure. */
  meta?: React.ReactNode
  defaultOpen?: boolean
  children: React.ReactNode
}

export function DetailSection({
  title, icon: Icon, count, meta, defaultOpen = true, children,
}: DetailSectionProps) {
  const [open, setOpen] = useState(defaultOpen)

  return (
    <section className="border-t border-slate-100 dark:border-slate-700 pt-4">
      <div className="flex items-center justify-between gap-2">
        <button
          onClick={() => setOpen(o => !o)}
          className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100 min-w-0"
        >
          <Icon className="w-4 h-4 text-slate-400 shrink-0" />
          <span className="truncate">{title}</span>
          {count !== undefined && (
            <span className="text-slate-400 font-normal">{count}</span>
          )}
          <ChevronDown
            className={cn(
              'w-4 h-4 text-slate-400 transition-transform shrink-0',
              !open && '-rotate-90',
            )}
          />
        </button>
        {meta}
      </div>

      {open && <div className="mt-3">{children}</div>}
    </section>
  )
}
