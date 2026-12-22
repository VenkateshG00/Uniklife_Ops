import { useEffect } from 'react'

interface ShortcutHandlers {
  onNewTask?: () => void
  onToggleHelp?: () => void
}

export function useKeyboardShortcuts({ onNewTask, onToggleHelp }: ShortcutHandlers) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey
      if (!mod) return

      if (e.key.toLowerCase() === 'n' && onNewTask) {
        e.preventDefault()
        onNewTask()
      }
      if (e.key === '/' && onToggleHelp) {
        e.preventDefault()
        onToggleHelp()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onNewTask, onToggleHelp])
}
