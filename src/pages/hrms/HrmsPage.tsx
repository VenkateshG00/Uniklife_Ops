import { useId, useMemo, useState } from 'react'
import { format } from 'date-fns'
import { Loader2, Plus, Trash2, Check, X as XIcon, Cake, Award } from 'lucide-react'
import { Header } from '../../components/layout/Header'
import { cn, nextOccurrence } from '../../lib/utils'
import { useRole } from '../../hooks/useRole'
import { useAuthStore } from '../../stores/authStore'
import { useStaff, useUpdateStaffDates } from '../../hooks/useStaff'
import {
  useOrgHolidays, useCreateOrgHoliday, useRemoveOrgHoliday,
  useLeaveRequests, useCreateLeaveRequest, useReviewLeaveRequest, useCancelLeaveRequest,
  useShifts, useCreateShift, useRemoveShift,
} from '../../hooks/useHrms'
import { AttendanceTab } from './AttendanceTab'
import { PayrollTab } from './PayrollTab'
import { RecruitmentTab } from './RecruitmentTab'
import { PerformanceTab } from './PerformanceTab'
import type { Profile } from '../../types'

type Tab = 'leave' | 'shifts' | 'holidays' | 'team' | 'attendance' | 'payroll' | 'recruitment' | 'performance'

export function HrmsPage() {
  const { isAdmin, isSuperAdmin } = useRole()
  const admin = isAdmin()
  const superAdmin = isSuperAdmin()
  const currentUserId = useAuthStore(s => s.user?.id)
  const [tab, setTab] = useState<Tab>('leave')

  // Recruitment is internal-pipeline tracking, kept out of regular staff's
  // view entirely (same gate as its own RLS policies) rather than just
  // hiding its write controls like the other admin-only tabs do.
  const tabs: { key: Tab; label: string }[] = [
    { key: 'leave', label: 'Leave' },
    { key: 'shifts', label: 'Shifts' },
    { key: 'holidays', label: 'Holidays' },
    { key: 'team', label: 'Team' },
    { key: 'attendance', label: 'Attendance' },
    { key: 'payroll', label: 'Payroll' },
    ...(admin ? [{ key: 'recruitment' as const, label: 'Recruitment' }] : []),
    { key: 'performance', label: 'Performance' },
  ]

  return (
    <>
      <Header title="HRMS" />
      <main className="p-4 md:p-6">
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-4 -mt-1">
          Leave, shifts, holidays, attendance, payroll, recruitment and performance reviews.
        </p>

        <div className="flex items-center gap-1 rounded-full bg-slate-100 dark:bg-slate-700 p-1 w-fit mb-5 flex-wrap">
          {tabs.map(t => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={cn(
                'rounded-full px-4 py-1.5 text-sm font-medium transition-colors',
                tab === t.key
                  ? 'bg-brand-600 text-white'
                  : 'text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-600'
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'leave' && <LeaveTab admin={admin} currentUserId={currentUserId} />}
        {tab === 'shifts' && <ShiftsTab admin={admin} />}
        {tab === 'holidays' && <HolidaysTab admin={admin} />}
        {tab === 'team' && <TeamTab admin={admin} currentUserId={currentUserId} />}
        {tab === 'attendance' && <AttendanceTab admin={admin} currentUserId={currentUserId} />}
        {tab === 'payroll' && <PayrollTab isSuperAdmin={superAdmin} />}
        {tab === 'recruitment' && admin && <RecruitmentTab />}
        {tab === 'performance' && <PerformanceTab admin={admin} currentUserId={currentUserId} />}
      </main>
    </>
  )
}

const LEAVE_STATUS_BADGE: Record<string, string> = {
  pending: 'badge-pending',
  approved: 'badge-dispatched',
  rejected: 'badge-critical',
}

function LeaveTab({ admin, currentUserId }: { admin: boolean; currentUserId?: string }) {
  const uid = useId()
  const { data: requests = [], isLoading } = useLeaveRequests()
  const create = useCreateLeaveRequest()
  const review = useReviewLeaveRequest()
  const cancel = useCancelLeaveRequest()

  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [reason, setReason] = useState('')

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!startDate || !endDate) return
    create.mutate(
      { start_date: startDate, end_date: endDate, reason: reason.trim() || undefined },
      { onSuccess: () => { setStartDate(''); setEndDate(''); setReason('') } }
    )
  }

  return (
    <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
      <form onSubmit={submit} className="card p-4 w-full lg:w-80 shrink-0 flex flex-col gap-3">
        <h3 className="font-semibold text-slate-800 dark:text-slate-100">Request leave</h3>
        <div>
          <label htmlFor={`${uid}-start`} className="block text-xs font-medium text-slate-500 mb-1">From</label>
          <input id={`${uid}-start`} type="date" required value={startDate} onChange={e => setStartDate(e.target.value)} className="input" />
        </div>
        <div>
          <label htmlFor={`${uid}-end`} className="block text-xs font-medium text-slate-500 mb-1">To</label>
          <input id={`${uid}-end`} type="date" required value={endDate} onChange={e => setEndDate(e.target.value)} className="input" />
        </div>
        <div>
          <label htmlFor={`${uid}-reason`} className="block text-xs font-medium text-slate-500 mb-1">Reason (optional)</label>
          <textarea id={`${uid}-reason`} value={reason} onChange={e => setReason(e.target.value)} rows={2} className="input resize-none" />
        </div>
        <button type="submit" disabled={create.isPending} className="btn btn-primary">
          {create.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
          Submit request
        </button>
      </form>

      <div className="card p-4 flex-1 min-w-0">
        <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-3">
          {admin ? 'All leave requests' : 'My leave requests'}
        </h3>
        {isLoading && <div className="flex justify-center py-10 text-slate-400"><Loader2 className="w-5 h-5 animate-spin" /></div>}
        {!isLoading && requests.length === 0 && <p className="text-sm text-slate-400 py-4">No leave requests yet.</p>}
        <ul className="flex flex-col gap-2">
          {requests.map(r => (
            <li key={r.id} className="flex items-center gap-3 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate">
                  {admin ? r.profiles?.full_name ?? 'Unknown' : 'You'} · {format(new Date(r.start_date), 'd MMM')} – {format(new Date(r.end_date), 'd MMM yyyy')}
                </p>
                {r.reason && <p className="text-xs text-slate-400 truncate">{r.reason}</p>}
              </div>
              <span className={cn('badge', LEAVE_STATUS_BADGE[r.status])}>{r.status}</span>
              {admin && r.status === 'pending' && (
                <div className="flex gap-1 shrink-0">
                  <button type="button" onClick={() => review.mutate({ id: r.id, status: 'approved' })} aria-label="Approve leave" className="btn-icon text-green-600">
                    <Check className="w-4 h-4" />
                  </button>
                  <button type="button" onClick={() => review.mutate({ id: r.id, status: 'rejected' })} aria-label="Reject leave" className="btn-icon text-red-600">
                    <XIcon className="w-4 h-4" />
                  </button>
                </div>
              )}
              {!admin && r.status === 'pending' && r.user_id === currentUserId && (
                <button type="button" onClick={() => cancel.mutate(r.id)} aria-label="Cancel leave request" className="btn-icon text-slate-400 shrink-0">
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

function ShiftsTab({ admin }: { admin: boolean }) {
  const uid = useId()
  const { data: shifts = [], isLoading } = useShifts()
  const { data: staff = [] } = useStaff()
  const create = useCreateShift()
  const remove = useRemoveShift()

  const [staffId, setStaffId] = useState('')
  const [date, setDate] = useState('')
  const [startTime, setStartTime] = useState('09:00')
  const [endTime, setEndTime] = useState('17:00')
  const [label, setLabel] = useState('')

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!staffId || !date) return
    create.mutate(
      { user_id: staffId, shift_date: date, start_time: startTime, end_time: endTime, label: label.trim() || undefined },
      { onSuccess: () => { setDate(''); setLabel('') } }
    )
  }

  return (
    <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
      {admin && (
        <form onSubmit={submit} className="card p-4 w-full lg:w-80 shrink-0 flex flex-col gap-3">
          <h3 className="font-semibold text-slate-800 dark:text-slate-100">Assign a shift</h3>
          <div>
            <label htmlFor={`${uid}-staff`} className="block text-xs font-medium text-slate-500 mb-1">Staff member</label>
            <select id={`${uid}-staff`} required value={staffId} onChange={e => setStaffId(e.target.value)} className="input">
              <option value="">Select…</option>
              {staff.map(s => <option key={s.id} value={s.id}>{s.full_name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor={`${uid}-date`} className="block text-xs font-medium text-slate-500 mb-1">Date</label>
            <input id={`${uid}-date`} type="date" required value={date} onChange={e => setDate(e.target.value)} className="input" />
          </div>
          <div className="flex gap-2">
            <div className="flex-1">
              <label htmlFor={`${uid}-start`} className="block text-xs font-medium text-slate-500 mb-1">Start</label>
              <input id={`${uid}-start`} type="time" required value={startTime} onChange={e => setStartTime(e.target.value)} className="input" />
            </div>
            <div className="flex-1">
              <label htmlFor={`${uid}-end`} className="block text-xs font-medium text-slate-500 mb-1">End</label>
              <input id={`${uid}-end`} type="time" required value={endTime} onChange={e => setEndTime(e.target.value)} className="input" />
            </div>
          </div>
          <div>
            <label htmlFor={`${uid}-label`} className="block text-xs font-medium text-slate-500 mb-1">Label (optional)</label>
            <input id={`${uid}-label`} value={label} onChange={e => setLabel(e.target.value)} placeholder="e.g. Morning" className="input" />
          </div>
          <button type="submit" disabled={create.isPending} className="btn btn-primary">
            {create.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Assign shift
          </button>
        </form>
      )}

      <div className="card p-4 flex-1 min-w-0">
        <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-3">
          {admin ? 'All shifts' : 'My shifts'}
        </h3>
        {isLoading && <div className="flex justify-center py-10 text-slate-400"><Loader2 className="w-5 h-5 animate-spin" /></div>}
        {!isLoading && shifts.length === 0 && <p className="text-sm text-slate-400 py-4">No shifts scheduled yet.</p>}
        <ul className="flex flex-col gap-2">
          {shifts.map(s => (
            <li key={s.id} className="flex items-center gap-3 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate">
                  {admin ? s.profiles?.full_name ?? 'Unknown' : 'You'} · {format(new Date(s.shift_date), 'd MMM yyyy')} · {s.start_time.slice(0, 5)}–{s.end_time.slice(0, 5)}
                </p>
                {s.label && <p className="text-xs text-slate-400 truncate">{s.label}</p>}
              </div>
              {admin && (
                <button type="button" onClick={() => remove.mutate(s.id)} aria-label="Remove shift" className="btn-icon text-slate-400 shrink-0">
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

function HolidaysTab({ admin }: { admin: boolean }) {
  const uid = useId()
  const { data: holidays = [], isLoading } = useOrgHolidays()
  const create = useCreateOrgHoliday()
  const remove = useRemoveOrgHoliday()

  const [date, setDate] = useState('')
  const [name, setName] = useState('')

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!date || !name.trim()) return
    create.mutate({ date, name: name.trim() }, { onSuccess: () => { setDate(''); setName('') } })
  }

  return (
    <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
      {admin && (
        <form onSubmit={submit} className="card p-4 w-full lg:w-80 shrink-0 flex flex-col gap-3">
          <h3 className="font-semibold text-slate-800 dark:text-slate-100">Add a holiday</h3>
          <div>
            <label htmlFor={`${uid}-date`} className="block text-xs font-medium text-slate-500 mb-1">Date</label>
            <input id={`${uid}-date`} type="date" required value={date} onChange={e => setDate(e.target.value)} className="input" />
          </div>
          <div>
            <label htmlFor={`${uid}-name`} className="block text-xs font-medium text-slate-500 mb-1">Name</label>
            <input id={`${uid}-name`} required value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Independence Day" className="input" />
          </div>
          <button type="submit" disabled={create.isPending} className="btn btn-primary">
            {create.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Add holiday
          </button>
        </form>
      )}

      <div className="card p-4 flex-1 min-w-0">
        <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-3">Workspace holidays</h3>
        {isLoading && <div className="flex justify-center py-10 text-slate-400"><Loader2 className="w-5 h-5 animate-spin" /></div>}
        {!isLoading && holidays.length === 0 && <p className="text-sm text-slate-400 py-4">No holidays added yet.</p>}
        <ul className="flex flex-col gap-2">
          {holidays.map(h => (
            <li key={h.id} className="flex items-center gap-3 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2">
              <p className="flex-1 min-w-0 text-sm font-medium text-slate-700 dark:text-slate-200 truncate">
                {format(new Date(h.date), 'd MMM yyyy')} · {h.name}
              </p>
              {admin && (
                <button type="button" onClick={() => remove.mutate(h.id)} aria-label="Remove holiday" className="btn-icon text-slate-400 shrink-0">
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

function TeamTab({ admin, currentUserId }: { admin: boolean; currentUserId?: string }) {
  const { data: staff = [], isLoading } = useStaff()
  const updateDates = useUpdateStaffDates()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [dob, setDob] = useState('')
  const [hire, setHire] = useState('')

  const upcoming = useMemo(() => {
    const items: { id: string; name: string; type: 'birthday' | 'anniversary'; date: Date }[] = []
    for (const s of staff as Profile[]) {
      if (s.date_of_birth) items.push({ id: s.id, name: s.full_name, type: 'birthday', date: nextOccurrence(s.date_of_birth) })
      if (s.hire_date) items.push({ id: s.id, name: s.full_name, type: 'anniversary', date: nextOccurrence(s.hire_date) })
    }
    return items.sort((a, b) => a.date.getTime() - b.date.getTime()).slice(0, 10)
  }, [staff])

  const startEdit = (s: Profile) => {
    setEditingId(s.id)
    setDob(s.date_of_birth ?? '')
    setHire(s.hire_date ?? '')
  }

  const save = (id: string) => {
    updateDates.mutate(
      { id, date_of_birth: dob || null, hire_date: hire || null },
      { onSuccess: () => setEditingId(null) }
    )
  }

  if (isLoading) return <div className="flex justify-center py-10 text-slate-400"><Loader2 className="w-5 h-5 animate-spin" /></div>

  return (
    <div className="flex flex-col gap-5">
      {upcoming.length > 0 && (
        <div className="card p-4">
          <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-3">Coming up</h3>
          <ul className="flex flex-wrap gap-2">
            {upcoming.map((u, i) => (
              <li key={`${u.id}-${u.type}-${i}`} className="flex items-center gap-1.5 rounded-full bg-slate-100 dark:bg-slate-700 px-3 py-1 text-sm">
                {u.type === 'birthday' ? <Cake className="w-3.5 h-3.5 text-pink-500" /> : <Award className="w-3.5 h-3.5 text-amber-500" />}
                <span className="font-medium text-slate-700 dark:text-slate-200">{u.name}</span>
                <span className="text-slate-400">{format(u.date, 'd MMM')}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="card p-4">
        <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-3">Team dates</h3>
        <ul className="flex flex-col gap-2">
          {(staff as Profile[]).map(s => (
            <li key={s.id} className="flex items-center gap-3 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2">
              <span className="flex-1 min-w-0 text-sm font-medium text-slate-700 dark:text-slate-200 truncate">{s.full_name}</span>
              {editingId === s.id ? (
                <>
                  <input type="date" aria-label={`${s.full_name}'s date of birth`} value={dob} onChange={e => setDob(e.target.value)} className="input w-36 text-xs" />
                  <input type="date" aria-label={`${s.full_name}'s hire date`} value={hire} onChange={e => setHire(e.target.value)} className="input w-36 text-xs" />
                  <button type="button" onClick={() => save(s.id)} aria-label="Save dates" className="btn-icon text-green-600"><Check className="w-4 h-4" /></button>
                  <button type="button" onClick={() => setEditingId(null)} aria-label="Cancel editing dates" className="btn-icon text-slate-400"><XIcon className="w-4 h-4" /></button>
                </>
              ) : (
                <>
                  <span className="text-xs text-slate-400 w-36 shrink-0">{s.date_of_birth ? format(new Date(s.date_of_birth), 'd MMM yyyy') : 'No birthday set'}</span>
                  <span className="text-xs text-slate-400 w-36 shrink-0">{s.hire_date ? format(new Date(s.hire_date), 'd MMM yyyy') : 'No hire date set'}</span>
                  {(admin || s.id === currentUserId) && (
                    <button type="button" onClick={() => startEdit(s)} aria-label={`Edit ${s.full_name}'s dates`} className="btn-icon text-slate-400 shrink-0">
                      <Plus className="w-4 h-4" />
                    </button>
                  )}
                </>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
