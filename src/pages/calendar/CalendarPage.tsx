import { cloneElement, useCallback, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Calendar as RBCalendar, dateFnsLocalizer, Views,
  type EventProps, type ToolbarProps, type DateCellWrapperProps,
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
import { format, parse, startOfWeek, getDay, isSameDay } from 'date-fns'
import { enUS } from 'date-fns/locale'
import { Loader2, CalendarDays, Plus } from 'lucide-react'
import toast from 'react-hot-toast'

import 'react-big-calendar/lib/css/react-big-calendar.css'
import 'react-big-calendar/lib/addons/dragAndDrop/styles.css'
import './calendar-overrides.css'

import { Header } from '../../components/layout/Header'
import { cn } from '../../lib/utils'
import { TaskComposer } from '../../components/tasks/composer/TaskComposer'
import { useEvents, useOperationPlans, useUpdateEvent } from '../../hooks/useEvents'
import { useTasksByOrg } from '../../hooks/useTasks'
import { eventsToCalendarItems, tasksToCalendarItems, type CalendarItem } from './calendarAdapters'
import { CalendarSidePanel, type CalendarLayer } from './CalendarSidePanel'
import { CalendarToolbar } from './CalendarToolbar'
import { chartSeries, neutral } from '../../lib/tokens'
import type { EventTask } from '../../types'

const locales = { 'en-US': enUS }

// Placeholder layers mirror the HRMS/LMS routes stubbed out in App.tsx
// (Phase 8/9) — inert "coming soon" rows, not fake data, until those
// modules exist.
const COMING_SOON_LAYERS: CalendarLayer[] = [
  { id: 'my-leave', label: 'My leave', color: neutral[400], count: 0, checked: false, comingSoon: true },
  { id: 'shifts', label: 'Shifts', color: neutral[400], count: 0, checked: false, comingSoon: true },
  { id: 'workspace-holidays', label: 'Workspace holidays', color: neutral[400], count: 0, checked: false, comingSoon: true },
  { id: 'birthdays', label: 'Birthdays', color: neutral[400], count: 0, checked: false, comingSoon: true },
  { id: 'work-anniversaries', label: 'Work anniversaries', color: neutral[400], count: 0, checked: false, comingSoon: true },
]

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

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek: () => startOfWeek(new Date(), { locale: enUS }),
  getDay,
  locales,
})

// withDragAndDrop augments the base Calendar with onEventDrop/onEventResize
// and a `draggableAccessor` gate. Parameterized with CalendarItem so every
// accessor/handler below is fully typed instead of falling back to `object`.
const DnDCalendar = withDragAndDrop<CalendarItem>(RBCalendar)

export function CalendarPage() {
  const navigate = useNavigate()
  const { data: events = [], isLoading: eventsLoading } = useEvents()
  const { data: plans = [] } = useOperationPlans()
  const { data: tasks = [], isLoading: tasksLoading } = useTasksByOrg()
  const updateEvent = useUpdateEvent()

  const [view, setView] = useState<(typeof Views)[keyof typeof Views]>(Views.MONTH)
  const [date, setDate] = useState(() => new Date())
  // Optimistic local overrides for in-flight drag/resize moves, keyed by
  // event id. Cleared on settle; the query cache is the source of truth
  // once the mutation resolves either way.
  const [overrides, setOverrides] = useState<Map<string, { start: Date; end: Date }>>(new Map())

  const [search, setSearch] = useState('')
  const [showEvents, setShowEvents] = useState(true)
  const [showTasks, setShowTasks] = useState(true)
  const [addTaskOpen, setAddTaskOpen] = useState(false)
  // Set when a day cell's "+" button is clicked, so the composer opens
  // pre-seeded with that date; cleared on close so the blank "+ Create task"
  // button in the side panel still opens with no date assumed.
  const [taskSeedDate, setTaskSeedDate] = useState<Date | null>(null)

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
    const taskItems = tasksToCalendarItems(tasks as EventTask[])
    const merged = [...eventItems, ...taskItems]
    if (overrides.size === 0) return merged
    return merged.map(item => {
      const override = overrides.get(item.id)
      return override ? { ...item, start: override.start, end: override.end } : item
    })
  }, [events, tasks, plans, overrides])

  // Layer toggles + search filter the items fed into the grid, but the
  // side panel's layer counts stay against the full merged `items` list
  // (per spec) rather than the filtered view, so unchecking a layer
  // doesn't make its own count disappear.
  const visibleItems = useMemo(() => {
    const needle = search.trim().toLowerCase()
    return items.filter(item => {
      if (item.type === 'event' && !showEvents) return false
      if (item.type === 'task' && !showTasks) return false
      if (needle && !item.title.toLowerCase().includes(needle)) return false
      return true
    })
  }, [items, showEvents, showTasks, search])

  const layers = useMemo<CalendarLayer[]>(() => {
    const eventCount = items.filter(item => item.type === 'event').length
    const taskCount = items.filter(item => item.type === 'task').length
    return [
      { id: 'events', label: 'Events', color: chartSeries[0], count: eventCount, checked: showEvents },
      { id: 'tasks', label: 'Task deadlines', color: chartSeries[1], count: taskCount, checked: showTasks },
      ...COMING_SOON_LAYERS,
    ]
  }, [items, showEvents, showTasks])

  const handleToggleLayer = useCallback((id: string) => {
    if (id === 'events') setShowEvents(v => !v)
    else if (id === 'tasks') setShowTasks(v => !v)
    // Coming-soon layers have no real data source — their checkboxes are
    // rendered disabled, so this is never reached for them.
  }, [])

  // react-big-calendar instantiates `components.toolbar` itself and only
  // ever passes it the standard ToolbarProps, so the search box's state is
  // threaded in by wrapping CalendarToolbar in a closure instead.
  const Toolbar = useCallback((toolbarProps: ToolbarProps<CalendarItem>) => (
    <CalendarToolbar {...toolbarProps} searchValue={search} onSearchChange={setSearch} />
  ), [search])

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

  const calendarComponents = useMemo(() => ({
    toolbar: Toolbar,
    event: CalendarEventChip,
    dateCellWrapper: DateCell,
  }), [Toolbar, DateCell])

  const handleSelectEvent = useCallback((item: CalendarItem) => {
    navigate(item.path)
  }, [navigate])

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
    </>
  )
}
