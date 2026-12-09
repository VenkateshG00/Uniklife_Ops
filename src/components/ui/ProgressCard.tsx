import { cn } from '../../lib/utils'
import { Activatable } from './Activatable'
import type { LucideIcon } from 'lucide-react'

interface ProgressCardProps {
  title: string
  current: number
  total: number
  unit?: string
  icon: LucideIcon
  color: string
  className?: string
  onClick?: () => void
}

export function ProgressCard({
  title,
  current,
  total,
  unit,
  icon: Icon,
  color,
  className,
  onClick,
}: ProgressCardProps) {
  const pct = total > 0 ? Math.round((current / total) * 100) : 0
  const clamped = Math.min(100, pct)

  const colorMap: Record<string, { bg: string; iconBg: string; iconText: string; bar: string }> = {
    brand:   { bg: 'bg-brand-50',   iconBg: 'bg-brand-100',   iconText: 'text-brand-600',   bar: 'bg-brand-500' },
    emerald: { bg: 'bg-emerald-50', iconBg: 'bg-emerald-100', iconText: 'text-emerald-600', bar: 'bg-emerald-500' },
    amber:   { bg: 'bg-amber-50',   iconBg: 'bg-amber-100',   iconText: 'text-amber-600',   bar: 'bg-amber-500' },
    red:     { bg: 'bg-red-50',     iconBg: 'bg-red-100',     iconText: 'text-red-600',     bar: 'bg-red-500' },
    indigo:  { bg: 'bg-indigo-50',  iconBg: 'bg-indigo-100',  iconText: 'text-indigo-600',  bar: 'bg-indigo-500' },
    purple:  { bg: 'bg-purple-50',  iconBg: 'bg-purple-100',  iconText: 'text-purple-600',  bar: 'bg-purple-500' },
    teal:    { bg: 'bg-teal-50',    iconBg: 'bg-teal-100',    iconText: 'text-teal-600',    bar: 'bg-teal-500' },
  }
  const c = colorMap[color] ?? colorMap.brand

  return (
    <Activatable
      onActivate={onClick}
      label={`${title}: ${current} of ${total}${unit ? ` ${unit}` : ''}, ${pct}%`}
      className={cn('card p-4', onClick && 'cursor-pointer card-hover', className)}
    >
      <div className="flex items-center gap-3 mb-3">
        <div className={cn('w-9 h-9 rounded-xl flex items-center justify-center', c.iconBg)}>
          <Icon className={cn('w-4 h-4', c.iconText)} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">{title}</p>
          <p className="text-xs text-slate-400 dark:text-slate-500">
            {current}{unit ? ` ${unit}` : ''} / {total}{unit ? ` ${unit}` : ''}
          </p>
        </div>
        <span className={cn('text-lg font-bold', c.iconText)}>{pct}%</span>
      </div>

      <div className="progress-bar">
        <div
          className={cn('progress-bar-fill', c.bar)}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </Activatable>
  )
}
