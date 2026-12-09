import { useEffect, useRef, useState } from 'react'
import { RotateCcw, GripVertical, ArrowDownNarrowWide, ArrowUpNarrowWide } from 'lucide-react'
import { cn } from '../../lib/utils'

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export type TaskSortKey = 'deadline' | 'priority' | 'status' | 'title' | 'created_at'
export type SortDirection = 'asc' | 'desc'
export type TaskGroupKey = 'none' | 'step' | 'assignee' | 'status' | 'priority' | 'due'
export type TableDensity = 'comfortable' | 'compact'

export type TaskFieldKey =
  | 'task' | 'type_project' | 'assignees' | 'assigned_by'
  | 'due_date' | 'status' | 'priority' | 'category' | 'tags'

/** Order in the array is the column order; `visible` toggles the column. */
export interface TaskFieldConfig {
  key: TaskFieldKey
  visible: boolean
}

export interface ProjectViewOptions {
  sortBy: TaskSortKey
  sortDir: SortDirection
  groupBy: TaskGroupKey
  density: TableDensity
  showTaskIds: boolean
  fields: TaskFieldConfig[]
}

export const FIELD_LABELS: Record<TaskFieldKey, string> = {
  task: 'Task',
  type_project: 'Type / Project',
  assignees: 'Assignees',
  assigned_by: 'Assigned by',
  due_date: 'Due date',
  status: 'Status',
  priority: 'Priority',
  category: 'Category',
  tags: 'Tags',
}

export const DEFAULT_VIEW_OPTIONS: ProjectViewOptions = {
  sortBy: 'deadline',
  sortDir: 'asc',
  groupBy: 'step',
  density: 'comfortable',
  showTaskIds: false,
  fields: [
    { key: 'task', visible: true },
    { key: 'type_project', visible: false },
    { key: 'assignees', visible: true },
    { key: 'assigned_by', visible: false },
    { key: 'due_date', visible: true },
    { key: 'status', visible: true },
    { key: 'priority', visible: true },
    { key: 'category', visible: false },
    { key: 'tags', visible: false },
  ],
}

const SORT_OPTIONS: { value: TaskSortKey; label: string }[] = [
  { value: 'deadline', label: 'Due Date' },
  { value: 'priority', label: 'Priority' },
  { value: 'status', label: 'Status' },
  { value: 'title', label: 'Title' },
  { value: 'created_at', label: 'Created' },
]

const GROUP_OPTIONS: { value: TaskGroupKey; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'step', label: 'Project / Step' },
  { value: 'assignee', label: 'Assignee' },
  { value: 'status', label: 'Status' },
  { value: 'priority', label: 'Priority' },
  { value: 'due', label: 'Due date' },
]

/* ------------------------------------------------------------------ */
/* Persistence                                                         */
/* ------------------------------------------------------------------ */

const storageKey = (projectId: string) => `project-view-options:${projectId}`

/** Merges stored options over the defaults so a new field key is never lost. */
export function loadViewOptions(projectId: string): ProjectViewOptions {
  try {
    const raw = localStorage.getItem(storageKey(projectId))
    if (!raw) return DEFAULT_VIEW_OPTIONS
    const saved = JSON.parse(raw) as Partial<ProjectViewOptions>

    const savedFields = Array.isArray(saved.fields) ? saved.fields : []
    const known = new Map(savedFields.map(f => [f.key, f]))
    // Keep the saved order, then append any field the stored copy predates.
    const ordered: TaskFieldConfig[] = savedFields
      .filter(f => f.key in FIELD_LABELS)
      .map(f => ({ key: f.key, visible: f.key === 'task' ? true : !!f.visible }))
    DEFAULT_VIEW_OPTIONS.fields.forEach(def => {
      if (!known.has(def.key)) ordered.push({ ...def })
    })

    return {
      ...DEFAULT_VIEW_OPTIONS,
      ...saved,
      fields: ordered.length ? ordered : DEFAULT_VIEW_OPTIONS.fields,
    }
  } catch {
    return DEFAULT_VIEW_OPTIONS
  }
}

export function saveViewOptions(projectId: string, value: ProjectViewOptions) {
  try {
    localStorage.setItem(storageKey(projectId), JSON.stringify(value))
  } catch {
    // Private mode or blocked storage — the view still works, it just won't persist.
  }
}

/* ------------------------------------------------------------------ */
/* Panel                                                               */
/* ------------------------------------------------------------------ */

export interface ViewOptionsPanelProps {
  open: boolean
  onClose: () => void
  value: ProjectViewOptions
  onChange: (next: ProjectViewOptions) => void
  onReset: () => void
  /** Project code, used in the Show-task-IDs helper line. */
  projectCode: string
}

export function ViewOptionsPanel({
  open, onClose, value, onChange, onReset, projectCode,
}: ViewOptionsPanelProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [dragIndex, setDragIndex] = useState<number | null>(null)

  useEffect(() => {
    if (!open) return
    const onDocMouseDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose()
    }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('mousedown', onDocMouseDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDocMouseDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  if (!open) return null

  const set = <K extends keyof ProjectViewOptions>(key: K, v: ProjectViewOptions[K]) =>
    onChange({ ...value, [key]: v })

  const toggleField = (key: TaskFieldKey) => {
    if (key === 'task') return // the title column is mandatory
    onChange({
      ...value,
      fields: value.fields.map(f => f.key === key ? { ...f, visible: !f.visible } : f),
    })
  }

  const dropAt = (target: number) => {
    if (dragIndex === null || dragIndex === target) { setDragIndex(null); return }
    const next = [...value.fields]
    const [moved] = next.splice(dragIndex, 1)
    next.splice(target, 0, moved)
    onChange({ ...value, fields: next })
    setDragIndex(null)
  }

  const selectCls = 'w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200'
  const sectionLabel = 'text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500'

  return (
    // role="dialog" kept: this is an anchored, non-modal popover positioned
    // with `absolute right-0 top-full` relative to its trigger. The native
    // <dialog> element renders centered in the viewport with its own
    // backdrop/top-layer stacking once shown, which would require fighting
    // the browser's default placement rather than anchoring to the trigger —
    // a real <dialog> is the wrong tool for a dropdown-style panel like this.
    <div
      ref={ref}
      role="dialog"
      aria-label="View options"
      className="absolute right-0 top-full mt-2 z-40 w-80 max-h-[70vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-800"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 p-4 border-b border-slate-100 dark:border-slate-700">
        <div className="min-w-0">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">View options</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            How this list is sorted, grouped, and shown
          </p>
        </div>
        <button
          onClick={onReset}
          className="inline-flex items-center gap-1.5 shrink-0 px-2 py-1 rounded-lg text-xs font-semibold text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-700 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset
        </button>
      </div>

      {/* Sort + group */}
      <div className="grid grid-cols-2 gap-3 p-4 border-b border-slate-100 dark:border-slate-700">
        <div className="min-w-0">
          <p className={cn(sectionLabel, 'mb-1.5')}>Sort by</p>
          <div className="flex items-center gap-1.5">
            <select
              value={value.sortBy}
              onChange={e => set('sortBy', e.target.value as TaskSortKey)}
              className={selectCls}
            >
              {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <button
              onClick={() => set('sortDir', value.sortDir === 'asc' ? 'desc' : 'asc')}
              title={value.sortDir === 'asc' ? 'Ascending' : 'Descending'}
              className="w-8 h-8 shrink-0 rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-400 dark:hover:bg-slate-700 transition-colors"
            >
              {value.sortDir === 'asc'
                ? <ArrowUpNarrowWide className="w-4 h-4" />
                : <ArrowDownNarrowWide className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div className="min-w-0">
          <p className={cn(sectionLabel, 'mb-1.5')}>Group by</p>
          <select
            value={value.groupBy}
            onChange={e => set('groupBy', e.target.value as TaskGroupKey)}
            className={selectCls}
          >
            {GROUP_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
      </div>

      {/* Density */}
      <div className="p-4 border-b border-slate-100 dark:border-slate-700">
        <p className={cn(sectionLabel, 'mb-2')}>Density</p>
        <div className="grid grid-cols-2 gap-2">
          {(['comfortable', 'compact'] as TableDensity[]).map(d => (
            <button
              key={d}
              onClick={() => set('density', d)}
              className={cn(
                'px-3 py-2 rounded-xl text-sm font-semibold capitalize transition-colors border',
                value.density === d
                  ? 'bg-brand-50 text-brand-600 border-brand-200 dark:bg-brand-950 dark:text-brand-300 dark:border-brand-800'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-600 dark:hover:bg-slate-700',
              )}
            >
              {d}
            </button>
          ))}
        </div>
      </div>

      {/* Task IDs */}
      <div className="flex items-start justify-between gap-3 p-4 border-b border-slate-100 dark:border-slate-700">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Show task IDs</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Codes like {projectCode || 'PROJ'}-486 next to each title
          </p>
        </div>
        <button
          role="switch"
          aria-checked={value.showTaskIds}
          aria-label="Show task IDs"
          onClick={() => set('showTaskIds', !value.showTaskIds)}
          className={cn(
            'w-11 h-6 shrink-0 rounded-full p-0.5 transition-colors',
            value.showTaskIds ? 'bg-brand-600' : 'bg-slate-200 dark:bg-slate-600',
          )}
        >
          <span className={cn(
            'block w-5 h-5 rounded-full bg-white shadow-sm transition-transform',
            value.showTaskIds && 'translate-x-5',
          )} />
        </button>
      </div>

      {/* Fields */}
      <div className="p-4">
        <p className={cn(sectionLabel, 'mb-2')}>Fields</p>
        <div className="flex flex-col">
          {value.fields.map((f, i) => {
            const locked = f.key === 'task'
            return (
              <div
                key={f.key}
                draggable
                onDragStart={() => setDragIndex(i)}
                onDragOver={e => e.preventDefault()}
                onDrop={() => dropAt(i)}
                onDragEnd={() => setDragIndex(null)}
                className={cn(
                  'flex items-center gap-2.5 px-1.5 py-2 rounded-lg transition-colors',
                  'hover:bg-slate-50 dark:hover:bg-slate-700/50',
                  dragIndex === i && 'opacity-40',
                )}
              >
                <GripVertical className="w-4 h-4 shrink-0 text-slate-300 dark:text-slate-600 cursor-grab active:cursor-grabbing" />
                <input
                  type="checkbox"
                  checked={f.visible}
                  disabled={locked}
                  onChange={() => toggleField(f.key)}
                  className="w-4 h-4 shrink-0 rounded accent-brand-600 disabled:opacity-60"
                />
                <span className={cn(
                  'text-sm',
                  locked
                    ? 'font-semibold text-slate-500 dark:text-slate-400'
                    : 'text-slate-700 dark:text-slate-200',
                )}>
                  {FIELD_LABELS[f.key]}
                </span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
