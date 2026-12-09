import { describe, it, expect } from 'vitest'
import type { Event, EventTask } from '../../../types'
import { eventsToCalendarItems, tasksToCalendarItems } from '../calendarAdapters'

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
