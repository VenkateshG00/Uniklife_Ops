import { Modal } from './ui/Modal'

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.userAgent)
const mod = isMac ? '⌘' : 'Ctrl'

const SHORTCUTS = [
  { keys: `${mod} K`, label: 'Open search' },
  { keys: `${mod} N`, label: 'New task' },
  { keys: `${mod} /`, label: 'Keyboard shortcuts' },
  { keys: 'Esc', label: 'Close panel / modal' },
  { keys: `Alt ←→`, label: 'Move card between columns' },
]

interface Props {
  open: boolean
  onClose: () => void
}

export function KeyboardShortcutsDialog({ open, onClose }: Props) {
  return (
    <Modal open={open} onClose={onClose} title="Keyboard Shortcuts" size="sm">
      <div className="space-y-2">
        {SHORTCUTS.map(s => (
          <div key={s.keys} className="flex items-center justify-between py-2 px-1">
            <span className="text-sm text-slate-600 dark:text-slate-300">{s.label}</span>
            <div className="flex gap-1">
              {s.keys.split(' ').map(k => (
                <kbd
                  key={k}
                  className="min-w-[28px] px-2 py-1 text-xs font-medium text-center rounded-lg
                    bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200
                    border border-slate-200 dark:border-slate-600 shadow-sm"
                >
                  {k}
                </kbd>
              ))}
            </div>
          </div>
        ))}
      </div>
      <p className="mt-4 text-xs text-slate-400 dark:text-slate-500 text-center">
        {isMac ? '⌘ = Command' : 'Ctrl = Control'}
      </p>
    </Modal>
  )
}
