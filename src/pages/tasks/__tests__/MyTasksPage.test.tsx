import { describe, it, expect, beforeEach, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { renderWithProviders } from '../../../test/renderWithProviders'
import { MyTasksPage } from '../MyTasksPage'

describe('MyTasksPage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    vi.setSystemTime(new Date('2026-06-15T09:00:00.000Z'))
  })

  it('mounts without throwing', () => {
    expect(() => renderWithProviders(<MyTasksPage />, { route: '/tasks' })).not.toThrow()
  })

  it('renders its three scope tabs', () => {
    renderWithProviders(<MyTasksPage />, { route: '/tasks' })
    expect(screen.getByText('Assigned to me')).toBeInTheDocument()
    expect(screen.getByText('Assigned by me')).toBeInTheDocument()
    expect(screen.getByText('Following')).toBeInTheDocument()
  })

  it('shows the assigned-to-me empty state once the query settles', async () => {
    renderWithProviders(<MyTasksPage />, { route: '/tasks' })
    // findBy* waits for the pending query to resolve; getBy* would race the
    // loading state and fail.
    expect(await screen.findByText('Nothing assigned to you')).toBeInTheDocument()
  })
})
