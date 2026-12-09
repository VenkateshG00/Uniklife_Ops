import { GripVertical } from 'lucide-react'
import { cn } from '../../lib/utils'

export interface ReorderHandleProps {
  /** Name of the thing being moved, used in the accessible label. */
  label: string
  /** Called with the direction to move. No-op at the ends of the list. */
  onMove: (direction: 'up' | 'down') => void
  canMoveUp: boolean
  canMoveDown: boolean
  disabled?: boolean
  className?: string
}

/**
 * Keyboard-accessible drag handle for reorderable lists.
 *
 * The lists it serves are `<li draggable>` with drag-and-drop only, which is
 * unusable without a mouse. This gives the same reorder a keyboard path:
 * focus the handle, then Alt+ArrowUp / Alt+ArrowDown.
 *
 * Alt is required so the arrows still scroll the page normally — matching the
 * Alt+Arrow convention already used by `TaskBoard` for moving cards between
 * columns, so the two reorder surfaces behave the same way.
 *
 * Renders the identical GripVertical glyph the lists used before, so there is
 * no visual change; it is simply focusable now.
 */
export function ReorderHandle({
  label,
  onMove,
  canMoveUp,
  canMoveDown,
  disabled = false,
  className,
}: ReorderHandleProps) {
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!e.altKey) return
    if (e.key === 'ArrowUp' && canMoveUp) {
      e.preventDefault()
      onMove('up')
    } else if (e.key === 'ArrowDown' && canMoveDown) {
      e.preventDefault()
      onMove('down')
    }
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onKeyDown={onKeyDown}
      aria-label={`Reorder ${label}. Press Alt with the up or down arrow to move it.`}
      className={cn(
        'shrink-0 cursor-grab rounded disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
    >
      <GripVertical
        className="w-4 h-4 text-slate-300 dark:text-slate-600"
        aria-hidden="true"
      />
    </button>
  )
}

/** Moves `id` one slot in `ids`, returning a new array. */
export function moveInList(ids: string[], id: string, direction: 'up' | 'down'): string[] {
  const i = ids.indexOf(id)
  const j = direction === 'up' ? i - 1 : i + 1
  if (i === -1 || j < 0 || j >= ids.length) return ids
  const next = [...ids]
  ;[next[i], next[j]] = [next[j], next[i]]
  return next
}
