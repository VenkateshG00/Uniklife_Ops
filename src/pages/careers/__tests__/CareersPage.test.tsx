import { describe, it, expect, beforeEach } from 'vitest'
import { screen } from '@testing-library/react'
import { renderWithProviders } from '../../../test/renderWithProviders'
import { mockSupabaseResponse, resetSupabaseMock, TEST_ORG_ID } from '../../../test/mocks'

import { CareersPage } from '../CareersPage'

beforeEach(() => {
  resetSupabaseMock()
})

describe('CareersPage', () => {
  it('resolves the org by slug and lists its open positions', async () => {
    mockSupabaseResponse('public_organizations', [
      { id: TEST_ORG_ID, name: 'Uniklife Events', slug: 'uniklife-events', logo_url: null },
    ])
    mockSupabaseResponse('job_openings', [
      { id: 'opening-1', organization_id: TEST_ORG_ID, title: 'Event Coordinator', department: 'Operations', status: 'open', description: 'Run the show.', created_by: 'admin-1', created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z' },
    ])

    renderWithProviders(<CareersPage />, { route: '/careers/uniklife-events', path: '/careers/:orgSlug' })

    expect(await screen.findByText('Uniklife Events')).toBeInTheDocument()
    expect(await screen.findByText('Event Coordinator')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /apply/i })).toHaveAttribute('href', '/careers/uniklife-events/apply/opening-1')
  })

  it('shows a not-found message for an unknown org slug', async () => {
    mockSupabaseResponse('public_organizations', [])
    renderWithProviders(<CareersPage />, { route: '/careers/no-such-org', path: '/careers/:orgSlug' })

    expect(await screen.findByText(/doesn't exist/i)).toBeInTheDocument()
  })
})
