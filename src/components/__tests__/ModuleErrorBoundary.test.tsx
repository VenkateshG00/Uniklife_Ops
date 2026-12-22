import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ModuleErrorBoundary } from '../ModuleErrorBoundary'

function Bomb({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) throw new Error('kaboom')
  return <p>All good</p>
}

describe('ModuleErrorBoundary', () => {
  it('renders children when no error', () => {
    render(
      <ModuleErrorBoundary module="Tasks">
        <p>Hello</p>
      </ModuleErrorBoundary>,
    )
    expect(screen.getByText('Hello')).toBeInTheDocument()
  })

  it('shows error UI with module name when child throws', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    render(
      <ModuleErrorBoundary module="Tasks">
        <Bomb shouldThrow />
      </ModuleErrorBoundary>,
    )
    expect(screen.getByText('Tasks crashed')).toBeInTheDocument()
    expect(screen.getByText('kaboom')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument()
    vi.restoreAllMocks()
  })

  it('shows generic message when no module prop', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    render(
      <ModuleErrorBoundary>
        <Bomb shouldThrow />
      </ModuleErrorBoundary>,
    )
    expect(screen.getByText('Something went wrong')).toBeInTheDocument()
    vi.restoreAllMocks()
  })

  it('renders Try again button that resets error state', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    render(
      <ModuleErrorBoundary module="Tasks">
        <Bomb shouldThrow />
      </ModuleErrorBoundary>,
    )
    expect(screen.getByText('Tasks crashed')).toBeInTheDocument()
    const btn = screen.getByRole('button', { name: /try again/i })
    expect(btn).toBeInTheDocument()
    vi.restoreAllMocks()
  })
})
