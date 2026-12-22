import { describe, it, expect, vi } from 'vitest'
import { renderHook } from '@testing-library/react'
import { useKeyboardShortcuts } from '../useKeyboardShortcuts'

function fire(key: string, opts: Partial<KeyboardEventInit> = {}) {
  window.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, ...opts }))
}

describe('useKeyboardShortcuts', () => {
  it('calls onNewTask on Cmd+N', () => {
    const onNewTask = vi.fn()
    renderHook(() => useKeyboardShortcuts({ onNewTask }))
    fire('n', { metaKey: true })
    expect(onNewTask).toHaveBeenCalledOnce()
  })

  it('calls onNewTask on Ctrl+N', () => {
    const onNewTask = vi.fn()
    renderHook(() => useKeyboardShortcuts({ onNewTask }))
    fire('n', { ctrlKey: true })
    expect(onNewTask).toHaveBeenCalledOnce()
  })

  it('calls onToggleHelp on Cmd+/', () => {
    const onToggleHelp = vi.fn()
    renderHook(() => useKeyboardShortcuts({ onToggleHelp }))
    fire('/', { metaKey: true })
    expect(onToggleHelp).toHaveBeenCalledOnce()
  })

  it('does not fire without modifier key', () => {
    const onNewTask = vi.fn()
    renderHook(() => useKeyboardShortcuts({ onNewTask }))
    fire('n')
    expect(onNewTask).not.toHaveBeenCalled()
  })

  it('cleans up listener on unmount', () => {
    const onNewTask = vi.fn()
    const { unmount } = renderHook(() => useKeyboardShortcuts({ onNewTask }))
    unmount()
    fire('n', { metaKey: true })
    expect(onNewTask).not.toHaveBeenCalled()
  })
})
