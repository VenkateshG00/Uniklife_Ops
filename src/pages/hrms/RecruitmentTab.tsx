import { useId, useMemo, useState } from 'react'
import { format } from 'date-fns'
import { Loader2, Plus, UserPlus, Link2, Check, Globe } from 'lucide-react'
import { cn } from '../../lib/utils'
import { useOrganization } from '../../hooks/useOrganization'
import {
  useJobOpenings, useCreateJobOpening, useCloseJobOpening,
  useCandidates, useAddCandidate, useMoveCandidateStage,
} from '../../hooks/useHrms'
import type { CandidateStage } from '../../types'

const STAGES: { key: CandidateStage; label: string }[] = [
  { key: 'applied', label: 'Applied' },
  { key: 'screening', label: 'Screening' },
  { key: 'interview', label: 'Interview' },
  { key: 'offer', label: 'Offer' },
  { key: 'hired', label: 'Hired' },
  { key: 'rejected', label: 'Rejected' },
]

const SOURCE_LABEL: Record<string, string> = { admin: 'Logged by admin', public: 'Applied via careers page' }

/** Admins log/track candidates through the pipeline here; the public-facing
 * half (a careers page anyone can browse, and an apply form anyone can
 * submit without an account) is CareersPage.tsx/CareersApplyPage.tsx — the
 * link below is this org's entry point into that flow. */
export function RecruitmentTab() {
  const uid = useId()
  const { data: org } = useOrganization()
  const { data: openings = [], isLoading: openingsLoading } = useJobOpenings()
  const createOpening = useCreateJobOpening()
  const closeOpening = useCloseJobOpening()
  const { data: candidates = [], isLoading: candidatesLoading } = useCandidates()
  const addCandidate = useAddCandidate()
  const moveStage = useMoveCandidateStage()
  const [copied, setCopied] = useState(false)

  const careersUrl = org ? `${window.location.origin}/careers/${org.slug}` : ''

  const copyCareersLink = async () => {
    try {
      await navigator.clipboard.writeText(careersUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard access can be refused by the browser — the link is still
      // shown as selectable text below, so this isn't a dead end.
    }
  }

  const [title, setTitle] = useState('')
  const [department, setDepartment] = useState('')

  const [candidateOpeningId, setCandidateOpeningId] = useState('')
  const [candidateName, setCandidateName] = useState('')
  const [candidateEmail, setCandidateEmail] = useState('')

  const openOpenings = useMemo(() => openings.filter(o => o.status === 'open'), [openings])

  const submitOpening = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    createOpening.mutate(
      { title: title.trim(), department: department.trim() || undefined },
      { onSuccess: () => { setTitle(''); setDepartment('') } }
    )
  }

  const submitCandidate = (e: React.FormEvent) => {
    e.preventDefault()
    if (!candidateOpeningId || !candidateName.trim()) return
    addCandidate.mutate(
      { opening_id: candidateOpeningId, full_name: candidateName.trim(), email: candidateEmail.trim() || undefined },
      { onSuccess: () => { setCandidateName(''); setCandidateEmail('') } }
    )
  }

  return (
    <div className="flex flex-col gap-5">
      {org && (
        <div className="card p-4 flex items-center gap-3">
          <Globe className="w-5 h-5 text-brand-600 shrink-0" aria-hidden="true" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">Public careers page</p>
            <p className="text-xs text-slate-400 truncate select-all">{careersUrl}</p>
          </div>
          <button type="button" onClick={copyCareersLink} className="btn btn-secondary btn-sm shrink-0">
            {copied ? <Check className="w-4 h-4" /> : <Link2 className="w-4 h-4" />}
            {copied ? 'Copied' : 'Copy link'}
          </button>
        </div>
      )}

      <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
        <form onSubmit={submitOpening} className="card p-4 w-full lg:w-80 shrink-0 flex flex-col gap-3">
          <h3 className="font-semibold text-slate-800 dark:text-slate-100">New opening</h3>
          <div>
            <label htmlFor={`${uid}-title`} className="block text-xs font-medium text-slate-500 mb-1">Title</label>
            <input id={`${uid}-title`} required value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Event Coordinator" className="input" />
          </div>
          <div>
            <label htmlFor={`${uid}-dept`} className="block text-xs font-medium text-slate-500 mb-1">Department (optional)</label>
            <input id={`${uid}-dept`} value={department} onChange={e => setDepartment(e.target.value)} className="input" />
          </div>
          <button type="submit" disabled={createOpening.isPending} className="btn btn-primary">
            {createOpening.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Create opening
          </button>
        </form>

        <form onSubmit={submitCandidate} className="card p-4 w-full lg:w-80 shrink-0 flex flex-col gap-3">
          <h3 className="font-semibold text-slate-800 dark:text-slate-100">Log a candidate</h3>
          <div>
            <label htmlFor={`${uid}-opening`} className="block text-xs font-medium text-slate-500 mb-1">Opening</label>
            <select id={`${uid}-opening`} required value={candidateOpeningId} onChange={e => setCandidateOpeningId(e.target.value)} className="input">
              <option value="">Select…</option>
              {openOpenings.map(o => <option key={o.id} value={o.id}>{o.title}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor={`${uid}-name`} className="block text-xs font-medium text-slate-500 mb-1">Candidate name</label>
            <input id={`${uid}-name`} required value={candidateName} onChange={e => setCandidateName(e.target.value)} className="input" />
          </div>
          <div>
            <label htmlFor={`${uid}-email`} className="block text-xs font-medium text-slate-500 mb-1">Email (optional)</label>
            <input id={`${uid}-email`} type="email" value={candidateEmail} onChange={e => setCandidateEmail(e.target.value)} className="input" />
          </div>
          <button type="submit" disabled={addCandidate.isPending || openOpenings.length === 0} className="btn btn-primary">
            {addCandidate.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
            Add candidate
          </button>
        </form>
      </div>

      <div className="card p-4">
        <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-3">Openings</h3>
        {openingsLoading && <div className="flex justify-center py-6 text-slate-400"><Loader2 className="w-5 h-5 animate-spin" /></div>}
        {!openingsLoading && openings.length === 0 && <p className="text-sm text-slate-400 py-4">No openings yet.</p>}
        <ul className="flex flex-col gap-2">
          {openings.map(o => (
            <li key={o.id} className="flex items-center gap-3 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2">
              <p className="flex-1 min-w-0 text-sm font-medium text-slate-700 dark:text-slate-200 truncate">
                {o.title}{o.department && ` · ${o.department}`}
              </p>
              <span className={cn('badge', o.status === 'open' ? 'badge-dispatched' : 'badge-pending')}>{o.status}</span>
              {o.status === 'open' && (
                <button type="button" onClick={() => closeOpening.mutate(o.id)} className="btn btn-secondary btn-sm shrink-0">Close</button>
              )}
            </li>
          ))}
        </ul>
      </div>

      <div className="card p-4">
        <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-3">Candidates</h3>
        {candidatesLoading && <div className="flex justify-center py-6 text-slate-400"><Loader2 className="w-5 h-5 animate-spin" /></div>}
        {!candidatesLoading && candidates.length === 0 && <p className="text-sm text-slate-400 py-4">No candidates logged yet.</p>}
        <ul className="flex flex-col gap-2">
          {candidates.map(c => (
            <li key={c.id} className="flex items-center gap-3 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate">{c.full_name}</p>
                <p className="text-xs text-slate-400 truncate">
                  {c.job_openings?.title ?? 'Unknown opening'}{c.email && ` · ${c.email}`} · {SOURCE_LABEL[c.source] ?? c.source}
                </p>
              </div>
              <select
                aria-label={`Move ${c.full_name} to a different stage`}
                value={c.stage}
                onChange={e => moveStage.mutate({ id: c.id, stage: e.target.value as CandidateStage })}
                className="input w-32 text-xs shrink-0"
              >
                {STAGES.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
              </select>
              <span className="text-xs text-slate-400 shrink-0">{format(new Date(c.created_at), 'd MMM')}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
