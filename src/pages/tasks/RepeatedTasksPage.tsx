import { useMemo, useState, useId, useEffect } from 'react'
import {
  Plus, ChevronDown, Search, Sparkles, Wand2, Repeat2, PlayCircle,
  PauseCircle, CalendarClock, PenLine, UserCheck, LayoutGrid, Trash2,
  Pencil, Loader2,
} from 'lucide-react'

import { Header } from '../../components/layout/Header'
import { Modal } from '../../components/ui/Modal'
import { PageHeaderCard } from '../../components/ui/PageHeaderCard'
import { StatTiles, type StatTile } from '../../components/ui/StatTiles'
import {
  useRepeatedTemplates, useCreateRepeatedTemplate,
  useUpdateRepeatedTemplate, useDeleteRepeatedTemplate, useArchiveRepeatedTemplate,
} from '../../hooks/useTaskRecurrence'
import { useTaskCategories } from '../../hooks/useTaskAdmin'
import { useAssignableStaff } from '../../hooks/useTaskFormOptions'
import { useEvents } from '../../hooks/useEvents'
import { useAuthStore } from '../../stores/authStore'
import { describeRecurrence } from './describeRecurrence'
import { formatDate, cn } from '../../lib/utils'
import type { RepeatedTaskTemplate, RecurrenceFrequency, Priority } from '../../types'

/** Row shape returned by the list query, with the joins the service attaches. */
type TemplateRow = RepeatedTaskTemplate & {
  events?: { title: string } | null
  creator?: { full_name: string } | null
  assignee?: { full_name: string } | null
}

const FREQUENCIES: { value: RecurrenceFrequency; label: string }[] = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly', label: 'Yearly' },
  { value: 'custom', label: 'Custom' },
]

const PRIORITIES: Priority[] = ['critical', 'high', 'medium', 'low']

const WEEKDAYS = [
  { value: 0, label: 'Sun' }, { value: 1, label: 'Mon' }, { value: 2, label: 'Tue' },
  { value: 3, label: 'Wed' }, { value: 4, label: 'Thu' }, { value: 5, label: 'Fri' },
  { value: 6, label: 'Sat' },
]

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

type OwnerScope = 'created' | 'assigned' | 'all'

export function RepeatedTasksPage() {
  const userId = useAuthStore(s => s.user?.id)

  // Scope is applied server-side via the hook's filters; the remaining
  // predicates are client-side so a single query backs every control.
  const [scope, setScope] = useState<OwnerScope>('created')
  const scopeFilter = useMemo(() => {
    if (!userId) return {}
    if (scope === 'created') return { createdBy: userId }
    if (scope === 'assigned') return { assignedTo: userId }
    return {}
  }, [scope, userId])

  const { data: templates = [], isLoading } = useRepeatedTemplates(scopeFilter)
  const { data: allTemplates = [] } = useRepeatedTemplates()

  const deleteTpl = useDeleteRepeatedTemplate()
  const archiveTpl = useArchiveRepeatedTemplate()

  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<TemplateRow | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)

  // The menu had no keyboard dismissal — its backdrop is a mouse affordance
  // only, so without this a keyboard user can open it but not close it.
  useEffect(() => {
    if (!menuOpen) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenuOpen(false) }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [menuOpen])

  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [freqFilter, setFreqFilter] = useState('all')

  const rows = templates as TemplateRow[]

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return rows.filter(t => {
      if (q && !t.name.toLowerCase().includes(q)) return false
      if (statusFilter === 'active' && t.is_archived) return false
      if (statusFilter === 'paused' && !t.is_archived) return false
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false
      if (freqFilter !== 'all' && t.frequency !== freqFilter) return false
      return true
    })
  }, [rows, query, statusFilter, priorityFilter, freqFilter])

  // Tiles summarise the whole workspace, not the current scope.
  const all = allTemplates as TemplateRow[]
  const stats: StatTile[] = [
    {
      id: 'total', label: 'Total templates', value: all.length,
      accent: 'Live', accentTone: 'blue', caption: 'Configured schedules', icon: Repeat2,
    },
    {
      id: 'active', label: 'Active schedules', value: all.filter(t => !t.is_archived).length,
      accent: 'Enabled', accentTone: 'green', caption: 'Not archived', icon: PlayCircle,
    },
    {
      id: 'paused', label: 'Paused templates', value: all.filter(t => t.is_archived).length,
      accent: 'Archived', accentTone: 'amber', caption: 'Schedules paused', icon: PauseCircle,
    },
    {
      id: 'bounded', label: 'With end date', value: all.filter(t => !!t.ends_on).length,
      accent: 'Bounded', accentTone: 'purple', caption: 'Recurrence has endsOn', icon: CalendarClock,
    },
  ]

  function openCreate() {
    setEditing(null)
    setShowForm(true)
  }

  function openEdit(t: TemplateRow) {
    setEditing(t)
    setShowForm(true)
  }

  function confirmDelete(t: TemplateRow) {
    if (window.confirm(`Delete the repeated task "${t.name}"? This cannot be undone.`)) {
      deleteTpl.mutate(t.id)
    }
  }

  const createButton = (
    <button
      onClick={openCreate}
      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold transition-colors"
    >
      <Plus className="w-4 h-4" /> Create Repeated Task
    </button>
  )

  const splitAction = (
    <div className="relative flex items-stretch">
      <button
        onClick={openCreate}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-l-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold transition-colors"
      >
        <Plus className="w-4 h-4" /> Create Repeated Task
      </button>
      <button
        onClick={() => setMenuOpen(v => !v)}
        aria-label="More create options"
        className="px-2 rounded-r-lg bg-brand-600 hover:bg-brand-700 text-white border-l border-brand-500 transition-colors"
      >
        <ChevronDown className="w-4 h-4" />
      </button>
      {menuOpen && (
        <>
          {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- click-outside backdrop; keyboard users dismiss with Escape (above). A focusable overlay would be a meaningless tab stop. */}
          <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
          <div className="absolute right-0 top-full mt-1 z-20 w-56 bg-white rounded-xl border border-slate-200 shadow-lg py-1 dark:bg-slate-800 dark:border-slate-700">
            <button
              onClick={() => { setMenuOpen(false); openCreate() }}
              className="w-full text-left px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Blank recurrence
            </button>
            <button
              onClick={() => { setMenuOpen(false); openCreate() }}
              className="w-full text-left px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              From a task template
            </button>
          </div>
        </>
      )}
    </div>
  )

  const selectCls = 'px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 dark:bg-slate-800 dark:border-slate-600 dark:text-slate-200'

  return (
    <>
      <Header title="Repeated Tasks" />

      <main className="p-4 md:p-6 flex flex-col gap-5 max-w-[1600px] w-full mx-auto">

        {/* TODO: wire to the workspace onboarding flow */}
        <button className="self-start text-sm font-semibold text-brand-600 dark:text-brand-400 hover:underline">
          ← Continue workspace setup
        </button>

        <PageHeaderCard
          title="Repeated Tasks"
          description="Define and manage recurrence templates. Templates use the workspace default workflow on create."
          icon={Repeat2}
          onTour={() => {}}
          actions={splitAction}
        />

        <StatTiles stats={stats} />

        {/* Toolbar */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              value={query} onChange={e => setQuery(e.target.value)}
              placeholder="Search by template name..." className="input pl-9"
            />
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-700">
            {([
              ['created', 'Created', PenLine],
              ['assigned', 'Assigned', UserCheck],
              ['all', 'All', LayoutGrid],
            ] as const).map(([value, label, Icon]) => (
              <button
                key={value}
                onClick={() => setScope(value)}
                className={cn(
                  'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors',
                  scope === value
                    ? 'bg-white text-brand-600 shadow-sm dark:bg-slate-800 dark:text-brand-400'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white',
                )}
              >
                <Icon className="w-3.5 h-3.5" /> {label}
              </button>
            ))}
          </div>

          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className={selectCls}>
            <option value="all">All Templates</option>
            <option value="active">Active only</option>
            <option value="paused">Paused only</option>
          </select>
          <select value={priorityFilter} onChange={e => setPriorityFilter(e.target.value)} className={cn(selectCls, 'capitalize')}>
            <option value="all">All Priorities</option>
            {PRIORITIES.map(p => <option key={p} value={p} className="capitalize">{p}</option>)}
          </select>
          <select value={freqFilter} onChange={e => setFreqFilter(e.target.value)} className={selectCls}>
            <option value="all">All Frequencies</option>
            {FREQUENCIES.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
          </select>
        </div>

        {isLoading ? (
          <div className="bg-white rounded-2xl border border-slate-200 dark:bg-slate-800 dark:border-slate-700 p-12 flex items-center justify-center gap-2 text-slate-400 dark:text-slate-500">
            <Loader2 className="w-5 h-5 animate-spin" /> Loading schedules…
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 dark:bg-slate-800 dark:border-slate-700 p-12 text-center">
            <span className="w-12 h-12 rounded-xl bg-brand-50 dark:bg-brand-950 flex items-center justify-center mx-auto mb-3">
              <Sparkles className="w-5 h-5 text-brand-600 dark:text-brand-400" />
            </span>
            <p className="text-base font-bold text-slate-900 dark:text-slate-100">
              {rows.length === 0 ? 'No templates created by you' : 'No templates match your filters'}
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
              Create a repeated template to schedule tasks on daily, weekly, monthly, or custom intervals.
            </p>
            <div className="mt-4 flex justify-center">{createButton}</div>
            <div className="mt-4 flex items-center justify-center gap-2 text-sm text-slate-500 dark:text-slate-400">
              New to this?
              {/* TODO: launch the guided tour */}
              <button className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold transition-colors">
                <Wand2 className="w-3.5 h-3.5" /> Show me how
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {filtered.map(t => (
              <div
                key={t.id}
                className="bg-white rounded-xl border border-slate-200 dark:bg-slate-800 dark:border-slate-700 p-4 flex items-start gap-3"
              >
                <span className="w-9 h-9 rounded-lg bg-brand-50 dark:bg-brand-950 flex items-center justify-center shrink-0">
                  <Repeat2 className="w-4 h-4 text-brand-600 dark:text-brand-400" />
                </span>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">{t.name}</p>
                    {t.is_archived && (
                      <span className="text-[10px] font-semibold uppercase tracking-wider bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300 px-2 py-0.5 rounded-full">
                        Archived
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{describeRecurrence(t)}</p>

                  <div className="flex items-center gap-2 mt-1 flex-wrap text-xs text-slate-400 dark:text-slate-500">
                    <span className="capitalize">{t.priority}</span>
                    {t.assignee?.full_name && <span>· {t.assignee.full_name}</span>}
                    {t.events?.title && <span className="truncate">· {t.events.title}</span>}
                  </div>

                  <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                    {t.next_run_at
                      ? `Next run ${formatDate(t.next_run_at)}`
                      : `From ${formatDate(t.starts_on)}`}
                    {t.ends_on ? ` · until ${formatDate(t.ends_on)}` : ' · no end date'}
                  </p>
                </div>

                <div className="flex items-center gap-0.5 shrink-0">
                  <button onClick={() => openEdit(t)} className="btn btn-ghost btn-sm p-1.5" title="Edit template">
                    <Pencil className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                  </button>
                  <button
                    onClick={() => archiveTpl.mutate({ id: t.id, archived: !t.is_archived })}
                    disabled={archiveTpl.isPending}
                    className="btn btn-ghost btn-sm p-1.5"
                    title={t.is_archived ? 'Resume schedule' : 'Pause schedule'}
                  >
                    {t.is_archived
                      ? <PlayCircle className="w-3.5 h-3.5 text-emerald-500" />
                      : <PauseCircle className="w-3.5 h-3.5 text-amber-500" />}
                  </button>
                  <button
                    onClick={() => confirmDelete(t)}
                    disabled={deleteTpl.isPending}
                    className="btn btn-ghost btn-sm p-1.5"
                    title="Delete template"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-red-400" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <RepeatedTaskModal
        open={showForm}
        editing={editing}
        onClose={() => { setShowForm(false); setEditing(null) }}
      />
    </>
  )
}

/* ── Create / edit modal ────────────────────────────────────────── */

function RepeatedTaskModal({ open, editing, onClose }: {
  open: boolean
  editing: TemplateRow | null
  onClose: () => void
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Edit Repeated Task' : 'Create Repeated Task'}
      subtitle="Schedule work on a recurring interval"
    >
      {/* Keyed + mounted only while open, so the form initialises from `editing`
          at mount rather than syncing through an effect. */}
      {open && <RepeatedTaskForm key={editing?.id ?? 'new'} editing={editing} onClose={onClose} />}
    </Modal>
  )
}

function RepeatedTaskForm({ editing, onClose }: {
  editing: TemplateRow | null
  onClose: () => void
}) {
  const uid = useId()
  const createTpl = useCreateRepeatedTemplate()
  const updateTpl = useUpdateRepeatedTemplate()
  const { data: categories = [] } = useTaskCategories()
  const { data: staff = [] } = useAssignableStaff()
  const { data: events = [] } = useEvents()

  const [name, setName] = useState(editing?.name ?? '')
  const [description, setDescription] = useState(editing?.description ?? '')
  const [frequency, setFrequency] = useState<RecurrenceFrequency>(editing?.frequency ?? 'weekly')
  const [intervalCount, setIntervalCount] = useState(editing?.interval_count || 1)
  const [weekdays, setWeekdays] = useState<number[]>(editing?.weekdays ?? [])
  const [dayOfMonth, setDayOfMonth] = useState(editing?.day_of_month ? String(editing.day_of_month) : '')
  const [monthOfYear, setMonthOfYear] = useState(editing?.month_of_year ? String(editing.month_of_year) : '')
  const [startsOn, setStartsOn] = useState(editing?.starts_on ?? '')
  const [endsOn, setEndsOn] = useState(editing?.ends_on ?? '')
  const [priority, setPriority] = useState<Priority>(editing?.priority ?? 'medium')
  const [categoryId, setCategoryId] = useState(editing?.category_id ?? '')
  const [assigneeId, setAssigneeId] = useState(editing?.assigned_to_id ?? '')
  const [eventId, setEventId] = useState(editing?.event_id ?? '')
  const [error, setError] = useState<string | null>(null)

  const busy = createTpl.isPending || updateTpl.isPending
  const canSubmit = name.trim().length > 0 && !!startsOn && !busy

  function toggleWeekday(d: number) {
    setWeekdays(list => list.includes(d) ? list.filter(x => x !== d) : [...list, d].sort((a, b) => a - b))
  }

  function submit() {
    if (!canSubmit) return

    // The DB enforces ends_on >= starts_on; catch it before the round trip.
    if (endsOn && endsOn < startsOn) {
      setError('End date must be on or after the start date.')
      return
    }
    setError(null)

    const payload: Partial<RepeatedTaskTemplate> = {
      name: name.trim(),
      description: description.trim() || null,
      frequency,
      interval_count: Math.max(1, intervalCount),
      weekdays: frequency === 'weekly' ? weekdays : [],
      day_of_month: (frequency === 'monthly' || frequency === 'yearly') && dayOfMonth
        ? Number(dayOfMonth) : null,
      month_of_year: frequency === 'yearly' && monthOfYear ? Number(monthOfYear) : null,
      starts_on: startsOn,
      ends_on: endsOn || null,
      priority,
      category_id: categoryId || null,
      assigned_to_id: assigneeId || null,
      event_id: eventId || null,
    }

    const done = { onSuccess: () => onClose() }
    if (editing) updateTpl.mutate({ id: editing.id, payload }, done)
    else createTpl.mutate(payload, done)
  }

  return (
    <div className="flex flex-col gap-4 p-4">
        <div>
          <label htmlFor={`${uid}-name`} className="label">Template name *</label>
          <input
            id={`${uid}-name`}
            value={name} onChange={e => setName(e.target.value)} ref={el => el?.focus()}
            placeholder="e.g. Weekly venue walkthrough" className="input"
          />
        </div>

        <div>
          <label htmlFor={`${uid}-desc`} className="label">Description</label>
          <textarea
            id={`${uid}-desc`}
            value={description} onChange={e => setDescription(e.target.value)} rows={2}
            placeholder="What should happen each time?" className="input resize-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor={`${uid}-freq`} className="label">Frequency</label>
            <select
              id={`${uid}-freq`}
              value={frequency}
              onChange={e => setFrequency(e.target.value as RecurrenceFrequency)}
              className="input"
            >
              {FREQUENCIES.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor={`${uid}-interval`} className="label">Repeat every</label>
            <input
              id={`${uid}-interval`}
              type="number" min={1} value={intervalCount}
              onChange={e => setIntervalCount(Number(e.target.value) || 1)}
              className="input"
            />
          </div>
        </div>

        {frequency === 'weekly' && (
          <fieldset className="border-0 m-0 p-0 min-w-0">
            {/*
              <fieldset>/<legend> instead of role="group": this heads a group
              of seven toggle buttons, not a single control, so htmlFor has
              nothing to bind to, and a native group is the honest tag rather
              than a div with role="group". aria-pressed is what tells a
              screen reader these are toggles rather than plain buttons.
              border/margin/padding/min-width reset to 0 — browsers give
              <fieldset> a default border and min-width that would otherwise
              change the layout.
            */}
            <legend className="label">On these days</legend>
            <div className="flex items-center gap-1.5 flex-wrap">
              {WEEKDAYS.map(d => (
                <button
                  key={d.value}
                  type="button"
                  aria-pressed={weekdays.includes(d.value)}
                  onClick={() => toggleWeekday(d.value)}
                  className={cn(
                    'px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors',
                    weekdays.includes(d.value)
                      ? 'bg-brand-600 border-brand-600 text-white'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 dark:bg-slate-800 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700',
                  )}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </fieldset>
        )}

        {(frequency === 'monthly' || frequency === 'yearly') && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor={`${uid}-dom`} className="label">Day of month</label>
              <input
                id={`${uid}-dom`}
                type="number" min={1} max={31} value={dayOfMonth}
                onChange={e => setDayOfMonth(e.target.value)}
                placeholder="1–31" className="input"
              />
            </div>
            {frequency === 'yearly' && (
              <div>
                <label htmlFor={`${uid}-month`} className="label">Month</label>
                <select id={`${uid}-month`} value={monthOfYear} onChange={e => setMonthOfYear(e.target.value)} className="input">
                  <option value="">Any month</option>
                  {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
                </select>
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor={`${uid}-start`} className="label">Start date *</label>
            <input id={`${uid}-start`} type="date" value={startsOn} onChange={e => setStartsOn(e.target.value)} className="input" />
          </div>
          <div>
            <label htmlFor={`${uid}-end`} className="label">End date (optional)</label>
            <input
              id={`${uid}-end`}
              type="date" value={endsOn} onChange={e => setEndsOn(e.target.value)}
              min={startsOn || undefined} className="input"
            />
          </div>
          <div>
            <label htmlFor={`${uid}-priority`} className="label">Priority</label>
            <select
              id={`${uid}-priority`}
              value={priority}
              onChange={e => setPriority(e.target.value as Priority)}
              className="input capitalize"
            >
              {PRIORITIES.map(p => <option key={p} value={p} className="capitalize">{p}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor={`${uid}-category`} className="label">Category</label>
            <select id={`${uid}-category`} value={categoryId} onChange={e => setCategoryId(e.target.value)} className="input">
              <option value="">No category</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor={`${uid}-assignee`} className="label">Assignee</label>
            <select id={`${uid}-assignee`} value={assigneeId} onChange={e => setAssigneeId(e.target.value)} className="input">
              <option value="">Unassigned</option>
              {staff.map(s => <option key={s.id} value={s.id}>{s.full_name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor={`${uid}-event`} className="label">Event (optional)</label>
            <select id={`${uid}-event`} value={eventId} onChange={e => setEventId(e.target.value)} className="input">
              <option value="">No event</option>
              {(events as { id: string; title: string }[]).map(ev => (
                <option key={ev.id} value={ev.id}>{ev.title}</option>
              ))}
            </select>
          </div>
        </div>

        {error && <p className="error-msg">{error}</p>}

        <div className="flex gap-2 justify-end pt-2 border-t border-slate-100 dark:border-slate-700">
          <button onClick={onClose} className="btn btn-secondary">Cancel</button>
          <button onClick={submit} disabled={!canSubmit} className="btn btn-primary">
            {busy && <Loader2 className="w-4 h-4 animate-spin" />}
            {editing ? 'Save changes' : 'Create'}
          </button>
        </div>
    </div>
  )
}
