import { useCallback, useMemo, useRef, useState } from 'react'
import {
  Search, List, LayoutGrid, GanttChartSquare, CalendarDays, SlidersHorizontal,
  Settings2, Plus, Mic, ChevronDown, ChevronRight, Play, HelpCircle,
  CheckCircle2, Loader2, Bell, BellOff, Hand, Undo2, GitBranch, Clock,
  type LucideIcon,
} from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { format, isToday, isTomorrow, isThisWeek, parseISO } from 'date-fns'
import { cn } from '../../lib/utils'
import { TaskGanttView } from './TaskGanttView'
import { TaskCalendarView } from './TaskCalendarView'
import { useUpdateTaskStatus, useCreateTaskFromOrg, useUpdateTaskFromOrg, useClaimTask, useReleaseTask } from '../../hooks/useTasks'
import { useAuthStore } from '../../stores/authStore'
import { useMyFollowedTasks, useToggleFollowTask } from '../../hooks/useTaskContent'
import { useLogTaskIo } from '../../hooks/useTaskIoLogs'
import { useBulkSelect } from '../../hooks/useBulkSelect'
import { exportToExcel } from '../../lib/exportExcel'
import { printTaskList } from '../../lib/printTasks'

import { TaskBoard, type BoardGroupBy } from './TaskBoard'
import { HeaderActions } from '../layout/HeaderActions'
import { AddTaskMenu } from './AddTaskMenu'
import { BulkActionBar } from './BulkActionBar'
import { TaskTemplatePickerModal } from './TaskTemplatePickerModal'
import { TaskComposer } from './composer/TaskComposer'
import type { TaskDraftSeed } from './composer/types'

export type TaskViewMode = 'list' | 'board' | 'timeline' | 'calendar'
export type TaskStatusFilter = 'all' | 'open' | 'overdue' | 'completed'

export interface TaskListTab {
  id: string
  label: string
  icon?: LucideIcon
  count?: number
}

export interface TaskListViewProps {
  title: string
  /** Already scoped by the page. */
  tasks: any[]
  isLoading?: boolean
  tabs?: TaskListTab[]
  activeTab?: string
  onTabChange?: (id: string) => void
  /** Shows the "Add task" button and the inline add row. */
  showAddTask?: boolean
  /**
   * Shows the per-row follow toggle. Turn this off for lists whose rows are not
   * real `event_tasks` rows (the Approvals page passes budget approvals).
   */
  showFollow?: boolean
  emptyTitle?: string
  emptyDescription?: string
  headerActions?: React.ReactNode
  onOpenTask?: (task: any) => void
  /**
   * Renders the global action cluster in this title row. Tasks pages set this
   * because they drop the app `Header` entirely — without it the title would
   * render twice.
   */
  showHeaderActions?: boolean
  /** Fired when the add-task split menu is toggled. The menu itself is separate. */
  onMenuToggle?: (open: boolean) => void
}

const OPEN_STATUSES = ['pending', 'in_progress', 'blocked']

const PRIORITY_DOT: Record<string, string> = {
  critical: 'bg-red-500',
  high: 'bg-orange-500',
  medium: 'bg-amber-400',
  low: 'bg-slate-300 dark:bg-slate-600',
}

const VIEW_MODES: { id: TaskViewMode; icon: LucideIcon; label: string }[] = [
  { id: 'list', icon: List, label: 'List' },
  { id: 'board', icon: LayoutGrid, label: 'Board' },
  { id: 'timeline', icon: GanttChartSquare, label: 'Timeline' },
  { id: 'calendar', icon: CalendarDays, label: 'Calendar' },
]

const GROUP_ORDER = ['Overdue', 'Today', 'Tomorrow', 'This week', 'Later', 'No date', 'Completed'] as const
type GroupName = typeof GROUP_ORDER[number]

const ASSIGNEE_COLORS = [
  'bg-blue-600', 'bg-violet-600', 'bg-emerald-600', 'bg-amber-600',
  'bg-rose-600', 'bg-cyan-600', 'bg-indigo-600', 'bg-teal-600',
]

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/)
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()
}

function assigneeColor(id: string): string {
  let hash = 0
  for (let i = 0; i < id.length; i++) hash = ((hash << 5) - hash + id.charCodeAt(i)) | 0
  return ASSIGNEE_COLORS[Math.abs(hash) % ASSIGNEE_COLORS.length]
}

function smartDate(d: Date, now: Date): string {
  if (isToday(d)) return format(d, 'h:mm a')
  if (isTomorrow(d)) return `Tomorrow, ${format(d, 'h:mm a')}`
  if (d < now) return format(d, 'd MMM, h:mm a')
  if (isThisWeek(d, { weekStartsOn: 1 })) return format(d, 'EEE, h:mm a')
  return format(d, 'd MMM, h:mm a')
}

function parse(date?: string | null) {
  if (!date) return null
  try { return parseISO(date) } catch { return null }
}

function isTaskOverdue(task: any, now: Date) {
  if (!OPEN_STATUSES.includes(task.status)) return false
  const d = parse(task.deadline)
  return !!d && d < now
}

function groupOf(task: any, now: Date): GroupName {
  if (task.status === 'completed') return 'Completed'
  const d = parse(task.deadline)
  if (!d) return 'No date'
  if (d < now) return 'Overdue'
  if (isToday(d)) return 'Today'
  if (isTomorrow(d)) return 'Tomorrow'
  if (isThisWeek(d, { weekStartsOn: 1 })) return 'This week'
  return 'Later'
}

export function TaskListView({
  title,
  tasks,
  isLoading,
  tabs,
  activeTab,
  onTabChange,
  showAddTask = false,
  showFollow = true,
  emptyTitle = 'No tasks here',
  emptyDescription = 'Tasks you create will show up in this list.',
  headerActions,
  onOpenTask,
  showHeaderActions = false,
  onMenuToggle,
}: TaskListViewProps) {
  const updateStatus = useUpdateTaskStatus('')
  const toggleFollow = useToggleFollowTask()
  const claimTask = useClaimTask()
  const releaseTask = useReleaseTask()
  const currentUserId = useAuthStore(s => s.user?.id)

  // One query for the whole list rather than one per row.
  const { data: followed = [] } = useMyFollowedTasks()
  const followedIds = useMemo(
    () => new Set((followed as any[]).map(t => t.id)),
    [followed],
  )

  const [params, setParams] = useSearchParams()
  const viewMode = (params.get('view') as TaskViewMode) || 'list'
  const search = params.get('q') || ''
  const statusFilter = (params.get('status') as TaskStatusFilter) || 'all'

  const setViewMode = useCallback((v: TaskViewMode) => {
    setParams(p => { const n = new URLSearchParams(p); v === 'list' ? n.delete('view') : n.set('view', v); return n }, { replace: true })
  }, [setParams])
  const setSearch = useCallback((q: string) => {
    setParams(p => { const n = new URLSearchParams(p); q ? n.set('q', q) : n.delete('q'); return n }, { replace: true })
  }, [setParams])
  const setStatusFilter = useCallback((s: TaskStatusFilter) => {
    setParams(p => { const n = new URLSearchParams(p); s === 'all' ? n.delete('status') : n.set('status', s); return n }, { replace: true })
  }, [setParams])
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})
  const [addingInline, setAddingInline] = useState(false)
  const [draftTitle, setDraftTitle] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [modalTitle, setModalTitle] = useState('')
  const [boardGroupBy, setBoardGroupBy] = useState<BoardGroupBy>('status')
  const [addMenuOpen, setAddMenuOpen] = useState(false)
  const [templatePickerOpen, setTemplatePickerOpen] = useState(false)
  const [composerDraft, setComposerDraft] = useState<TaskDraftSeed | null>(null)
  const splitBtnRef = useRef<HTMLDivElement>(null)
  const importInputRef = useRef<HTMLInputElement>(null)
  const bulk = useBulkSelect()
  const logIo = useLogTaskIo()
  const createTask = useCreateTaskFromOrg()
  const updateTask = useUpdateTaskFromOrg()

  // Stable per render pass; good enough for bucketing by day.
  const now = useMemo(() => new Date(), [])

  const counts = useMemo(() => ({
    all: tasks.length,
    open: tasks.filter(t => OPEN_STATUSES.includes(t.status)).length,
    overdue: tasks.filter(t => isTaskOverdue(t, now)).length,
    completed: tasks.filter(t => t.status === 'completed').length,
  }), [tasks, now])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return tasks.filter(t => {
      if (q && !(t.title ?? '').toLowerCase().includes(q)) return false
      if (statusFilter === 'open') return OPEN_STATUSES.includes(t.status)
      if (statusFilter === 'overdue') return isTaskOverdue(t, now)
      if (statusFilter === 'completed') return t.status === 'completed'
      return true
    })
  }, [tasks, search, statusFilter, now])

  const groups = useMemo(() => {
    const map = new Map<GroupName, any[]>()
    filtered.forEach(t => {
      const g = groupOf(t, now)
      const list = map.get(g)
      if (list) list.push(t)
      else map.set(g, [t])
    })
    return GROUP_ORDER
      .map(name => ({ name, items: map.get(name) ?? [] }))
      .filter(g => g.items.length > 0)
  }, [filtered, now])

  const allCollapsed = groups.length > 0 && groups.every(g => collapsed[g.name])

  const toggleAll = () => {
    const next: Record<string, boolean> = {}
    if (!allCollapsed) groups.forEach(g => { next[g.name] = true })
    setCollapsed(next)
  }

  const openQuickAdd = (prefill: string) => {
    setModalTitle(prefill)
    setModalOpen(true)
    setAddingInline(false)
    setDraftTitle('')
  }

  // Since migration 032 made event_tasks.event_id nullable, a title alone is a
  // valid task. Enter creates it immediately and keeps the row open for the
  // next one; Shift+Enter opens the full form to add an event, owner or date.
  const commitInline = (openForm = false) => {
    const t = draftTitle.trim()
    if (t.length < 2) { setAddingInline(false); setDraftTitle(''); return }
    if (openForm) { openQuickAdd(t); return }

    createTask.mutate(
      { title: t, status: 'pending', priority: 'medium', category: 'general' },
      { onSuccess: () => setDraftTitle('') },
    )
  }


  const closeAddMenu = () => { setAddMenuOpen(false); onMenuToggle?.(false) }

  /**
   * The row's interactive contract. Returns nothing at all for a list that
   * neither selects nor opens, so an inert row stays out of the tab order and
   * never claims a role it cannot honour.
   */
  const rowInteraction = (task: any): React.HTMLAttributes<HTMLDivElement> => {
    const act = bulk.active
      ? () => bulk.toggle(task.id)
      : onOpenTask ? () => onOpenTask(task) : null
    if (!act) return {}
    return {
      role: 'button',
      tabIndex: 0,
      'aria-label': bulk.active ? `Select task: ${task.title}` : `Open task: ${task.title}`,
      onClick: act,
      onKeyDown: e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act() }
      },
    }
  }

  /** Exports exactly what the user can see — current search and status filter. */
  const exportVisible = async () => {
    const rows = filtered.map(t => ({
      Title: t.title ?? '',
      Status: t.status ?? '',
      Priority: t.priority ?? '',
      Assignee: t.profiles?.full_name ?? '',
      Deadline: t.deadline ? format(parse(t.deadline)!, 'yyyy-MM-dd HH:mm') : '',
      Event: t.events?.title ?? '',
      Project: t.projects?.name ?? '',
    }))
    const fileName = `tasks-${format(new Date(), 'yyyy-MM-dd')}`
    await exportToExcel(rows, fileName, 'Tasks')
    logIo.mutate({
      direction: 'export',
      file_name: `${fileName}.xlsx`,
      row_count: rows.length,
      status: 'completed',
    })
  }

  const printVisible = () => {
    const rows = filtered.map(t => ({
      title: t.title ?? '',
      status: t.status ?? '',
      priority: t.priority ?? '',
      assignee: t.profiles?.full_name ?? '',
      deadline: t.deadline ? format(parse(t.deadline)!, 'yyyy-MM-dd') : '',
      event: t.events?.title ?? '',
    }))
    printTaskList(rows, title)
  }

  /**
   * There is no import pipeline yet, so the file is only recorded. The log
   * says so rather than implying the rows were read.
   */
  const onImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    logIo.mutate({
      direction: 'import',
      file_name: file.name,
      status: 'queued',
      info: 'queued — import pipeline pending',
    })
  }

  return (
    <>
      <div className="flex flex-col gap-4">

        {/* a) Title row */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 min-w-0">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 truncate">{title}</h1>
            {/* TODO: product tour */}
            <button className="w-6 h-6 rounded-md flex items-center justify-center text-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-950/40" title="Watch the tour" aria-label="Watch the tour">
              <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
            </button>
            {/* TODO: contextual help */}
            <button className="w-6 h-6 rounded-md flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700" title="About this page" aria-label="About this page">
              <HelpCircle className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
            {headerActions}
            {showAddTask && (
              /* One joined control, not three buttons. Hairline dividers on the
                 brand fill keep the segments legible without separating them. */
              <div ref={splitBtnRef} className="relative">
              <div className="inline-flex items-stretch rounded-lg bg-brand-600 text-white overflow-hidden shadow-sm">
                <button
                  onClick={() => openQuickAdd('')}
                  className="inline-flex items-center gap-2 pl-4 pr-3.5 py-2 text-sm font-semibold hover:bg-brand-700 transition-colors"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" /> Add task
                </button>
                <span aria-hidden="true" className="w-px my-1.5 bg-white/25" />
                {/* TODO: voice capture */}
                <button
                  className="px-2.5 flex items-center justify-center hover:bg-brand-700 transition-colors"
                  title="Dictate a task"
                  aria-label="Dictate a task"
                >
                  <Mic className="w-4 h-4" aria-hidden="true" />
                </button>
                <span aria-hidden="true" className="w-px my-1.5 bg-white/25" />
                <button
                  onClick={() => { const next = !addMenuOpen; setAddMenuOpen(next); onMenuToggle?.(next) }}
                  className="px-2 flex items-center justify-center hover:bg-brand-700 transition-colors"
                  title="More create options"
                  aria-label="More create options"
                  aria-haspopup="menu"
                  aria-expanded={addMenuOpen}
                >
                  <ChevronDown className={cn('w-4 h-4 transition-transform', addMenuOpen && 'rotate-180')} aria-hidden="true" />
                </button>
              </div>

              <AddTaskMenu
                open={addMenuOpen}
                onClose={closeAddMenu}
                anchorRef={splitBtnRef}
                onFromTemplate={() => setTemplatePickerOpen(true)}
                onCreateManually={() => setComposerDraft({})}
                onSelectMultiple={bulk.enter}
                onImport={() => importInputRef.current?.click()}
                onExport={() => { void exportVisible() }}
                onPrint={printVisible}
              />
              </div>
            )}
            {/* The Tasks module has no separate header bar — this row is it. */}
            {showHeaderActions && <HeaderActions compact />}
          </div>
        </div>

        {/* b) Tabs */}
        {tabs && tabs.length > 0 && (
          <div className="flex items-center gap-5 border-b border-slate-200 dark:border-slate-700 overflow-x-auto scrollbar-hide">
            {tabs.map(tab => {
              const active = tab.id === activeTab
              return (
                <button
                  key={tab.id}
                  onClick={() => onTabChange?.(tab.id)}
                  className={cn(
                    'flex items-center gap-2 pb-2 border-b-2 text-sm whitespace-nowrap transition-colors -mb-px',
                    active
                      ? 'border-brand-600 text-brand-700 font-semibold dark:border-brand-400 dark:text-brand-300'
                      : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200',
                  )}
                >
                  {tab.icon && <tab.icon className="w-4 h-4" />}
                  {tab.label}
                  {tab.count !== undefined && (
                    <span className={cn('text-xs', active ? 'text-brand-600 dark:text-brand-400' : 'text-slate-400')}>
                      {tab.count}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        )}

        {/* c) Toolbar */}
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
            {/* Only meaningful while the board is on screen. */}
            {viewMode === 'board' && (
              <label className="inline-flex items-center gap-2 text-sm">
                <span className="text-slate-500 dark:text-slate-400">Group by</span>
                <select
                  value={boardGroupBy}
                  onChange={e => setBoardGroupBy(e.target.value as BoardGroupBy)}
                  className="input py-1.5 w-auto"
                >
                  <option value="status">Status</option>
                  <option value="stage">Stage</option>
                  <option value="priority">Priority</option>
                  <option value="assignee">Assignee</option>
                </select>
              </label>
            )}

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
            {/* TODO: view/display options */}
            <button className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors">
              <Settings2 className="w-4 h-4" /> View
            </button>
          </div>
        </div>

        {/* d) Status pills */}
        <div className="flex items-center gap-2 flex-wrap">
          {([
            ['all', 'All', 'bg-slate-400', counts.all],
            ['open', 'Open', 'bg-brand-500', counts.open],
            ['overdue', 'Overdue', 'bg-red-500', counts.overdue],
            ['completed', 'Completed', 'bg-emerald-500', counts.completed],
          ] as [TaskStatusFilter, string, string, number][]).map(([key, label, dot, count]) => (
            <button
              key={key}
              onClick={() => setStatusFilter(key)}
              className={cn(
                'inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm transition-colors',
                statusFilter === key
                  ? 'bg-slate-100 dark:bg-slate-700 font-semibold text-slate-900 dark:text-slate-100'
                  : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50',
              )}
            >
              <span className={cn('w-1.5 h-1.5 rounded-full', dot)} />
              {label}
              <span className="text-slate-400">{count}</span>
            </button>
          ))}
          {/* TODO: extra status filters */}
          <button className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-sm text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50">
            More <ChevronDown className="w-3.5 h-3.5" />
          </button>
          {/* TODO: task type filter */}
          <button className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-sm text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50">
            Type <ChevronDown className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Board */}
        {viewMode === 'board' && (
          <TaskBoard
            tasks={filtered}
            groupBy={boardGroupBy}
            isLoading={isLoading}
            onOpenTask={id => {
              const task = filtered.find(t => t.id === id)
              if (task) onOpenTask?.(task)
            }}
            onMoveTask={async (taskId, columnId) => {
              if (boardGroupBy === 'status') {
                await updateStatus.mutateAsync({ id: taskId, status: columnId as any })
                return
              }
              const field = boardGroupBy === 'stage' ? 'stage_id'
                : boardGroupBy === 'priority' ? 'priority'
                : 'assigned_to_id'
              // The assignee board's catch-all column clears the owner.
              const value = columnId === '__unassigned__' ? null : columnId
              await updateTask.mutateAsync({ id: taskId, [field]: value } as any)
            }}
            onCreateTask={showAddTask ? async (title, columnId) => {
              await createTask.mutateAsync({
                title,
                status: boardGroupBy === 'status' ? (columnId as any) : 'pending',
                priority: boardGroupBy === 'priority' ? (columnId as any) : 'medium',
                category: 'general',
                ...(boardGroupBy === 'stage' ? { stage_id: columnId } : {}),
                ...(boardGroupBy === 'assignee' && columnId !== '__unassigned__'
                  ? { assigned_to_id: columnId }
                  : {}),
              } as any)
            } : undefined}
            emptyMessage={emptyTitle}
          />
        )}

        {/* Timeline / Gantt */}
        {viewMode === 'timeline' && (
          <TaskGanttView
            tasks={filtered}
            isLoading={isLoading}
            onOpenTask={t => onOpenTask?.(t as any)}
          />
        )}

        {/* Calendar */}
        {viewMode === 'calendar' && (
          <TaskCalendarView
            tasks={filtered}
            isLoading={isLoading}
            onOpenTask={t => onOpenTask?.(t as any)}
          />
        )}

        {viewMode !== 'list' && viewMode !== 'board' && viewMode !== 'timeline' && viewMode !== 'calendar' ? null
        : viewMode === 'board' || viewMode === 'timeline' || viewMode === 'calendar' ? null : (
          <>
            {/* e) Inline add */}
            {showAddTask && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
                {addingInline ? (
                  <div className="flex items-center gap-2 px-4 py-3">
                    <Plus className="w-4 h-4 text-slate-400 shrink-0" />
                    <input
                      ref={el => el?.focus()}
                      value={draftTitle}
                      onChange={e => setDraftTitle(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter') commitInline(e.shiftKey)
                        if (e.key === 'Escape') { setAddingInline(false); setDraftTitle('') }
                      }}
                      onBlur={() => { if (!draftTitle.trim()) setAddingInline(false) }}
                      disabled={createTask.isPending}
                      placeholder="What needs doing?"
                      className="flex-1 bg-transparent text-sm outline-none text-slate-900 dark:text-slate-100 placeholder:text-slate-400 disabled:opacity-60"
                    />
                    <span className="text-xs text-slate-400 shrink-0 hidden sm:inline">
                      {createTask.isPending ? 'Adding…' : 'Enter to add · Shift+Enter for details'}
                    </span>
                  </div>
                ) : (
                  <button
                    onClick={() => setAddingInline(true)}
                    className="w-full flex items-center gap-2 px-4 py-3 text-sm text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50 rounded-xl transition-colors"
                  >
                    <Plus className="w-4 h-4" /> Add a task…
                  </button>
                )}
              </div>
            )}

            {/* Loading */}
            {isLoading && (
              <div className="flex items-center justify-center py-16 text-slate-400 gap-2">
                <Loader2 className="w-5 h-5 animate-spin" /> Loading tasks…
              </div>
            )}

            {/* i) Empty */}
            {!isLoading && groups.length === 0 && (
              <div className="bg-white rounded-2xl border border-slate-200 dark:bg-slate-800 dark:border-slate-700 p-16 text-center">
                <CheckCircle2 className="w-10 h-10 mx-auto mb-3 text-slate-300 dark:text-slate-600" />
                <p className="font-semibold text-slate-700 dark:text-slate-200">{emptyTitle}</p>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{emptyDescription}</p>
              </div>
            )}

            {/* f) Groups */}
            {!isLoading && groups.map((group, gi) => {
              const isCollapsed = !!collapsed[group.name]
              return (
                <div key={group.name} className="flex flex-col">
                  <div className="flex items-center justify-between gap-2 py-2 border-b border-slate-200 dark:border-slate-700">
                    <button
                      onClick={() => setCollapsed(c => ({ ...c, [group.name]: !c[group.name] }))}
                      className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200"
                    >
                      {isCollapsed
                        ? <ChevronRight className="w-4 h-4 text-slate-400" />
                        : <ChevronDown className="w-4 h-4 text-slate-400" />}
                      <span className="font-semibold">{group.name}</span>
                      <span className="text-slate-400">{group.items.length}</span>
                    </button>
                    {gi === 0 && (
                      <button
                        onClick={toggleAll}
                        className="text-sm text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      >
                        {allCollapsed ? 'Expand all' : 'Collapse all'}
                      </button>
                    )}
                  </div>

                  {!isCollapsed && group.items.map(task => {
                    const done = task.status === 'completed'
                    const overdue = isTaskOverdue(task, now)
                    const deadline = parse(task.deadline)
                    const isFollowed = followedIds.has(task.id)
                    return (
                      <div
                        key={task.id}
                        /* Role, tab stop, name and handlers travel together —
                           a row is either a control or inert, never half of
                           one. While selecting, the row toggles selection
                           instead of opening: one primary action at a time. */
                        {...rowInteraction(task)}
                        className={cn(
                          'flex items-center gap-3 py-3 px-3 border-b border-slate-100 dark:border-slate-700/60 transition-colors rounded-lg',
                          'hover:bg-slate-50 dark:hover:bg-slate-700/40',
                          overdue && !done && 'bg-red-50/50 dark:bg-red-950/10',
                          (bulk.active || onOpenTask) && 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-inset',
                          bulk.active && bulk.isSelected(task.id) && 'bg-brand-50/60 dark:bg-brand-950/30',
                        )}
                        style={!done ? { borderLeft: `3px solid ${
                          task.priority === 'critical' ? '#ef4444' :
                          task.priority === 'high' ? '#f97316' :
                          task.priority === 'medium' ? '#fbbf24' :
                          '#cbd5e1'
                        }` } : undefined}
                      >
                        {bulk.active && (
                          <input
                            type="checkbox"
                            checked={bulk.isSelected(task.id)}
                            onChange={() => bulk.toggle(task.id)}
                            onClick={e => e.stopPropagation()}
                            aria-label={`Select ${task.title}`}
                            className="w-4 h-4 shrink-0 rounded border-slate-300 text-brand-600 focus-visible:ring-2 focus-visible:ring-brand-500 dark:border-slate-600 dark:bg-slate-700"
                          />
                        )}

                        <button
                          onClick={e => {
                            e.stopPropagation()
                            updateStatus.mutate({ id: task.id, status: done ? 'pending' : 'completed' })
                          }}
                          title={done ? 'Mark as pending' : 'Mark as complete'}
                          className={cn(
                            'w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors',
                            done
                              ? 'border-emerald-500 bg-emerald-500 text-white'
                              : 'border-slate-300 dark:border-slate-600 hover:border-brand-500',
                          )}
                        >
                          {done && <CheckCircle2 className="w-3 h-3" />}
                        </button>

                        <span className={cn('w-2 h-2 rounded-full shrink-0', PRIORITY_DOT[task.priority] ?? PRIORITY_DOT.medium)} />

                        <div className="flex-1 min-w-0 flex items-center gap-2">
                          <span className={cn(
                            'truncate text-sm font-semibold',
                            done
                              ? 'line-through text-slate-400 dark:text-slate-500'
                              : 'text-slate-900 dark:text-slate-100',
                          )}>
                            {task.title}
                          </span>

                          {(task.subtasks?.[0]?.count ?? 0) > 0 && (
                            <span className="hidden sm:inline-flex items-center gap-0.5 text-[11px] text-slate-400 dark:text-slate-500 shrink-0" title={`${task.subtasks[0].count} sub-task${task.subtasks[0].count === 1 ? '' : 's'}`}>
                              <GitBranch className="w-3 h-3" aria-hidden="true" />
                              {task.subtasks[0].count}
                            </span>
                          )}
                        </div>

                        {task.projects?.name && (
                          <span className="hidden lg:inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 dark:text-slate-500 shrink-0 max-w-[8rem] truncate rounded-full bg-slate-100 dark:bg-slate-700 px-2 py-0.5">
                            {task.projects.name}
                          </span>
                        )}

                        {task.profiles?.full_name ? (
                          <span className="hidden md:inline-flex items-center gap-1.5 shrink-0" title={task.profiles.full_name}>
                            <span className={cn('w-5 h-5 rounded-full text-white text-[9px] font-bold flex items-center justify-center', assigneeColor(task.assigned_to_id ?? ''))}>
                              {initialsOf(task.profiles.full_name)}
                            </span>
                            <span className="text-xs font-medium text-slate-600 dark:text-slate-300 max-w-[7rem] truncate">
                              {task.profiles.full_name}
                            </span>
                          </span>
                        ) : (
                          <span className="hidden md:inline text-[11px] text-slate-300 dark:text-slate-600 shrink-0 italic">
                            Unassigned
                          </span>
                        )}

                        {deadline && (
                          <span className={cn(
                            'hidden sm:inline-flex items-center gap-1 text-xs shrink-0 tabular-nums',
                            overdue ? 'text-red-500 font-semibold' : 'text-slate-400',
                          )}>
                            <Clock className="w-3 h-3" aria-hidden="true" />
                            {smartDate(deadline, now)}
                          </span>
                        )}

                        {/* Claim / release the open pool. Carried over from the
                            original tasks screen, which was the only place this
                            lived before it was removed. */}
                        {showFollow && !done && !task.assigned_to_id && (
                          <button
                            onClick={e => { e.stopPropagation(); claimTask.mutate(task.id) }}
                            disabled={claimTask.isPending}
                            title="Claim this task"
                            aria-label={`Claim task: ${task.title}`}
                            className="hidden sm:inline-flex items-center gap-1 px-2 h-7 rounded-lg text-xs font-semibold shrink-0 text-brand-600 hover:bg-brand-50 dark:text-brand-400 dark:hover:bg-brand-950/40 transition-colors disabled:opacity-50"
                          >
                            <Hand className="w-3.5 h-3.5" aria-hidden="true" /> Claim
                          </button>
                        )}

                        {showFollow && !done && task.assigned_to_id === currentUserId && (
                          <button
                            onClick={e => {
                              e.stopPropagation()
                              releaseTask.mutate({ taskId: task.id, currentDesc: task.description ?? undefined })
                            }}
                            disabled={releaseTask.isPending}
                            title="Return to the open pool"
                            aria-label={`Release task: ${task.title}`}
                            className="hidden sm:inline-flex items-center gap-1 px-2 h-7 rounded-lg text-xs font-semibold shrink-0 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-700 transition-colors disabled:opacity-50"
                          >
                            <Undo2 className="w-3.5 h-3.5" aria-hidden="true" /> Release
                          </button>
                        )}

                        {showFollow && (
                          <button
                            onClick={e => {
                              e.stopPropagation()
                              toggleFollow.mutate({ taskId: task.id, following: !isFollowed })
                            }}
                            title={isFollowed ? 'Stop following' : 'Follow this task'}
                            className={cn(
                              'w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors',
                              isFollowed
                                ? 'text-brand-600 hover:bg-brand-50 dark:text-brand-400 dark:hover:bg-brand-950/40'
                                : 'text-slate-300 hover:text-slate-500 hover:bg-slate-100 dark:text-slate-600 dark:hover:text-slate-300 dark:hover:bg-slate-700',
                            )}
                          >
                            {isFollowed
                              ? <Bell className="w-3.5 h-3.5 fill-current" />
                              : <BellOff className="w-3.5 h-3.5" />}
                          </button>
                        )}
                      </div>
                    )
                  })}
                </div>
              )
            })}

            {/* g) Footer */}
            {!isLoading && filtered.length > 0 && (
              <p className="text-center text-sm text-slate-500 dark:text-slate-400 py-2">
                {filtered.length} task{filtered.length === 1 ? '' : 's'}
              </p>
            )}
          </>
        )}

        <BulkActionBar bulk={bulk} />
      </div>

      <TaskComposer open={modalOpen} onClose={() => setModalOpen(false)} initialTitle={modalTitle} />

      <TaskTemplatePickerModal
        open={templatePickerOpen}
        onClose={() => setTemplatePickerOpen(false)}
        onPick={draft => setComposerDraft(draft)}
      />

      <TaskComposer
        open={composerDraft !== null}
        onClose={() => setComposerDraft(null)}
        initialDraft={composerDraft ?? undefined}
      />

      {/* Lives outside the menu so the picker survives the menu unmounting. */}
      <input
        ref={importInputRef}
        type="file"
        accept=".csv,.xlsx,.xls"
        onChange={onImportFile}
        className="hidden"
        aria-hidden="true"
        tabIndex={-1}
      />
    </>
  )
}
