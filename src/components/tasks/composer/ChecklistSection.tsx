import { useRef, useState } from 'react'
import { ChevronDown, GripVertical, ListChecks, Pencil, Send, Trash2 } from 'lucide-react'
import { cn } from '../../../lib/utils'
import { tempId, type ChecklistDraft } from './types'

export interface ChecklistSectionProps {
  items: ChecklistDraft[]
  onChange: (items: ChecklistDraft[]) => void
}

/**
 * Draft checklist.
 *
 * Items are local until the task row exists, so there is nothing to tick yet —
 * the checkbox is rendered disabled to show the shape without implying a state
 * that cannot be saved. Once the task is created, the detail panel owns the
 * real checklist with working toggles.
 */
export function ChecklistSection({ items, onChange }: ChecklistSectionProps) {
  const [open, setOpen] = useState(true)
  const [value, setValue] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const dragIndex = useRef<number | null>(null)

  const add = () => {
    const t = value.trim()
    if (!t) return
    onChange([...items, { tempId: tempId(), title: t }])
    setValue('')   // stay focused so several items can be typed in a row
  }

  const rename = (id: string, title: string) =>
    onChange(items.map(i => (i.tempId === id ? { ...i, title } : i)))

  const onDrop = (to: number) => {
    const from = dragIndex.current
    dragIndex.current = null
    if (from === null || from === to) return
    const next = [...items]
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved)
    onChange(next)
  }

  return (
    <section className="border-t border-slate-100 pt-4 dark:border-slate-700">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        className="flex w-full items-center gap-2 text-left"
      >
        <ListChecks className="h-4 w-4 text-brand-600 dark:text-brand-400" aria-hidden="true" />
        <span className="font-bold text-slate-900 dark:text-slate-100">Checklist</span>
        {items.length > 0 && (
          <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700 dark:bg-brand-950/50 dark:text-brand-300">
            {items.length}
          </span>
        )}
        <ChevronDown
          className={cn('ml-auto h-4 w-4 text-slate-400 transition-transform', open && 'rotate-180')}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div className="mt-3 space-y-1">
          <div className="flex items-center gap-2">
            <input
              value={value}
              onChange={e => setValue(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); add() } }}
              placeholder="Type and Hit Enter or click Send"
              aria-label="Add a checklist item"
              className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none
                         placeholder:text-slate-400 focus-visible:border-brand-500
                         dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
            />
            <button
              type="button"
              onClick={add}
              disabled={!value.trim()}
              aria-label="Add checklist item"
              className="rounded-lg p-2 text-brand-600 hover:bg-brand-50 disabled:opacity-40 dark:text-brand-400 dark:hover:bg-brand-950/40"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {items.map((item, i) => (
            <div
              key={item.tempId}
              draggable
              onDragStart={() => { dragIndex.current = i }}
              onDragOver={e => e.preventDefault()}
              onDrop={() => onDrop(i)}
              className="group flex items-center gap-2 rounded-lg px-1 py-1.5 hover:bg-slate-50 dark:hover:bg-slate-700/50"
            >
              <GripVertical className="h-4 w-4 shrink-0 cursor-grab text-slate-300 dark:text-slate-600" aria-hidden="true" />
              <input
                type="checkbox"
                disabled
                title="Available once the task is created"
                className="rounded border-slate-300 opacity-50"
              />
              {editingId === item.tempId ? (
                <input
                  ref={el => el?.focus()}
                  value={item.title}
                  onChange={e => rename(item.tempId, e.target.value)}
                  onBlur={() => setEditingId(null)}
                  onKeyDown={e => { if (e.key === 'Enter' || e.key === 'Escape') setEditingId(null) }}
                  aria-label={`Rename ${item.title}`}
                  className="flex-1 rounded border border-brand-400 bg-white px-1.5 py-0.5 text-sm dark:bg-slate-900 dark:text-slate-100"
                />
              ) : (
                <span className="flex-1 truncate text-sm text-slate-700 dark:text-slate-200">{item.title}</span>
              )}
              <button
                type="button"
                onClick={() => setEditingId(item.tempId)}
                aria-label={`Rename ${item.title}`}
                className="rounded p-1 text-slate-400 opacity-0 hover:bg-slate-100 group-hover:opacity-100 focus-visible:opacity-100 dark:hover:bg-slate-600"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onChange(items.filter(x => x.tempId !== item.tempId))}
                aria-label={`Remove ${item.title}`}
                className="rounded p-1 text-red-500 opacity-0 hover:bg-red-50 group-hover:opacity-100 focus-visible:opacity-100 dark:hover:bg-red-950/40"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
