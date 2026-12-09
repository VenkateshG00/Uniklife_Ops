import { Tag } from 'lucide-react'
import { cn } from '../../../lib/utils'
import { CARD, BUCKET_LEGEND } from './types'
import type { GroupRow } from './types'
import { GroupBarRow, Legend } from './SegmentedBar'

export type WorkDimension = 'categories' | 'tags' | 'status'

const DIMENSIONS: { value: WorkDimension; label: string }[] = [
  { value: 'categories', label: 'Categories' },
  { value: 'tags', label: 'Tags' },
  { value: 'status', label: 'Status' },
]

export function WhereWorkGoes({
  rows,
  dimension,
  onDimensionChange,
  rangeLabel,
  selectedGroup,
  onSelectGroup,
  hasTags = true,
  onManageTags,
}: {
  rows: GroupRow[]
  dimension: WorkDimension
  onDimensionChange: (d: WorkDimension) => void
  rangeLabel: string
  selectedGroup: string
  onSelectGroup: (key: string) => void
  /** False when the workspace has no tags defined at all. */
  hasTags?: boolean
  onManageTags?: () => void
}) {
  const dimLabel = dimension === 'categories' ? 'category' : dimension === 'status' ? 'status' : 'tag'
  const tagsEmpty = dimension === 'tags' && !hasTags

  return (
    <div className={cn(CARD, 'p-5 min-w-0')}>
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="min-w-0">
          <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Where the work goes</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Tasks due {rangeLabel.toLowerCase()}, by {dimLabel}. Click a name to focus on it, or a number to see the tasks.
            {dimension === 'tags' && !tagsEmpty && (
              <> A task with several tags is counted under each, so these add up to more than the task count.</>
            )}
          </p>
        </div>
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-700 shrink-0">
          {DIMENSIONS.map(d => (
            <button
              key={d.value}
              type="button"
              onClick={() => onDimensionChange(d.value)}
              className={cn(
                'rounded-lg px-3 py-1 text-xs font-semibold transition-colors',
                d.value === dimension
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-slate-100'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200',
              )}
            >
              {d.label}
            </button>
          ))}
        </div>
      </div>

      {tagsEmpty ? (
        <div className="text-center py-12">
          <Tag className="w-7 h-7 mx-auto mb-2 text-slate-300 dark:text-slate-600" />
          <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">No tags yet</p>
          <p className="text-sm text-slate-400 dark:text-slate-500 mt-1">
            Create them in Tasks → Settings → Tags, then tag a task to see it here.
          </p>
          {onManageTags && (
            <button
              type="button"
              onClick={onManageTags}
              className="mt-3 inline-flex items-center rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
            >
              Manage tags
            </button>
          )}
        </div>
      ) : rows.length === 0 ? (
        <p className="text-sm text-slate-400 dark:text-slate-500 text-center py-12">
          No task data for this range.
        </p>
      ) : (
        <>
          <div className="mt-3">
            {rows.map(r => (
              <GroupBarRow
                key={r.key}
                row={r}
                selected={r.key === selectedGroup}
                onSelect={key => onSelectGroup(key === selectedGroup ? 'all' : key)}
              />
            ))}
          </div>
          <Legend items={BUCKET_LEGEND} className="mt-3" />
        </>
      )}
    </div>
  )
}
