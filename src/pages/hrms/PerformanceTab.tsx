import { useId, useState } from 'react'
import { Loader2, Plus, Check, Star } from 'lucide-react'
import { cn } from '../../lib/utils'
import { useStaff } from '../../hooks/useStaff'
import { usePerformanceReviews, useCreatePerformanceReview, useAcknowledgeReview } from '../../hooks/useHrms'

const STATUS_BADGE: Record<string, string> = {
  draft: 'badge-pending',
  submitted: 'badge-inprogress',
  acknowledged: 'badge-dispatched',
}

export function PerformanceTab({ admin, currentUserId }: { admin: boolean; currentUserId?: string }) {
  const uid = useId()
  const { data: staff = [] } = useStaff()
  const { data: reviews = [], isLoading } = usePerformanceReviews()
  const create = useCreatePerformanceReview()
  const acknowledge = useAcknowledgeReview()

  const [staffId, setStaffId] = useState('')
  const [period, setPeriod] = useState('')
  const [rating, setRating] = useState('3')
  const [strengths, setStrengths] = useState('')
  const [improvements, setImprovements] = useState('')

  const submit = (e: React.FormEvent, status: 'draft' | 'submitted') => {
    e.preventDefault()
    if (!staffId || !period.trim()) return
    create.mutate(
      {
        user_id: staffId, period_label: period.trim(), rating: Number(rating),
        strengths: strengths.trim() || null, improvements: improvements.trim() || null, status,
      },
      { onSuccess: () => { setPeriod(''); setStrengths(''); setImprovements('') } }
    )
  }

  return (
    <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
      {admin && (
        <form className="card p-4 w-full lg:w-80 shrink-0 flex flex-col gap-3">
          <h3 className="font-semibold text-slate-800 dark:text-slate-100">New review</h3>
          <div>
            <label htmlFor={`${uid}-staff`} className="block text-xs font-medium text-slate-500 mb-1">Staff member</label>
            <select id={`${uid}-staff`} required value={staffId} onChange={e => setStaffId(e.target.value)} className="input">
              <option value="">Select…</option>
              {staff.map(s => <option key={s.id} value={s.id}>{s.full_name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor={`${uid}-period`} className="block text-xs font-medium text-slate-500 mb-1">Period</label>
            <input id={`${uid}-period`} required value={period} onChange={e => setPeriod(e.target.value)} placeholder="e.g. Q4 2026" className="input" />
          </div>
          <div>
            <label htmlFor={`${uid}-rating`} className="block text-xs font-medium text-slate-500 mb-1">Rating (1–5)</label>
            <input id={`${uid}-rating`} type="number" min="1" max="5" required value={rating} onChange={e => setRating(e.target.value)} className="input" />
          </div>
          <div>
            <label htmlFor={`${uid}-strengths`} className="block text-xs font-medium text-slate-500 mb-1">Strengths</label>
            <textarea id={`${uid}-strengths`} value={strengths} onChange={e => setStrengths(e.target.value)} rows={2} className="input resize-none" />
          </div>
          <div>
            <label htmlFor={`${uid}-improvements`} className="block text-xs font-medium text-slate-500 mb-1">Areas to improve</label>
            <textarea id={`${uid}-improvements`} value={improvements} onChange={e => setImprovements(e.target.value)} rows={2} className="input resize-none" />
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={e => submit(e, 'draft')} disabled={create.isPending} className="btn btn-secondary flex-1">Save draft</button>
            <button type="button" onClick={e => submit(e, 'submitted')} disabled={create.isPending} className="btn btn-primary flex-1">
              {create.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              Submit
            </button>
          </div>
        </form>
      )}

      <div className="card p-4 flex-1 min-w-0">
        <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-3">
          {admin ? 'All reviews' : 'My reviews'}
        </h3>
        {isLoading && <div className="flex justify-center py-10 text-slate-400"><Loader2 className="w-5 h-5 animate-spin" /></div>}
        {!isLoading && reviews.length === 0 && <p className="text-sm text-slate-400 py-4">No reviews yet.</p>}
        <ul className="flex flex-col gap-2">
          {reviews.map(r => (
            <li key={r.id} className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2">
              <div className="flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate">
                    {admin ? r.profiles?.full_name ?? 'Unknown' : 'You'} · {r.period_label}
                  </p>
                  {r.rating != null && (
                    <div className="flex items-center gap-0.5 mt-0.5">
                      {Array.from({ length: 5 }, (_, i) => (
                        <Star key={i} className={cn('w-3.5 h-3.5', i < (r.rating ?? 0) ? 'fill-amber-400 text-amber-400' : 'text-slate-300')} />
                      ))}
                    </div>
                  )}
                </div>
                <span className={cn('badge', STATUS_BADGE[r.status])}>{r.status}</span>
                {!admin && r.status === 'submitted' && r.user_id === currentUserId && (
                  <button type="button" onClick={() => acknowledge.mutate(r.id)} aria-label="Acknowledge review" className="btn-icon text-green-600 shrink-0">
                    <Check className="w-4 h-4" />
                  </button>
                )}
              </div>
              {r.strengths && <p className="text-xs text-slate-500 mt-1">Strengths: {r.strengths}</p>}
              {r.improvements && <p className="text-xs text-slate-500">To improve: {r.improvements}</p>}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
