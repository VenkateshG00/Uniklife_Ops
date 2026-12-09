import { type LucideIcon } from 'lucide-react'
import { cn } from '../../lib/utils'

export type StatTileTone = 'blue' | 'green' | 'amber' | 'purple' | 'slate'

export interface StatTile {
  id: string
  /** Tiny uppercase label, e.g. "TOTAL TEMPLATES". */
  label: string
  value: string | number
  /** Coloured word next to the value, e.g. "Live". */
  accent?: string
  accentTone?: StatTileTone
  caption?: string
  icon: LucideIcon
}

export interface StatTilesProps {
  stats: StatTile[]
  className?: string
}

const ICON_TONE: Record<StatTileTone, string> = {
  blue:   'bg-brand-50 text-brand-600 dark:bg-brand-950 dark:text-brand-400',
  green:  'bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400',
  amber:  'bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-400',
  purple: 'bg-purple-50 text-purple-600 dark:bg-purple-950 dark:text-purple-400',
  slate:  'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300',
}

const TEXT_TONE: Record<StatTileTone, string> = {
  blue:   'text-brand-600 dark:text-brand-400',
  green:  'text-emerald-600 dark:text-emerald-400',
  amber:  'text-amber-600 dark:text-amber-400',
  purple: 'text-purple-600 dark:text-purple-400',
  slate:  'text-slate-500 dark:text-slate-400',
}

export function StatTiles({ stats, className }: StatTilesProps) {
  return (
    <div
      className={cn(
        'bg-white rounded-2xl border border-slate-200 dark:bg-slate-800 dark:border-slate-700',
        className
      )}
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-slate-100 dark:lg:divide-slate-700">
        {stats.map(stat => {
          const tone = stat.accentTone ?? 'blue'
          const Icon = stat.icon
          return (
            <div key={stat.id} className="flex items-start gap-3 p-5 min-w-0">
              <span
                className={cn(
                  'w-9 h-9 rounded-lg flex items-center justify-center shrink-0',
                  ICON_TONE[tone]
                )}
              >
                <Icon className="w-4 h-4" />
              </span>

              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 truncate">
                  {stat.label}
                </p>
                <p className="flex items-baseline gap-1.5 mt-0.5">
                  <span className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                    {stat.value}
                  </span>
                  {stat.accent && (
                    <span className={cn('text-sm font-semibold', TEXT_TONE[tone])}>
                      {stat.accent}
                    </span>
                  )}
                </p>
                {stat.caption && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                    {stat.caption}
                  </p>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
