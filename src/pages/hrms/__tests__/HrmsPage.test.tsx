import { describe, it, expect, beforeEach } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '../../../test/renderWithProviders'
import { mockSupabaseResponse, resetSupabaseMock, TEST_ORG_ID, TEST_USER_ID } from '../../../test/mocks'

import { HrmsPage } from '../HrmsPage'

beforeEach(() => {
  resetSupabaseMock()
})

describe('HrmsPage', () => {
  it('mounts on the Leave tab, showing existing requests and a submission form', async () => {
    mockSupabaseResponse('leave_requests', [
      {
        id: 'leave-1', organization_id: TEST_ORG_ID, user_id: TEST_USER_ID,
        start_date: '2026-12-20', end_date: '2026-12-22', status: 'pending',
        created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z',
        profiles: { full_name: 'Test User' },
      },
    ])

    expect(() => renderWithProviders(<HrmsPage />, { route: '/hrms' })).not.toThrow()

    expect(await screen.findByRole('heading', { name: /request leave/i })).toBeInTheDocument()
    expect(await screen.findByText(/20 dec.*22 dec 2026/i)).toBeInTheDocument()
    expect(screen.getByText('pending')).toBeInTheDocument()
  })

  it('switches to the Holidays tab and lists seeded holidays, with an add form for admins', async () => {
    mockSupabaseResponse('org_holidays', [
      { id: 'holiday-1', organization_id: TEST_ORG_ID, date: '2026-12-25', name: 'Christmas', created_by: TEST_USER_ID, created_at: '2026-01-01T00:00:00Z' },
    ])
    const user = userEvent.setup()
    renderWithProviders(<HrmsPage />, { route: '/hrms' })

    await user.click(screen.getByRole('button', { name: 'Holidays' }))

    expect(await screen.findByText(/christmas/i)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /add a holiday/i })).toBeInTheDocument()
  })

  it('switches to the Team tab and shows an upcoming-birthday chip from a staff profile', async () => {
    mockSupabaseResponse('profiles', [
      {
        id: TEST_USER_ID, email: 'tester@example.com', full_name: 'Test User', role: 'super_admin',
        organization_id: TEST_ORG_ID, is_active: true, date_of_birth: '1990-01-01',
        created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z',
      },
    ])
    const user = userEvent.setup()
    renderWithProviders(<HrmsPage />, { route: '/hrms' })

    await user.click(screen.getByRole('button', { name: 'Team' }))

    expect(await screen.findByText('Coming up')).toBeInTheDocument()
    expect(screen.getAllByText('Test User').length).toBeGreaterThan(0)
  })
})
