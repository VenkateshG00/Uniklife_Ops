import { useEffect, useRef, useState, type ReactNode } from 'react'
import { cn } from '../../../lib/utils'

export interface PopoverProps {
  open: boolean
  onClose: () => void
  /** Rendered inside the panel. */
  children: ReactNode
  /** Panel width; popovers hold lists so they need a floor. */
  width?: number
  className?: string
  /** Accessible name for the panel itself. */
  label: string
}

/**
 * Anchored panel for the composer's property chips.
 *
 * Positioned by the nearest `relative` ancestor — each chip wraps itself — and
 * flips above the trigger when there is not enough room below, so a chip near
 * the bottom of the modal does not open off-screen.
 *
 * Focus moves into the panel on open and returns to the trigger on close;
 * Tab is trapped while open, since a popover you can Tab out of leaves the
 * keyboard user stranded behind an overlay.
 */
export function Popover({ open, onClose, children, width = 288, className, label }: PopoverProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  const [flipUp, setFlipUp] = useState(false)

  // Decide direction from real geometry rather than guessing from the chip row.
  useEffect(() => {
    if (!open || !panelRef.current) return
    const rect = panelRef.current.getBoundingClientRect()
    setFlipUp(rect.bottom > window.innerHeight - 16 && rect.top > rect.height)
  }, [open])

  useEffect(() => {
    if (!open) return

    const trigger = document.activeElement as HTMLElement | null

    // Focus the first control, falling back to the panel so screen readers
    // announce the popover even when it holds no focusable element.
    const id = window.setTimeout(() => {
      const first = panelRef.current?.querySelector<HTMLElement>(
        'input, button, select, textarea, [tabindex]:not([tabindex="-1"])',
      )
      ;(first ?? panelRef.current)?.focus()
    }, 0)

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()   // don't also close the composer
        onClose()
        trigger?.focus()
        return
      }
      if (e.key !== 'Tab' || !panelRef.current) return

      const focusables = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(
          'input, button, select, textarea, [tabindex]:not([tabindex="-1"])',
        ),
      ).filter(el => !el.hasAttribute('disabled'))
      if (!focusables.length) return

      const first = focusables[0]
      const last = focusables[focusables.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }

    const onPointerDown = (e: PointerEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) onClose()
    }

    document.addEventListener('keydown', onKeyDown, true)
    // Deferred so the click that opened the popover doesn't immediately close it.
    const listenerId = window.setTimeout(
      () => document.addEventListener('pointerdown', onPointerDown),
      0,
    )

    return () => {
      window.clearTimeout(id)
      window.clearTimeout(listenerId)
      document.removeEventListener('keydown', onKeyDown, true)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [open, onClose])

  if (!open) return null

  return (
    // role="dialog" kept on a <div>, not native <dialog>: this is an
    // absolutely-positioned panel anchored to a trigger (chip popovers,
    // dropdowns), not a top-layer modal — native <dialog> would detach it
    // from its anchor and bring its own incompatible open/close semantics.
    <div
      ref={panelRef}
      role="dialog"
      aria-label={label}
      tabIndex={-1}
      style={{ width }}
      className={cn(
        'absolute left-0 z-50 rounded-xl border border-slate-200 bg-white shadow-xl outline-none',
        'dark:border-slate-700 dark:bg-slate-800',
        'max-w-[calc(100vw-2rem)]',
        flipUp ? 'bottom-full mb-2' : 'top-full mt-2',
        className,
      )}
    >
      {children}
    </div>
  )
}

/** Small uppercase heading used at the top of most popovers. */
export function PopoverHeading({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2 px-3 pt-3 pb-2">
      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
        {children}
      </span>
      {action}
    </div>
  )
}

/** Shared search field. Popovers that list anything get one. */
export function PopoverSearch({
  value, onChange, placeholder,
}: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div className="px-3 pb-2">
      <input
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm outline-none
                   placeholder:text-slate-400 focus-visible:border-brand-500
                   dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
      />
    </div>
  )
}

/** Honest empty state — never a spinner where there is simply nothing. */
export function PopoverEmpty({ children }: { children: ReactNode }) {
  return (
    <p className="px-3 py-6 text-center text-sm text-slate-400 dark:text-slate-500">{children}</p>
  )
}

/** Footer action, e.g. "+ Create New Tag". */
export function PopoverFooterAction({
  onClick, children,
}: { onClick: () => void; children: ReactNode }) {
  return (
    <div className="border-t border-slate-100 dark:border-slate-700">
      <button
        type="button"
        onClick={onClick}
        className="flex w-full items-center justify-center gap-1.5 px-3 py-2.5 text-sm font-semibold
                   text-brand-600 hover:bg-brand-50 dark:text-brand-400 dark:hover:bg-brand-950/40"
      >
        {children}
      </button>
    </div>
  )
}

/** Scrollable option list; caps height so a long list never pushes the panel off-screen. */
export function PopoverList({ children }: { children: ReactNode }) {
  return <div className="max-h-56 overflow-y-auto px-1.5 pb-1.5">{children}</div>
}

export function PopoverOption({
  selected, onClick, children, danger,
}: { selected?: boolean; onClick: () => void; children: ReactNode; danger?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        'flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm transition-colors',
        danger
          ? 'text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30'
          : selected
            ? 'bg-brand-50 font-semibold text-brand-700 dark:bg-brand-950/40 dark:text-brand-300'
            : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700',
      )}
    >
      {children}
    </button>
  )
}
