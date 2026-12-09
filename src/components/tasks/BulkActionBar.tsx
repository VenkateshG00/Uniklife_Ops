import { useEffect, useRef, useState } from 'react'
import { CheckCircle2, UserRound, Flag, Trash2, X, Loader2 } from 'lucide-react'
import { cn } from '../../lib/utils'
import { useAssignableStaff } from '../../hooks/useTaskFormOptions'
import { useTaskPriorities } from '../../hooks/useTaskAdmin'
import { useUpdateTaskStatus, useUpdateTaskFromOrg, useDeleteTask } from '../../hooks/useTasks'
import type { BulkSelectApi } from '../../hooks/useBulkSelect'
import type { TaskPriority } from '../../types'

export interface BulkActionBarProps {
  bulk: BulkSelectApi
}

type OpenPopover = 'assign' | 'priority' | null

/**
 * Sticky action bar shown while a list is in multi-select mode.
 *
 * Mutations are issued per task rather than as one statement — the task hooks
 * are single-row, and going through them keeps cache invalidation and toasts
 * consistent with every other write in the app.
 */
export function BulkActionBar({ bulk }: BulkActionBarProps) {
  const [popover, setPopover] = useState<OpenPopover>(null)
  const [busy, setBusy] = useState(false)
  const barRef = useRef<HTMLDivElement>(null)

  const { data: staff = [] } = useAssignableStaff()
  const { data: priorities = [] } = useTaskPriorities()

  const updateStatus = useUpdateTaskStatus('')
  const updateTask = useUpdateTaskFromOrg()
  const deleteTask = useDeleteTask('')

  useEffect(() => {
    if (!popover) return
    const onPointer = (e: MouseEvent) => {
      if (!barRef.current?.contains(e.target as Node)) setPopover(null)
    }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setPopover(null) }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [popover])

  if (!bulk.active) return null

  const ids = [...bulk.selectedIds]
  const nothingPicked = ids.length === 0

  /** Runs `fn` for every selected task, then leaves the selection clean. */
  const runOnEach = async (fn: (id: string) => Promise<unknown>) => {
    if (nothingPicked) return
    setBusy(true)
    try {
      for (const id of ids) await fn(id)
      bulk.clear()
      setPopover(null)
    } finally {
      setBusy(false)
    }
  }

  const complete = () => runOnEach(id => updateStatus.mutateAsync({ id, status: 'completed' }))

  const assign = (profileId: string | null) =>
    runOnEach(id => updateTask.mutateAsync({ id, assigned_to_id: profileId } as never))

  const setPriority = (slug: string) =>
    runOnEach(id => updateTask.mutateAsync({ id, priority: slug } as never))

  const remove = () => {
    const n = ids.length
    const ok = window.confirm(
      `Move ${n} task${n === 1 ? '' : 's'} to trash? You can restore ${n === 1 ? 'it' : 'them'} from Trash.`,
    )
    if (!ok) return
    void runOnEach(id => deleteTask.mutateAsync(id))
  }

  const actionBtn =
    'inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors ' +
    'text-slate-700 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed ' +
    'dark:text-slate-200 dark:hover:bg-slate-700'

  const popoverShell =
    'absolute bottom-full mb-2 w-56 max-h-64 overflow-y-auto rounded-xl border border-slate-200 ' +
    'bg-white p-1.5 shadow-lg dark:border-slate-700 dark:bg-slate-800'

  const rowBtn =
    'w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-left text-slate-700 ' +
    'hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700 transition-colors'

  return (
    <section
      ref={barRef}
      aria-label="Bulk actions"
      className="sticky bottom-4 z-30 mx-auto w-fit max-w-full"
    >
      <div className="flex items-center gap-1 flex-wrap rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-lg dark:border-slate-700 dark:bg-slate-800">
        <span className="px-2 text-sm font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
          {bulk.count} selected
        </span>

        <span className="w-px h-5 bg-slate-200 dark:bg-slate-600 mx-1" aria-hidden="true" />

        <button onClick={complete} disabled={nothingPicked || busy} className={actionBtn}>
          {busy ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : <CheckCircle2 className="w-4 h-4" aria-hidden="true" />}
          Complete
        </button>

        {/* Assign */}
        <div className="relative">
          <button
            onClick={() => setPopover(p => (p === 'assign' ? null : 'assign'))}
            disabled={nothingPicked || busy}
            aria-haspopup="menu"
            aria-expanded={popover === 'assign'}
            className={actionBtn}
          >
            <UserRound className="w-4 h-4" aria-hidden="true" /> Assign to…
          </button>
          {popover === 'assign' && (
            <div role="menu" aria-label="Assign to" className={cn(popoverShell, 'left-0')}>
              <button role="menuitem" onClick={() => void assign(null)} className={rowBtn}>
                <span className="w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-700 shrink-0" aria-hidden="true" />
                Unassigned
              </button>
              {staff.map(s => (
                <button key={s.id} role="menuitem" onClick={() => void assign(s.id)} className={rowBtn}>
                  <span className="w-5 h-5 rounded-full bg-brand-100 text-brand-700 text-[10px] font-bold flex items-center justify-center shrink-0 dark:bg-brand-900 dark:text-brand-200" aria-hidden="true">
                    {s.full_name?.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="truncate">{s.full_name}</span>
                </button>
              ))}
              {staff.length === 0 && (
                <p className="px-3 py-2 text-sm text-slate-400">No people found.</p>
              )}
            </div>
          )}
        </div>

        {/* Priority */}
        <div className="relative">
          <button
            onClick={() => setPopover(p => (p === 'priority' ? null : 'priority'))}
            disabled={nothingPicked || busy}
            aria-haspopup="menu"
            aria-expanded={popover === 'priority'}
            className={actionBtn}
          >
            <Flag className="w-4 h-4" aria-hidden="true" /> Set priority…
          </button>
          {popover === 'priority' && (
            <div role="menu" aria-label="Set priority" className={cn(popoverShell, 'left-0')}>
              {(priorities as TaskPriority[]).map(p => (
                <button key={p.id} role="menuitem" onClick={() => void setPriority(p.slug)} className={rowBtn}>
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: p.color }} aria-hidden="true" />
                  {p.name}
                </button>
              ))}
              {priorities.length === 0 && (
                <p className="px-3 py-2 text-sm text-slate-400">No priorities configured.</p>
              )}
            </div>
          )}
        </div>

        <button
          onClick={remove}
          disabled={nothingPicked || busy}
          className={cn(actionBtn, 'text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40')}
        >
          <Trash2 className="w-4 h-4" aria-hidden="true" /> Delete
        </button>

        <span className="w-px h-5 bg-slate-200 dark:bg-slate-600 mx-1" aria-hidden="true" />

        <button onClick={bulk.exit} disabled={busy} className={actionBtn}>
          <X className="w-4 h-4" aria-hidden="true" /> Cancel
        </button>
      </div>
    </section>
  )
}
