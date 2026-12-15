import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '../../../test/renderWithProviders'

import { TeamTasksPage } from '../TeamTasksPage'
import { TaskApprovalsPage } from '../TaskApprovalsPage'
import { TaskInsightsPage } from '../TaskInsightsPage'
import { TaskSettingsPage } from '../TaskSettingsPage'

/**
 * Smoke tests: does the screen mount against an empty database, and does the
 * one interaction that defines it still work. Deliberately no assertions on
 * markup, spacing or incidental copy — those churn on every design pass and
 * would make the suite a liability.
 */

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  vi.setSystemTime(new Date('2026-06-15T09:00:00.000Z'))
})

// Without this, a fake-timer-scheduled callback (e.g. a React Query staleTime
// timer) can fire after this file's jsdom environment is torn down, throwing
// "window is not defined" during an unrelated later test file.
afterEach(() => {
  vi.useRealTimers()
})

describe('TeamTasksPage', () => {
  it('mounts', async () => {
    renderWithProviders(<TeamTasksPage />, { route: '/tasks/team' })
    expect(await screen.findByRole('heading', { name: /team tasks/i })).toBeInTheDocument()
  })
})

describe('TaskApprovalsPage', () => {
  it('mounts and shows the empty state', async () => {
    renderWithProviders(<TaskApprovalsPage />, { route: '/tasks/approvals' })
    expect(await screen.findByText('No approvals waiting')).toBeInTheDocument()
  })
})

describe('TaskInsightsPage', () => {
  it('mounts with zero tasks', async () => {
    renderWithProviders(<TaskInsightsPage />, { route: '/tasks/insights' })
    expect(await screen.findByRole('heading', { name: /insights/i })).toBeInTheDocument()
  })

  it('never renders NaN when every denominator is zero', async () => {
    const { container } = renderWithProviders(<TaskInsightsPage />, { route: '/tasks/insights' })
    await screen.findByRole('heading', { name: /insights/i })

    // Percentages, averages and on-time rates all divide by counts that are
    // zero on an empty workspace. A bare NaN reaching the DOM is the bug.
    expect(container.textContent).not.toMatch(/NaN/)
    expect(container.textContent).not.toMatch(/Infinity/)
  })
})

describe('TaskSettingsPage', () => {
  it('mounts on the General panel', async () => {
    renderWithProviders(<TaskSettingsPage />, { route: '/tasks/settings' })
    expect(await screen.findByText('Task Admin Settings')).toBeInTheDocument()
  })

  it('swaps the panel when the left nav changes', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    renderWithProviders(<TaskSettingsPage />, { route: '/tasks/settings' })
    await screen.findByText('Task Admin Settings')

    await user.click(screen.getByRole('button', { name: /^priority$/i }))
    expect(await screen.findByText(/priority levels/i)).toBeInTheDocument()
  })
})
