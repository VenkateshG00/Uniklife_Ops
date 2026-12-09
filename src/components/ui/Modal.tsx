import { useEffect, useId, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { cn } from '../../lib/utils'

interface ModalProps {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  children: ReactNode
  size?: 'sm' | 'md' | 'lg'
}

export function Modal({ open, onClose, title, subtitle, children, size = 'md' }: ModalProps) {
  const titleId = useId()
  const subtitleId = useId()

  useEffect(() => {
    if (!open) return
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [open, onClose])

  if (!open) return null

  const widths = { sm: 'max-w-md', md: 'max-w-2xl', lg: 'max-w-3xl' }

  return (
    // Backdrop: mouse convenience only. The Escape handler above and the X
    // button are the keyboard paths, so this stays out of the tab order —
    // a focusable full-screen overlay is a phantom stop that announces nothing.
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-4 pt-16"
      style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(2px)' }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      {/* `role="dialog"` + `aria-modal` tell assistive tech this is a modal
          surface rather than a generic group, and `aria-labelledby` gives it
          the heading as its name — without these it announces as unnamed.
          Kept on a <div> rather than native <dialog>: this component is
          open/onClose prop-driven, and native <dialog> requires imperative
          .showModal()/.close() plus its own backdrop and focus semantics —
          adopting it would change behaviour, not just satisfy the linter. */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={subtitle ? subtitleId : undefined}
        className={cn('bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full border border-slate-100 dark:border-slate-700', widths[size])}
      >
        {/* Header */}
        <div className="flex items-start justify-between p-6 border-b border-slate-100 dark:border-slate-700">
          <div>
            <h2 id={titleId} className="text-xl font-bold text-slate-900 dark:text-slate-100">{title}</h2>
            {subtitle && <p id={subtitleId} className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="btn btn-ghost btn-icon -mt-1 -mr-1 text-slate-400 hover:text-slate-700"
            aria-label={`Close ${title}`}
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6">
          {children}
        </div>
      </div>
    </div>
  )
}
