import { useMemo } from 'react'
import { format } from 'date-fns'
import { Loader2, LogIn, LogOut } from 'lucide-react'
import { useAttendance, useClockIn, useClockOut } from '../../hooks/useHrms'

function todayStr() {
  return format(new Date(), 'yyyy-MM-dd')
}

function hoursWorked(clockIn: string, clockOut?: string | null) {
  if (!clockOut) return null
  const ms = new Date(clockOut).getTime() - new Date(clockIn).getTime()
  return (ms / (1000 * 60 * 60)).toFixed(1)
}

export function AttendanceTab({ admin, currentUserId }: { admin: boolean; currentUserId?: string }) {
  const { data: records = [], isLoading } = useAttendance()
  const clockIn = useClockIn()
  const clockOut = useClockOut()

  const todaysRecord = useMemo(
    () => records.find(r => r.user_id === currentUserId && r.work_date === todayStr()),
    [records, currentUserId]
  )

  return (
    <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
      <div className="card p-4 w-full lg:w-80 shrink-0 flex flex-col gap-3">
        <h3 className="font-semibold text-slate-800 dark:text-slate-100">Today</h3>
        {!todaysRecord && (
          <button type="button" disabled={clockIn.isPending} onClick={() => clockIn.mutate(todayStr())} className="btn btn-primary">
            {clockIn.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
            Clock in
          </button>
        )}
        {todaysRecord && !todaysRecord.clock_out && (
          <>
            <p className="text-sm text-slate-500">Clocked in at {format(new Date(todaysRecord.clock_in), 'h:mm a')}</p>
            <button type="button" disabled={clockOut.isPending} onClick={() => clockOut.mutate(todaysRecord.id)} className="btn btn-secondary">
              {clockOut.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogOut className="w-4 h-4" />}
              Clock out
            </button>
          </>
        )}
        {todaysRecord?.clock_out && (
          <p className="text-sm text-slate-500">
            Done for today — {format(new Date(todaysRecord.clock_in), 'h:mm a')} to {format(new Date(todaysRecord.clock_out), 'h:mm a')}
            {' '}({hoursWorked(todaysRecord.clock_in, todaysRecord.clock_out)}h)
          </p>
        )}
      </div>

      <div className="card p-4 flex-1 min-w-0">
        <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-3">
          {admin ? 'All attendance' : 'My attendance'}
        </h3>
        {isLoading && <div className="flex justify-center py-10 text-slate-400"><Loader2 className="w-5 h-5 animate-spin" /></div>}
        {!isLoading && records.length === 0 && <p className="text-sm text-slate-400 py-4">No attendance recorded yet.</p>}
        <ul className="flex flex-col gap-2">
          {records.map(r => (
            <li key={r.id} className="flex items-center gap-3 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2">
              <p className="flex-1 min-w-0 text-sm font-medium text-slate-700 dark:text-slate-200 truncate">
                {admin ? r.profiles?.full_name ?? 'Unknown' : 'You'} · {format(new Date(r.work_date), 'd MMM yyyy')} · {format(new Date(r.clock_in), 'h:mm a')}
                {r.clock_out ? ` – ${format(new Date(r.clock_out), 'h:mm a')} (${hoursWorked(r.clock_in, r.clock_out)}h)` : ' – still clocked in'}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
