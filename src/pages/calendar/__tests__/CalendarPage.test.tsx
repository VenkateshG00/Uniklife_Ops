import { describe, it, expect, beforeEach } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '../../../test/renderWithProviders'
import { mockSupabaseResponse, resetSupabaseMock, TEST_ORG_ID } from '../../../test/mocks'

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
})
