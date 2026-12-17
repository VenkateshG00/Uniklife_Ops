import { describe, it, expect, beforeEach } from 'vitest'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '../../../test/renderWithProviders'
import { mockSupabaseResponse, resetSupabaseMock, TEST_ORG_ID, TEST_USER_ID } from '../../../test/mocks'

import { CalendarPage } from '../CalendarPage'

beforeEach(() => {
  resetSupabaseMock()
})

describe('CalendarPage', () => {
  it('mounts the real calendar grid without crashing', async () => {
    // At least one event is required so `items.length > 0` and the page
    // actually mounts <DnDCalendar>, not just the empty state — that's the
    // code path where the withDragAndDrop module-interop bug lived.
    mockSupabaseResponse('events', [
      {
        id: 'event-1',
        organization_id: TEST_ORG_ID,
        title: 'BOSS-21',
        category: 'Conference',
        status: 'active',
        start_datetime: '2026-12-10T09:00:00.000Z',
        end_datetime: '2026-12-10T17:00:00.000Z',
        venue_name: 'GH Hall',
        expected_attendees: 300,
        created_by: TEST_ORG_ID,
        created_at: '2026-01-01T00:00:00.000Z',
        updated_at: '2026-01-01T00:00:00.000Z',
        phase: 'planning',
      },
    ])

    expect(() => renderWithProviders(<CalendarPage />, { route: '/calendar' })).not.toThrow()

    // The side panel's "+ Create task" button is present from first paint.
    expect(await screen.findByRole('button', { name: /create task/i })).toBeInTheDocument()
    // Confirms <DnDCalendar> actually mounted and rendered the seeded event,
    // not just the "Nothing scheduled" empty state.
    expect(await screen.findByText('BOSS-21')).toBeInTheDocument()
  })

  it('mounts the grid even on an empty workspace, and a day cell\'s "+" opens the composer seeded with that date', async () => {
    // Regression guard: the grid used to be replaced entirely by an empty
    // state when there was nothing scheduled, which would have made the
    // per-day quick-add button unreachable on a brand-new workspace.
    const user = userEvent.setup()
    renderWithProviders(<CalendarPage />, { route: '/calendar' })

    const addButtons = await screen.findAllByRole('button', { name: /add task for/i })
    expect(addButtons.length).toBeGreaterThan(0)

    await user.click(addButtons[0])
    expect(await screen.findByPlaceholderText('What needs to be done?')).toBeInTheDocument()
  })

  it('highlights a multi-day event with a solid category-color fill, unlike a single-day one', async () => {
    mockSupabaseResponse('events', [
      {
        id: 'event-multi',
        organization_id: TEST_ORG_ID,
        title: 'BOSS-21',
        category: 'Conference',
        status: 'active',
        // Spans three calendar days — this is the case that used to render
        // as a plain, unstyled continuous bar with no visual cue that it
        // was intentional rather than a layout glitch.
        start_datetime: '2026-12-08T09:00:00.000Z',
        end_datetime: '2026-12-10T17:00:00.000Z',
        venue_name: 'GH Hall',
        expected_attendees: 300,
        created_by: TEST_ORG_ID,
        created_at: '2026-01-01T00:00:00.000Z',
        updated_at: '2026-01-01T00:00:00.000Z',
        phase: 'planning',
      },
      {
        id: 'event-single',
        organization_id: TEST_ORG_ID,
        title: 'VK Summit',
        category: 'Conference',
        status: 'active',
        start_datetime: '2026-12-15T09:00:00.000Z',
        end_datetime: '2026-12-15T17:00:00.000Z',
        venue_name: 'SR Gardens',
        expected_attendees: 200,
        created_by: TEST_ORG_ID,
        created_at: '2026-01-01T00:00:00.000Z',
        updated_at: '2026-01-01T00:00:00.000Z',
        phase: 'planning',
      },
    ])

    renderWithProviders(<CalendarPage />, { route: '/calendar' })

    const multiDayEvent = (await screen.findByText('BOSS-21')).closest('.rbc-event') as HTMLElement
    const singleDayEvent = (await screen.findByText('VK Summit')).closest('.rbc-event') as HTMLElement
    expect(multiDayEvent).not.toBeNull()
    expect(singleDayEvent).not.toBeNull()

    // The multi-day span gets an explicit inline background + white text
    // (eventPropGetter); the single-day chip keeps the plain neutral chip
    // with no inline background override.
    expect(multiDayEvent.style.backgroundColor).not.toBe('')
    expect(multiDayEvent.style.color).toBe('rgb(255, 255, 255)')
    expect(singleDayEvent.style.backgroundColor).toBe('')
  })

  it('only shows tasks assigned to the signed-in user, not every task in the org', async () => {
    const todayIso = new Date().toISOString()
    mockSupabaseResponse('event_tasks', [
      {
        id: 'task-mine',
        organization_id: TEST_ORG_ID,
        title: 'My Task',
        category: 'General',
        status: 'pending',
        priority: 'medium',
        assigned_to_id: TEST_USER_ID,
        deadline: todayIso,
        created_by: TEST_USER_ID,
        created_at: todayIso,
        updated_at: todayIso,
        escalation_state: 'none',
        proof_urls: [],
      },
      {
        id: 'task-someone-else',
        organization_id: TEST_ORG_ID,
        title: 'Someone Elses Task',
        category: 'General',
        status: 'pending',
        priority: 'medium',
        assigned_to_id: 'a-different-user-id',
        deadline: todayIso,
        created_by: TEST_USER_ID,
        created_at: todayIso,
        updated_at: todayIso,
        escalation_state: 'none',
        proof_urls: [],
      },
    ])

    renderWithProviders(<CalendarPage />, { route: '/calendar' })

    expect(await screen.findByText('My Task')).toBeInTheDocument()
    expect(screen.queryByText('Someone Elses Task')).not.toBeInTheDocument()
    // The layer count in the side panel reflects the same filtering.
    expect(await screen.findByText('My tasks')).toBeInTheDocument()
  })

  it('opens a task in the quick-view drawer on click, instead of navigating away', async () => {
    const todayIso = new Date().toISOString()
    mockSupabaseResponse('event_tasks', [
      {
        id: 'task-1',
        organization_id: TEST_ORG_ID,
        title: 'Quick View Task',
        category: 'General',
        status: 'pending',
        priority: 'medium',
        assigned_to_id: TEST_USER_ID,
        deadline: todayIso,
        created_by: TEST_USER_ID,
        created_at: todayIso,
        updated_at: todayIso,
        escalation_state: 'none',
        proof_urls: [],
      },
    ])
    const user = userEvent.setup()
    renderWithProviders(<CalendarPage />, { route: '/calendar' })

    await user.click(await screen.findByText('Quick View Task'))
    expect(await screen.findByRole('button', { name: /close task details/i })).toBeInTheDocument()
  })

  it('shows a real "Synced ... ago" footer once data has loaded', async () => {
    mockSupabaseResponse('events', [])
    renderWithProviders(<CalendarPage />, { route: '/calendar' })
    expect(await screen.findByText(/synced .* ago/i)).toBeInTheDocument()
  })

  it('switches to Day/Week view with the full-date title and an "ALL DAY" gutter label', async () => {
    mockSupabaseResponse('events', [])
    const user = userEvent.setup()
    renderWithProviders(<CalendarPage />, { route: '/calendar' })

    await user.click(await screen.findByRole('button', { name: 'Week' }))
    // Week view's time grid renders the all-day-row gutter label
    // (AllDayGutterHeader) — only present once the time grid (not month
    // view's plain date-cell grid) has actually mounted.
    expect(await screen.findByText('ALL DAY')).toBeInTheDocument()
    // A weekday/date circle per column (CalendarColumnHeader) confirms the
    // custom header component replaced the plain month-view weekday label.
    expect(screen.getAllByText(/^(SUN|MON|TUE|WED|THU|FRI|SAT)$/).length).toBe(7)

    await user.click(await screen.findByRole('button', { name: 'Day' }))
    // Day view's title is a full date, not the month-only title month view
    // uses — e.g. "Tuesday, December 15, 2026" rather than "December 2026".
    expect(await screen.findByText(/^\w+day, \w+ \d{1,2}, \d{4}$/)).toBeInTheDocument()
  })

  it('Weekly planning panel shows only the signed-in user\'s own undated, incomplete tasks', async () => {
    mockSupabaseResponse('event_tasks', [
      {
        id: 'task-undated-mine',
        organization_id: TEST_ORG_ID,
        title: 'Undated Task Of Mine',
        category: 'General',
        status: 'pending',
        priority: 'high',
        assigned_to_id: TEST_USER_ID,
        deadline: null,
        created_by: TEST_USER_ID,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        escalation_state: 'none',
        proof_urls: [],
      },
      {
        // Has a deadline — already visible on the grid itself, so it should
        // not also appear in the undated-tasks panel.
        id: 'task-dated-mine',
        organization_id: TEST_ORG_ID,
        title: 'Dated Task Of Mine',
        category: 'General',
        status: 'pending',
        priority: 'medium',
        assigned_to_id: TEST_USER_ID,
        deadline: new Date().toISOString(),
        created_by: TEST_USER_ID,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        escalation_state: 'none',
        proof_urls: [],
      },
      {
        // Someone else's undated task — must not leak into my planning list.
        id: 'task-undated-other',
        organization_id: TEST_ORG_ID,
        title: 'Undated Task Of Someone Else',
        category: 'General',
        status: 'pending',
        priority: 'high',
        assigned_to_id: 'a-different-user-id',
        deadline: null,
        created_by: TEST_USER_ID,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        escalation_state: 'none',
        proof_urls: [],
      },
      {
        // Mine, undated, but already completed — shouldn't need planning.
        id: 'task-undated-done',
        organization_id: TEST_ORG_ID,
        title: 'Undated Done Task',
        category: 'General',
        status: 'completed',
        priority: 'low',
        assigned_to_id: TEST_USER_ID,
        deadline: null,
        created_by: TEST_USER_ID,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        escalation_state: 'none',
        proof_urls: [],
      },
    ])
    const user = userEvent.setup()
    renderWithProviders(<CalendarPage />, { route: '/calendar' })

    // Closed by default — the panel's contents aren't in the document at all.
    expect(screen.queryByText('Undated Task Of Mine')).not.toBeInTheDocument()

    await user.click(await screen.findByRole('button', { name: /weekly planning/i }))

    await screen.findByText('Undated Task Of Mine')
    const panel = screen.getByTestId('weekly-planning-panel')
    // "Dated Task Of Mine" legitimately renders elsewhere, on the grid
    // itself (it has a deadline) — scoped to the panel to confirm it's not
    // *also* duplicated into the undated-tasks list.
    expect(within(panel).queryByText('Dated Task Of Mine')).not.toBeInTheDocument()
    expect(within(panel).queryByText('Undated Task Of Someone Else')).not.toBeInTheDocument()
    expect(within(panel).queryByText('Undated Done Task')).not.toBeInTheDocument()

    // Clicking it opens the same quick-view drawer tasks on the grid use.
    await user.click(within(panel).getByText('Undated Task Of Mine'))
    expect(await screen.findByRole('button', { name: /close task details/i })).toBeInTheDocument()
  })

  it('shows the HRMS-backed layers (holiday org-wide, my own leave/shift, team birthdays) on the grid', async () => {
    const todayIso = new Date().toISOString().slice(0, 10)
    mockSupabaseResponse('org_holidays', [
      { id: 'holiday-1', organization_id: TEST_ORG_ID, date: todayIso, name: 'Founders Day', created_by: TEST_USER_ID, created_at: todayIso },
    ])
    mockSupabaseResponse('leave_requests', [
      { id: 'leave-mine', organization_id: TEST_ORG_ID, user_id: TEST_USER_ID, start_date: todayIso, end_date: todayIso, status: 'approved', created_at: todayIso, updated_at: todayIso },
      { id: 'leave-other', organization_id: TEST_ORG_ID, user_id: 'a-different-user-id', start_date: todayIso, end_date: todayIso, status: 'approved', created_at: todayIso, updated_at: todayIso },
    ])
    mockSupabaseResponse('shifts', [
      { id: 'shift-mine', organization_id: TEST_ORG_ID, user_id: TEST_USER_ID, shift_date: todayIso, start_time: '09:00:00', end_time: '17:00:00', label: 'My Shift', created_by: TEST_USER_ID, created_at: todayIso, updated_at: todayIso },
      { id: 'shift-other', organization_id: TEST_ORG_ID, user_id: 'a-different-user-id', shift_date: todayIso, start_time: '09:00:00', end_time: '17:00:00', label: 'Someone Elses Shift', created_by: TEST_USER_ID, created_at: todayIso, updated_at: todayIso },
    ])
    mockSupabaseResponse('profiles', [
      {
        id: TEST_USER_ID, email: 'tester@example.com', full_name: 'Test User', role: 'super_admin',
        organization_id: TEST_ORG_ID, is_active: true, date_of_birth: '1990-01-01',
        created_at: todayIso, updated_at: todayIso,
      },
    ])

    renderWithProviders(<CalendarPage />, { route: '/calendar' })

    expect(await screen.findByText('Founders Day')).toBeInTheDocument()
    expect(await screen.findByText('My Shift')).toBeInTheDocument()
    expect(screen.queryByText('Someone Elses Shift')).not.toBeInTheDocument()
    expect(await screen.findByText('Leave')).toBeInTheDocument()
    // "Someone else's" leave item has the identical title ("Leave"), so its
    // absence is confirmed indirectly: only one "Leave" chip renders, not two.
    expect(screen.getAllByText('Leave')).toHaveLength(1)

    // Side panel layer labels reflect the real (non-"coming soon") layers.
    expect(screen.getByText('My leave')).toBeInTheDocument()
    expect(screen.getByText('Shifts')).toBeInTheDocument()
    expect(screen.getByText('Workspace holidays')).toBeInTheDocument()
    expect(screen.queryByText('Coming soon')).not.toBeInTheDocument()
  })
})
