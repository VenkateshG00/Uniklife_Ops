import { useState } from 'react'
import { Plus, Trash2, X, Check, Loader2, Building2, ChevronRight } from 'lucide-react'
import { cn, formatCurrency } from '../../lib/utils'
import {
  useSponsors, useCreateSponsor, useUpdateSponsor, useDeleteSponsor,
} from '../../hooks/useEventFeatures'
import type { EventSponsor, SponsorTier, SponsorStatus } from '../../types'

interface Props {
  eventId: string
  isAdmin: boolean
}

const TIERS: { key: SponsorTier; label: string; color: string }[] = [
  { key: 'title',    label: 'Title',    color: 'bg-purple-100 text-purple-700 border-purple-200' },
  { key: 'platinum', label: 'Platinum', color: 'bg-slate-100 text-slate-700 border-slate-300' },
  { key: 'gold',     label: 'Gold',     color: 'bg-yellow-100 text-yellow-800 border-yellow-300' },
  { key: 'silver',   label: 'Silver',   color: 'bg-gray-100 text-gray-600 border-gray-300' },
  { key: 'bronze',   label: 'Bronze',   color: 'bg-orange-100 text-orange-700 border-orange-300' },
  { key: 'media',    label: 'Media',    color: 'bg-blue-100 text-blue-700 border-blue-200' },
  { key: 'in_kind',  label: 'In-Kind',  color: 'bg-green-100 text-green-700 border-green-200' },
  { key: 'custom',   label: 'Custom',   color: 'bg-slate-100 text-slate-600 border-slate-200' },
]

const TIER_MAP = Object.fromEntries(TIERS.map(t => [t.key, t]))

const STATUSES: { key: SponsorStatus; label: string; color: string }[] = [
  { key: 'prospect',    label: 'Prospect',    color: 'bg-slate-100 text-slate-600' },
  { key: 'pitched',     label: 'Pitched',     color: 'bg-blue-100 text-blue-700' },
  { key: 'negotiating', label: 'Negotiating', color: 'bg-amber-100 text-amber-700' },
  { key: 'confirmed',   label: 'Confirmed',   color: 'bg-emerald-100 text-emerald-700' },
  { key: 'fulfilled',   label: 'Fulfilled',   color: 'bg-green-100 text-green-700' },
  { key: 'lost',        label: 'Lost',        color: 'bg-red-100 text-red-700' },
]

const STATUS_MAP = Object.fromEntries(STATUSES.map(s => [s.key, s]))

const PIPELINE_STAGES: SponsorStatus[] = ['prospect', 'pitched', 'negotiating', 'confirmed', 'fulfilled']

const emptyForm = {
  company_name: '',
  contact_name: '',
  contact_email: '',
  contact_phone: '',
  tier: 'custom' as SponsorTier,
  package_value: 0,
  amount_received: 0,
  status: 'prospect' as SponsorStatus,
  notes: '',
}

function TierBadge({ tier }: { tier: SponsorTier }) {
  const t = TIER_MAP[tier] ?? TIER_MAP.custom
  return <span className={cn('px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border', t.color)}>{t.label}</span>
}

function StatusBadge({ status }: { status: SponsorStatus }) {
  const s = STATUS_MAP[status] ?? STATUS_MAP.prospect
  return <span className={cn('px-2 py-0.5 rounded-full text-[10px] font-semibold', s.color)}>{s.label}</span>
}

function PipelineBar({ status }: { status: SponsorStatus }) {
  const idx = PIPELINE_STAGES.indexOf(status)
  const pct = status === 'lost' ? 0 : idx >= 0 ? ((idx + 1) / PIPELINE_STAGES.length) * 100 : 0
  return (
    <div className="flex items-center gap-1.5">
      <div className="flex-1 h-1.5 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
        <div
          className={cn('h-full rounded-full transition-all', status === 'lost' ? 'bg-red-400' : 'bg-emerald-500')}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-[10px] text-slate-400 w-8 text-right">{Math.round(pct)}%</span>
    </div>
  )
}

function SponsorSummary({ sponsors }: { sponsors: EventSponsor[] }) {
  const totalPipeline = sponsors.reduce((s, sp) => s + Number(sp.package_value), 0)
  const confirmed = sponsors.filter(sp => sp.status === 'confirmed' || sp.status === 'fulfilled')
  const totalConfirmed = confirmed.reduce((s, sp) => s + Number(sp.package_value), 0)
  const totalReceived = sponsors.reduce((s, sp) => s + Number(sp.amount_received), 0)
  const outstanding = totalConfirmed - totalReceived

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
      <div className="card p-3 space-y-1">
        <p className="text-xs text-slate-400 font-semibold uppercase tracking-wide">Pipeline Value</p>
        <p className="text-lg font-bold text-slate-900 dark:text-slate-100">{formatCurrency(totalPipeline)}</p>
      </div>
      <div className="card p-3 space-y-1">
        <p className="text-xs text-slate-400 font-semibold uppercase tracking-wide">Confirmed</p>
        <p className="text-lg font-bold text-emerald-600">{formatCurrency(totalConfirmed)}</p>
      </div>
      <div className="card p-3 space-y-1">
        <p className="text-xs text-slate-400 font-semibold uppercase tracking-wide">Received</p>
        <p className="text-lg font-bold text-brand-600">{formatCurrency(totalReceived)}</p>
      </div>
      <div className="card p-3 space-y-1">
        <p className="text-xs text-slate-400 font-semibold uppercase tracking-wide">Outstanding</p>
        <p className={cn('text-lg font-bold', outstanding > 0 ? 'text-amber-600' : 'text-emerald-600')}>
          {formatCurrency(outstanding)}
        </p>
      </div>
    </div>
  )
}

export function SponsorPanel({ eventId, isAdmin }: Props) {
  const { data: sponsors = [], isLoading, isError } = useSponsors(eventId)
  const createSponsor = useCreateSponsor(eventId)
  const updateSponsor = useUpdateSponsor(eventId)
  const deleteSponsor = useDeleteSponsor(eventId)

  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [editId, setEditId] = useState<string | null>(null)

  const resetForm = () => { setForm(emptyForm); setEditId(null); setShowForm(false) }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.company_name.trim()) return
    const payload = {
      company_name: form.company_name.trim(),
      contact_name: form.contact_name || null,
      contact_email: form.contact_email || null,
      contact_phone: form.contact_phone || null,
      tier: form.tier,
      package_value: Number(form.package_value) || 0,
      amount_received: Number(form.amount_received) || 0,
      status: form.status,
      notes: form.notes || null,
    }

    if (editId) {
      updateSponsor.mutate({ id: editId, ...payload }, { onSuccess: resetForm })
    } else {
      createSponsor.mutate(payload, { onSuccess: resetForm })
    }
  }

  const startEdit = (sp: EventSponsor) => {
    setForm({
      company_name: sp.company_name,
      contact_name: sp.contact_name ?? '',
      contact_email: sp.contact_email ?? '',
      contact_phone: sp.contact_phone ?? '',
      tier: sp.tier,
      package_value: sp.package_value,
      amount_received: sp.amount_received,
      status: sp.status,
      notes: sp.notes ?? '',
    })
    setEditId(sp.id)
    setShowForm(true)
  }

  const advanceStatus = (sp: EventSponsor) => {
    const idx = PIPELINE_STAGES.indexOf(sp.status)
    if (idx < 0 || idx >= PIPELINE_STAGES.length - 1) return
    updateSponsor.mutate({ id: sp.id, status: PIPELINE_STAGES[idx + 1] })
  }

  if (isLoading) return <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-slate-400" /></div>
  if (isError) return <p className="text-sm text-red-500 py-4 text-center">Failed to load sponsors</p>

  return (
    <div>
      <SponsorSummary sponsors={sponsors} />

      {isAdmin && !showForm && (
        <button onClick={() => setShowForm(true)} className="btn btn-primary btn-sm mb-4">
          <Plus className="w-4 h-4 mr-1" /> Add Sponsor
        </button>
      )}

      {showForm && (
        <form onSubmit={handleSubmit} className="card p-4 mb-4 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <label className="block">
              <span className="label">Company Name *</span>
              <input
                className="input"
                value={form.company_name}
                onChange={e => setForm(f => ({ ...f, company_name: e.target.value }))}
                required
              />
            </label>
            <label className="block">
              <span className="label">Tier</span>
              <select className="input" value={form.tier} onChange={e => setForm(f => ({ ...f, tier: e.target.value as SponsorTier }))}>
                {TIERS.map(t => <option key={t.key} value={t.key}>{t.label}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="label">Contact Name</span>
              <input className="input" value={form.contact_name} onChange={e => setForm(f => ({ ...f, contact_name: e.target.value }))} />
            </label>
            <label className="block">
              <span className="label">Contact Email</span>
              <input className="input" type="email" value={form.contact_email} onChange={e => setForm(f => ({ ...f, contact_email: e.target.value }))} />
            </label>
            <label className="block">
              <span className="label">Contact Phone</span>
              <input className="input" value={form.contact_phone} onChange={e => setForm(f => ({ ...f, contact_phone: e.target.value }))} />
            </label>
            <label className="block">
              <span className="label">Status</span>
              <select className="input" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as SponsorStatus }))}>
                {STATUSES.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="label">Package Value</span>
              <input className="input" type="number" min={0} step={0.01} value={form.package_value} onChange={e => setForm(f => ({ ...f, package_value: +e.target.value }))} />
            </label>
            <label className="block">
              <span className="label">Amount Received</span>
              <input className="input" type="number" min={0} step={0.01} value={form.amount_received} onChange={e => setForm(f => ({ ...f, amount_received: +e.target.value }))} />
            </label>
          </div>
          <label className="block">
            <span className="label">Notes</span>
            <textarea className="input" rows={2} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
          </label>
          <div className="flex gap-2">
            <button type="submit" className="btn btn-primary btn-sm" disabled={createSponsor.isPending || updateSponsor.isPending}>
              {(createSponsor.isPending || updateSponsor.isPending) && <Loader2 className="w-3 h-3 animate-spin mr-1" />}
              <Check className="w-3 h-3 mr-1" /> {editId ? 'Update' : 'Add Sponsor'}
            </button>
            <button type="button" onClick={resetForm} className="btn btn-ghost btn-sm">
              <X className="w-3 h-3 mr-1" /> Cancel
            </button>
          </div>
        </form>
      )}

      {sponsors.length === 0 ? (
        <p className="text-sm text-slate-400 py-6 text-center">No sponsors yet</p>
      ) : (
        <div className="space-y-3">
          {sponsors.map(sp => (
            <div key={sp.id} className="card p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <div className="w-9 h-9 rounded-lg bg-brand-50 dark:bg-brand-900/30 flex items-center justify-center shrink-0">
                    <Building2 className="w-4 h-4 text-brand-600" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-sm text-slate-800 dark:text-slate-200 truncate">{sp.company_name}</span>
                      <TierBadge tier={sp.tier} />
                      <StatusBadge status={sp.status} />
                    </div>
                    {sp.contact_name && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {sp.contact_name}
                        {sp.contact_email && <> · {sp.contact_email}</>}
                        {sp.contact_phone && <> · {sp.contact_phone}</>}
                      </p>
                    )}
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{formatCurrency(Number(sp.package_value))}</p>
                  <p className="text-[10px] text-slate-400">
                    Received: {formatCurrency(Number(sp.amount_received))}
                  </p>
                </div>
              </div>

              <div className="mt-2.5">
                <PipelineBar status={sp.status} />
              </div>

              {isAdmin && (
                <div className="flex items-center gap-2 mt-2.5 pt-2.5 border-t border-slate-100 dark:border-slate-700/50">
                  {sp.status !== 'fulfilled' && sp.status !== 'lost' && (
                    <button
                      onClick={() => advanceStatus(sp)}
                      className="btn btn-ghost btn-sm text-xs text-brand-600"
                      disabled={updateSponsor.isPending}
                    >
                      Advance <ChevronRight className="w-3 h-3 ml-0.5" />
                    </button>
                  )}
                  <button onClick={() => startEdit(sp)} className="btn btn-ghost btn-sm text-xs">Edit</button>
                  {sp.status !== 'confirmed' && sp.status !== 'fulfilled' && (
                    <button
                      onClick={() => updateSponsor.mutate({ id: sp.id, status: 'lost' })}
                      className="btn btn-ghost btn-sm text-xs text-red-500"
                      disabled={updateSponsor.isPending}
                    >
                      Mark Lost
                    </button>
                  )}
                  <button
                    onClick={() => { if (confirm('Delete this sponsor?')) deleteSponsor.mutate(sp.id) }}
                    className="btn btn-ghost btn-sm text-xs text-red-500 ml-auto"
                    disabled={deleteSponsor.isPending}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
