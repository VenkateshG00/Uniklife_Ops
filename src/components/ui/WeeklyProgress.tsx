import { Trophy } from 'lucide-react'
import { CollapsibleCard } from './CollapsibleCard'

interface WeeklyProgressProps {
  title?: string
  subtitle?: string
  level: number
  streakDays: number
  badges: number
  onViewProgress?: () => void
}

export function WeeklyProgress({
  title = 'Weekly progress',
  subtitle,
  level,
  streakDays,
  badges,
  onViewProgress,
}: WeeklyProgressProps) {
  return (
    <CollapsibleCard title={title} subtitle={subtitle}>
      <div className="flex items-center gap-x-6 gap-y-2 flex-wrap">
        <span className="w-9 h-9 shrink-0 rounded-lg flex items-center justify-center bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-400">
          <Trophy className="w-[18px] h-[18px]" />
        </span>

        <span className="text-sm font-bold text-slate-900 dark:text-slate-100">Level {level}</span>
        <span className="text-sm text-slate-500 dark:text-slate-400">{streakDays}-workday streak</span>
        <span className="text-sm text-slate-500 dark:text-slate-400">{badges} badges</span>

        {onViewProgress && (
          <button
            type="button"
            onClick={onViewProgress}
            className="ml-auto text-xs font-semibold text-brand-600 hover:text-brand-700 hover:underline dark:text-brand-400 dark:hover:text-brand-300"
          >
            View progress
          </button>
        )}
      </div>
    </CollapsibleCard>
  )
}
