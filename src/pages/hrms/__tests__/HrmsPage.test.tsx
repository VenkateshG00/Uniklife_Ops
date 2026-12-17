import { describe, it, expect, beforeEach } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '../../../test/renderWithProviders'
import { mockSupabaseResponse, resetSupabaseMock, TEST_ORG_ID, TEST_USER_ID, authState, testProfile } from '../../../test/mocks'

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

  it('switches to Attendance and offers "Clock in" when there is no record for today', async () => {
    const user = userEvent.setup()
    renderWithProviders(<HrmsPage />, { route: '/hrms' })

    await user.click(screen.getByRole('button', { name: 'Attendance' }))

    expect(await screen.findByRole('button', { name: /clock in/i })).toBeInTheDocument()
  })

  it('switches to Attendance and offers "Clock out" once clocked in today with no clock_out yet', async () => {
    const todayIso = new Date().toISOString().slice(0, 10)
    mockSupabaseResponse('attendance_records', [
      {
        id: 'att-1', organization_id: TEST_ORG_ID, user_id: TEST_USER_ID, work_date: todayIso,
        clock_in: new Date().toISOString(), clock_out: null,
        created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
        profiles: { full_name: 'Test User' },
      },
    ])
    const user = userEvent.setup()
    renderWithProviders(<HrmsPage />, { route: '/hrms' })

    await user.click(screen.getByRole('button', { name: 'Attendance' }))

    expect(await screen.findByRole('button', { name: /clock out/i })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^clock in$/i })).not.toBeInTheDocument()
  })

  it('switches to Payroll and lists a seeded payslip', async () => {
    mockSupabaseResponse('payslips', [
      {
        id: 'payslip-1', organization_id: TEST_ORG_ID, payroll_run_id: 'run-1', user_id: TEST_USER_ID,
        gross_pay: 50000, deductions: 2000, net_pay: 48000, created_at: '2026-01-01T00:00:00Z',
        profiles: { full_name: 'Test User' },
        payroll_runs: { period_start: '2026-12-01', period_end: '2026-12-31' },
      },
    ])
    const user = userEvent.setup()
    renderWithProviders(<HrmsPage />, { route: '/hrms' })

    await user.click(screen.getByRole('button', { name: 'Payroll' }))

    expect(await screen.findByText(/net ₹48,000/i)).toBeInTheDocument()
    // Admins (the fixed test profile is super_admin) see the salary/
    // run-payroll forms and the tax settings panel.
    expect(screen.getByRole('heading', { name: /set salary/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /tax settings/i })).toBeInTheDocument()
  })

  it('Payroll tax settings: with no slabs configured, says deductions default to ₹0, and a new slab can be added', async () => {
    const user = userEvent.setup()
    renderWithProviders(<HrmsPage />, { route: '/hrms' })

    await user.click(screen.getByRole('button', { name: 'Payroll' }))

    expect(await screen.findByText(/no slabs configured/i)).toBeInTheDocument()

    mockSupabaseResponse('tax_slabs', [
      { id: 'slab-1', organization_id: TEST_ORG_ID, min_income: 0, max_income: 500000, rate_percent: 10, sort_order: 0, created_at: '2026-01-01T00:00:00Z' },
    ])
    await user.type(screen.getByLabelText(/from \(annual\)/i), '0')
    await user.type(screen.getByLabelText(/rate %/i), '10')
    await user.click(screen.getByRole('button', { name: /add slab/i }))

    expect(await screen.findByText(/₹0 – ₹5,00,000 : 10%/)).toBeInTheDocument()
  })

  it('switches to Recruitment and lists a seeded opening and candidate', async () => {
    mockSupabaseResponse('job_openings', [
      { id: 'opening-1', organization_id: TEST_ORG_ID, title: 'Event Coordinator', department: null, status: 'open', description: null, created_by: TEST_USER_ID, created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z' },
    ])
    mockSupabaseResponse('candidates', [
      {
        id: 'cand-1', organization_id: TEST_ORG_ID, opening_id: 'opening-1', full_name: 'Jane Candidate',
        email: 'jane@example.com', stage: 'applied', created_by: TEST_USER_ID,
        created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z',
        job_openings: { title: 'Event Coordinator' },
      },
    ])
    const user = userEvent.setup()
    renderWithProviders(<HrmsPage />, { route: '/hrms' })

    await user.click(screen.getByRole('button', { name: 'Recruitment' }))

    // "Event Coordinator" appears both as a candidate-form <option> and in
    // the openings list row.
    expect((await screen.findAllByText('Event Coordinator')).length).toBeGreaterThan(0)
    expect(screen.getByText('Jane Candidate')).toBeInTheDocument()
  })

  it('switches to Performance and lists a seeded review with its rating', async () => {
    mockSupabaseResponse('performance_reviews', [
      {
        id: 'review-1', organization_id: TEST_ORG_ID, user_id: TEST_USER_ID, reviewer_id: TEST_USER_ID,
        period_label: 'Q4 2026', rating: 4, strengths: 'Great teamwork', improvements: null, status: 'submitted',
        created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z',
        profiles: { full_name: 'Test User' },
      },
    ])
    const user = userEvent.setup()
    renderWithProviders(<HrmsPage />, { route: '/hrms' })

    await user.click(screen.getByRole('button', { name: 'Performance' }))

    expect(await screen.findByText(/Q4 2026/)).toBeInTheDocument()
    expect(screen.getByText(/Great teamwork/)).toBeInTheDocument()
    // The acknowledge action is only offered to a non-admin viewing their
    // own submitted review — the fixed test profile is super_admin, so it
    // doesn't appear here; see PerformanceTab's admin-gate for that logic.
    expect(screen.queryByRole('button', { name: /acknowledge review/i })).not.toBeInTheDocument()
  })

  it('offers "Acknowledge" to a non-admin viewing their own submitted review', async () => {
    authState.profile = { ...testProfile, role: 'office_staff' }
    try {
      mockSupabaseResponse('performance_reviews', [
        {
          id: 'review-1', organization_id: TEST_ORG_ID, user_id: TEST_USER_ID, reviewer_id: 'manager-1',
          period_label: 'Q4 2026', rating: 4, strengths: null, improvements: null, status: 'submitted',
          created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z',
          profiles: { full_name: 'Test User' },
        },
      ])
      const user = userEvent.setup()
      renderWithProviders(<HrmsPage />, { route: '/hrms' })

      // Non-admins don't get the Recruitment tab or the "New review" form.
      expect(screen.queryByRole('button', { name: 'Recruitment' })).not.toBeInTheDocument()

      await user.click(screen.getByRole('button', { name: 'Performance' }))

      expect(await screen.findByRole('button', { name: /acknowledge review/i })).toBeInTheDocument()
      expect(screen.queryByRole('heading', { name: /new review/i })).not.toBeInTheDocument()
    } finally {
      authState.profile = testProfile
    }
  })
})
