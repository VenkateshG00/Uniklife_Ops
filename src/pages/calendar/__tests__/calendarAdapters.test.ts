import { describe, it, expect } from 'vitest'
import type { Event, EventTask, LeaveRequest, Shift, OrgHoliday, Profile } from '../../../types'
import {
  eventsToCalendarItems, tasksToCalendarItems, leaveToCalendarItems, shiftsToCalendarItems,
  holidaysToCalendarItems, birthdaysToCalendarItems, anniversariesToCalendarItems,
} from '../calendarAdapters'
import { nextOccurrence } from '../../../lib/utils'

function makeEvent(overrides: Partial<Event> = {}): Event {
  return {
    id: 'event-1',
    organization_id: 'org-1',
    title: 'Annual Meet',
    category: 'conference',
    venue_name: 'Main Hall',
    start_datetime: '2026-12-10T09:00:00Z',
    end_datetime: '2026-12-10T17:00:00Z',
    expected_attendees: 100,
    status: 'published',
    phase: 'planning' as Event['phase'],
    created_by: 'user-1',
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
    ...overrides,
  } as Event
}

function makeTask(overrides: Partial<EventTask> = {}): EventTask {
  return {
    id: 'task-1',
    operation_plan_id: 'plan-1',
    event_id: null,
    organization_id: 'org-1',
    title: 'Book venue',
    category: 'logistics',
    created_by: 'user-1',
    priority: 'medium',
    status: 'pending' as EventTask['status'],
    escalation_state: 'none',
    proof_urls: [],
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
    ...overrides,
  } as EventTask
}

describe('eventsToCalendarItems', () => {
  it('maps an event with an entry in eventPlanMap to the operations path', () => {
    const event = makeEvent({ id: 'event-1' })
    const eventPlanMap = new Map([['event-1', 'plan-42']])

    const [item] = eventsToCalendarItems([event], eventPlanMap)

    expect(item.id).toBe('event-1')
    expect(item.type).toBe('event')
    expect(item.allDay).toBe(false)
    expect(item.start).toEqual(new Date(event.start_datetime))
    expect(item.end).toEqual(new Date(event.end_datetime))
    expect(item.category).toBe('conference')
    expect(item.status).toBe('published')
    expect(item.path).toBe('/operations/plan-42')
    expect(item.color).toBeTruthy()
  })

  it('falls back to /events when the event has no plan in the map', () => {
    const event = makeEvent({ id: 'event-2' })
    const eventPlanMap = new Map<string, string>()

    const [item] = eventsToCalendarItems([event], eventPlanMap)

    expect(item.path).toBe('/events')
  })
})

describe('tasksToCalendarItems', () => {
  it('excludes a task without a deadline', () => {
    const task = makeTask({ id: 'task-no-deadline', deadline: undefined })

    const items = tasksToCalendarItems([task])

    expect(items).toHaveLength(0)
  })

  it('maps a task with a deadline and a project_id to the project tasks path', () => {
    const task = makeTask({
      id: 'task-with-project',
      deadline: '2026-12-15T00:00:00Z',
      project_id: 'proj-7',
    })

    const [item] = tasksToCalendarItems([task])

    expect(item.id).toBe('task-with-project')
    expect(item.type).toBe('task')
    expect(item.allDay).toBe(true)
    expect(item.start).toEqual(item.end)
    expect(item.start).toEqual(new Date('2026-12-15T00:00:00Z'))
    expect(item.path).toBe('/tasks/projects/proj-7')
    expect(item.color).toBeTruthy()
  })

  it('maps a task with a deadline and no project_id to /tasks', () => {
    const task = makeTask({
      id: 'task-no-project',
      deadline: '2026-12-20T00:00:00Z',
      project_id: null,
    })

    const [item] = tasksToCalendarItems([task])

    expect(item.path).toBe('/tasks')
  })
})

describe('leaveToCalendarItems', () => {
  function makeLeave(overrides: Partial<LeaveRequest> = {}): LeaveRequest {
    return {
      id: 'leave-1',
      organization_id: 'org-1',
      user_id: 'user-1',
      start_date: '2026-12-10',
      end_date: '2026-12-12',
      status: 'approved',
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
      ...overrides,
    }
  }

  it('excludes a rejected request', () => {
    expect(leaveToCalendarItems([makeLeave({ status: 'rejected' })])).toHaveLength(0)
  })

  it('includes a pending request with a distinct title', () => {
    const [item] = leaveToCalendarItems([makeLeave({ status: 'pending' })])
    expect(item.title).toBe('Leave (pending)')
    expect(item.allDay).toBe(true)
  })

  it('includes an approved request spanning its date range', () => {
    const [item] = leaveToCalendarItems([makeLeave({ status: 'approved' })])
    expect(item.title).toBe('Leave')
    expect(item.start).toEqual(new Date('2026-12-10'))
    expect(item.end).toEqual(new Date('2026-12-12'))
  })
})

describe('shiftsToCalendarItems', () => {
  it('maps a shift to a timed (non-all-day) item spanning start to end time', () => {
    const shift: Shift = {
      id: 'shift-1',
      organization_id: 'org-1',
      user_id: 'user-1',
      shift_date: '2026-12-10',
      start_time: '09:00:00',
      end_time: '17:00:00',
      label: 'Morning',
      created_by: 'admin-1',
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    }
    const [item] = shiftsToCalendarItems([shift])
    expect(item.allDay).toBe(false)
    expect(item.title).toBe('Morning')
    expect(item.start).toEqual(new Date('2026-12-10T09:00:00'))
    expect(item.end).toEqual(new Date('2026-12-10T17:00:00'))
  })
})

describe('holidaysToCalendarItems', () => {
  it('maps a holiday to an all-day item titled with its name', () => {
    const holiday: OrgHoliday = {
      id: 'holiday-1',
      organization_id: 'org-1',
      date: '2026-12-25',
      name: 'Christmas',
      created_by: 'admin-1',
      created_at: '2026-01-01T00:00:00Z',
    }
    const [item] = holidaysToCalendarItems([holiday])
    expect(item.allDay).toBe(true)
    expect(item.title).toBe('Christmas')
  })
})

describe('birthdaysToCalendarItems / anniversariesToCalendarItems', () => {
  function makeProfile(overrides: Partial<Profile> = {}): Profile {
    return {
      id: 'staff-1',
      email: 'staff@example.com',
      full_name: 'Ada Lovelace',
      role: 'office_staff',
      is_active: true,
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
      ...overrides,
    }
  }

  it('excludes staff with no date_of_birth / hire_date set', () => {
    expect(birthdaysToCalendarItems([makeProfile({ date_of_birth: null })])).toHaveLength(0)
    expect(anniversariesToCalendarItems([makeProfile({ hire_date: null })])).toHaveLength(0)
  })

  it('titles a birthday item with the staff member\'s name', () => {
    const [item] = birthdaysToCalendarItems([makeProfile({ date_of_birth: '1990-06-15' })])
    expect(item.title).toBe("Ada Lovelace's birthday")
    expect(item.allDay).toBe(true)
    expect(item.id).toBe('birthday-staff-1')
  })

  it('titles a work anniversary item with the staff member\'s name', () => {
    const [item] = anniversariesToCalendarItems([makeProfile({ hire_date: '2020-03-01' })])
    expect(item.title).toBe("Ada Lovelace's work anniversary")
    expect(item.id).toBe('anniversary-staff-1')
  })
})

describe('nextOccurrence', () => {
  it('returns this year\'s date when it has not happened yet', () => {
    const from = new Date('2026-06-01')
    expect(nextOccurrence('1990-06-15', from)).toEqual(new Date(2026, 5, 15))
  })

  it('rolls over to next year once this year\'s date has passed', () => {
    const from = new Date('2026-06-20')
    expect(nextOccurrence('1990-06-15', from)).toEqual(new Date(2027, 5, 15))
  })
})
