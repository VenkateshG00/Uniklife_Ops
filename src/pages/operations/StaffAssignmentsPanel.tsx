import { useState } from 'react'
import {
  UserPlus, Trash2, CheckCircle2, Clock, Loader2, X,
} from 'lucide-react'
import { cn, formatDateTime } from '../../lib/utils'
import {
  useStaffAssignments, useAssignStaff, useRemoveStaffAssignment, useCheckInStaff,
} from '../../hooks/useEventFeatures'
import { useStaff } from '../../hooks/useStaff'
import type { EventStaffAssignment } from '../../types'

interface Props {
  eventId: string
  operationPlanId: string
  isAdmin: boolean
}

const ASSIGNMENT_ROLES: { value: string; label: string; color: string }[] = [
  { value: 'event_manager',       label: 'Event Manager',       color: 'bg-brand-100 text-brand-700' },
  { value: 'office_coordinator',  label: 'Office Coordinator',  color: 'bg-purple-100 text-purple-700' },
  { value: 'office_staff',        label: 'Office Staff',        color: 'bg-blue-100 text-blue-700' },
  { value: 'onsite_staff',        label: 'Onsite Staff',        color: 'bg-emerald-100 text-emerald-700' },
  { value: 'procurement_staff',   label: 'Procurement',         color: 'bg-amber-100 text-amber-700' },
  { value: 'event_assistant',     label: 'Event Assistant',     color: 'bg-pink-100 text-pink-700' },
]

const ROLE_MAP = Object.fromEntries(ASSIGNMENT_ROLES.map(r => [r.value, r]))

export function StaffAssignmentsPanel({ eventId, operationPlanId, isAdmin }: Props) {
  const { data: assignments = [], isLoading } = useStaffAssignments(eventId)
  const { data: staffList = [] } = useStaff()
  const assign = useAssignStaff(eventId)
  const remove = useRemoveStaffAssignment(eventId)
  const checkIn = useCheckInStaff(eventId)

  const [showForm, setShowForm] = useState(false)
  const [staffId, setStaffId] = useState('')
  const [role, setRole] = useState('onsite_staff')
  const [reportingTime, setReportingTime] = useState('')
  const [notes, setNotes] = useState('')

  const assignedIds = new Set(assignments.map(a => a.staff_id))
  const available = staffList.filter(s => !assignedIds.has(s.id))

  function handleAssign() {
    if (!staffId) return
    assign.mutate(
      {
        staff_id: staffId,
        operation_plan_id: operationPlanId,
        role: role as EventStaffAssignment['role'],
        reporting_time: reportingTime || undefined,
        notes: notes || undefined,
      },
      {
        onSuccess: () => {
          setShowForm(false)
          setStaffId('')
          setRole('onsite_staff')
          setReportingTime('')
          setNotes('')
        },
      }
    )
  }

  if (isLoading) {
    return <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-brand-500" /></div>
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">{assignments.length} staff assigned</p>
        {isAdmin && !showForm && (
          <button onClick={() => setShowForm(true)} className="btn btn-primary btn-sm flex items-center gap-1">
            <UserPlus className="w-3.5 h-3.5" /> Assign Staff
          </button>
        )}
      </div>

      {showForm && (
        <div className="card p-4 space-y-3 border-brand-200 border">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-semibold">Assign Team Member</h3>
            <button onClick={() => setShowForm(false)} className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-500 mb-1 block">Staff Member *</span>
              <select value={staffId} onChange={e => setStaffId(e.target.value)} className="input text-sm w-full">
                <option value="">Select...</option>
                {available.map(s => (
                  <option key={s.id} value={s.id}>{s.full_name} ({s.role})</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-500 mb-1 block">Assignment Role *</span>
              <select value={role} onChange={e => setRole(e.target.value)} className="input text-sm w-full">
                {ASSIGNMENT_ROLES.map(r => (
                  <option key={r.value} value={r.value}>{r.label}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-500 mb-1 block">Reporting Time</span>
              <input type="datetime-local" value={reportingTime} onChange={e => setReportingTime(e.target.value)} className="input text-sm w-full" />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-500 mb-1 block">Notes</span>
              <input type="text" value={notes} onChange={e => setNotes(e.target.value)} className="input text-sm w-full" placeholder="Responsibilities..." />
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setShowForm(false)} className="btn btn-ghost btn-sm">Cancel</button>
            <button onClick={handleAssign} disabled={!staffId || assign.isPending} className="btn btn-primary btn-sm">
              {assign.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Assign'}
            </button>
          </div>
        </div>
      )}

      {assignments.length === 0 ? (
        <p className="text-xs text-slate-400 py-6 text-center">No team members assigned to this event yet.</p>
      ) : (
        <div className="space-y-2">
          {assignments.map(a => {
            const r = ROLE_MAP[a.role]
            const staff = (a as any).staff
            return (
              <div key={a.id} className="flex items-center gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                <div className="w-9 h-9 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-sm font-bold shrink-0">
                  {(staff?.full_name ?? '?')[0].toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">{staff?.full_name ?? 'Unknown'}</span>
                    <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full font-medium', r?.color ?? 'bg-slate-100 text-slate-600')}>
                      {r?.label ?? a.role}
                    </span>
                    {a.checked_in_at && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-medium flex items-center gap-0.5">
                        <CheckCircle2 className="w-3 h-3" /> Checked In
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-xs text-slate-500 mt-0.5">
                    {a.reporting_time && (
                      <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {formatDateTime(a.reporting_time)}</span>
                    )}
                    {a.notes && <span className="truncate">{a.notes}</span>}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {!a.checked_in_at && (
                    <button
                      onClick={() => checkIn.mutate(a.id)}
                      className="btn btn-ghost btn-sm text-emerald-600 hover:text-emerald-700 py-0.5 px-2 text-xs"
                      title="Check In"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {isAdmin && (
                    <button
                      onClick={() => { if (confirm('Remove this staff assignment?')) remove.mutate(a.id) }}
                      className="btn btn-ghost btn-sm text-red-500 hover:text-red-600 py-0.5 px-2 text-xs"
                      title="Remove"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
