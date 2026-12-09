import { cn } from '../../../lib/utils'
import { CARD } from './types'

export interface InsightsStats {
  openNow: number
  openOverduePct: number
  overdueNow: number
  deliveredPct: number | null
  deliveredCompleted: number
  deliveredDue: number
  projectsOnTrack: number
  projectsTotal: number
}

function Card({
  label, value, caption, valueClass,
}: {
  label: string
  value: string
  caption: string
  valueClass?: string
}) {
  return (
    <div className={cn(CARD, 'p-5 min-w-0')}>
      <p className="text-sm text-slate-500 dark:text-slate-400 truncate">{label}</p>
      <p className={cn('text-3xl font-bold mt-1 text-slate-900 dark:text-slate-100', valueClass)}>
        {value}
      </p>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{caption}</p>
    </div>
  )
}

export function StatCards({
  stats,
  rangeLabel,
  // The project workspace reuses this card to count steps, not projects.
  onTrackUnit = { plural: 'Projects', singular: 'project' },
}: {
  stats: InsightsStats
  rangeLabel: string
  onTrackUnit?: { plural: string; singular: string }
}) {
  const {
    openNow, openOverduePct, overdueNow,
    deliveredPct, deliveredCompleted, deliveredDue,
    projectsOnTrack, projectsTotal,
  } = stats

  const projectsBehind = projectsTotal - projectsOnTrack

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <Card
        label="Open work right now"
        value={String(openNow)}
        caption={`${openOverduePct}% of it is overdue`}
      />
      <Card
        label="Overdue right now"
        value={String(overdueNow)}
        valueClass={overdueNow === 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}
        caption={overdueNow === 0
          ? 'Everyone is on schedule'
          : `${overdueNow} need attention`}
      />
      <Card
        label={`Delivered on time · ${rangeLabel}`}
        value={deliveredPct === null ? '—' : `${deliveredPct}%`}
        caption={`${deliveredCompleted} of ${deliveredDue} due tasks completed`}
      />
      <Card
        label={`${onTrackUnit.plural} on track`}
        value={`${projectsOnTrack}/${projectsTotal}`}
        caption={projectsBehind === 0
          ? `No ${onTrackUnit.singular} has overdue work`
          : `${projectsBehind} with overdue work`}
      />
    </div>
  )
}
