import { useState } from 'react'
import {
  ShieldAlert, Plus, Trash2, Edit3, X, Loader2, Check,
} from 'lucide-react'
import { cn } from '../../lib/utils'
import { useRisks, useCreateRisk, useUpdateRisk, useDeleteRisk } from '../../hooks/useEventFeatures'
import { useStaff } from '../../hooks/useStaff'
import type { RiskCategory, RiskStatus, EventRisk } from '../../types'

interface Props {
  eventId: string
  isAdmin: boolean
}

const CATEGORIES: { value: RiskCategory; label: string }[] = [
  { value: 'operational',   label: 'Operational' },
  { value: 'financial',     label: 'Financial' },
  { value: 'weather',       label: 'Weather' },
  { value: 'safety',        label: 'Safety' },
  { value: 'technical',     label: 'Technical' },
  { value: 'vendor',        label: 'Vendor' },
  { value: 'legal',         label: 'Legal' },
  { value: 'reputational',  label: 'Reputational' },
  { value: 'logistics',     label: 'Logistics' },
  { value: 'other',         label: 'Other' },
]

const STATUSES: { value: RiskStatus; label: string; color: string }[] = [
  { value: 'identified', label: 'Identified', color: 'bg-blue-100 text-blue-700' },
  { value: 'mitigating', label: 'Mitigating', color: 'bg-amber-100 text-amber-700' },
  { value: 'accepted',   label: 'Accepted',   color: 'bg-slate-100 text-slate-600' },
  { value: 'resolved',   label: 'Resolved',   color: 'bg-emerald-100 text-emerald-700' },
  { value: 'occurred',   label: 'Occurred',   color: 'bg-red-100 text-red-700' },
]

const STATUS_MAP = Object.fromEntries(STATUSES.map(s => [s.value, s]))

function scoreColor(score: number) {
  if (score <= 5)  return 'bg-emerald-100 text-emerald-800'
  if (score <= 12) return 'bg-amber-100 text-amber-800'
  return 'bg-red-100 text-red-800'
}

type FormState = {
  title: string
  description: string
  category: RiskCategory
  likelihood: number
  impact: number
  status: RiskStatus
  mitigation_plan: string
  contingency_plan: string
  owner_id: string
}

const EMPTY_FORM: FormState = {
  title: '', description: '', category: 'operational',
  likelihood: 3, impact: 3, status: 'identified',
  mitigation_plan: '', contingency_plan: '', owner_id: '',
}

export function RiskRegisterPanel({ eventId, isAdmin }: Props) {
  const { data: risks = [], isLoading } = useRisks(eventId)
  const { data: staff = [] } = useStaff()
  const create = useCreateRisk(eventId)
  const update = useUpdateRisk(eventId)
  const del = useDeleteRisk(eventId)

  const [showForm, setShowForm] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)

  function openCreate() {
    setEditId(null)
    setForm(EMPTY_FORM)
    setShowForm(true)
  }

  function openEdit(r: EventRisk) {
    setEditId(r.id)
    setForm({
      title: r.title,
      description: r.description ?? '',
      category: r.category,
      likelihood: r.likelihood,
      impact: r.impact,
      status: r.status,
      mitigation_plan: r.mitigation_plan ?? '',
      contingency_plan: r.contingency_plan ?? '',
      owner_id: r.owner_id ?? '',
    })
    setShowForm(true)
  }

  function handleSave() {
    const payload = {
      title: form.title,
      description: form.description || null,
      category: form.category,
      likelihood: form.likelihood,
      impact: form.impact,
      status: form.status,
      mitigation_plan: form.mitigation_plan || null,
      contingency_plan: form.contingency_plan || null,
      owner_id: form.owner_id || null,
    }
    const done = () => { setShowForm(false); setEditId(null) }
    if (editId) {
      update.mutate({ id: editId, ...payload } as any, { onSuccess: done })
    } else {
      create.mutate(payload as any, { onSuccess: done })
    }
  }

  const saving = create.isPending || update.isPending

  // Heat summary
  const high = risks.filter(r => r.risk_score >= 13).length
  const medium = risks.filter(r => r.risk_score >= 6 && r.risk_score <= 12).length
  const low = risks.filter(r => r.risk_score <= 5).length

  if (isLoading) {
    return <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-brand-500" /></div>
  }

  return (
    <div className="space-y-4">
      {/* Heat summary */}
      {risks.length > 0 && (
        <div className="flex gap-3">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50 text-red-700 text-xs font-semibold">
            <ShieldAlert className="w-3.5 h-3.5" /> High: {high}
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 text-amber-700 text-xs font-semibold">
            Medium: {medium}
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold">
            Low: {low}
          </div>
        </div>
      )}

      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">{risks.length} risk{risks.length !== 1 ? 's' : ''} identified</p>
        {isAdmin && !showForm && (
          <button onClick={openCreate} className="btn btn-primary btn-sm flex items-center gap-1">
            <Plus className="w-3.5 h-3.5" /> Add Risk
          </button>
        )}
      </div>

      {showForm && (
        <div className="card p-4 space-y-3 border-brand-200 border">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-semibold">{editId ? 'Edit Risk' : 'New Risk'}</h3>
            <button onClick={() => { setShowForm(false); setEditId(null) }} className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block sm:col-span-2">
              <span className="text-xs font-medium text-slate-500 mb-1 block">Title *</span>
              <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} className="input text-sm w-full" placeholder="Risk title..." />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-500 mb-1 block">Category</span>
              <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value as RiskCategory }))} className="input text-sm w-full">
                {CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-500 mb-1 block">Status</span>
              <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as RiskStatus }))} className="input text-sm w-full">
                {STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-500 mb-1 block">Likelihood (1–5)</span>
              <input type="number" min={1} max={5} value={form.likelihood} onChange={e => setForm(f => ({ ...f, likelihood: Number(e.target.value) }))} className="input text-sm w-full" />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-500 mb-1 block">Impact (1–5)</span>
              <input type="number" min={1} max={5} value={form.impact} onChange={e => setForm(f => ({ ...f, impact: Number(e.target.value) }))} className="input text-sm w-full" />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-500 mb-1 block">Owner</span>
              <select value={form.owner_id} onChange={e => setForm(f => ({ ...f, owner_id: e.target.value }))} className="input text-sm w-full">
                <option value="">Unassigned</option>
                {staff.map(s => <option key={s.id} value={s.id}>{s.full_name}</option>)}
              </select>
            </label>
            <div>
              <span className="text-xs font-medium text-slate-500 mb-1 block">Score Preview</span>
              <div className={cn('px-3 py-2 rounded-lg text-sm font-bold text-center', scoreColor(form.likelihood * form.impact))}>
                {form.likelihood * form.impact}
              </div>
            </div>
            <label className="block sm:col-span-2">
              <span className="text-xs font-medium text-slate-500 mb-1 block">Mitigation Plan</span>
              <textarea value={form.mitigation_plan} onChange={e => setForm(f => ({ ...f, mitigation_plan: e.target.value }))} rows={2} className="input text-sm w-full" placeholder="How to prevent or reduce this risk..." />
            </label>
            <label className="block sm:col-span-2">
              <span className="text-xs font-medium text-slate-500 mb-1 block">Contingency Plan</span>
              <textarea value={form.contingency_plan} onChange={e => setForm(f => ({ ...f, contingency_plan: e.target.value }))} rows={2} className="input text-sm w-full" placeholder="What to do if the risk materializes..." />
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => { setShowForm(false); setEditId(null) }} className="btn btn-ghost btn-sm">Cancel</button>
            <button onClick={handleSave} disabled={!form.title || saving} className="btn btn-primary btn-sm flex items-center gap-1">
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
              {editId ? 'Update' : 'Add Risk'}
            </button>
          </div>
        </div>
      )}

      {risks.length === 0 && !showForm ? (
        <p className="text-xs text-slate-400 py-6 text-center">No risks identified yet. Great — or is it too early?</p>
      ) : (
        <div className="overflow-x-auto table-scroll">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-700">
                <th className="text-left px-3 py-2 text-xs font-semibold text-slate-500 uppercase">Risk</th>
                <th className="text-left px-3 py-2 text-xs font-semibold text-slate-500 uppercase hidden md:table-cell">Category</th>
                <th className="text-center px-2 py-2 text-xs font-semibold text-slate-500 uppercase">L</th>
                <th className="text-center px-2 py-2 text-xs font-semibold text-slate-500 uppercase">I</th>
                <th className="text-center px-2 py-2 text-xs font-semibold text-slate-500 uppercase">Score</th>
                <th className="text-left px-3 py-2 text-xs font-semibold text-slate-500 uppercase">Status</th>
                <th className="text-left px-3 py-2 text-xs font-semibold text-slate-500 uppercase hidden lg:table-cell">Owner</th>
                {isAdmin && <th className="w-16"><span className="sr-only">Actions</span></th>}
              </tr>
            </thead>
            <tbody>
              {risks.map(r => {
                const st = STATUS_MAP[r.status]
                return (
                  <tr key={r.id} className="border-b border-slate-50 dark:border-slate-800 hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                    <td className="px-3 py-3">
                      <p className="font-medium text-slate-800 dark:text-slate-200">{r.title}</p>
                      {r.mitigation_plan && <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">{r.mitigation_plan}</p>}
                    </td>
                    <td className="px-3 py-3 text-xs text-slate-500 hidden md:table-cell capitalize">{r.category.replace('_', ' ')}</td>
                    <td className="px-2 py-3 text-center text-xs">{r.likelihood}</td>
                    <td className="px-2 py-3 text-center text-xs">{r.impact}</td>
                    <td className="px-2 py-3 text-center">
                      <span className={cn('text-xs font-bold px-2 py-0.5 rounded-full', scoreColor(r.risk_score))}>{r.risk_score}</span>
                    </td>
                    <td className="px-3 py-3">
                      <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full font-medium', st?.color)}>{st?.label ?? r.status}</span>
                    </td>
                    <td className="px-3 py-3 text-xs text-slate-500 hidden lg:table-cell">{r.owner?.full_name ?? '—'}</td>
                    {isAdmin && (
                      <td className="px-2 py-3">
                        <div className="flex gap-1">
                          <button aria-label="Edit risk" onClick={() => openEdit(r)} className="p-1 text-slate-400 hover:text-brand-600"><Edit3 className="w-3.5 h-3.5" /></button>
                          <button aria-label="Delete risk" onClick={() => { if (confirm('Delete this risk?')) del.mutate(r.id) }} className="p-1 text-slate-400 hover:text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
