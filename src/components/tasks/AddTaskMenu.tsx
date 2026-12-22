import { useEffect, useRef, useState, type RefObject } from 'react'
import {
  ClipboardList, Sparkles, CheckSquare, Upload, Download, Printer, type LucideIcon,
} from 'lucide-react'

export interface AddTaskMenuProps {
  open: boolean
  onClose: () => void
  /** The trigger, so an outside-click on it does not immediately reopen. */
  anchorRef?: RefObject<HTMLElement | null>
  onFromTemplate: () => void
  /** Opens the composer with nothing pre-filled. */
  onCreateManually: () => void
  onSelectMultiple: () => void
  onImport: () => void
  onExport: () => void
  onPrint?: () => void
}

interface MenuEntry {
  id: string
  label: string
  icon: LucideIcon
  run: () => void
}

/**
 * The dropdown behind the chevron of the "Add task" split button.
 *
 * Anchored to the trigger by the caller's `relative` wrapper. Closes on
 * Escape and outside click, and arrow keys move between items.
 */
export function AddTaskMenu({
  open,
  onClose,
  anchorRef,
  onFromTemplate,
  onCreateManually,
  onSelectMultiple,
  onImport,
  onExport,
  onPrint,
}: AddTaskMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null)
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([])
  const [showAiPanel, setShowAiPanel] = useState(false)

  /**
   * Resets the AI panel on the way out. Doing it here rather than in an effect
   * keyed on `open` avoids a second render pass — the component stays mounted
   * while closed, so the state has to be cleared by whatever closes it.
   */
  const close = () => { setShowAiPanel(false); onClose() }

  const run = (fn: () => void) => () => { close(); fn() }

  const createGroup: MenuEntry[] = [
    { id: 'template', label: 'From a template', icon: ClipboardList, run: run(onFromTemplate) },
    // No AI backend — this opens an explanation, never a fabricated task.
    { id: 'ai', label: 'Describe it to AI', icon: Sparkles, run: () => setShowAiPanel(true) },
  ]

  const manageGroup: MenuEntry[] = [
    { id: 'select', label: 'Select multiple tasks', icon: CheckSquare, run: run(onSelectMultiple) },
    { id: 'import', label: 'Import Tasks', icon: Upload, run: run(onImport) },
    { id: 'export', label: 'Export Tasks', icon: Download, run: run(onExport) },
    ...(onPrint ? [{ id: 'print', label: 'Print Task List', icon: Printer, run: run(onPrint) }] : []),
  ]

  const entries = [...createGroup, ...manageGroup]

  useEffect(() => {
    if (!open) return
    const dismiss = () => { setShowAiPanel(false); onClose() }
    const onPointer = (e: MouseEvent) => {
      const t = e.target as Node
      if (menuRef.current?.contains(t)) return
      if (anchorRef?.current?.contains(t)) return
      dismiss()
    }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') dismiss() }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, onClose, anchorRef])

  // Focus the first item on open so the keyboard path works without a mouse.
  useEffect(() => {
    if (open && !showAiPanel) itemRefs.current[0]?.focus()
  }, [open, showAiPanel])

  if (!open) return null

  const onItemKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' && e.key !== 'Home' && e.key !== 'End') return
    e.preventDefault()
    const last = entries.length - 1
    const next =
      e.key === 'Home' ? 0
      : e.key === 'End' ? last
      : e.key === 'ArrowDown' ? (index === last ? 0 : index + 1)
      : (index === 0 ? last : index - 1)
    itemRefs.current[next]?.focus()
  }

  const itemClass =
    'w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-left text-slate-700 ' +
    'hover:bg-slate-100 focus-visible:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700 ' +
    'dark:focus-visible:bg-slate-700 transition-colors'

  const groupLabel = 'px-3 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500'

  if (showAiPanel) {
    return (
      <div
        ref={menuRef}
        className="absolute right-0 top-full mt-2 z-40 w-72 rounded-xl border border-slate-200 bg-white p-4 shadow-lg dark:border-slate-700 dark:bg-slate-800"
      >
        <div className="flex items-start gap-3">
          <span className="w-9 h-9 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center shrink-0 dark:bg-brand-950 dark:text-brand-400">
            <Sparkles className="w-4 h-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100">Describe it to AI</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Generating a task from a description arrives in a later phase. Nothing is connected yet.
            </p>
          </div>
        </div>
        <div className="flex items-center justify-end gap-2 mt-4">
          <button
            onClick={close}
            className="px-3 py-1.5 rounded-lg text-sm font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            Close
          </button>
          <button
            onClick={run(onCreateManually)}
            className="px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold transition-colors"
          >
            Create manually instead
          </button>
        </div>
      </div>
    )
  }

  let index = -1
  const renderEntry = (entry: MenuEntry) => {
    index += 1
    const i = index
    return (
      <button
        key={entry.id}
        ref={el => { itemRefs.current[i] = el }}
        role="menuitem"
        onClick={entry.run}
        onKeyDown={e => onItemKeyDown(e, i)}
        className={itemClass}
      >
        <entry.icon className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
        {entry.label}
      </button>
    )
  }

  return (
    <div
      ref={menuRef}
      role="menu"
      aria-label="Add task options"
      className="absolute right-0 top-full mt-2 z-40 w-60 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg dark:border-slate-700 dark:bg-slate-800"
    >
      <p className={groupLabel} role="presentation">Create</p>
      {createGroup.map(renderEntry)}

      <hr className="my-1.5 border-slate-100 dark:border-slate-700" />

      <p className={groupLabel} role="presentation">Manage</p>
      {manageGroup.map(renderEntry)}
    </div>
  )
}
