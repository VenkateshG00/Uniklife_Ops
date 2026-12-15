import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { renderWithProviders } from '../../../test/renderWithProviders'
import { TEST_ORG_ID } from '../../../test/mocks'

import { ProjectsListPage } from '../ProjectsListPage'
import { ProjectTasksPage } from '../ProjectTasksPage'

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

describe('ProjectsListPage', () => {
  it('mounts and shows the empty state', async () => {
    renderWithProviders(<ProjectsListPage />, { route: '/tasks/projects' })
    // "No projects yet" distinguishes a genuinely empty workspace from
    // "Nothing matches those filters", which the same slot also renders.
    expect(await screen.findByText('No projects yet')).toBeInTheDocument()
  })
})

describe('ProjectTasksPage', () => {
  const projectId = `${TEST_ORG_ID.slice(0, -1)}9`

  it('mounts under its route param', async () => {
    expect(() =>
      renderWithProviders(<ProjectTasksPage />, {
        route: `/tasks/projects/${projectId}`,
        path: '/tasks/projects/:projectId',
      }),
    ).not.toThrow()

    // The toolbar is the page's defining furniture and renders before data.
    expect(await screen.findByPlaceholderText(/search tasks/i)).toBeInTheDocument()
  })
})
