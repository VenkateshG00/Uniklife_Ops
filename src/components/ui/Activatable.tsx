import type { ReactNode } from 'react'
import { cn } from '../../lib/utils'

export interface ActivatableProps {
  /** Omit to render an inert container. The element is only interactive — and
   *  only in the tab order — when this is supplied. */
  onActivate?: () => void
  /** Accessible name. Only used when interactive. */
  label?: string
  className?: string
  children: ReactNode
}

/**
 * A surface that becomes a real `<button>` when it does something, and a plain
 * `<div>` when it does not.
 *
 * Several cards here previously used the conditional-attribute pattern
 * (`role={onClick ? 'button' : undefined}` plus a hand-written Enter/Space
 * handler). That is correct at runtime but has two problems: a static analyser
 * cannot see that the role is ever set, so the a11y lint fires anyway; and
 * every component re-implements key handling, so they drift.
 *
 * Switching the element instead gives Enter and Space natively — no keydown
 * handler to get wrong — and makes the interactive case legible to tooling.
 *
 * Do NOT use this to wrap content that already contains a button or link:
 * nesting interactive elements is invalid HTML and breaks keyboard traversal.
 * Those cases want `role="button"` on a non-nesting parent instead.
 */
export function Activatable({ onActivate, label, className, children }: ActivatableProps) {
  if (!onActivate) {
    return <div className={className}>{children}</div>
  }

  return (
    <button
      type="button"
      onClick={onActivate}
      aria-label={label}
      // `block w-full text-left` undoes the button defaults (inline-block,
      // shrink-to-fit, centred) so the surface lays out exactly as the div did.
      // A caller's own display/width/alignment classes override via twMerge.
      className={cn(
        'block w-full text-left',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2',
        'focus-visible:ring-offset-white dark:focus-visible:ring-offset-slate-900',
        className,
      )}
    >
      {children}
    </button>
  )
}
