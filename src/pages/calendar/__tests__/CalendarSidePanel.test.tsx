import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CalendarSidePanel, type CalendarLayer } from '../CalendarSidePanel'

function makeLayers(): CalendarLayer[] {
  return [
    { id: 'my-tasks', label: 'My tasks', color: '#2563eb', count: 2, checked: true },
    { id: 'workspace-holidays', label: 'Workspace holidays', color: '#f59e0b', count: 0, checked: false, comingSoon: true },
  ]
}

describe('CalendarSidePanel', () => {
  it('renders without crashing', () => {
    expect(() =>
      render(
        <CalendarSidePanel
          activeDate={new Date('2026-12-09T00:00:00Z')}
          onNavigate={vi.fn()}
          onCreateTask={vi.fn()}
          layers={makeLayers()}
          onToggleLayer={vi.fn()}
        />,
      ),
    ).not.toThrow()
  })

  it('calls onToggleLayer with the right id when a non-disabled layer checkbox is clicked', async () => {
    const onToggleLayer = vi.fn()
    render(
      <CalendarSidePanel
        activeDate={new Date('2026-12-09T00:00:00Z')}
        onNavigate={vi.fn()}
        onCreateTask={vi.fn()}
        layers={makeLayers()}
        onToggleLayer={onToggleLayer}
      />,
    )

    await userEvent.click(screen.getByLabelText('My tasks'))

    expect(onToggleLayer).toHaveBeenCalledWith('my-tasks')
  })

  it('calls onCreateTask when "+ Create task" is clicked', async () => {
    const onCreateTask = vi.fn()
    render(
      <CalendarSidePanel
        activeDate={new Date('2026-12-09T00:00:00Z')}
        onNavigate={vi.fn()}
        onCreateTask={onCreateTask}
        layers={makeLayers()}
        onToggleLayer={vi.fn()}
      />,
    )

    await userEvent.click(screen.getByRole('button', { name: /create task/i }))

    expect(onCreateTask).toHaveBeenCalledTimes(1)
  })

  it('disables the checkbox for a comingSoon layer', () => {
    render(
      <CalendarSidePanel
        activeDate={new Date('2026-12-09T00:00:00Z')}
        onNavigate={vi.fn()}
        onCreateTask={vi.fn()}
        layers={makeLayers()}
        onToggleLayer={vi.fn()}
      />,
    )

    expect(screen.getByLabelText(/Workspace holidays/)).toBeDisabled()
  })
})
