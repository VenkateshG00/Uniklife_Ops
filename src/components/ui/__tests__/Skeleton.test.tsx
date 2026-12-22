import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/react'
import { Skeleton, TableSkeleton, CardSkeleton } from '../Skeleton'

describe('Skeleton', () => {
  it('renders with animate-pulse class', () => {
    const { container } = render(<Skeleton />)
    expect(container.firstElementChild).toHaveClass('animate-pulse')
  })

  it('merges custom className', () => {
    const { container } = render(<Skeleton className="h-8 w-32" />)
    const el = container.firstElementChild!
    expect(el).toHaveClass('animate-pulse')
    expect(el).toHaveClass('h-8')
    expect(el).toHaveClass('w-32')
  })
})

describe('TableSkeleton', () => {
  it('renders the default number of rows (6)', () => {
    const { container } = render(<TableSkeleton />)
    const rows = container.querySelectorAll('.flex.items-center.gap-3')
    expect(rows.length).toBe(6)
  })

  it('renders a custom number of rows', () => {
    const { container } = render(<TableSkeleton rows={3} />)
    const rows = container.querySelectorAll('.flex.items-center.gap-3')
    expect(rows.length).toBe(3)
  })
})

describe('CardSkeleton', () => {
  it('renders without crashing', () => {
    const { container } = render(<CardSkeleton />)
    expect(container.firstElementChild).toHaveClass('rounded-2xl')
  })
})
