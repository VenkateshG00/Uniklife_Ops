import type { Event, EventTask } from '../../types'
import { chartSeries } from '../../lib/tokens'

/**
 * Pure data-transform layer for the Calendar page (Phase 5). Converts
 * `Event` and `EventTask` rows into the flat `CalendarItem` shape that
 * `react-big-calendar` renders. No Supabase calls or React here — this
 * module is services -> hooks -> pages plumbing, consumed directly by
 * CalendarPage.
 */

export type CalendarItemType = 'event' | 'task'

export interface CalendarItem {
  id: string
  type: CalendarItemType
  title: string
  start: Date
  end: Date
  allDay: boolean
  category: string
  status: string
  color: string
  path: string
}

/**
 * Deterministic category -> colour mapping so the same category string
 * always renders the same block colour, reusing the app's categorical
 * chart palette instead of inventing new hex values (see lib/tokens.ts).
 */
export function colorForCategory(category: string): string {
  let hash = 0
  for (let i = 0; i < category.length; i++) {
    hash = (hash * 31 + category.charCodeAt(i)) | 0
  }
  const index = Math.abs(hash) % chartSeries.length
  return chartSeries[index]
}

export function eventsToCalendarItems(
  events: Event[],
  eventPlanMap: Map<string, string>,
): CalendarItem[] {
  return events.map((event) => ({
    id: event.id,
    type: 'event',
    title: event.title,
    start: new Date(event.start_datetime),
    end: new Date(event.end_datetime),
    allDay: false,
    category: event.category,
    status: event.status,
    color: colorForCategory(event.category),
    path: eventPlanMap.has(event.id) ? `/operations/${eventPlanMap.get(event.id)}` : '/events',
  }))
}

export function tasksToCalendarItems(tasks: EventTask[]): CalendarItem[] {
  return tasks
    .filter((task) => !!task.deadline)
    .map((task) => {
      const day = new Date(task.deadline as string) // filtered above, deadline is defined
      return {
        id: task.id,
        type: 'task' as const,
        title: task.title,
        start: day,
        end: day,
        allDay: true,
        category: task.category,
        status: task.status,
        color: colorForCategory(task.category),
        path: task.project_id ? `/tasks/projects/${task.project_id}` : '/tasks',
      }
    })
}
