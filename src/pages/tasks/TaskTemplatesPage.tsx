import { useId, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Plus, Loader2, ClipboardList, Trash2, Pencil, ChevronDown, ChevronUp, Check, X,
  Search, Sparkles, FileText, FolderTree, ListChecks, Tag, Repeat2, Play,
} from 'lucide-react'
import toast from 'react-hot-toast'

import { Header } from '../../components/layout/Header'
import { Modal } from '../../components/ui/Modal'
import { PageHeaderCard } from '../../components/ui/PageHeaderCard'
import { StatTiles, type StatTile } from '../../components/ui/StatTiles'
import { useRole } from '../../hooks/useRole'
import {
  useTaskTemplates, useCreateTaskTemplate, useUpdateTaskTemplate,
  useDeleteTaskTemplate, useAddTaskTemplateItem,
  useUpdateTaskTemplateItem, useDeleteTaskTemplateItem,
  useApplyTaskTemplate,
} from '../../hooks/useTaskTemplates'
import type { TaskTemplate, TaskTemplateItem } from '../../types'
import { cn } from '../../lib/utils'

const PROGRAMS = ['BOSS', 'UBM', 'MSGB', 'VK-M', 'Generic']
const CATEGORIES = ['logistics', 'setup', 'coordination', 'technical', 'catering', 'decoration', 'security', 'hospitality', 'documentation', 'other']
const PRIORITIES = ['critical', 'high', 'medium', 'low']
const ROLES = ['event_manager', 'office_staff', 'onsite_staff', 'procurement_staff']

function priorityBadge(p: string) {
  const map: Record<string, string> = {
    critical: 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300',
    high: 'bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300',
    medium: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
    low: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
  }
  return map[p] ?? map.low
}

/* ── Item row (inline edit) ─────────────────────────────────────── */

function TemplateItemRow({ item, canEdit, onDelete }: {
  item: TaskTemplateItem
  canEdit: boolean
  onDelete: (id: string) => void
}) {
  const [editing, setEditing] = useState(false)
  const [title, setTitle] = useState(item.title)
  const [category, setCategory] = useState(item.category)
  const [priority, setPriority] = useState(item.priority)
  const [daysBeforeEvent, setDaysBeforeEvent] = useState<string>(
    item.days_before_event != null ? String(item.days_before_event) : ''
  )
  const [defaultRole, setDefaultRole] = useState(item.default_role ?? '')
  const updateItem = useUpdateTaskTemplateItem()

  function save() {
    if (!title.trim()) return
    updateItem.mutate({
      id: item.id,
      title: title.trim(),
      category,
      priority,
      days_before_event: daysBeforeEvent !== '' ? Number(daysBeforeEvent) : undefined,
      default_role: defaultRole || undefined,
    })
    setEditing(false)
  }

  if (!editing) {
    return (
      <div className="flex items-center gap-3 px-4 py-2.5 border-b last:border-0 border-slate-50 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/40 group">
        <div className="flex-1 min-w-0">
          <span className="text-sm font-medium text-slate-800 dark:text-slate-200">{item.title}</span>
          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
            <span className="text-[10px] text-slate-500 dark:text-slate-400 capitalize bg-slate-100 dark:bg-slate-700 px-1.5 rounded">{item.category}</span>
            <span className={cn('text-[10px] px-1.5 rounded capitalize', priorityBadge(item.priority))}>{item.priority}</span>
            {item.days_before_event != null && (
              <span className="text-[10px] text-slate-400 dark:text-slate-500">{item.days_before_event}d before event</span>
            )}
            {item.default_role && (
              <span className="text-[10px] text-slate-400 dark:text-slate-500 capitalize">{item.default_role.replace('_', ' ')}</span>
            )}
          </div>
        </div>
        {canEdit && (
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button onClick={() => setEditing(true)} className="btn btn-ghost btn-sm p-1.5" title="Edit step">
              <Pencil className="w-3.5 h-3.5 text-slate-400" />
            </button>
            <button onClick={() => onDelete(item.id)} className="btn btn-ghost btn-sm p-1.5" title="Delete step">
              <Trash2 className="w-3.5 h-3.5 text-red-400" />
            </button>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 flex flex-col gap-2">
      <input value={title} onChange={e => setTitle(e.target.value)} className="input text-sm" placeholder="Task title" ref={el => el?.focus()} />
      <div className="flex gap-2 flex-wrap">
        <select value={category} onChange={e => setCategory(e.target.value)} className="input text-xs flex-1 min-w-[120px]">
          {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={priority} onChange={e => setPriority(e.target.value)} className="input text-xs flex-1 min-w-[100px]">
          {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        <input
          type="number" min={0} value={daysBeforeEvent}
          onChange={e => setDaysBeforeEvent(e.target.value)}
          placeholder="Days before event" className="input text-xs w-36"
        />
        <select value={defaultRole} onChange={e => setDefaultRole(e.target.value)} className="input text-xs flex-1 min-w-[140px]">
          <option value="">Role (optional)</option>
          {ROLES.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="flex gap-2">
        <button onClick={save} disabled={updateItem.isPending} className="btn btn-primary btn-sm">
          <Check className="w-3.5 h-3.5" /> Save
        </button>
        <button onClick={() => setEditing(false)} className="btn btn-secondary btn-sm">
          <X className="w-3.5 h-3.5" /> Cancel
        </button>
      </div>
    </div>
  )
}

/* ── Template card ──────────────────────────────────────────────── */

function TemplateCard({ tpl, canEdit }: { tpl: TaskTemplate; canEdit: boolean }) {
  const [expanded, setExpanded] = useState(false)
  const [showAddItem, setShowAddItem] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newCategory, setNewCategory] = useState('logistics')
  const [newPriority, setNewPriority] = useState('medium')
  const [newDays, setNewDays] = useState('')
  const [newRole, setNewRole] = useState('')
  const [editingMeta, setEditingMeta] = useState(false)
  const [metaName, setMetaName] = useState(tpl.name)
  const [metaProgram, setMetaProgram] = useState(tpl.program ?? '')

  const addItem = useAddTaskTemplateItem()
  const deleteItem = useDeleteTaskTemplateItem()
  const deleteTpl = useDeleteTaskTemplate()
  const updateTpl = useUpdateTaskTemplate()
  const applyTpl = useApplyTaskTemplate()

  const items = tpl.task_template_items ?? []

  function handleAddItem() {
    if (!newTitle.trim()) return
    addItem.mutate({
      template_id: tpl.id,
      title: newTitle.trim(),
      category: newCategory,
      priority: newPriority,
      days_before_event: newDays !== '' ? Number(newDays) : undefined,
      default_role: newRole || undefined,
      sort_order: items.length,
    }, {
      onSuccess: () => {
        setNewTitle(''); setNewDays(''); setNewRole('')
        setShowAddItem(false)
        toast.success('Step added')
      },
    })
  }

  function saveMeta() {
    if (!metaName.trim()) return
    updateTpl.mutate({ id: tpl.id, name: metaName.trim(), program: metaProgram || undefined })
    setEditingMeta(false)
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 dark:bg-slate-800 dark:border-slate-700 overflow-hidden">
      <div className="flex items-start gap-3 p-4">
        <span className="w-9 h-9 rounded-lg bg-brand-50 dark:bg-brand-950 flex items-center justify-center shrink-0">
          <ClipboardList className="w-4 h-4 text-brand-600 dark:text-brand-400" />
        </span>

        <div className="flex-1 min-w-0">
          {editingMeta ? (
            <div className="flex items-center gap-2 flex-wrap">
              <input value={metaName} onChange={e => setMetaName(e.target.value)} className="input text-sm h-8 w-44" ref={el => el?.focus()} />
              <select value={metaProgram} onChange={e => setMetaProgram(e.target.value)} className="input text-sm h-8">
                <option value="">Generic</option>
                {PROGRAMS.filter(p => p !== 'Generic').map(p => <option key={p} value={p}>{p}</option>)}
              </select>
              <button onClick={saveMeta} aria-label="Save template details" className="btn btn-primary btn-sm h-8"><Check className="w-3.5 h-3.5" aria-hidden="true" /></button>
              <button onClick={() => setEditingMeta(false)} aria-label="Cancel editing template details" className="btn btn-secondary btn-sm h-8"><X className="w-3.5 h-3.5" aria-hidden="true" /></button>
            </div>
          ) : (
            <>
              <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">{tpl.name}</p>
              <div className="flex items-center gap-2 mt-1 flex-wrap">
                <span className="text-[10px] font-semibold uppercase tracking-wider bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300 px-2 py-0.5 rounded-full">
                  {tpl.program || 'Generic'}
                </span>
                <span className="text-xs text-slate-400 dark:text-slate-500">{items.length} steps</span>
              </div>
            </>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => {
              applyTpl.mutate(tpl, {
                onSuccess: () => toast.success(`Template "${tpl.name}" applied — task created`),
                onError: (e: any) => toast.error(e?.message || 'Failed to apply template'),
              })
            }}
            disabled={applyTpl.isPending}
            className="btn btn-ghost btn-sm p-1.5" title="Apply template — create task"
          >
            {applyTpl.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin text-brand-500" /> : <Play className="w-3.5 h-3.5 text-green-500" />}
          </button>
          {canEdit && !editingMeta && (
            <>
              <button onClick={() => setEditingMeta(true)} className="btn btn-ghost btn-sm p-1.5" title="Rename">
                <Pencil className="w-3.5 h-3.5 text-slate-400" />
              </button>
              <button
                onClick={() => { if (confirm(`Delete template "${tpl.name}"?`)) deleteTpl.mutate(tpl.id) }}
                className="btn btn-ghost btn-sm p-1.5" title="Delete template"
              >
                <Trash2 className="w-3.5 h-3.5 text-red-400" />
              </button>
            </>
          )}
          <button onClick={() => setExpanded(v => !v)} className="btn btn-ghost btn-sm p-1.5" title={expanded ? 'Collapse' : 'Expand'}>
            {expanded ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="border-t border-slate-100 dark:border-slate-700">
          {items.length === 0 && !showAddItem && (
            <p className="text-xs text-slate-400 dark:text-slate-500 text-center py-5">No steps yet — add the first one</p>
          )}

          {items.slice().sort((a, b) => a.sort_order - b.sort_order).map(item => (
            <TemplateItemRow key={item.id} item={item} canEdit={canEdit} onDelete={id => deleteItem.mutate(id)} />
          ))}

          {canEdit && (
            <div className="px-4 py-3 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-100 dark:border-slate-700">
              {!showAddItem ? (
                <button onClick={() => setShowAddItem(true)} className="flex items-center gap-1.5 text-xs text-brand-600 dark:text-brand-400 font-semibold hover:underline">
                  <Plus className="w-3.5 h-3.5" /> Add step
                </button>
              ) : (
                <div className="flex flex-col gap-2">
                  <input
                    value={newTitle} onChange={e => setNewTitle(e.target.value)}
                    placeholder="Step title" className="input text-sm" ref={el => el?.focus()}
                    onKeyDown={e => { if (e.key === 'Enter') handleAddItem() }}
                  />
                  <div className="flex gap-2 flex-wrap">
                    <select value={newCategory} onChange={e => setNewCategory(e.target.value)} className="input text-xs flex-1 min-w-[120px]">
                      {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                    <select value={newPriority} onChange={e => setNewPriority(e.target.value)} className="input text-xs flex-1 min-w-[100px]">
                      {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
                    </select>
                    <input
                      type="number" min={0} value={newDays} onChange={e => setNewDays(e.target.value)}
                      placeholder="Days before event" className="input text-xs w-36"
                    />
                    <select value={newRole} onChange={e => setNewRole(e.target.value)} className="input text-xs flex-1 min-w-[140px]">
                      <option value="">Role (optional)</option>
                      {ROLES.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={handleAddItem} disabled={addItem.isPending} className="btn btn-primary btn-sm">
                      <Check className="w-3.5 h-3.5" /> Add
                    </button>
                    <button onClick={() => { setShowAddItem(false); setNewTitle('') }} className="btn btn-secondary btn-sm">Cancel</button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/* ── Create modal ───────────────────────────────────────────────── */

interface DraftStep { key: string; title: string; category: string; priority: string }

function CreateTemplateModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const uid = useId()
  const createTpl = useCreateTaskTemplate()
  const addItem = useAddTaskTemplateItem()

  const [name, setName] = useState('')
  const [program, setProgram] = useState('')
  const [priority, setPriority] = useState('medium')
  const [steps, setSteps] = useState<DraftStep[]>([])
  const [saving, setSaving] = useState(false)

  function reset() {
    setName(''); setProgram(''); setPriority('medium'); setSteps([]); setSaving(false)
  }

  function addStep() {
    setSteps(s => [...s, { key: crypto.randomUUID(), title: '', category: 'logistics', priority }])
  }

  function patchStep(key: string, patch: Partial<DraftStep>) {
    setSteps(s => s.map(st => (st.key === key ? { ...st, ...patch } : st)))
  }

  async function submit() {
    if (!name.trim()) return
    setSaving(true)
    try {
      const tpl = await createTpl.mutateAsync({ name: name.trim(), program: program || undefined })
      const valid = steps.filter(s => s.title.trim())
      for (let i = 0; i < valid.length; i++) {
        await addItem.mutateAsync({
          template_id: tpl.id,
          title: valid[i].title.trim(),
          category: valid[i].category,
          priority: valid[i].priority,
          sort_order: i,
        })
      }
      reset()
      onClose()
    } catch {
      setSaving(false)
    }
  }

  return (
    <Modal open={open} onClose={() => { reset(); onClose() }} title="Create Template" subtitle="Define a reusable task structure" size="lg">
      <div className="flex flex-col gap-4 p-4">
        <div>
          <label htmlFor={`${uid}-name`} className="label">Template name *</label>
          <input
            id={`${uid}-name`}
            value={name} onChange={e => setName(e.target.value)} ref={el => el?.focus()}
            placeholder="e.g. BOSS Standard Prep" className="input"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor={`${uid}-program`} className="label">Category / Program</label>
            <select id={`${uid}-program`} value={program} onChange={e => setProgram(e.target.value)} className="input">
              <option value="">Generic (all programs)</option>
              {PROGRAMS.filter(p => p !== 'Generic').map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor={`${uid}-priority`} className="label">Default step priority</label>
            <select id={`${uid}-priority`} value={priority} onChange={e => setPriority(e.target.value)} className="input">
              {PRIORITIES.map(p => <option key={p} value={p} className="capitalize">{p}</option>)}
            </select>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            {/* Heads a repeatable list, not one control — a <label> here would
                name nothing. */}
            <span className="label mb-0">Checklist steps</span>
            <button onClick={addStep} className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline inline-flex items-center gap-1">
              <Plus className="w-3.5 h-3.5" /> Add step
            </button>
          </div>

          {steps.length === 0 ? (
            <p className="text-xs text-slate-400 dark:text-slate-500 border border-dashed border-slate-200 dark:border-slate-600 rounded-lg py-6 text-center">
              No steps yet. Templates can be created empty and filled in later.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {steps.map((s, i) => (
                <div key={s.key} className="flex gap-2 items-start">
                  <span className="text-xs text-slate-400 w-5 pt-2.5 shrink-0">{i + 1}.</span>
                  <input
                    value={s.title} onChange={e => patchStep(s.key, { title: e.target.value })}
                    placeholder="Step title" className="input text-sm flex-1 min-w-0"
                  />
                  <select value={s.category} onChange={e => patchStep(s.key, { category: e.target.value })} className="input text-xs w-32 shrink-0">
                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <select value={s.priority} onChange={e => patchStep(s.key, { priority: e.target.value })} className="input text-xs w-24 shrink-0">
                    {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                  <button
                    onClick={() => setSteps(st => st.filter(x => x.key !== s.key))}
                    className="btn btn-ghost btn-sm p-2 shrink-0" title="Remove step"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-red-400" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex gap-2 justify-end pt-2 border-t border-slate-100 dark:border-slate-700">
          <button onClick={() => { reset(); onClose() }} className="btn btn-secondary">Cancel</button>
          <button onClick={submit} disabled={!name.trim() || saving} className="btn btn-primary">
            {saving ? <><Loader2 className="w-4 h-4 animate-spin" /> Creating…</> : 'Create Template'}
          </button>
        </div>
      </div>
    </Modal>
  )
}

/* ── Page ───────────────────────────────────────────────────────── */

type Tab = 'templates' | 'repeated'

export function TaskTemplatesPage() {
  const navigate = useNavigate()
  const { isAdmin } = useRole()
  const { data: templates = [], isLoading } = useTaskTemplates()

  const [tab, setTab] = useState<Tab>('templates')
  const [showCreate, setShowCreate] = useState(false)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')
  const [priority, setPriority] = useState('all')

  const categoryOptions = useMemo(() => {
    const set = new Set(templates.map(t => t.program || 'Generic'))
    return Array.from(set).sort()
  }, [templates])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return templates.filter(t => {
      if (q && !t.name.toLowerCase().includes(q)) return false
      if (category !== 'all' && (t.program || 'Generic') !== category) return false
      if (priority !== 'all' && !(t.task_template_items ?? []).some(i => i.priority === priority)) return false
      return true
    })
  }, [templates, query, category, priority])

  const stats: StatTile[] = [
    {
      id: 'total', label: 'Total templates', value: templates.length,
      accent: 'Live', accentTone: 'blue', caption: 'Configured templates', icon: FileText,
    },
    {
      id: 'category', label: 'With category', value: templates.filter(t => !!t.program).length,
      accent: 'Grouped', accentTone: 'green', caption: 'Assigned to a category', icon: FolderTree,
    },
    {
      id: 'checklist', label: 'With checklist', value: templates.filter(t => (t.task_template_items ?? []).length > 0).length,
      accent: 'Detailed', accentTone: 'amber', caption: 'Include task steps', icon: ListChecks,
    },
    // TODO: no tag entity on task templates yet — wire once workspace tags land.
    {
      id: 'tags', label: 'With tags', value: 0,
      accent: 'Tagged', accentTone: 'purple', caption: 'Categorized templates', icon: Tag,
    },
  ]

  const createButton = (
    <button onClick={() => setShowCreate(true)} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold transition-colors">
      <Plus className="w-4 h-4" /> Create Template
    </button>
  )

  return (
    <>
      <Header title="Task Templates" />

      <main className="p-4 md:p-6 flex flex-col gap-5 max-w-[1600px] w-full mx-auto">

        {/* TODO: wire to the workspace onboarding flow */}
        <button className="self-start text-sm font-semibold text-brand-600 dark:text-brand-400 hover:underline">
          ← Continue workspace setup
        </button>

        {/* Tabs */}
        <div className="flex items-center gap-6 border-b border-slate-200 dark:border-slate-700">
          {([['templates', 'Task Templates'], ['repeated', 'Repeated Templates']] as const).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={cn(
                'pb-2.5 text-sm font-semibold border-b-2 -mb-px transition-colors',
                tab === key
                  ? 'border-brand-600 text-brand-600 dark:text-brand-400'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200',
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'repeated' ? (
          <div className="bg-white rounded-2xl border border-slate-200 dark:bg-slate-800 dark:border-slate-700 p-12 text-center">
            <span className="w-12 h-12 rounded-xl bg-brand-50 dark:bg-brand-950 flex items-center justify-center mx-auto mb-3">
              <Repeat2 className="w-5 h-5 text-brand-600 dark:text-brand-400" />
            </span>
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100">Repeated templates are managed under Repeated Tasks.</p>
            <button
              onClick={() => navigate('/tasks/repeated')}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold transition-colors"
            >
              Open Repeated Tasks
            </button>
          </div>
        ) : (
          <>
            <PageHeaderCard
              title="Task Templates"
              description="Create and apply reusable templates to quickly build structured tasks with predefined checklists, tags, and priorities."
              icon={ClipboardList}
              onTour={() => {}}
              actions={isAdmin() ? createButton : undefined}
            />

            <StatTiles stats={stats} />

            {/* Toolbar */}
            <div className="flex items-center gap-3 flex-wrap">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <input
                  value={query} onChange={e => setQuery(e.target.value)}
                  placeholder="Search by template name..." className="input pl-9"
                />
              </div>
              <select
                value={category} onChange={e => setCategory(e.target.value)}
                className="px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 dark:bg-slate-800 dark:border-slate-600 dark:text-slate-200"
              >
                <option value="all">All Categories</option>
                {categoryOptions.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <select
                value={priority} onChange={e => setPriority(e.target.value)}
                className="px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 dark:bg-slate-800 dark:border-slate-600 dark:text-slate-200 capitalize"
              >
                <option value="all">All Priorities</option>
                {PRIORITIES.map(p => <option key={p} value={p} className="capitalize">{p}</option>)}
              </select>
            </div>

            {isLoading && (
              <div className="flex items-center justify-center py-20 text-slate-400 gap-2">
                <Loader2 className="w-5 h-5 animate-spin" /> Loading templates…
              </div>
            )}

            {!isLoading && filtered.length === 0 && (
              <div className="bg-white rounded-2xl border border-slate-200 dark:bg-slate-800 dark:border-slate-700 p-12 text-center">
                <span className="w-12 h-12 rounded-xl bg-brand-50 dark:bg-brand-950 flex items-center justify-center mx-auto mb-3">
                  <Sparkles className="w-5 h-5 text-brand-600 dark:text-brand-400" />
                </span>
                <p className="text-base font-bold text-slate-900 dark:text-slate-100">
                  {templates.length === 0 ? 'No task templates yet' : 'No templates match your filters'}
                </p>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
                  {templates.length === 0
                    ? 'Create a task template to define reusable task structures with checklists, tags, and priorities.'
                    : 'Try a different search term or clear the category and priority filters.'}
                </p>
                {templates.length === 0 && isAdmin() && (
                  <div className="mt-4 flex justify-center">{createButton}</div>
                )}
              </div>
            )}

            {!isLoading && filtered.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {filtered.map(tpl => (
                  <TemplateCard key={tpl.id} tpl={tpl} canEdit={isAdmin()} />
                ))}
              </div>
            )}
          </>
        )}
      </main>

      <CreateTemplateModal open={showCreate} onClose={() => setShowCreate(false)} />
    </>
  )
}
