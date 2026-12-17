import type { Event, EventTask, LeaveRequest, Shift, OrgHoliday, Profile } from '../../types'
import { chartSeries } from '../../lib/tokens'
import { nextOccurrence } from '../../lib/utils'

/**
 * Pure data-transform layer for the Calendar page (Phase 5). Converts
 * `Event` and `EventTask` rows into the flat `CalendarItem` shape that
 * `react-big-calendar` renders. No Supabase calls or React here — this
 * module is services -> hooks -> pages plumbing, consumed directly by
 * CalendarPage.
 */

export type CalendarItemType = 'event' | 'task' | 'leave' | 'shift' | 'holiday' | 'birthday' | 'anniversary'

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

/** Rejected requests never earn a spot on the grid; pending ones still show
 * (with a distinct title) so a request doesn't appear to vanish while
 * awaiting review. */
export function leaveToCalendarItems(leaves: LeaveRequest[]): CalendarItem[] {
  return leaves
    .filter(l => l.status !== 'rejected')
    .map(l => ({
      id: l.id,
      type: 'leave' as const,
      title: l.status === 'pending' ? 'Leave (pending)' : 'Leave',
      start: new Date(l.start_date),
      end: new Date(l.end_date),
      allDay: true,
      category: 'Leave',
      status: l.status,
      color: colorForCategory('Leave'),
      path: '/hrms',
    }))
}

export function shiftsToCalendarItems(shifts: Shift[]): CalendarItem[] {
  return shifts.map(s => ({
    id: s.id,
    type: 'shift' as const,
    title: s.label || 'Shift',
    start: new Date(`${s.shift_date}T${s.start_time}`),
    end: new Date(`${s.shift_date}T${s.end_time}`),
    allDay: false,
    category: 'Shift',
    status: 'active',
    color: colorForCategory('Shift'),
    path: '/hrms',
  }))
}

export function holidaysToCalendarItems(holidays: OrgHoliday[]): CalendarItem[] {
  return holidays.map(h => ({
    id: h.id,
    type: 'holiday' as const,
    title: h.name,
    start: new Date(h.date),
    end: new Date(h.date),
    allDay: true,
    category: 'Holiday',
    status: 'active',
    color: colorForCategory('Holiday'),
    path: '/hrms',
  }))
}

/** Only the next occurrence per person — not a full recurring-event
 * rendering across however many years the calendar might get navigated to,
 * which react-big-calendar has no primitive for. A known, minimal-first
 * limitation: browse far enough forward/back and these won't be there. */
export function birthdaysToCalendarItems(staff: Profile[]): CalendarItem[] {
  return staff
    .filter(s => !!s.date_of_birth)
    .map(s => {
      const day = nextOccurrence(s.date_of_birth as string)
      return {
        id: `birthday-${s.id}`,
        type: 'birthday' as const,
        title: `${s.full_name}'s birthday`,
        start: day,
        end: day,
        allDay: true,
        category: 'Birthday',
        status: 'active',
        color: colorForCategory('Birthday'),
        path: '/hrms',
      }
    })
}

export function anniversariesToCalendarItems(staff: Profile[]): CalendarItem[] {
  return staff
    .filter(s => !!s.hire_date)
    .map(s => {
      const day = nextOccurrence(s.hire_date as string)
      return {
        id: `anniversary-${s.id}`,
        type: 'anniversary' as const,
        title: `${s.full_name}'s work anniversary`,
        start: day,
        end: day,
        allDay: true,
        category: 'Work anniversary',
        status: 'active',
        color: colorForCategory('Work anniversary'),
        path: '/hrms',
      }
    })
}
