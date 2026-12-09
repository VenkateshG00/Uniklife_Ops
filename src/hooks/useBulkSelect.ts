import { useCallback, useMemo, useState } from 'react'

/**
 * Multi-select state for a task list.
 *
 * Kept out of `TaskListView` so that component only has to render a checkbox
 * per row and the action bar — the selection bookkeeping, and the rule that
 * leaving the mode clears the selection, live here.
 */
export interface BulkSelectApi {
  /** True while the list is in multi-select mode. */
  active: boolean
  selectedIds: Set<string>
  count: number
  enter: () => void
  /** Leaves the mode and drops the selection. */
  exit: () => void
  toggle: (id: string) => void
  isSelected: (id: string) => boolean
  /** Selects every id passed, replacing the current selection. */
  selectAll: (ids: string[]) => void
  /** Empties the selection but stays in the mode. */
  clear: () => void
}

export function useBulkSelect(): BulkSelectApi {
  const [active, setActive] = useState(false)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set())

  const enter = useCallback(() => setActive(true), [])

  const exit = useCallback(() => {
    setActive(false)
    setSelectedIds(new Set())
  }, [])

  const toggle = useCallback((id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  const isSelected = useCallback((id: string) => selectedIds.has(id), [selectedIds])

  const selectAll = useCallback((ids: string[]) => setSelectedIds(new Set(ids)), [])

  const clear = useCallback(() => setSelectedIds(new Set()), [])

  return useMemo(
    () => ({ active, selectedIds, count: selectedIds.size, enter, exit, toggle, isSelected, selectAll, clear }),
    [active, selectedIds, enter, exit, toggle, isSelected, selectAll, clear],
  )
}
