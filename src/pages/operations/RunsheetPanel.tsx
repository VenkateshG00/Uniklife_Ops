import { useState } from 'react'
import {
  Plus, Trash2, X, Loader2, Clock, MapPin, Flag,
  Play, CheckCircle2, AlertTriangle, SkipForward, Ban,
  ChevronDown, Star,
} from 'lucide-react'
import { cn, formatTime } from '../../lib/utils'
import { useRunsheet, useCreateRunsheetItem, useUpdateRunsheetItem, useDeleteRunsheetItem } from '../../hooks/useEventFeatures'
import { useStaff } from '../../hooks/useStaff'
import type { RunsheetCategory, RunsheetStatus } from '../../types'

interface Props {
  eventId: string
  operationPlanId?: string
  isAdmin: boolean
}

const CATEGORIES: { key: RunsheetCategory; label: string; color: string }[] = [
  { key: 'ceremony',      label: 'Ceremony',      color: 'bg-purple-500' },
  { key: 'keynote',       label: 'Keynote',        color: 'bg-brand-500' },
  { key: 'breakout',      label: 'Breakout',       color: 'bg-blue-500' },
  { key: 'setup',         label: 'Setup',          color: 'bg-slate-500' },
  { key: 'teardown',      label: 'Teardown',       color: 'bg-slate-400' },
  { key: 'catering',      label: 'Catering',       color: 'bg-orange-500' },
  { key: 'av_tech',       label: 'AV / Tech',      color: 'bg-cyan-500' },
  { key: 'logistics',     label: 'Logistics',      color: 'bg-amber-500' },
  { key: 'entertainment', label: 'Entertainment',  color: 'bg-pink-500' },
  { key: 'registration',  label: 'Registration',   color: 'bg-emerald-500' },
  { key: 'networking',    label: 'Networking',      color: 'bg-indigo-500' },
  { key: 'break',         label: 'Break',          color: 'bg-teal-400' },
  { key: 'general',       label: 'General',        color: 'bg-gray-500' },
  { key: 'custom',        label: 'Custom',         color: 'bg-rose-500' },
]

const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map(c => [c.key, c]))

const STATUS_CONFIG: Record<RunsheetStatus, { label: string; icon: typeof Clock; color: string }> = {
  upcoming:    { label: 'Upcoming',    icon: Clock,          color: 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400' },
  in_progress: { label: 'In Progress', icon: Play,           color: 'bg-brand-50 text-brand-700' },
  completed:   { label: 'Completed',   icon: CheckCircle2,   color: 'bg-emerald-50 text-emerald-700' },
  delayed:     { label: 'Delayed',     icon: AlertTriangle,  color: 'bg-amber-50 text-amber-700' },
  skipped:     { label: 'Skipped',     icon: SkipForward,    color: 'bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400' },
  cancelled:   { label: 'Cancelled',   icon: Ban,            color: 'bg-red-50 text-red-600' },
}

const STATUS_FLOW: RunsheetStatus[] = ['upcoming', 'in_progress', 'completed', 'delayed', 'skipped', 'cancelled']

const EMPTY_FORM = {
  title: '',
  scheduled_start: '',
  scheduled_end: '',
  location: '',
  category: 'general' as RunsheetCategory,
  responsible_staff_id: '',
  notes: '',
  is_milestone: false,
}

export function RunsheetPanel({ eventId, operationPlanId, isAdmin }: Props) {
  const { data: items = [], isLoading } = useRunsheet(eventId)
  const { data: staff = [] } = useStaff()
  const createItem = useCreateRunsheetItem(eventId)
  const updateItem = useUpdateRunsheetItem(eventId)
  const deleteItem = useDeleteRunsheetItem(eventId)

  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [statusMenuId, setStatusMenuId] = useState<string | null>(null)

  function handleCreate() {
    if (!form.title || !form.scheduled_start || !form.scheduled_end) return
    createItem.mutate(
      {
        title: form.title,
        scheduled_start: form.scheduled_start,
        scheduled_end: form.scheduled_end,
        location: form.location || undefined,
        category: form.category,
        responsible_staff_id: form.responsible_staff_id || undefined,
        notes: form.notes || undefined,
        is_milestone: form.is_milestone,
        operation_plan_id: operationPlanId,
      },
      {
        onSuccess: () => {
          setForm(EMPTY_FORM)
          setShowForm(false)
        },
      }
    )
  }

  function handleStatusChange(id: string, status: RunsheetStatus) {
    const now = new Date().toISOString()
    const patch: Record<string, unknown> = { status }
    if (status === 'in_progress') patch.actual_start = now
    if (status === 'completed') patch.actual_end = now
    updateItem.mutate({ id, ...patch } as Parameters<typeof updateItem.mutate>[0])
    setStatusMenuId(null)
  }

  function delayMinutes(scheduledStart: string, actualStart?: string | null): number | null {
    if (!actualStart) return null
    return Math.round((new Date(actualStart).getTime() - new Date(scheduledStart).getTime()) / 60000)
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-5 h-5 animate-spin text-brand-500" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <p className="text-xs text-slate-400">
          {items.length} item{items.length !== 1 ? 's' : ''} · {items.filter(i => i.status === 'completed').length} completed
        </p>
        {isAdmin && (
          <button onClick={() => setShowForm(!showForm)} className="btn btn-primary btn-sm flex items-center gap-1.5">
            {showForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            {showForm ? 'Cancel' : 'Add Cue'}
          </button>
        )}
      </div>

      {/* Add form */}
      {showForm && (
        <div className="card p-4 space-y-3 border-2 border-dashed border-brand-200 dark:border-brand-800">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Title *</span>
              <input
                className="input mt-1"
                placeholder="e.g. Opening Keynote"
                value={form.title}
                onChange={e => setForm({ ...form, title: e.target.value })}
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Location</span>
              <input
                className="input mt-1"
                placeholder="e.g. Main Hall"
                value={form.location}
                onChange={e => setForm({ ...form, location: e.target.value })}
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Start Time *</span>
              <input
                type="datetime-local"
                className="input mt-1"
                value={form.scheduled_start}
                onChange={e => setForm({ ...form, scheduled_start: e.target.value })}
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">End Time *</span>
              <input
                type="datetime-local"
                className="input mt-1"
                value={form.scheduled_end}
                onChange={e => setForm({ ...form, scheduled_end: e.target.value })}
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Category</span>
              <select
                className="input mt-1"
                value={form.category}
                onChange={e => setForm({ ...form, category: e.target.value as RunsheetCategory })}
              >
                {CATEGORIES.map(c => (
                  <option key={c.key} value={c.key}>{c.label}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Responsible Staff</span>
              <select
                className="input mt-1"
                value={form.responsible_staff_id}
                onChange={e => setForm({ ...form, responsible_staff_id: e.target.value })}
              >
                <option value="">Unassigned</option>
                {staff.map((s: { id: string; full_name: string }) => (
                  <option key={s.id} value={s.id}>{s.full_name}</option>
                ))}
              </select>
            </label>
          </div>
          <label className="block">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Notes</span>
            <textarea
              className="input mt-1"
              rows={2}
              placeholder="Technical notes, cue details..."
              value={form.notes}
              onChange={e => setForm({ ...form, notes: e.target.value })}
            />
          </label>
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_milestone}
                onChange={e => setForm({ ...form, is_milestone: e.target.checked })}
                className="rounded border-slate-300"
              />
              <Star className="w-3.5 h-3.5 text-amber-500" /> Milestone
            </label>
            <button
              onClick={handleCreate}
              disabled={createItem.isPending || !form.title || !form.scheduled_start || !form.scheduled_end}
              className="btn btn-primary btn-sm flex items-center gap-1.5"
            >
              {createItem.isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Add to Runsheet
            </button>
          </div>
        </div>
      )}

      {/* Timeline */}
      {items.length === 0 ? (
        <p className="text-sm text-slate-400 text-center py-8">
          No runsheet items yet. {isAdmin ? 'Add your first cue to build the run of show.' : ''}
        </p>
      ) : (
        <div className="relative">
          {/* Vertical line */}
          <div className="absolute left-[23px] top-2 bottom-2 w-0.5 bg-slate-200 dark:bg-slate-700" />

          <div className="space-y-1">
            {items.map((item) => {
              const cat = CATEGORY_MAP[item.category] ?? CATEGORY_MAP.general
              const sc = STATUS_CONFIG[item.status]
              const StatusIcon = sc.icon
              const delay = delayMinutes(item.scheduled_start, item.actual_start)

              return (
                <div key={item.id} className="relative flex gap-3 group">
                  {/* Timeline dot */}
                  <div className="relative z-10 flex-shrink-0 mt-3">
                    <div className={cn(
                      'w-3 h-3 rounded-full border-2 border-white dark:border-slate-900',
                      item.is_milestone ? 'bg-amber-400 ring-2 ring-amber-200' :
                      item.status === 'completed' ? 'bg-emerald-500' :
                      item.status === 'in_progress' ? 'bg-brand-500 animate-pulse' :
                      item.status === 'delayed' ? 'bg-amber-500' :
                      'bg-slate-300 dark:bg-slate-600'
                    )} style={{ marginLeft: '11px' }} />
                  </div>

                  {/* Content card */}
                  <div className={cn(
                    'flex-1 rounded-lg p-3 mb-1 transition-colors',
                    'bg-white dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700/50',
                    item.status === 'in_progress' && 'ring-1 ring-brand-200 dark:ring-brand-800 bg-brand-50/30 dark:bg-brand-900/10'
                  )}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          {item.is_milestone && <Flag className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />}
                          <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">{item.title}</span>
                          <span className={cn('inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded-full', cat.color, 'text-white')}>
                            {cat.label}
                          </span>
                        </div>

                        <div className="flex items-center gap-3 mt-1 text-xs text-slate-500 dark:text-slate-400">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {formatTime(item.scheduled_start)} – {formatTime(item.scheduled_end)}
                          </span>
                          {item.location && (
                            <span className="flex items-center gap-1">
                              <MapPin className="w-3 h-3" /> {item.location}
                            </span>
                          )}
                          {item.responsible_staff && (
                            <span className="hidden sm:flex items-center gap-1">
                              {item.responsible_staff.avatar_url ? (
                                <img src={item.responsible_staff.avatar_url} className="w-4 h-4 rounded-full" alt="" />
                              ) : (
                                <div className="w-4 h-4 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-[8px] font-bold">
                                  {item.responsible_staff.full_name.charAt(0)}
                                </div>
                              )}
                              {item.responsible_staff.full_name}
                            </span>
                          )}
                        </div>

                        {/* Delay indicator */}
                        {delay !== null && delay !== 0 && (
                          <p className={cn('text-[11px] mt-1 font-medium', delay > 0 ? 'text-amber-600' : 'text-emerald-600')}>
                            {delay > 0 ? `Started ${delay}m late` : `Started ${Math.abs(delay)}m early`}
                          </p>
                        )}

                        {item.notes && (
                          <p className="text-xs text-slate-400 mt-1 line-clamp-1">{item.notes}</p>
                        )}
                      </div>

                      {/* Status + actions */}
                      <div className="flex items-center gap-1 flex-shrink-0">
                        <div className="relative">
                          <button
                            onClick={() => isAdmin ? setStatusMenuId(statusMenuId === item.id ? null : item.id) : undefined}
                            className={cn(
                              'inline-flex items-center gap-1 text-[11px] font-medium px-2 py-1 rounded-full',
                              sc.color,
                              isAdmin && 'cursor-pointer hover:opacity-80'
                            )}
                          >
                            <StatusIcon className="w-3 h-3" />
                            {sc.label}
                            {isAdmin && <ChevronDown className="w-2.5 h-2.5" />}
                          </button>

                          {statusMenuId === item.id && (
                            <div className="absolute right-0 top-full mt-1 z-20 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg py-1 min-w-[140px]">
                              {STATUS_FLOW.filter(s => s !== item.status).map(s => {
                                const cfg = STATUS_CONFIG[s]
                                const Icon = cfg.icon
                                return (
                                  <button
                                    key={s}
                                    onClick={() => handleStatusChange(item.id, s)}
                                    className="w-full text-left px-3 py-1.5 text-xs hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-2"
                                  >
                                    <Icon className="w-3 h-3" /> {cfg.label}
                                  </button>
                                )
                              })}
                            </div>
                          )}
                        </div>

                        {isAdmin && (
                          <button
                            onClick={() => { if (confirm('Delete this cue?')) deleteItem.mutate(item.id) }}
                            className="p-1 rounded text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
