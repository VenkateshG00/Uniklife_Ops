import { useCallback, useMemo, useRef, useState } from 'react'
import {
  Plus, Loader2, CheckCircle2, Clock, ListTree, Paperclip, X,
} from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { cn } from '../../lib/utils'
import { brand, neutral, priority, status } from '../../lib/tokens'
import { useTaskStages } from '../../hooks/useTaskAdmin'

export type BoardGroupBy = 'status' | 'stage' | 'priority' | 'assignee' | 'step'

export interface BoardColumn {
  id: string
  label: string
  color?: string
}

export interface TaskBoardProps {
  tasks: any[]
  groupBy?: BoardGroupBy
  /** Overrides the columns derived from `groupBy`. Required for `step`. */
  columns?: BoardColumn[]
  onOpenTask?: (id: string) => void
  /** Resolve to commit, reject to roll the card back. */
  onMoveTask?: (taskId: string, columnId: string) => void | Promise<void>
  /** Creates a task straight into a column. Omit to hide the column + buttons. */
  onCreateTask?: (title: string, columnId: string) => void | Promise<void>
  isLoading?: boolean
  emptyMessage?: string
  density?: 'comfortable' | 'compact'
}

const OPEN_STATUSES = ['pending', 'in_progress', 'blocked']

const PRIORITY_DOT: Record<string, string> = {
  critical: 'bg-red-500',
  high: 'bg-orange-500',
  medium: 'bg-amber-400',
  low: 'bg-slate-300 dark:bg-slate-600',
}

const STATUS_COLUMNS: BoardColumn[] = [
  { id: 'pending', label: 'Pending', color: neutral[500] },
  { id: 'in_progress', label: 'In Progress', color: brand[500] },
  { id: 'blocked', label: 'Blocked', color: status.warning },
  { id: 'completed', label: 'Completed', color: status.success },
]

const PRIORITY_COLUMNS: BoardColumn[] = [
  { id: 'critical', label: 'Critical', color: priority.critical },
  { id: 'high', label: 'High', color: priority.high },
  { id: 'medium', label: 'Medium', color: priority.medium },
  { id: 'low', label: 'Low', color: priority.low },
]

const UNASSIGNED = '__unassigned__'
const NO_COLUMN = '__none__'

/** Which task field each grouping reads and writes. */
const FIELD_BY_GROUP: Record<BoardGroupBy, string> = {
  status: 'status',
  stage: 'stage_id',
  priority: 'priority',
  assignee: 'assigned_to_id',
  step: 'project_step_id',
}

function parse(date?: string | null) {
  if (!date) return null
  try { return parseISO(date) } catch { return null }
}

function isOverdue(task: any, now: Date) {
  if (!OPEN_STATUSES.includes(task.status)) return false
  const d = parse(task.deadline)
  return !!d && d < now
}

function initialsOf(name?: string | null) {
  if (!name) return '?'
  const p = name.trim().split(/\s+/)
  return ((p[0]?.[0] ?? '') + (p[1]?.[0] ?? '')).toUpperCase() || '?'
}

export function TaskBoard({
  tasks,
  groupBy = 'status',
  columns,
  onOpenTask,
  onMoveTask,
  onCreateTask,
  isLoading,
  emptyMessage = 'No tasks to show.',
  density = 'comfortable',
}: TaskBoardProps) {
  const { data: stages = [] } = useTaskStages()

  // A card moved by drag or keyboard renders in its new column immediately;
  // the entry is dropped once the server confirms, or reverted if it rejects.
  const [pending, setPending] = useState<Record<string, string>>({})
  const [dragId, setDragId] = useState<string | null>(null)
  const [dragOver, setDragOver] = useState<string | null>(null)
  const [composerCol, setComposerCol] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const liveRef = useRef<HTMLDivElement>(null)

  const now = useMemo(() => new Date(), [])
  const field = FIELD_BY_GROUP[groupBy]

  const resolved: BoardColumn[] = useMemo(() => {
    if (columns) return columns
    switch (groupBy) {
      case 'status': return STATUS_COLUMNS
      case 'priority': return PRIORITY_COLUMNS
      case 'stage':
        return (stages as any[]).map(s => ({ id: s.id, label: s.name, color: s.color }))
      case 'assignee': {
        const seen = new Map<string, string>()
        tasks.forEach(t => {
          if (t.assigned_to_id) seen.set(t.assigned_to_id, t.profiles?.full_name ?? 'Unknown')
        })
        return [
          ...[...seen].map(([id, label]) => ({ id, label })),
          { id: UNASSIGNED, label: 'Unassigned', color: neutral[400] },
        ]
      }
      // `step` has no sensible default — the project supplies its own.
      default: return []
    }
  }, [columns, groupBy, stages, tasks])

  /** Where a card sits right now, counting any optimistic move. */
  const columnOf = useCallback((task: any): string => {
    if (pending[task.id]) return pending[task.id]
    const raw = task[field]
    if (groupBy === 'assignee') return raw ?? UNASSIGNED
    return raw ?? NO_COLUMN
  }, [pending, field, groupBy])

  const byColumn = useMemo(() => {
    const m = new Map<string, any[]>()
    resolved.forEach(c => m.set(c.id, []))
    tasks.forEach(t => {
      const list = m.get(columnOf(t))
      if (list) list.push(t)
    })
    return m
  }, [tasks, resolved, columnOf])

  const announce = (msg: string) => {
    if (liveRef.current) liveRef.current.textContent = msg
  }

  const move = async (taskId: string, columnId: string) => {
    const task = tasks.find(t => t.id === taskId)
    if (!task || !onMoveTask) return
    if (columnOf(task) === columnId) return   // dropped on its own column

    setPending(p => ({ ...p, [taskId]: columnId }))
    announce(`Moved to ${resolved.find(c => c.id === columnId)?.label ?? columnId}`)
    try {
      await onMoveTask(taskId, columnId)
      // Keep the optimistic value until the refetched row carries it, then the
      // next render reads the real field and this entry becomes redundant.
      setPending(p => {
        const next = { ...p }
        delete next[taskId]
        return next
      })
    } catch {
      // The mutation hook already surfaced the error; just put the card back.
      setPending(p => {
        const next = { ...p }
        delete next[taskId]
        return next
      })
      announce('Move failed, task returned to its column')
    }
  }

  const submitDraft = async (columnId: string) => {
    const title = draft.trim()
    if (title.length < 2 || !onCreateTask) return
    setBusy(true)
    try {
      await onCreateTask(title, columnId)
      setDraft('')
    } finally {
      setBusy(false)
    }
  }

  /** Arrow keys plus Alt move a focused card between columns. */
  // Enter/Space activation comes free from the native <button> the card now
  // renders as; this only adds the Alt+Arrow move shortcut on top of that.
  const onCardKeyDown = (e: React.KeyboardEvent, task: any) => {
    if (!e.altKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return
    e.preventDefault()
    const i = resolved.findIndex(c => c.id === columnOf(task))
    const next = resolved[i + (e.key === 'ArrowRight' ? 1 : -1)]
    if (next) void move(task.id, next.id)
  }

  const cardPad = density === 'compact' ? 'p-2' : 'p-3'
  const cardGap = density === 'compact' ? 'gap-1.5' : 'gap-2'

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16 text-slate-400 gap-2">
        <Loader2 className="w-5 h-5 animate-spin" /> Loading board…
      </div>
    )
  }

  if (resolved.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 dark:bg-slate-800 dark:border-slate-700 p-16 text-center">
        <CheckCircle2 className="w-10 h-10 mx-auto mb-3 text-slate-300 dark:text-slate-600" />
        <p className="font-semibold text-slate-700 dark:text-slate-200">No columns to show</p>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          {groupBy === 'step'
            ? 'Add steps in project Settings → Workflow to use the board.'
            : 'Nothing to group by yet.'}
        </p>
      </div>
    )
  }

  if (tasks.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 dark:bg-slate-800 dark:border-slate-700 p-16 text-center">
        <CheckCircle2 className="w-10 h-10 mx-auto mb-3 text-slate-300 dark:text-slate-600" />
        <p className="font-semibold text-slate-700 dark:text-slate-200">{emptyMessage}</p>
      </div>
    )
  }

  return (
    <>
      <div ref={liveRef} aria-live="polite" className="sr-only" />

      <div className="flex gap-3 overflow-x-auto pb-2 -mx-1 px-1">
        {resolved.map(col => {
          const items = byColumn.get(col.id) ?? []
          const isTarget = dragOver === col.id
          return (
            <div
              key={col.id}
              onDragOver={e => { e.preventDefault(); setDragOver(col.id) }}
              onDragLeave={() => setDragOver(c => (c === col.id ? null : c))}
              onDrop={e => {
                e.preventDefault()
                setDragOver(null)
                if (dragId) void move(dragId, col.id)
                setDragId(null)
              }}
              className={cn(
                'w-72 shrink-0 flex flex-col rounded-2xl border transition-colors',
                isTarget
                  ? 'border-brand-400 bg-brand-50/60 dark:border-brand-600 dark:bg-brand-950/30'
                  : 'border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60',
              )}
            >
              {/* Header */}
              <div className="flex items-center gap-2 px-3 py-2.5 shrink-0">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: col.color ?? neutral[400] }}
                />
                <span className="text-sm font-semibold text-slate-700 dark:text-slate-200 truncate">
                  {col.label}
                </span>
                <span className="text-xs text-slate-400 tabular-nums">{items.length}</span>
                {onCreateTask && (
                  <button
                    onClick={() => { setComposerCol(col.id); setDraft('') }}
                    title={`Add a task to ${col.label}`}
                    className="ml-auto w-6 h-6 rounded-md flex items-center justify-center text-slate-400 hover:bg-slate-200 hover:text-slate-600 dark:hover:bg-slate-700 dark:hover:text-slate-200 transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Cards */}
              <div className="flex-1 flex flex-col gap-2 px-2 pb-2 min-h-[6rem]">
                {composerCol === col.id && (
                  <div className={cn('rounded-xl border border-brand-300 bg-white dark:border-brand-700 dark:bg-slate-800', cardPad)}>
                    <input
                      ref={el => el?.focus()}
                      value={draft}
                      onChange={e => setDraft(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter') void submitDraft(col.id)
                        if (e.key === 'Escape') { setComposerCol(null); setDraft('') }
                      }}
                      onBlur={() => { if (!draft.trim()) setComposerCol(null) }}
                      disabled={busy}
                      placeholder="What needs doing?"
                      className="w-full bg-transparent text-sm outline-none text-slate-900 dark:text-slate-100 placeholder:text-slate-400 disabled:opacity-60"
                    />
                    <div className="flex items-center justify-between mt-1.5">
                      <span className="text-[10px] text-slate-400">
                        {busy ? 'Adding…' : 'Enter to add'}
                      </span>
                      <button
                        onClick={() => { setComposerCol(null); setDraft('') }}
                        className="w-5 h-5 rounded flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700"
                        aria-label="Cancel adding task"
                      >
                        <X className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )}

                {items.length === 0 && composerCol !== col.id && (
                  <div className="flex-1 flex items-center justify-center rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-700 py-6">
                    <span className="text-xs text-slate-400">Drop a task here</span>
                  </div>
                )}

                {items.map(task => {
                  const done = task.status === 'completed'
                  const overdue = isOverdue(task, now)
                  const deadline = parse(task.deadline)
                  const moving = !!pending[task.id]
                  const subtasks = task.subtask_count ?? 0
                  const attachments = task.attachment_count ?? 0

                  return (
                    <button
                      key={task.id}
                      type="button"
                      draggable={!!onMoveTask}
                      onDragStart={() => setDragId(task.id)}
                      onDragEnd={() => { setDragId(null); setDragOver(null) }}
                      onClick={() => onOpenTask?.(task.id)}
                      onKeyDown={e => onCardKeyDown(e, task)}
                      aria-label={`${task.title}. In ${col.label}. Alt plus arrow keys to move.`}
                      className={cn(
                        'rounded-xl border bg-white dark:bg-slate-800 flex flex-col transition-all text-left w-full',
                        'border-slate-200 dark:border-slate-700',
                        'hover:border-brand-300 dark:hover:border-brand-700 hover:shadow-sm',
                        'focus:outline-none focus:ring-2 focus:ring-brand-500/50',
                        onMoveTask && 'cursor-grab active:cursor-grabbing',
                        dragId === task.id && 'opacity-40',
                        moving && 'opacity-70',
                        cardPad, cardGap,
                      )}
                    >
                      <div className="flex items-start gap-2">
                        <span className={cn(
                          'w-1.5 h-1.5 rounded-full shrink-0 mt-1.5',
                          PRIORITY_DOT[task.priority] ?? PRIORITY_DOT.medium,
                        )} />
                        <span className={cn(
                          'text-sm font-semibold leading-snug min-w-0',
                          done
                            ? 'line-through text-slate-400 dark:text-slate-500'
                            : 'text-slate-900 dark:text-slate-100',
                        )}>
                          {task.title}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        {task.profiles?.full_name && (
                          <span
                            title={task.profiles.full_name}
                            className="w-5 h-5 rounded-full bg-brand-100 text-brand-700 dark:bg-brand-900 dark:text-brand-300 text-[9px] font-bold flex items-center justify-center shrink-0"
                          >
                            {initialsOf(task.profiles.full_name)}
                          </span>
                        )}

                        {deadline && (
                          <span className={cn(
                            'inline-flex items-center gap-1 text-[11px] tabular-nums',
                            overdue ? 'text-red-500 font-semibold' : 'text-slate-400',
                          )}>
                            <Clock className="w-3 h-3" />
                            {format(deadline, 'd MMM')}
                          </span>
                        )}

                        {subtasks > 0 && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                            <ListTree className="w-3 h-3" />{subtasks}
                          </span>
                        )}

                        {attachments > 0 && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                            <Paperclip className="w-3 h-3" />{attachments}
                          </span>
                        )}

                        {moving && <Loader2 className="w-3 h-3 animate-spin text-brand-500 ml-auto" />}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
    </>
  )
}
