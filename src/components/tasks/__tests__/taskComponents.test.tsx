import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '../../../test/renderWithProviders'

import { TaskDetailPanel } from '../TaskDetailPanel'
import { TaskComposer } from '../composer/TaskComposer'
import { TaskBoard } from '../TaskBoard'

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

describe('TaskDetailPanel', () => {
  it('renders nothing when taskId is null', () => {
    const { container } = renderWithProviders(
      <TaskDetailPanel taskId={null} onClose={() => {}} />,
    )
    expect(container).toBeEmptyDOMElement()
  })

  it('mounts when given a task id', () => {
    expect(() =>
      renderWithProviders(
        <TaskDetailPanel taskId="00000000-0000-4000-8000-00000000000a" onClose={() => {}} />,
      ),
    ).not.toThrow()
  })
})

describe('TaskComposer', () => {
  it('renders nothing while closed', () => {
    const { container } = renderWithProviders(
      <TaskComposer open={false} onClose={() => {}} />,
    )
    expect(container).toBeEmptyDOMElement()
  })

  it('disables the primary action until a title is typed', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    renderWithProviders(<TaskComposer open onClose={() => {}} />)

    const create = await screen.findByRole('button', { name: /^create task$/i })
    expect(create).toBeDisabled()

    await user.type(screen.getByPlaceholderText(/what needs to be done/i), 'Book the venue')
    expect(create).toBeEnabled()
  })
})

describe('TaskBoard', () => {
  it('shows an empty message rather than columns when there are no tasks', () => {
    renderWithProviders(<TaskBoard tasks={[]} groupBy="status" />)
    expect(screen.getByText('No tasks to show.')).toBeInTheDocument()
  })

  it('renders every status column once a task exists', () => {
    renderWithProviders(
      <TaskBoard
        tasks={[{ id: 't1', title: 'Book the venue', status: 'pending', priority: 'medium' }]}
        groupBy="status"
      />,
    )
    for (const label of ['Pending', 'In Progress', 'Blocked', 'Completed']) {
      expect(screen.getByText(label)).toBeInTheDocument()
    }
    expect(screen.getByText('Book the venue')).toBeInTheDocument()
  })
})
