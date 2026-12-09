import { cn } from '../../lib/utils'
import { readiness } from '../../lib/tokens'

interface StatsRingProps {
  value: number
  label: string
  color: string
  size?: number
  className?: string
}

export function StatsRing({ value, label, color, size = 64, className }: StatsRingProps) {
  const clamped = Math.min(100, Math.max(0, Math.round(value)))
  const radius = (size - 10) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (clamped / 100) * circumference

  return (
    <div className={cn('flex flex-col items-center gap-1.5', className)}>
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={readiness.track}
            strokeWidth={4}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={4}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className="transition-all duration-700"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-sm font-bold text-slate-900 dark:text-slate-100">{clamped}%</span>
        </div>
      </div>
      <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 text-center leading-tight">{label}</span>
    </div>
  )
}
