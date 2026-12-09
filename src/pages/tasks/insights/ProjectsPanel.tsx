import { ArrowUpRight } from 'lucide-react'
import { cn } from '../../../lib/utils'
import { CARD, BUCKET_LEGEND } from './types'
import type { GroupRow } from './types'
import { SegmentedBar, Legend } from './SegmentedBar'

/**
 * One row of the Projects panel.
 *
 * Deliberately not `GroupBarRow`: a project row has two targets — the name
 * focuses the page, the bar opens the board — and it can carry an "Event"
 * badge. Nesting a button inside that shared clickable row would be invalid
 * markup, so this renders the same visual with the two targets separated.
 */
function ProjectRow({
  row,
  selected,
  onSelect,
  onOpen,
}: {
  row: GroupRow
  selected: boolean
  onSelect: (key: string) => void
  onOpen?: (projectId: string) => void
}) {
  const openable = !!row.projectId && !!onOpen

  return (
    <div
      className={cn(
        'py-2.5 px-2 -mx-2 rounded-lg transition-colors',
        selected ? 'bg-brand-50 dark:bg-brand-950/30' : 'hover:bg-slate-50 dark:hover:bg-slate-700/40',
      )}
    >
      <div className="flex items-baseline justify-between gap-3 mb-1.5 min-w-0">
        <button
          type="button"
          onClick={() => onSelect(row.key)}
          className="min-w-0 flex items-baseline gap-2 text-left"
        >
          <span className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate hover:underline">
            {row.name}
          </span>
          {row.badge && (
            <span className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400">
              {row.badge}
            </span>
          )}
        </button>

        <span className="text-xs text-slate-500 dark:text-slate-400 shrink-0 tabular-nums">
          {row.total} due &nbsp;{row.completedPct}% completed
        </span>
      </div>

      {openable ? (
        <button
          type="button"
          onClick={() => onOpen!(row.projectId!)}
          title={`Open ${row.name}`}
          className="block w-full cursor-pointer"
        >
          <SegmentedBar counts={row.counts} />
        </button>
      ) : (
        <SegmentedBar counts={row.counts} />
      )}
    </div>
  )
}

export function ProjectsPanel({
  rows,
  rangeLabel,
  selectedGroup,
  onSelectGroup,
  onOpenProject,
  onViewAll,
}: {
  rows: GroupRow[]
  rangeLabel: string
  selectedGroup: string
  onSelectGroup: (key: string) => void
  onOpenProject: (projectId: string) => void
  onViewAll: () => void
}) {
  return (
    <div className={cn(CARD, 'p-5 min-w-0')}>
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="min-w-0">
          <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Projects</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Progress and overdue work · {rangeLabel}. Click a name to focus on it, or a number to open the board.
          </p>
        </div>
        <button
          type="button"
          onClick={onViewAll}
          className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:underline dark:text-brand-400 shrink-0"
        >
          All projects <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {rows.length === 0 ? (
        <p className="text-sm text-slate-400 dark:text-slate-500 text-center py-12">
          No task data for this range.
        </p>
      ) : (
        <>
          <div className="mt-3">
            {rows.map(r => (
              <ProjectRow
                key={r.key}
                row={r}
                selected={r.key === selectedGroup}
                onSelect={key => onSelectGroup(key === selectedGroup ? 'all' : key)}
                onOpen={onOpenProject}
              />
            ))}
          </div>
          <Legend items={BUCKET_LEGEND} className="mt-3" />
        </>
      )}
    </div>
  )
}
