import { cloneElement, useCallback, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Calendar as RBCalendar, dateFnsLocalizer, Views,
  type EventProps, type ToolbarProps, type DateCellWrapperProps, type SlotInfo, type HeaderProps,
} from 'react-big-calendar'
import withDragAndDropImport, { type EventInteractionArgs } from 'react-big-calendar/lib/addons/dragAndDrop'

// Vite's dev-time CJS->ESM interop double-wraps this specific subpath import
// (verified against node_modules/.vite/deps output: it emits
// `export default require_dragAndDrop()`, which is the raw `{ default: fn }`
// exports object, not the unwrapped function) — so the default import is
// sometimes the function and sometimes an object with a `.default` of it,
// depending on dev vs. production bundling. Unwrap defensively either way.
const withDragAndDrop = (
  (withDragAndDropImport as unknown as { default?: typeof withDragAndDropImport }).default
  ?? withDragAndDropImport
)
import { format, parse, startOfWeek, getDay, isSameDay, formatDistanceToNow } from 'date-fns'
import { enUS } from 'date-fns/locale'
import { Loader2, CalendarDays, Plus } from 'lucide-react'
import toast from 'react-hot-toast'

import 'react-big-calendar/lib/css/react-big-calendar.css'
import 'react-big-calendar/lib/addons/dragAndDrop/styles.css'
import './calendar-overrides.css'

import { Header } from '../../components/layout/Header'
import { cn } from '../../lib/utils'
import { TaskComposer } from '../../components/tasks/composer/TaskComposer'
import { TaskDetailPanel } from '../../components/tasks/TaskDetailPanel'
import { useEvents, useOperationPlans, useUpdateEvent } from '../../hooks/useEvents'
import { useTasksByOrg } from '../../hooks/useTasks'
import { useOrgHolidays, useLeaveRequests, useShifts } from '../../hooks/useHrms'
import { useStaff } from '../../hooks/useStaff'
import { useAuthStore } from '../../stores/authStore'
import {
  eventsToCalendarItems, tasksToCalendarItems, leaveToCalendarItems, shiftsToCalendarItems,
  holidaysToCalendarItems, birthdaysToCalendarItems, anniversariesToCalendarItems,
  colorForCategory, type CalendarItem,
} from './calendarAdapters'
import { CalendarSidePanel, type CalendarLayer } from './CalendarSidePanel'
import { CalendarToolbar } from './CalendarToolbar'
import { WeeklyPlanningPanel } from './WeeklyPlanningPanel'
import { chartSeries } from '../../lib/tokens'
import type { EventTask, LeaveRequest, Shift } from '../../types'

const locales = { 'en-US': enUS }

/** A multi-day span reads as one continuous bar in month view (react-big-
 * calendar's own rendering), which looked like a layout glitch without a
 * visual cue that it's intentional — so these get a solid highlight fill
 * instead of the plain neutral chip, via `eventPropGetter` below. */
function spansMultipleDays(item: CalendarItem) {
  return !isSameDay(item.start, item.end)
}

/** Minimal "dot + label" event chip (Phase 5 redesign) — replaces the
 * previous solid-color block style via `components={{ event: ... }}`. */
function CalendarEventChip({ event, title }: EventProps<CalendarItem>) {
  const highlighted = spansMultipleDays(event)
  return (
    <div className="flex items-center gap-1.5 min-w-0">
      {!highlighted && (
        <span
          className="h-1.5 w-1.5 shrink-0 rounded-full"
          style={{ backgroundColor: event.color }}
          aria-hidden="true"
        />
      )}
      <span className={cn('truncate', highlighted && 'font-semibold')}>{title}</span>
    </div>
  )
}

/**
 * Month-view day cell wrapper adding a hover/focus-revealed "+" button in the
 * corner, matching the reference app's per-day quick-add. Only applies in
 * month view — react-big-calendar uses separate wrappers for week/day's
 * time-grid cells, which this does not touch.
 *
 * `children` here is the library's own single `<div class="rbc-day-bg" ...>`
 * for this cell (a flex item inside `.rbc-row-bg`, sized/positioned by the
 * library) — it is cloned rather than wrapped in another element, so the
 * button nests inside the real sized cell instead of disturbing its flex
 * layout with an extra wrapper div.
 */
function CalendarDateCell({ value, children, onAddTask }: DateCellWrapperProps & { onAddTask: (date: Date) => void }) {
  return cloneElement(
    children,
    { className: `${children.props.className ?? ''} group relative` },
    <button
      key="add-task"
      type="button"
      onClick={(e) => { e.stopPropagation(); onAddTask(value) }}
      aria-label={`Add task for ${format(value, 'MMMM d, yyyy')}`}
      className="absolute top-1 right-1 z-10 h-5 w-5 rounded-full flex items-center justify-center
        bg-brand-600 text-white opacity-0 group-hover:opacity-100 focus-visible:opacity-100
        hover:bg-brand-700 transition-opacity"
    >
      <Plus className="h-3 w-3" aria-hidden="true" />
    </button>
  )
}

/** Week/day view column header — weekday abbreviation over a date number,
 * circled in brand color for today, matching the reference design. Month
 * view's header only ever carries a weekday label (Month.js passes an
 * arbitrary row date just for `weekdayFormat`, not a real per-column date),
 * so this is only ever wired in for week/day via the `view` check below. */
function CalendarColumnHeader({ date }: HeaderProps) {
  const today = isSameDay(date, new Date())
  return (
    <div className="flex flex-col items-center gap-1 py-1" role="columnheader" aria-sort="none">
      <span className="text-[11px] font-semibold tracking-wide text-slate-400 dark:text-slate-500">
        {format(date, 'EEE').toUpperCase()}
      </span>
      <span
        className={cn(
          'flex h-7 w-7 items-center justify-center rounded-full text-sm font-semibold',
          today ? 'bg-brand-600 text-white' : 'text-slate-900 dark:text-slate-100'
        )}
      >
        {format(date, 'd')}
      </span>
    </div>
  )
}

/** Fills the otherwise-empty corner cell above the time gutter in week/day
 * view, where the reference design labels the all-day row. */
function AllDayGutterHeader() {
  return (
    <span className="text-[10px] font-semibold tracking-wide text-slate-400 dark:text-slate-500">
      ALL DAY
    </span>
  )
}

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek: () => startOfWeek(new Date(), { locale: enUS }),
  getDay,
  locales,
})

// Compact "4 AM" hour labels on the week/day time gutter, matching the
// reference design — the localizer's own default (`timeGutterFormat`) reads
// "4:00 AM", which is noisier at the gutter's narrow width.
const calendarFormats = {
  timeGutterFormat: (date: Date) => format(date, 'h a'),
}

// withDragAndDrop augments the base Calendar with onEventDrop/onEventResize
// and a `draggableAccessor` gate. Parameterized with CalendarItem so every
// accessor/handler below is fully typed instead of falling back to `object`.
const DnDCalendar = withDragAndDrop<CalendarItem>(RBCalendar)

export function CalendarPage() {
  const navigate = useNavigate()
  const currentUserId = useAuthStore(s => s.profile?.id)
  const eventsQuery = useEvents()
  const { data: events = [], isLoading: eventsLoading } = eventsQuery
  const { data: plans = [] } = useOperationPlans()
  const tasksQuery = useTasksByOrg()
  const { data: tasks = [], isLoading: tasksLoading } = tasksQuery
  const updateEvent = useUpdateEvent()
  // The five HRMS-backed layers (035) — kept out of `isLoading`'s gate
  // deliberately: Events/Tasks are this page's primary content and already
  // show a loading spinner; these merge in once they resolve instead of
  // delaying that first paint.
  const { data: holidays = [] } = useOrgHolidays()
  const { data: leaveRequests = [] } = useLeaveRequests()
  const { data: shifts = [] } = useShifts()
  const { data: staff = [] } = useStaff()

  const [view, setView] = useState<(typeof Views)[keyof typeof Views]>(Views.MONTH)
  const [date, setDate] = useState(() => new Date())
  // Optimistic local overrides for in-flight drag/resize moves, keyed by
  // event id. Cleared on settle; the query cache is the source of truth
  // once the mutation resolves either way.
  const [overrides, setOverrides] = useState<Map<string, { start: Date; end: Date }>>(new Map())

  const [search, setSearch] = useState('')
  const [showEvents, setShowEvents] = useState(true)
  const [showTasks, setShowTasks] = useState(true)
  const [showLeave, setShowLeave] = useState(true)
  const [showShifts, setShowShifts] = useState(true)
  const [showHolidays, setShowHolidays] = useState(true)
  const [showBirthdays, setShowBirthdays] = useState(true)
  const [showAnniversaries, setShowAnniversaries] = useState(true)
  const [addTaskOpen, setAddTaskOpen] = useState(false)
  // Set when a day cell's "+" button is clicked, so the composer opens
  // pre-seeded with that date; cleared on close so the blank "+ Create task"
  // button in the side panel still opens with no date assumed.
  const [taskSeedDate, setTaskSeedDate] = useState<Date | null>(null)
  // Set when a task item on the grid is clicked, to open it in the existing
  // quick-view/edit drawer instead of navigating away. Events still navigate
  // — there's no equivalent lightweight quick-view for them, and building
  // one is a bigger, separate piece of work.
  const [viewTaskId, setViewTaskId] = useState<string | null>(null)
  // Weekly planning: a separate panel (not part of the Day/Week/Month grid)
  // for tasks with no deadline, which calendarAdapters.ts's own filter means
  // never show up on the grid at all otherwise.
  const [weeklyPlanningOpen, setWeeklyPlanningOpen] = useState(false)

  const isLoading = eventsLoading || tasksLoading

  const items = useMemo<CalendarItem[]>(() => {
    // Map event_id -> operation_plan_id, same pattern as EventsPage so
    // "Open Operations" navigation stays consistent across the app.
    const eventPlanMap = new Map(
      (plans as { id: string; event_id: string }[])
        .filter(p => !!p.event_id)
        .map(p => [p.event_id, p.id])
    )
    const eventItems = eventsToCalendarItems(events, eventPlanMap)
    // `listByOrg` returns the raw Supabase row shape (nullable
    // `operation_plan_id` for project tasks); cast to `EventTask[]` as the
    // rest of the Tasks module already does (see TaskInsightsPage's
    // `TaskRow[]` cast) rather than widening the adapter's contract.
    // Scoped to the signed-in user's own assigned tasks — matching the
    // reference app's "My tasks" semantics, not every task in the org.
    const myTasks = (tasks as EventTask[]).filter(t => t.assigned_to_id === currentUserId)
    const taskItems = tasksToCalendarItems(myTasks)
    // "My leave"/"Shifts" are scoped to the signed-in user, same as "My
    // tasks" above — RLS already does this for non-admins, but an admin's
    // own query sees every org row, so the client-side filter is what keeps
    // an admin's own calendar from showing everyone else's leave/shifts too.
    const myLeave = (leaveRequests as LeaveRequest[]).filter(l => l.user_id === currentUserId)
    const myShifts = (shifts as Shift[]).filter(s => s.user_id === currentUserId)
    const merged = [
      ...eventItems,
      ...taskItems,
      ...leaveToCalendarItems(myLeave),
      ...shiftsToCalendarItems(myShifts),
      ...holidaysToCalendarItems(holidays),
      ...birthdaysToCalendarItems(staff),
      ...anniversariesToCalendarItems(staff),
    ]
    if (overrides.size === 0) return merged
    return merged.map(item => {
      const override = overrides.get(item.id)
      return override ? { ...item, start: override.start, end: override.end } : item
    })
  }, [events, tasks, plans, overrides, currentUserId, leaveRequests, shifts, holidays, staff])

  // The signed-in user's own tasks that have no deadline — these are the
  // ones calendarAdapters.ts's own `!!task.deadline` filter excludes from
  // the grid entirely, so Weekly planning is the only place they're visible
  // on this page. Completed/cancelled tasks and sub-tasks (hidden from
  // top-level lists elsewhere in the Tasks module) are excluded too.
  const undatedTasks = useMemo(() => {
    return (tasks as EventTask[])
      .filter(t =>
        t.assigned_to_id === currentUserId
        && !t.deadline
        && !t.parent_task_id
        && t.status !== 'completed'
        && t.status !== 'cancelled'
      )
      .map(t => ({ id: t.id, title: t.title, category: t.category, priority: t.priority, color: colorForCategory(t.category) }))
  }, [tasks, currentUserId])

  // Layer toggles + search filter the items fed into the grid, but the
  // side panel's layer counts stay against the full merged `items` list
  // (per spec) rather than the filtered view, so unchecking a layer
  // doesn't make its own count disappear.
  const visibleItems = useMemo(() => {
    const needle = search.trim().toLowerCase()
    return items.filter(item => {
      if (item.type === 'event' && !showEvents) return false
      if (item.type === 'task' && !showTasks) return false
      if (item.type === 'leave' && !showLeave) return false
      if (item.type === 'shift' && !showShifts) return false
      if (item.type === 'holiday' && !showHolidays) return false
      if (item.type === 'birthday' && !showBirthdays) return false
      if (item.type === 'anniversary' && !showAnniversaries) return false
      if (needle && !item.title.toLowerCase().includes(needle)) return false
      return true
    })
  }, [items, showEvents, showTasks, showLeave, showShifts, showHolidays, showBirthdays, showAnniversaries, search])

  const layers = useMemo<CalendarLayer[]>(() => {
    const countOf = (type: CalendarItem['type']) => items.filter(item => item.type === type).length
    return [
      { id: 'events', label: 'Events', color: chartSeries[0], count: countOf('event'), checked: showEvents },
      { id: 'tasks', label: 'My tasks', color: chartSeries[1], count: countOf('task'), checked: showTasks },
      { id: 'my-leave', label: 'My leave', color: colorForCategory('Leave'), count: countOf('leave'), checked: showLeave },
      { id: 'shifts', label: 'Shifts', color: colorForCategory('Shift'), count: countOf('shift'), checked: showShifts },
      { id: 'workspace-holidays', label: 'Workspace holidays', color: colorForCategory('Holiday'), count: countOf('holiday'), checked: showHolidays },
      { id: 'birthdays', label: 'Birthdays', color: colorForCategory('Birthday'), count: countOf('birthday'), checked: showBirthdays },
      { id: 'work-anniversaries', label: 'Work anniversaries', color: colorForCategory('Work anniversary'), count: countOf('anniversary'), checked: showAnniversaries },
    ]
  }, [items, showEvents, showTasks, showLeave, showShifts, showHolidays, showBirthdays, showAnniversaries])

  // Real last-fetched time from React Query's own cache metadata — not a
  // fake "synced" indicator, since this page has no separate sync step
  // (it reads live from Supabase via React Query; a query's `dataUpdatedAt`
  // is exactly when that last happened).
  const lastSyncedLabel = useMemo(() => {
    const updatedAt = Math.max(eventsQuery.dataUpdatedAt, tasksQuery.dataUpdatedAt)
    if (!updatedAt) return undefined
    return `Synced ${formatDistanceToNow(updatedAt, { addSuffix: true })}`
  }, [eventsQuery.dataUpdatedAt, tasksQuery.dataUpdatedAt])

  const handleToggleLayer = useCallback((id: string) => {
    if (id === 'events') setShowEvents(v => !v)
    else if (id === 'tasks') setShowTasks(v => !v)
    else if (id === 'my-leave') setShowLeave(v => !v)
    else if (id === 'shifts') setShowShifts(v => !v)
    else if (id === 'workspace-holidays') setShowHolidays(v => !v)
    else if (id === 'birthdays') setShowBirthdays(v => !v)
    else if (id === 'work-anniversaries') setShowAnniversaries(v => !v)
  }, [])

  // react-big-calendar instantiates `components.toolbar` itself and only
  // ever passes it the standard ToolbarProps, so the search box's state is
  // threaded in by wrapping CalendarToolbar in a closure instead.
  const Toolbar = useCallback((toolbarProps: ToolbarProps<CalendarItem>) => (
    <CalendarToolbar
      {...toolbarProps}
      searchValue={search}
      onSearchChange={setSearch}
      weeklyPlanningOpen={weeklyPlanningOpen}
      onToggleWeeklyPlanning={() => setWeeklyPlanningOpen(v => !v)}
      undatedTaskCount={undatedTasks.length}
    />
  ), [search, weeklyPlanningOpen, undatedTasks.length])

  const handleAddTaskForDate = useCallback((d: Date) => {
    // 9am local on the clicked day — a literal midnight deadline reads as
    // "end of the previous day" to anyone skimming a due-time, which is
    // more confusing than a plain date-only field would be worth adding now.
    const seeded = new Date(d)
    seeded.setHours(9, 0, 0, 0)
    setTaskSeedDate(seeded)
    setAddTaskOpen(true)
  }, [])

  const DateCell = useCallback((cellProps: DateCellWrapperProps) => (
    <CalendarDateCell {...cellProps} onAddTask={handleAddTaskForDate} />
  ), [handleAddTaskForDate])

  // Month view's header only ever carries a weekday label (see
  // CalendarColumnHeader's comment), so it keeps the library's own plain
  // span there and only gets the circled-date treatment in week/day.
  const HeaderCell = useCallback((headerProps: HeaderProps) => (
    view === Views.MONTH
      ? <span role="columnheader" aria-sort="none">{headerProps.label}</span>
      : <CalendarColumnHeader {...headerProps} />
  ), [view])

  const calendarComponents = useMemo(() => ({
    toolbar: Toolbar,
    event: CalendarEventChip,
    dateCellWrapper: DateCell,
    header: HeaderCell,
    timeGutterHeader: AllDayGutterHeader,
  }), [Toolbar, DateCell, HeaderCell])

  const handleSelectEvent = useCallback((item: CalendarItem) => {
    if (item.type === 'task') {
      setViewTaskId(item.id)
      return
    }
    navigate(item.path)
  }, [navigate])

  // Fires on an empty-slot click/drag in any view. In month view this is a
  // fallback for clicking a day outside the dedicated "+" button's corner;
  // in week/day view (which the dateCellWrapper "+" button doesn't reach —
  // react-big-calendar uses a different time-grid cell structure there)
  // it's the only way to quick-add. A whole-day selection (month view) has
  // no meaningful time component, so it gets the same 9am default as the
  // "+" button; a specific time-grid slot (week/day view) keeps the exact
  // time the user selected.
  const handleSelectSlot = useCallback((slotInfo: SlotInfo) => {
    const isWholeDaySelection = slotInfo.end.getTime() - slotInfo.start.getTime() >= 24 * 60 * 60 * 1000
    if (isWholeDaySelection) {
      handleAddTaskForDate(slotInfo.start)
    } else {
      setTaskSeedDate(slotInfo.start)
      setAddTaskOpen(true)
    }
  }, [handleAddTaskForDate])

  const persistMove = useCallback((item: CalendarItem, start: Date, end: Date) => {
    if (item.type !== 'event') return
    setOverrides(prev => new Map(prev).set(item.id, { start, end }))
    updateEvent.mutate(
      { id: item.id, payload: { start_datetime: start.toISOString(), end_datetime: end.toISOString() } },
      {
        onError: () => {
          toast.error('Could not reschedule — change reverted')
          setOverrides(prev => {
            const next = new Map(prev)
            next.delete(item.id)
            return next
          })
        },
        onSettled: () => {
          setOverrides(prev => {
            const next = new Map(prev)
            next.delete(item.id)
            return next
          })
        },
      }
    )
  }, [updateEvent])

  const handleEventDrop = useCallback(({ event, start, end }: EventInteractionArgs<CalendarItem>) => {
    persistMove(event, new Date(start), new Date(end))
  }, [persistMove])

  const handleEventResize = useCallback(({ event, start, end }: EventInteractionArgs<CalendarItem>) => {
    persistMove(event, new Date(start), new Date(end))
  }, [persistMove])

  const draggableAccessor = useCallback((item: CalendarItem) => item.type === 'event', [])
  const resizableAccessor = useCallback((item: CalendarItem) => item.type === 'event', [])

  // Inline styles here override calendar-overrides.css's neutral `.rbc-event`
  // background (plain stylesheet rules lose to inline style by default, no
  // `!important` needed) — used to solid-fill multi-day spans with their
  // category color instead of the plain dot + neutral chip single-day
  // events get, so a continuous multi-day bar reads as a deliberate
  // highlight rather than a layout glitch.
  const eventPropGetter = useCallback((item: CalendarItem) => ({
    style: {
      opacity: item.type === 'task' && item.status === 'completed' ? 0.55 : 1,
      ...(spansMultipleDays(item)
        ? { backgroundColor: item.color, color: '#ffffff' }
        : {}),
    },
  }), [])

  return (
    <>
      <Header title="Calendar" />
      <main className="p-4 md:p-6">
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-4 -mt-1">
          Workspace schedule — events and task deadlines in one place.
        </p>
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
          <CalendarSidePanel
            activeDate={date}
            onNavigate={setDate}
            onCreateTask={() => { setTaskSeedDate(null); setAddTaskOpen(true) }}
            layers={layers}
            onToggleLayer={handleToggleLayer}
            lastSyncedLabel={lastSyncedLabel}
          />

          <div className="card p-3 md:p-4 flex-1 min-w-0">
            {isLoading && (
              <div className="flex items-center justify-center py-20 text-slate-400 gap-2">
                <Loader2 className="w-5 h-5 animate-spin" /> Loading calendar…
              </div>
            )}

            {!isLoading && items.length === 0 && (
              <p className="flex items-center gap-2 text-sm text-slate-400 mb-3">
                <CalendarDays className="w-4 h-4 shrink-0" aria-hidden="true" />
                Nothing scheduled yet — hover a day below to add a task, or use "+ Create task".
              </p>
            )}

            {!isLoading && weeklyPlanningOpen && (
              <WeeklyPlanningPanel
                tasks={undatedTasks}
                onOpenTask={setViewTaskId}
                onAddTask={() => { setTaskSeedDate(null); setAddTaskOpen(true) }}
              />
            )}

            {!isLoading && (
              <div className="uniklife-calendar" style={{ height: '75vh' }}>
                <DnDCalendar
                  localizer={localizer}
                  events={visibleItems}
                  date={date}
                  view={view}
                  views={[Views.MONTH, Views.WEEK, Views.DAY]}
                  onView={setView}
                  onNavigate={setDate}
                  startAccessor="start"
                  endAccessor="end"
                  allDayAccessor="allDay"
                  titleAccessor="title"
                  onSelectEvent={handleSelectEvent}
                  onEventDrop={handleEventDrop}
                  onEventResize={handleEventResize}
                  draggableAccessor={draggableAccessor}
                  resizableAccessor={resizableAccessor}
                  eventPropGetter={eventPropGetter}
                  components={calendarComponents}
                  formats={calendarFormats}
                  selectable
                  onSelectSlot={handleSelectSlot}
                  popup
                />
              </div>
            )}
          </div>
        </div>
      </main>

      <TaskComposer
        open={addTaskOpen}
        onClose={() => setAddTaskOpen(false)}
        initialDraft={taskSeedDate ? { deadline: taskSeedDate.toISOString() } : undefined}
      />

      <TaskDetailPanel taskId={viewTaskId} onClose={() => setViewTaskId(null)} />
    </>
  )
}
