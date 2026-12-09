import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, Folder, FolderOpen, ListChecks } from 'lucide-react'
import { cn } from '../../lib/utils'
import { Modal } from '../ui/Modal'
import { useTaskTemplates } from '../../hooks/useTaskTemplates'
import { useTaskCategories } from '../../hooks/useTaskAdmin'
import type { TaskTemplate, TaskTemplateItem, TaskCategory, Priority } from '../../types'
// TaskDraftSeed is the looser input shape: raw priority strings and checklist
// rows without a local key, which is what a template actually holds.
import type { TaskDraftSeed } from './composer/types'

export interface TaskTemplatePickerModalProps {
  open: boolean
  onClose: () => void
  /** Receives a draft built from the chosen template. */
  onPick: (draft: TaskDraftSeed) => void
}

type ChecklistFilter = 'any' | 'with' | 'without'

const ALL_CATEGORIES = '__all__'

const PRIORITY_PILL: Record<string, string> = {
  critical: 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300',
  high: 'bg-orange-50 text-orange-700 dark:bg-orange-950 dark:text-orange-300',
  medium: 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
  low: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
}

function itemsOf(t: TaskTemplate): TaskTemplateItem[] {
  return t.task_template_items ?? []
}

/**
 * A template's effective priority is the highest one any of its steps carries —
 * the template itself has no priority column.
 */
const PRIORITY_RANK: Priority[] = ['low', 'medium', 'high', 'critical']
function priorityOf(t: TaskTemplate): Priority | null {
  const ranks = itemsOf(t)
    .map(i => PRIORITY_RANK.indexOf(i.priority as Priority))
    .filter(r => r >= 0)
  if (!ranks.length) return null
  return PRIORITY_RANK[Math.max(...ranks)]
}

export function TaskTemplatePickerModal({ open, onClose, onPick }: TaskTemplatePickerModalProps) {
  const { data: templates = [], isLoading } = useTaskTemplates()
  const { data: categories = [] } = useTaskCategories()

  const [categoryId, setCategoryId] = useState<string>(ALL_CATEGORIES)
  const [categorySearch, setCategorySearch] = useState('')
  const [templateSearch, setTemplateSearch] = useState('')
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [checklistFilter, setChecklistFilter] = useState<ChecklistFilter>('any')

  const visibleCategories = useMemo(() => {
    const q = categorySearch.trim().toLowerCase()
    const list = categories as TaskCategory[]
    return q ? list.filter(c => c.name.toLowerCase().includes(q)) : list
  }, [categories, categorySearch])

  const selectedCategory = (categories as TaskCategory[]).find(c => c.id === categoryId)

  const filtered = useMemo(() => {
    const q = templateSearch.trim().toLowerCase()
    return (templates as TaskTemplate[]).filter(t => {
      if (q && !t.name.toLowerCase().includes(q)) return false

      // Templates carry `program`, not a category id, so match on the name.
      if (categoryId !== ALL_CATEGORIES) {
        const name = selectedCategory?.name?.toLowerCase()
        if (!name || (t.program ?? '').toLowerCase() !== name) return false
      }

      if (priorityFilter !== 'all' && priorityOf(t) !== priorityFilter) return false

      const hasItems = itemsOf(t).length > 0
      if (checklistFilter === 'with' && !hasItems) return false
      if (checklistFilter === 'without' && hasItems) return false

      return true
    })
  }, [templates, templateSearch, categoryId, selectedCategory, priorityFilter, checklistFilter])

  const pick = (t: TaskTemplate) => {
    const items = [...itemsOf(t)].sort((a, b) => a.sort_order - b.sort_order)
    onPick({
      title: t.name,
      description: t.description ?? '',
      priority: priorityOf(t) ?? 'medium',
      // The template's steps become the new task's checklist.
      checklist: items.map(i => ({ tempId: crypto.randomUUID(), title: i.title })),
    })
    onClose()
  }

  const selectClass =
    'px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 ' +
    'dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200'

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add Task From Template"
      subtitle="Pick a category and template to auto-fill the task form."
      size="lg"
    >
      <div className="flex flex-col lg:flex-row gap-5 -m-2">

        {/* Categories */}
        <aside className="lg:w-[260px] shrink-0 lg:border-r lg:border-slate-100 dark:lg:border-slate-700 lg:pr-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">
            Categories
          </p>
          <div className="relative mb-3">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" aria-hidden="true" />
            <input
              value={categorySearch}
              onChange={e => setCategorySearch(e.target.value)}
              placeholder="Search categories..."
              aria-label="Search categories"
              className="input pl-9"
            />
          </div>

          <div className="flex flex-row lg:flex-col gap-1 overflow-x-auto lg:overflow-x-visible lg:max-h-72 lg:overflow-y-auto scrollbar-hide">
            <button
              onClick={() => setCategoryId(ALL_CATEGORIES)}
              className={cn(
                'flex items-center gap-2 px-3 py-2 rounded-lg text-sm whitespace-nowrap transition-colors',
                categoryId === ALL_CATEGORIES
                  ? 'bg-brand-50 text-brand-700 font-semibold dark:bg-brand-950/40 dark:text-brand-300'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700',
              )}
            >
              <Folder className="w-4 h-4 shrink-0" aria-hidden="true" /> All categories
            </button>

            {visibleCategories.map(c => (
              <button
                key={c.id}
                onClick={() => setCategoryId(c.id)}
                className={cn(
                  'flex items-center gap-2 px-3 py-2 rounded-lg text-sm whitespace-nowrap transition-colors',
                  categoryId === c.id
                    ? 'bg-brand-50 text-brand-700 font-semibold dark:bg-brand-950/40 dark:text-brand-300'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700',
                )}
              >
                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: c.color }} />
                {c.name}
              </button>
            ))}

            {visibleCategories.length === 0 && (
              <p className="px-3 py-2 text-sm text-slate-400 dark:text-slate-500">No categories found</p>
            )}
          </div>
        </aside>

        {/* Templates */}
        <section className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-3">
            <FolderOpen className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
            <span className="font-bold text-slate-900 dark:text-slate-100">
              {selectedCategory?.name ?? 'All categories'}
            </span>
            <span className="text-sm text-slate-400">
              {filtered.length} template{filtered.length === 1 ? '' : 's'}
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap mb-4">
            <div className="relative flex-1 min-w-[12rem]">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" aria-hidden="true" />
              <input
                value={templateSearch}
                onChange={e => setTemplateSearch(e.target.value)}
                placeholder="Search by template title..."
                aria-label="Search by template title"
                className="input pl-9"
              />
            </div>
            <select
              value={priorityFilter}
              onChange={e => setPriorityFilter(e.target.value)}
              aria-label="Filter by priority"
              className={selectClass}
            >
              <option value="all">All Priorities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
            <select
              value={checklistFilter}
              onChange={e => setChecklistFilter(e.target.value as ChecklistFilter)}
              aria-label="Filter by checklist"
              className={selectClass}
            >
              <option value="any">Any checklist</option>
              <option value="with">With checklist</option>
              <option value="without">Without checklist</option>
            </select>
          </div>

          {isLoading && (
            <p className="py-16 text-center text-sm text-slate-400">Loading templates…</p>
          )}

          {!isLoading && filtered.length === 0 && (
            <div className="py-16 text-center">
              <span className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center mx-auto mb-3">
                <Search className="w-5 h-5 text-slate-400" aria-hidden="true" />
              </span>
              <p className="font-semibold text-slate-700 dark:text-slate-200">No templates found</p>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                Configure templates for this category in{' '}
                <Link to="/tasks/templates" onClick={onClose} className="text-brand-600 hover:underline dark:text-brand-400">
                  settings
                </Link>
                .
              </p>
            </div>
          )}

          {!isLoading && filtered.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-80 overflow-y-auto pr-1">
              {filtered.map(t => {
                const count = itemsOf(t).length
                const prio = priorityOf(t)
                return (
                  <button
                    key={t.id}
                    onClick={() => pick(t)}
                    className="text-left rounded-xl border border-slate-200 bg-white p-4 min-w-0 transition-all hover:border-brand-300 hover:bg-brand-50/40 hover:-translate-y-0.5 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-brand-700 dark:hover:bg-brand-950/20"
                  >
                    <span className="block text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                      {t.name}
                    </span>
                    {t.description && (
                      <span className="block text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                        {t.description}
                      </span>
                    )}
                    <span className="flex items-center gap-2 flex-wrap mt-2.5">
                      {t.program && (
                        <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300">
                          {t.program}
                        </span>
                      )}
                      {prio && (
                        <span className={cn('text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded', PRIORITY_PILL[prio])}>
                          {prio}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                        <ListChecks className="w-3.5 h-3.5" aria-hidden="true" />
                        {count} step{count === 1 ? '' : 's'}
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>
          )}
        </section>
      </div>
    </Modal>
  )
}
