import { cn } from '../../../lib/utils'
import { BUCKET_COLOR, BUCKET_LABEL, BUCKET_ORDER } from './types'
import type { BucketCounts, GroupRow } from './types'
import { totalOf } from './compute'

/** A dot + label legend, shared by every chart on the Insights page. */
export function Legend({
  items,
  className,
}: {
  items: { color: string; label: string }[]
  className?: string
}) {
  return (
    <div className={cn('flex flex-wrap items-center gap-x-4 gap-y-1.5', className)}>
      {items.map(i => (
        <span key={i.label} className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
          <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: i.color }} />
          {i.label}
        </span>
      ))}
    </div>
  )
}

/** One horizontal bar split into the four delivery buckets. */
export function SegmentedBar({ counts, className }: { counts: BucketCounts; className?: string }) {
  const total = totalOf(counts)
  return (
    <div
      className={cn(
        'flex h-2 w-full rounded-full overflow-hidden bg-slate-100 dark:bg-slate-700',
        className,
      )}
    >
      {total > 0 && BUCKET_ORDER.map(b => {
        const n = counts[b]
        if (!n) return null
        return (
          <span
            key={b}
            className="h-full first:rounded-l-full last:rounded-r-full"
            style={{ width: `${(n / total) * 100}%`, backgroundColor: BUCKET_COLOR[b] }}
            title={`${BUCKET_LABEL[b]}: ${n}`}
          />
        )
      })}
    </div>
  )
}

/** The Events / Where-the-work-goes row: name, counts, bar. */
export function GroupBarRow({
  row,
  onSelect,
  selected,
}: {
  row: GroupRow
  onSelect?: (key: string) => void
  selected?: boolean
}) {
  const className = cn(
    'py-2.5 rounded-lg transition-colors',
    onSelect && 'w-full text-left cursor-pointer px-2 -mx-2 hover:bg-slate-50 dark:hover:bg-slate-700/40',
    onSelect && 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-800',
    selected && 'bg-brand-50 dark:bg-brand-950/30',
  )

  const body = (
    <>
      <div className="flex items-baseline justify-between gap-3 mb-1.5 min-w-0">
        <span className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
          {row.name}
        </span>
        <span className="text-xs text-slate-500 dark:text-slate-400 shrink-0 tabular-nums">
          {row.total} due &nbsp;{row.completedPct}% completed
        </span>
      </div>
      {/* Segments are presentational: one tab stop per row, not per segment. */}
      <SegmentedBar counts={row.counts} />
    </>
  )

  // A real button when it does something, a plain div when it does not.
  // The previous version put role/tabIndex/onKeyDown behind the same ternary
  // as onClick, which was correct but unprovable to the linter — and hand-rolled
  // Enter/Space handling that a button gives for free.
  if (!onSelect) return <div className={className}>{body}</div>

  return (
    <button
      type="button"
      className={className}
      aria-pressed={selected}
      onClick={() => onSelect(row.key)}
    >
      {body}
    </button>
  )
}
