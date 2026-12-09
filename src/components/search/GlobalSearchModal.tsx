import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Search, Calendar, CheckSquare, FolderKanban, User, Store, X, Loader2,
} from 'lucide-react'
import { cn } from '../../lib/utils'
import { useGlobalSearch, useRecentSearches } from '../../hooks/useGlobalSearch'
import type { SearchEntityType, SearchResult } from '../../services/search'

export interface GlobalSearchModalProps {
  open: boolean
  onClose: () => void
}

const GROUP_ORDER: SearchEntityType[] = ['event', 'task', 'project', 'staff', 'vendor']

const GROUP_LABEL: Record<SearchEntityType, string> = {
  event: 'Events',
  task: 'Tasks',
  project: 'Projects',
  staff: 'Staff',
  vendor: 'Vendors',
}

const TYPE_ICON: Record<SearchEntityType, typeof Calendar> = {
  event: Calendar,
  task: CheckSquare,
  project: FolderKanban,
  staff: User,
  vendor: Store,
}

function ResultIcon({ result }: { result: SearchResult }) {
  const Icon = TYPE_ICON[result.type] ?? Calendar
  return <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
}

/**
 * Cmd+K / Ctrl+K command palette. Lighter than the standard `Modal` — no
 * header chrome, anchored near the top like Spotlight/Linear, built to be
 * opened and dismissed in a single fluid motion rather than read top to
 * bottom like a form.
 *
 * Focus trap and Escape handling follow the pattern established in
 * `composer/Popover.tsx`: focus moves in on open, Tab cycles within the
 * panel, Escape (and backdrop click) returns focus to the trigger.
 */
export function GlobalSearchModal({ open, onClose }: GlobalSearchModalProps) {
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const panelRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()

  const { results, isLoading } = useGlobalSearch(query)
  const { recent, addRecent, clearRecent } = useRecentSearches()

  // Flattened, ordered list — this is what arrow-key navigation walks across
  // group boundaries, and what Enter resolves against.
  const flat = useMemo(() => {
    const byGroup = new Map<SearchEntityType, SearchResult[]>()
    for (const r of results) {
      if (!byGroup.has(r.type)) byGroup.set(r.type, [])
      byGroup.get(r.type)!.push(r)
    }
    const ordered: SearchResult[] = []
    for (const type of GROUP_ORDER) {
      const group = byGroup.get(type)
      if (group?.length) ordered.push(...group)
    }
    return { ordered, byGroup }
  }, [results])

  // Reset the draft state every time the palette opens, and move focus in.
  useEffect(() => {
    if (!open) return
    setQuery('')
    setActiveIndex(0)

    const trigger = document.activeElement as HTMLElement | null
    const id = window.setTimeout(() => {
      panelRef.current?.querySelector<HTMLElement>('input')?.focus()
    }, 0)

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose()
        trigger?.focus()
        return
      }
      if (e.key !== 'Tab' || !panelRef.current) return
      const focusables = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(
          'input, button, [tabindex]:not([tabindex="-1"])',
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

    document.addEventListener('keydown', onKeyDown, true)
    return () => {
      window.clearTimeout(id)
      document.removeEventListener('keydown', onKeyDown, true)
    }
  }, [open, onClose])

  // Clamp the highlighted index whenever the result set changes shape.
  useEffect(() => {
    setActiveIndex(0)
  }, [query])

  function go(result: SearchResult) {
    addRecent(query)
    onClose()
    navigate(result.path)
  }

  function onInputKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!flat.ordered.length) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex(i => (i + 1) % flat.ordered.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex(i => (i - 1 + flat.ordered.length) % flat.ordered.length)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const chosen = flat.ordered[activeIndex]
      if (chosen) go(chosen)
    }
  }

  // Keep the highlighted row visible as arrow keys move past the fold.
  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-row-index="${activeIndex}"]`)
    el?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex])

  if (!open) return null

  const showRecent = query.trim().length === 0
  const showEmpty = !showRecent && !isLoading && query.trim().length >= 2 && flat.ordered.length === 0

  let rowCursor = -1

  return (
    // Backdrop: mouse convenience only. Escape (handled above) and the close
    // button are the keyboard paths — see Modal.tsx for the same reasoning.
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-4 pt-16 sm:pt-24"
      style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(2px)' }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Global search"
        className={cn(
          'w-full max-w-xl bg-white dark:bg-slate-800 rounded-2xl shadow-2xl',
          'border border-slate-200 dark:border-slate-700 overflow-hidden',
          'flex flex-col max-h-[70vh] sm:max-h-[32rem]',
        )}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-100 dark:border-slate-700 shrink-0">
          <Search className="w-5 h-5 text-slate-400 shrink-0" aria-hidden="true" />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={onInputKeyDown}
            placeholder="Search events, tasks, staff, vendors…"
            aria-label="Global search"
            aria-activedescendant={flat.ordered[activeIndex] ? `search-row-${flat.ordered[activeIndex].id}` : undefined}
            aria-expanded={flat.ordered.length > 0}
            role="combobox"
            aria-controls="global-search-results"
            autoComplete="off"
            className="flex-1 bg-transparent text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 outline-none"
          />
          {isLoading && <Loader2 className="w-4 h-4 text-slate-400 animate-spin shrink-0" aria-hidden="true" />}
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 shrink-0"
            aria-label="Close search"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div id="global-search-results" ref={listRef} className="overflow-y-auto flex-1 py-2">
          {showRecent && (
            <div>
              <div className="flex items-center justify-between px-4 pt-1 pb-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Recent searches
                </span>
                {recent.length > 0 && (
                  <button
                    onClick={clearRecent}
                    className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    Clear
                  </button>
                )}
              </div>
              {recent.length === 0 ? (
                <p className="px-4 py-6 text-center text-sm text-slate-400 dark:text-slate-500">
                  Start typing to search across events, tasks, staff and vendors.
                </p>
              ) : (
                <div className="px-2">
                  {recent.map(r => (
                    <button
                      key={r}
                      onClick={() => setQuery(r)}
                      className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
                    >
                      <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                      <span className="truncate">{r}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {!showRecent && showEmpty && (
            <p className="px-4 py-8 text-center text-sm text-slate-400 dark:text-slate-500">
              No results for &ldquo;{query}&rdquo;
            </p>
          )}

          {!showRecent && GROUP_ORDER.map(type => {
            const group = flat.byGroup.get(type)
            if (!group?.length) return null
            return (
              <div key={type} className="mb-1">
                <div className="px-4 pt-2 pb-1">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    {GROUP_LABEL[type]}
                  </span>
                </div>
                <div className="px-2">
                  {group.map(result => {
                    rowCursor += 1
                    const index = rowCursor
                    const active = index === activeIndex
                    return (
                      <button
                        key={result.id}
                        id={`search-row-${result.id}`}
                        data-row-index={index}
                        role="option"
                        aria-selected={active}
                        onMouseEnter={() => setActiveIndex(index)}
                        onClick={() => go(result)}
                        className={cn(
                          'w-full flex items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors',
                          active
                            ? 'bg-brand-50 dark:bg-brand-950/40'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-700/50',
                        )}
                      >
                        <span className={cn(
                          'shrink-0',
                          active ? 'text-brand-600 dark:text-brand-400' : 'text-slate-400',
                        )}>
                          <ResultIcon result={result} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                            {result.title}
                          </span>
                          {result.subtitle && (
                            <span className="block text-xs text-slate-500 dark:text-slate-400 truncate">
                              {result.subtitle}
                            </span>
                          )}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
