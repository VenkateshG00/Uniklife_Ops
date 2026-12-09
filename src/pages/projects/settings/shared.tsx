import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Info } from 'lucide-react'
import { cn } from '../../../lib/utils'

/* ─── Tabs ─────────────────────────────────────────────────────────────── */

export interface TabDef<T extends string> {
  value: T
  label: string
}

interface PillTabsProps<T extends string> {
  tabs: TabDef<T>[]
  value: T
  onChange: (v: T) => void
  /** `sm` is used for the nested Workflow tabs. */
  size?: 'md' | 'sm'
  className?: string
}

export function PillTabs<T extends string>({
  tabs, value, onChange, size = 'md', className,
}: PillTabsProps<T>) {
  return (
    <div role="tablist" className={cn('flex items-center gap-1 flex-wrap', className)}>
      {tabs.map(t => {
        const active = t.value === value
        return (
          <button
            key={t.value}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(t.value)}
            className={cn(
              'rounded-lg transition-colors',
              size === 'md' ? 'px-4 py-2 text-sm' : 'px-3 py-1.5 text-sm',
              active
                ? size === 'md'
                  ? 'bg-slate-100 font-semibold text-slate-900 dark:bg-slate-700 dark:text-slate-100'
                  : 'bg-brand-50 font-semibold text-brand-700 dark:bg-brand-950 dark:text-brand-300'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200',
            )}
          >
            {t.label}
          </button>
        )
      })}
    </div>
  )
}

/* ─── Card shell ───────────────────────────────────────────────────────── */

interface SettingsCardProps {
  title: string
  subtitle?: string
  info?: string
  icon?: LucideIcon
  action?: ReactNode
  children: ReactNode
  className?: string
}

export function SettingsCard({
  title, subtitle, info, icon: Icon, action, children, className,
}: SettingsCardProps) {
  return (
    <section className={cn(
      'bg-white rounded-2xl border border-slate-200 p-6',
      'dark:bg-slate-800 dark:border-slate-700',
      className,
    )}>
      <div className="flex items-start justify-between gap-4 flex-wrap pb-5 border-b border-slate-100 dark:border-slate-700">
        <div className="flex items-center gap-3 min-w-0">
          {Icon && (
            <span className="w-11 h-11 rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950 dark:text-brand-400 flex items-center justify-center shrink-0">
              <Icon className="w-5 h-5" />
            </span>
          )}
          <div className="min-w-0">
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              <span className="truncate">{title}</span>
              {info && <InfoHint text={info} />}
            </h2>
            {subtitle && (
              <p className="text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>
            )}
          </div>
        </div>
        {action}
      </div>
      <div className="pt-5">{children}</div>
    </section>
  )
}

export function InfoHint({ text }: { text: string }) {
  return (
    <span title={text} className="shrink-0 text-slate-300 dark:text-slate-600 cursor-help">
      <Info className="w-4 h-4" aria-hidden />
      <span className="sr-only">{text}</span>
    </span>
  )
}

/** A label + description + control row, used throughout the step detail pane. */
export function FieldRow({
  label, info, description, children,
}: {
  label: string
  info?: string
  description?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="flex items-start justify-between gap-4 flex-wrap py-4 border-b border-slate-100 dark:border-slate-700 last:border-0">
      <div className="min-w-0 sm:w-44 shrink-0">
        <span className="text-sm font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
          {label}
          {info && <InfoHint text={info} />}
        </span>
      </div>
      <div className="flex-1 min-w-0">
        {children}
        {description && (
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">{description}</div>
        )}
      </div>
    </div>
  )
}
