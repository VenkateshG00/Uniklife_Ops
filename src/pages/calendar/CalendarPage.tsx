import { useCallback, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Calendar as RBCalendar, dateFnsLocalizer, Views } from 'react-big-calendar'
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
import { format, parse, startOfWeek, getDay } from 'date-fns'
import { enUS } from 'date-fns/locale'
import { Loader2, CalendarDays } from 'lucide-react'
import toast from 'react-hot-toast'

import 'react-big-calendar/lib/css/react-big-calendar.css'
import 'react-big-calendar/lib/addons/dragAndDrop/styles.css'
import './calendar-overrides.css'

import { Header } from '../../components/layout/Header'
import { useEvents, useOperationPlans, useUpdateEvent } from '../../hooks/useEvents'
import { useTasksByOrg } from '../../hooks/useTasks'
import { eventsToCalendarItems, tasksToCalendarItems, type CalendarItem } from './calendarAdapters'
import type { EventTask } from '../../types'

const locales = { 'en-US': enUS }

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

  const eventPropGetter = useCallback((item: CalendarItem) => ({
    style: {
      backgroundColor: item.color,
      borderColor: item.color,
      opacity: item.type === 'task' && item.status === 'completed' ? 0.55 : 1,
    },
  }), [])

  return (
    <>
      <Header title="Calendar" />
      <main className="p-4 md:p-6">
        <div className="card p-3 md:p-4">
          {isLoading && (
            <div className="flex items-center justify-center py-20 text-slate-400 gap-2">
              <Loader2 className="w-5 h-5 animate-spin" /> Loading calendar…
            </div>
          )}

          {!isLoading && items.length === 0 && (
            <div className="py-20 text-center text-slate-400">
              <CalendarDays className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p className="font-semibold text-slate-600 dark:text-slate-400">Nothing scheduled</p>
              <p className="text-sm mt-1">Events and task deadlines will appear here once created.</p>
            </div>
          )}

          {!isLoading && items.length > 0 && (
            <div className="uniklife-calendar" style={{ height: '75vh' }}>
              <DnDCalendar
                localizer={localizer}
                events={items}
                date={date}
                view={view}
                views={[Views.MONTH, Views.WEEK, Views.DAY, Views.AGENDA]}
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
                popup
              />
            </div>
          )}
        </div>
      </main>
    </>
  )
}
