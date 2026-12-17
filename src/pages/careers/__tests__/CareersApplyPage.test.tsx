import { describe, it, expect, beforeEach } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '../../../test/renderWithProviders'
import { mockSupabaseResponse, resetSupabaseMock, TEST_ORG_ID } from '../../../test/mocks'

import { CareersApplyPage } from '../CareersApplyPage'

beforeEach(() => {
  resetSupabaseMock()
})

describe('CareersApplyPage', () => {
  it('submits an application and shows a confirmation, with no login required', async () => {
    mockSupabaseResponse('public_organizations', [
      { id: TEST_ORG_ID, name: 'Uniklife Events', slug: 'uniklife-events', logo_url: null },
    ])
    mockSupabaseResponse('job_openings', [
      { id: 'opening-1', organization_id: TEST_ORG_ID, title: 'Event Coordinator', department: null, status: 'open', description: null, created_by: 'admin-1', created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z' },
    ])

    const user = userEvent.setup()
    renderWithProviders(<CareersApplyPage />, {
      route: '/careers/uniklife-events/apply/opening-1',
      path: '/careers/:orgSlug/apply/:openingId',
    })

    expect(await screen.findByRole('heading', { name: 'Event Coordinator' })).toBeInTheDocument()

    await user.type(screen.getByLabelText(/full name/i), 'Jane Candidate')
    await user.type(screen.getByLabelText(/^email$/i), 'jane@example.com')
    await user.click(screen.getByRole('button', { name: /submit application/i }))

    expect(await screen.findByText(/application submitted/i)).toBeInTheDocument()
  })

  it('shows a not-found message when the opening is not open', async () => {
    mockSupabaseResponse('public_organizations', [
      { id: TEST_ORG_ID, name: 'Uniklife Events', slug: 'uniklife-events', logo_url: null },
    ])
    mockSupabaseResponse('job_openings', [])

    renderWithProviders(<CareersApplyPage />, {
      route: '/careers/uniklife-events/apply/opening-closed',
      path: '/careers/:orgSlug/apply/:openingId',
    })

    expect(await screen.findByText(/isn't open for applications/i)).toBeInTheDocument()
  })
})
