import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import {
  Search, List, Table as TableIcon, Columns3, CalendarDays, LayoutGrid,
  SlidersHorizontal, Settings2, ChevronDown, ChevronRight, ArrowUp, ArrowDown,
  Filter, Plus, Loader2, CheckCircle2, type LucideIcon,
} from 'lucide-react'
import { format, isToday, isTomorrow, isThisWeek, parseISO } from 'date-fns'

import { cn } from '../../lib/utils'
import { Activatable } from '../../components/ui/Activatable'
import { neutral, status } from '../../lib/tokens'
import { useAuthStore } from '../../stores/authStore'
import { useProject, useProjectSteps } from '../../hooks/useProjects'
import { useProjectTasks, useUpdateTaskFromOrg, useCreateProjectTask } from '../../hooks/useTasks'
import { useOrgTaskTagLinks } from '../../hooks/useTaskContent'
import { TaskStatusBadge, PriorityBadge } from '../../components/ui/Badge'
import { TaskDetailPanel } from '../../components/tasks/TaskDetailPanel'
import { TaskComposer } from '../../components/tasks/composer/TaskComposer'
import { TaskBoard, type BoardColumn } from '../../components/tasks/TaskBoard'
import {
  ViewOptionsPanel, loadViewOptions, saveViewOptions, DEFAULT_VIEW_OPTIONS,
  FIELD_LABELS,
  type ProjectViewOptions, type TaskFieldKey, type TaskSortKey,
} from '../../components/projects/ViewOptionsPanel'

type ProjectViewMode = 'list' | 'table' | 'board' | 'calendar' | 'grid'
type StatusFilter = 'all' | 'open' | 'overdue' | 'completed'

const OPEN_STATUSES = ['pending', 'in_progress', 'blocked']

const VIEW_MODES: { id: ProjectViewMode; icon: LucideIcon; label: string }[] = [
  { id: 'list',     icon: List,         label: 'List' },
  { id: 'table',    icon: TableIcon,    label: 'Table' },
  { id: 'board',    icon: Columns3,     label: 'Board' },
  { id: 'calendar', icon: CalendarDays, label: 'Calendar' },
  { id: 'grid',     icon: LayoutGrid,   label: 'Grid' },
]

const PRIORITY_RANK: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3 }
const STATUS_RANK: Record<string, number> = {
  overdue: 0, blocked: 1, in_progress: 2, pending: 3, completed: 4, cancelled: 5,
}

/** Which column headers are sortable, and what they sort on. */
const FIELD_SORT: Partial<Record<TaskFieldKey, TaskSortKey>> = {
  task: 'title',
  due_date: 'deadline',
  status: 'status',
  priority: 'priority',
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
  if (!name) return '—'
  const parts = name.trim().split(/\s+/)
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || '—'
}

function dueBucket(task: any, now: Date) {
  if (task.status === 'completed') return 'Completed'
  const d = parse(task.deadline)
  if (!d) return 'No date'
  if (d < now) return 'Overdue'
  if (isToday(d)) return 'Today'
  if (isTomorrow(d)) return 'Tomorrow'
  if (isThisWeek(d, { weekStartsOn: 1 })) return 'This week'
  return 'Later'
}

const DUE_BUCKET_ORDER = ['Overdue', 'Today', 'Tomorrow', 'This week', 'Later', 'No date', 'Completed']

export function ProjectTasksPage() {
  const { projectId = '' } = useParams()
  const userId = useAuthStore(s => s.user?.id)

  const { data: project } = useProject(projectId)
  const { data: steps = [] } = useProjectSteps(projectId)
  const { data: tasks = [], isLoading } = useProjectTasks(projectId)
  const { data: tagLinks = [] } = useOrgTaskTagLinks()

  const [viewMode, setViewMode] = useState<ProjectViewMode>('table')
  const [search, setSearch] = useState('')
  const [stepFilter, setStepFilter] = useState<string>('all')
  const [stepMenuOpen, setStepMenuOpen] = useState(false)
  const [scope, setScope] = useState<'all' | 'mine'>('all')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [viewPanelOpen, setViewPanelOpen] = useState(false)
  const [openTaskId, setOpenTaskId] = useState<string | null>(null)
  const [addOpen, setAddOpen] = useState(false)
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})

  const updateTask = useUpdateTaskFromOrg()
  const createProjectTask = useCreateProjectTask(projectId)

  // View options are per project and restored from localStorage.
  const [options, setOptions] = useState<ProjectViewOptions>(() => loadViewOptions(projectId))
  const [loadedFor, setLoadedFor] = useState(projectId)
  if (loadedFor !== projectId) {
    // Route moved to another project — adjust state during render rather than
    // in an effect, so the first paint already uses the right options.
    setLoadedFor(projectId)
    setOptions(loadViewOptions(projectId))
  }
  useEffect(() => { saveViewOptions(projectId, options) }, [projectId, options])

  const stepMenuRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!stepMenuOpen) return
    const onDown = (e: MouseEvent) => {
      if (stepMenuRef.current && !stepMenuRef.current.contains(e.target as Node)) setStepMenuOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [stepMenuOpen])

  const now = useMemo(() => new Date(), [])
  const allTasks = tasks as any[]

  /* -------------------- derived lookups -------------------- */

  const stepById = useMemo(
    () => new Map((steps as any[]).map(s => [s.id, s])),
    [steps],
  )

  const tagsByTask = useMemo(() => {
    const m = new Map<string, { id: string; name: string; color: string }[]>()
    ;(tagLinks as any[]).forEach(link => {
      if (!link.tag) return
      const list = m.get(link.task_id)
      if (list) list.push(link.tag)
      else m.set(link.task_id, [link.tag])
    })
    return m
  }, [tagLinks])

  /* -------------------- counts -------------------- */

  const scoped = useMemo(() => {
    let list = allTasks
    if (scope === 'mine') list = list.filter(t => t.assigned_to_id === userId)
    if (stepFilter !== 'all') list = list.filter(t => t.project_step_id === stepFilter)
    return list
  }, [allTasks, scope, stepFilter, userId])

  const counts = useMemo(() => ({
    all: scoped.length,
    open: scoped.filter(t => OPEN_STATUSES.includes(t.status)).length,
    overdue: scoped.filter(t => isOverdue(t, now)).length,
    completed: scoped.filter(t => t.status === 'completed').length,
  }), [scoped, now])

  const stepCounts = useMemo(() => {
    const m = new Map<string, number>()
    allTasks.forEach(t => {
      if (!t.project_step_id) return
      m.set(t.project_step_id, (m.get(t.project_step_id) ?? 0) + 1)
    })
    return m
  }, [allTasks])

  /* -------------------- filter + sort + group -------------------- */

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return scoped.filter(t => {
      if (q && !(t.title ?? '').toLowerCase().includes(q)) return false
      if (statusFilter === 'open') return OPEN_STATUSES.includes(t.status)
      if (statusFilter === 'overdue') return isOverdue(t, now)
      if (statusFilter === 'completed') return t.status === 'completed'
      return true
    })
  }, [scoped, search, statusFilter, now])

  const sorted = useMemo(() => {
    const dir = options.sortDir === 'asc' ? 1 : -1
    const value = (t: any): number | string => {
      switch (options.sortBy) {
        case 'title':      return (t.title ?? '').toLowerCase()
        case 'priority':   return PRIORITY_RANK[t.priority] ?? 99
        case 'status':     return STATUS_RANK[t.status] ?? 99
        case 'created_at': return new Date(t.created_at ?? 0).getTime()
        case 'deadline':
        default: {
          const d = parse(t.deadline)
          // Undated tasks sink to the bottom regardless of direction.
          return d ? d.getTime() : Number.MAX_SAFE_INTEGER
        }
      }
    }
    return [...filtered].sort((a, b) => {
      const av = value(a), bv = value(b)
      if (av === bv) return 0
      return (av < bv ? -1 : 1) * dir
    })
  }, [filtered, options.sortBy, options.sortDir])

  const groups = useMemo(() => {
    const key = (t: any): string => {
      switch (options.groupBy) {
        case 'step':     return stepById.get(t.project_step_id)?.name ?? 'No step'
        case 'assignee': return t.profiles?.full_name ?? 'Unassigned'
        case 'status':   return t.status ?? 'unknown'
        case 'priority': return t.priority ?? 'medium'
        case 'due':      return dueBucket(t, now)
        default:         return ''
      }
    }
    if (options.groupBy === 'none') return [{ name: '', items: sorted }]

    const map = new Map<string, any[]>()
    sorted.forEach(t => {
      const k = key(t)
      const list = map.get(k)
      if (list) list.push(t)
      else map.set(k, [t])
    })

    let names = [...map.keys()]
    if (options.groupBy === 'due') {
      names.sort((a, b) => DUE_BUCKET_ORDER.indexOf(a) - DUE_BUCKET_ORDER.indexOf(b))
    } else if (options.groupBy === 'step') {
      const order = (steps as any[]).map(s => s.name)
      names.sort((a, b) => {
        const ai = order.indexOf(a), bi = order.indexOf(b)
        return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi)
      })
    } else if (options.groupBy === 'priority') {
      names.sort((a, b) => (PRIORITY_RANK[a] ?? 99) - (PRIORITY_RANK[b] ?? 99))
    } else {
      names = names.sort((a, b) => a.localeCompare(b))
    }

    return names.map(name => ({ name, items: map.get(name) ?? [] }))
  }, [sorted, options.groupBy, stepById, steps, now])

  /* -------------------- table config -------------------- */

  const visibleFields = useMemo(
    () => options.fields.filter(f => f.visible).map(f => f.key),
    [options.fields],
  )

  // Board columns follow the project's own workflow, plus a catch-all so tasks
  // that have not entered a step yet are still visible and draggable.
  const boardColumns: BoardColumn[] = useMemo(() => [
    ...(steps as any[]).map(s => ({ id: s.id, label: s.name, color: s.color ?? status.warning })),
    { id: '__none__', label: 'No step', color: neutral[400] },
  ], [steps])

  const rowPad = options.density === 'compact' ? 'py-1.5' : 'py-3'

  const toggleSort = (field: TaskFieldKey) => {
    const key = FIELD_SORT[field]
    if (!key) return
    setOptions(o => o.sortBy === key
      ? { ...o, sortDir: o.sortDir === 'asc' ? 'desc' : 'asc' }
      : { ...o, sortBy: key, sortDir: 'asc' })
  }

  const renderCell = (field: TaskFieldKey, task: any) => {
    switch (field) {
      case 'task': {
        const done = task.status === 'completed'
        return (
          <span className="flex items-center gap-2 min-w-0">
            {options.showTaskIds && (
              <span className="shrink-0 text-xs font-mono text-slate-400 dark:text-slate-500">
                {/* 033: project_seq is assigned once by trigger, so it survives deletes. */}
                {(project?.code ?? 'PROJ')}-{task.project_seq ?? '?'}
              </span>
            )}
            <span className={cn(
              'truncate text-sm font-semibold',
              done ? 'line-through text-slate-400 dark:text-slate-500' : 'text-slate-900 dark:text-slate-100',
            )}>
              {task.title}
            </span>
          </span>
        )
      }
      case 'type_project':
        return <span className="text-sm text-slate-500 dark:text-slate-400">{project?.name ?? '—'}</span>
      case 'assignees':
        return task.profiles?.full_name ? (
          <span className="flex items-center gap-2 min-w-0">
            <span className="w-6 h-6 shrink-0 rounded-full bg-brand-100 text-brand-700 dark:bg-brand-900 dark:text-brand-300 text-[10px] font-bold flex items-center justify-center">
              {initialsOf(task.profiles.full_name)}
            </span>
            <span className="truncate text-sm text-slate-600 dark:text-slate-300">{task.profiles.full_name}</span>
          </span>
        ) : <span className="text-sm text-slate-400">Unassigned</span>
      case 'assigned_by':
        return <span className="text-sm text-slate-500 dark:text-slate-400">{task.creator?.full_name ?? '—'}</span>
      case 'due_date': {
        const d = parse(task.deadline)
        if (!d) return <span className="text-sm text-slate-400">—</span>
        return (
          <span className={cn(
            'text-sm tabular-nums',
            isOverdue(task, now) ? 'text-red-500 font-semibold' : 'text-slate-600 dark:text-slate-300',
          )}>
            {format(d, 'd MMM, h:mm a')}
          </span>
        )
      }
      case 'status':
        return <TaskStatusBadge status={task.status} />
      case 'priority':
        return <PriorityBadge priority={task.priority ?? 'medium'} />
      case 'category':
        return <span className="text-sm text-slate-500 dark:text-slate-400 capitalize">{task.category ?? '—'}</span>
      case 'tags': {
        const tags = tagsByTask.get(task.id) ?? []
        if (!tags.length) return <span className="text-sm text-slate-400">—</span>
        return (
          <span className="flex items-center gap-1 flex-wrap">
            {tags.map(tag => (
              <span
                key={tag.id}
                className="px-1.5 py-0.5 rounded text-[10px] font-semibold"
                style={{ backgroundColor: `${tag.color}22`, color: tag.color }}
              >
                {tag.name}
              </span>
            ))}
          </span>
        )
      }
      default:
        return null
    }
  }

  const activeStepLabel = stepFilter === 'all'
    ? 'All steps'
    : stepById.get(stepFilter)?.name ?? 'All steps'

  const pillBtn = (active: boolean) => cn(
    'inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm transition-colors',
    active
      ? 'bg-slate-100 dark:bg-slate-700 font-semibold text-slate-900 dark:text-slate-100'
      : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50',
  )

  return (
    <>
      <main className="p-4 md:p-6 flex flex-col gap-4 max-w-[1600px] w-full mx-auto">

        {/* Row 1: search + view modes */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search tasks"
              className="input pl-9"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-600 overflow-hidden">
              {VIEW_MODES.map(m => (
                <button
                  key={m.id}
                  onClick={() => setViewMode(m.id)}
                  title={m.label}
                  aria-label={m.label}
                  aria-pressed={viewMode === m.id}
                  className={cn(
                    'w-9 h-9 flex items-center justify-center transition-colors',
                    viewMode === m.id
                      ? 'bg-brand-50 text-brand-600 dark:bg-brand-950 dark:text-brand-300'
                      : 'text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700',
                  )}
                >
                  <m.icon className="w-4 h-4" aria-hidden="true" />
                </button>
              ))}
            </div>

            {/* TODO: filter panel */}
            <button className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors">
              <SlidersHorizontal className="w-4 h-4" /> Filters
            </button>

            <div className="relative">
              <button
                onClick={() => setViewPanelOpen(o => !o)}
                className={cn(
                  'inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-sm font-semibold transition-colors',
                  viewPanelOpen
                    ? 'border-brand-300 bg-brand-50 text-brand-600 dark:border-brand-700 dark:bg-brand-950 dark:text-brand-300'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700',
                )}
              >
                <Settings2 className="w-4 h-4" /> View
              </button>
              <ViewOptionsPanel
                open={viewPanelOpen}
                onClose={() => setViewPanelOpen(false)}
                value={options}
                onChange={setOptions}
                onReset={() => setOptions(DEFAULT_VIEW_OPTIONS)}
                projectCode={project?.code ?? ''}
              />
            </div>
          </div>
        </div>

        {/* Row 2: step filter + scope */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative" ref={stepMenuRef}>
            <button
              onClick={() => setStepMenuOpen(o => !o)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full border border-slate-200 dark:border-slate-600 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              {activeStepLabel}
              <ChevronDown className={cn('w-4 h-4 text-slate-400 transition-transform', stepMenuOpen && 'rotate-180')} />
            </button>

            {stepMenuOpen && (
              <div className="absolute left-0 top-full mt-2 z-30 w-56 rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-800 py-1.5">
                <button
                  onClick={() => { setStepFilter('all'); setStepMenuOpen(false) }}
                  className={cn(
                    'w-full flex items-center justify-between gap-2 px-3.5 py-2 text-sm transition-colors',
                    stepFilter === 'all'
                      ? 'bg-brand-50 text-brand-600 font-semibold dark:bg-brand-950/50 dark:text-brand-300'
                      : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-700',
                  )}
                >
                  All steps <span className="text-slate-400">{allTasks.length}</span>
                </button>
                {(steps as any[]).map(step => (
                  <button
                    key={step.id}
                    onClick={() => { setStepFilter(step.id); setStepMenuOpen(false) }}
                    className={cn(
                      'w-full flex items-center justify-between gap-2 px-3.5 py-2 text-sm transition-colors',
                      stepFilter === step.id
                        ? 'bg-brand-50 text-brand-600 font-semibold dark:bg-brand-950/50 dark:text-brand-300'
                        : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-700',
                    )}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: step.color ?? status.warning }} />
                      <span className="truncate">{step.name}</span>
                    </span>
                    <span className="text-slate-400">{stepCounts.get(step.id) ?? 0}</span>
                  </button>
                ))}
                {(steps as any[]).length === 0 && (
                  <p className="px-3.5 py-2 text-sm text-slate-400">No steps configured</p>
                )}
              </div>
            )}
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-700">
            {(['all', 'mine'] as const).map(s => (
              <button
                key={s}
                onClick={() => setScope(s)}
                className={cn(
                  'px-4 py-1 rounded-lg text-sm font-semibold capitalize transition-colors',
                  scope === s
                    ? 'bg-white text-brand-600 shadow-sm dark:bg-slate-800 dark:text-brand-300'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200',
                )}
              >
                {s === 'all' ? 'All' : 'Mine'}
              </button>
            ))}
          </div>
        </div>

        {/* Row 3: status pills */}
        <div className="flex items-center gap-2 flex-wrap">
          {([
            ['all', 'All', 'bg-slate-400', counts.all],
            ['open', 'Open', 'bg-brand-500', counts.open],
            ['overdue', 'Overdue', 'bg-red-500', counts.overdue],
            ['completed', 'Completed', 'bg-emerald-500', counts.completed],
          ] as [StatusFilter, string, string, number][]).map(([key, label, dot, count]) => (
            <button key={key} onClick={() => setStatusFilter(key)} className={pillBtn(statusFilter === key)}>
              <span className={cn('w-1.5 h-1.5 rounded-full', dot)} />
              {label}
              <span className="text-slate-400">{count}</span>
            </button>
          ))}
          {/* TODO: extra status filters */}
          <button className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-sm text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50">
            More <ChevronDown className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Loading */}
        {isLoading && (
          <div className="flex items-center justify-center py-16 text-slate-400 gap-2">
            <Loader2 className="w-5 h-5 animate-spin" /> Loading tasks…
          </div>
        )}

        {/* Board — grouped by workflow step, which is the point of a project */}
        {!isLoading && viewMode === 'board' && (
          <TaskBoard
            tasks={filtered}
            groupBy="step"
            columns={boardColumns}
            density={options.density}
            onOpenTask={setOpenTaskId}
            onMoveTask={async (taskId, columnId) => {
              await updateTask.mutateAsync({
                id: taskId,
                project_step_id: columnId === '__none__' ? null : columnId,
              } as any)
            }}
            onCreateTask={async (title, columnId) => {
              await createProjectTask.mutateAsync({
                title,
                status: 'pending',
                priority: 'medium',
                category: 'general',
                project_step_id: columnId === '__none__' ? null : columnId,
              } as any)
            }}
            emptyMessage="No tasks yet"
          />
        )}

        {/* Unbuilt views */}
        {!isLoading && viewMode !== 'table' && viewMode !== 'list' && viewMode !== 'board' && (
          <div className="bg-white rounded-2xl border border-slate-200 dark:bg-slate-800 dark:border-slate-700 p-16 text-center">
            {(() => {
              const m = VIEW_MODES.find(v => v.id === viewMode)!
              return (
                <>
                  <m.icon className="w-10 h-10 mx-auto mb-3 text-slate-300 dark:text-slate-600" />
                  <p className="font-semibold text-slate-700 dark:text-slate-200">{m.label} view</p>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Coming in a later phase.</p>
                </>
              )
            })()}
          </div>
        )}

        {/* Empty */}
        {!isLoading && (viewMode === 'table' || viewMode === 'list') && filtered.length === 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 dark:bg-slate-800 dark:border-slate-700 p-16 text-center">
            <CheckCircle2 className="w-10 h-10 mx-auto mb-3 text-slate-300 dark:text-slate-600" />
            <p className="font-semibold text-slate-700 dark:text-slate-200">No tasks yet</p>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Add a task to get this project moving.
            </p>
            <button
              onClick={() => setAddOpen(true)}
              className="inline-flex items-center gap-2 mt-4 px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold transition-colors"
            >
              <Plus className="w-4 h-4" /> Add task
            </button>
          </div>
        )}

        {/* Table view */}
        {!isLoading && viewMode === 'table' && filtered.length > 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 dark:bg-slate-800 dark:border-slate-700 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px]">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700">
                    {visibleFields.map(field => {
                      const sortKey = FIELD_SORT[field]
                      const active = sortKey && options.sortBy === sortKey
                      return (
                        <th
                          key={field}
                          onClick={() => toggleSort(field)}
                          className={cn(
                            'px-4 py-3 text-left text-sm font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap',
                            sortKey && 'cursor-pointer select-none hover:text-slate-900 dark:hover:text-slate-100',
                          )}
                        >
                          <span className="inline-flex items-center gap-1.5">
                            {FIELD_LABELS[field]}
                            {field === 'status' && (
                              <span className="relative">
                                <Filter className="w-3.5 h-3.5 text-slate-400" />
                                {statusFilter !== 'all' && (
                                  <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-brand-500" />
                                )}
                              </span>
                            )}
                            {sortKey && (active
                              ? (options.sortDir === 'asc'
                                  ? <ArrowUp className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
                                  : <ArrowDown className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />)
                              : <ChevronDown className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600" />
                            )}
                          </span>
                        </th>
                      )
                    })}
                  </tr>
                </thead>
                <tbody>
                  {groups.map(group => (
                    <Fragment key={group.name || 'all'}>
                      {group.name && (
                        <tr className="bg-slate-50 dark:bg-slate-700/40">
                          <td colSpan={visibleFields.length} className="px-4 py-2">
                            <button
                              onClick={() => setCollapsed(c => ({ ...c, [group.name]: !c[group.name] }))}
                              className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200"
                            >
                              {collapsed[group.name]
                                ? <ChevronRight className="w-4 h-4 text-slate-400" />
                                : <ChevronDown className="w-4 h-4 text-slate-400" />}
                              <span className="capitalize">{group.name.replace(/_/g, ' ')}</span>
                              <span className="text-slate-400 font-normal">{group.items.length}</span>
                            </button>
                          </td>
                        </tr>
                      )}
                      {!collapsed[group.name] && group.items.map(task => (
                        <tr
                          key={task.id}
                          onClick={() => setOpenTaskId(task.id)}
                          className="border-b border-slate-100 dark:border-slate-700/60 hover:bg-slate-50 dark:hover:bg-slate-700/40 cursor-pointer transition-colors last:border-0"
                        >
                          {visibleFields.map(field => (
                            <td key={field} className={cn('px-4 align-middle', rowPad)}>
                              {renderCell(field, task)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* List view */}
        {!isLoading && viewMode === 'list' && filtered.length > 0 && (
          <div className="flex flex-col">
            {groups.map(group => (
              <div key={group.name || 'all'} className="flex flex-col">
                {group.name && (
                  <button
                    onClick={() => setCollapsed(c => ({ ...c, [group.name]: !c[group.name] }))}
                    className="flex items-center gap-2 py-2 border-b border-slate-200 dark:border-slate-700 text-sm text-slate-700 dark:text-slate-200"
                  >
                    {collapsed[group.name]
                      ? <ChevronRight className="w-4 h-4 text-slate-400" />
                      : <ChevronDown className="w-4 h-4 text-slate-400" />}
                    <span className="font-semibold capitalize">{group.name.replace(/_/g, ' ')}</span>
                    <span className="text-slate-400">{group.items.length}</span>
                  </button>
                )}
                {!collapsed[group.name] && group.items.map(task => (
                  /* Every cell renders inert spans, so the whole row can be a
                     real button — native Enter/Space, nothing nested. */
                  <Activatable
                    key={task.id}
                    onActivate={() => setOpenTaskId(task.id)}
                    label={`Open task: ${task.title}`}
                    className={cn(
                      'flex items-center gap-3 px-1 border-b border-slate-100 dark:border-slate-700/60',
                      'hover:bg-slate-50 dark:hover:bg-slate-700/40 cursor-pointer transition-colors',
                      rowPad,
                    )}
                  >
                    <span className="flex-1 min-w-0">{renderCell('task', task)}</span>
                    {visibleFields.filter(f => f !== 'task').map(field => (
                      <span key={field} className="shrink-0 hidden md:block">{renderCell(field, task)}</span>
                    ))}
                  </Activatable>
                ))}
              </div>
            ))}
          </div>
        )}

        {/* Footer */}
        {!isLoading && (viewMode === 'table' || viewMode === 'list') && filtered.length > 0 && (
          <p className="text-center text-sm text-slate-500 dark:text-slate-400 py-1">
            {filtered.length} task{filtered.length === 1 ? '' : 's'}
          </p>
        )}
      </main>

      <TaskDetailPanel
        taskId={openTaskId}
        onClose={() => setOpenTaskId(null)}
        onOpenTask={setOpenTaskId}
      />
      <TaskComposer open={addOpen} onClose={() => setAddOpen(false)} projectId={projectId ?? null} />
    </>
  )
}
