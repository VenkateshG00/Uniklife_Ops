import { useId, useMemo, useState } from 'react'
import { format } from 'date-fns'
import { Loader2, Plus, PlayCircle } from 'lucide-react'
import { useStaff } from '../../hooks/useStaff'
import {
  useSalaryStructures, useSetSalary, usePayslips, useRunPayroll,
} from '../../hooks/useHrms'

/** Payroll's write actions (setting salary, running a payroll cycle) are
 * super_admin only — narrower than the rest of HRMS's admin gate, since
 * salary data is materially more sensitive. Everyone can still see their
 * own payslips. */
export function PayrollTab({ isSuperAdmin }: { isSuperAdmin: boolean }) {
  const uid = useId()
  const { data: staff = [] } = useStaff()
  const { data: salaries = [] } = useSalaryStructures()
  const { data: payslips = [], isLoading } = usePayslips()
  const setSalary = useSetSalary()
  const runPayroll = useRunPayroll()

  const [salaryStaffId, setSalaryStaffId] = useState('')
  const [basicPay, setBasicPay] = useState('')
  const [effectiveFrom, setEffectiveFrom] = useState('')

  const [periodStart, setPeriodStart] = useState('')
  const [periodEnd, setPeriodEnd] = useState('')

  // Latest salary_structures row per user — listByOrg already orders by
  // effective_from desc, so the first match per user is the current rate.
  const latestSalaryByUser = useMemo(() => {
    const map = new Map<string, number>()
    for (const s of salaries) if (!map.has(s.user_id)) map.set(s.user_id, s.basic_pay)
    return map
  }, [salaries])

  const submitSalary = (e: React.FormEvent) => {
    e.preventDefault()
    if (!salaryStaffId || !basicPay || !effectiveFrom) return
    setSalary.mutate(
      { user_id: salaryStaffId, basic_pay: Number(basicPay), effective_from: effectiveFrom },
      { onSuccess: () => { setBasicPay(''); setEffectiveFrom('') } }
    )
  }

  const submitPayrollRun = (e: React.FormEvent) => {
    e.preventDefault()
    if (!periodStart || !periodEnd) return
    const lines = Array.from(latestSalaryByUser.entries()).map(([user_id, gross_pay]) => ({ user_id, gross_pay, deductions: 0 }))
    if (lines.length === 0) return
    runPayroll.mutate(
      { period_start: periodStart, period_end: periodEnd, lines },
      { onSuccess: () => { setPeriodStart(''); setPeriodEnd('') } }
    )
  }

  return (
    <div className="flex flex-col gap-5">
      {isSuperAdmin && (
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
          <form onSubmit={submitSalary} className="card p-4 w-full lg:w-80 shrink-0 flex flex-col gap-3">
            <h3 className="font-semibold text-slate-800 dark:text-slate-100">Set salary</h3>
            <div>
              <label htmlFor={`${uid}-staff`} className="block text-xs font-medium text-slate-500 mb-1">Staff member</label>
              <select id={`${uid}-staff`} required value={salaryStaffId} onChange={e => setSalaryStaffId(e.target.value)} className="input">
                <option value="">Select…</option>
                {staff.map(s => <option key={s.id} value={s.id}>{s.full_name}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor={`${uid}-basic`} className="block text-xs font-medium text-slate-500 mb-1">Basic pay (monthly)</label>
              <input id={`${uid}-basic`} type="number" min="0" step="0.01" required value={basicPay} onChange={e => setBasicPay(e.target.value)} className="input" />
            </div>
            <div>
              <label htmlFor={`${uid}-effective`} className="block text-xs font-medium text-slate-500 mb-1">Effective from</label>
              <input id={`${uid}-effective`} type="date" required value={effectiveFrom} onChange={e => setEffectiveFrom(e.target.value)} className="input" />
            </div>
            <button type="submit" disabled={setSalary.isPending} className="btn btn-primary">
              {setSalary.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              Set salary
            </button>
          </form>

          <form onSubmit={submitPayrollRun} className="card p-4 w-full lg:w-80 shrink-0 flex flex-col gap-3">
            <h3 className="font-semibold text-slate-800 dark:text-slate-100">Run payroll</h3>
            <p className="text-xs text-slate-400">
              Generates one payslip per staff member with a salary on file, using their current basic pay as gross pay with no deductions — adjust individual payslips later if needed.
            </p>
            <div>
              <label htmlFor={`${uid}-pstart`} className="block text-xs font-medium text-slate-500 mb-1">Period start</label>
              <input id={`${uid}-pstart`} type="date" required value={periodStart} onChange={e => setPeriodStart(e.target.value)} className="input" />
            </div>
            <div>
              <label htmlFor={`${uid}-pend`} className="block text-xs font-medium text-slate-500 mb-1">Period end</label>
              <input id={`${uid}-pend`} type="date" required value={periodEnd} onChange={e => setPeriodEnd(e.target.value)} className="input" />
            </div>
            <button type="submit" disabled={runPayroll.isPending || latestSalaryByUser.size === 0} className="btn btn-primary">
              {runPayroll.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <PlayCircle className="w-4 h-4" />}
              Run payroll ({latestSalaryByUser.size} staff)
            </button>
          </form>
        </div>
      )}

      <div className="card p-4">
        <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-3">
          {isSuperAdmin ? 'All payslips' : 'My payslips'}
        </h3>
        {isLoading && <div className="flex justify-center py-10 text-slate-400"><Loader2 className="w-5 h-5 animate-spin" /></div>}
        {!isLoading && payslips.length === 0 && <p className="text-sm text-slate-400 py-4">No payslips generated yet.</p>}
        <ul className="flex flex-col gap-2">
          {payslips.map(p => (
            <li key={p.id} className="flex items-center gap-3 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate">
                  {isSuperAdmin ? p.profiles?.full_name ?? 'Unknown' : 'You'}
                  {p.payroll_runs && ` · ${format(new Date(p.payroll_runs.period_start), 'd MMM')} – ${format(new Date(p.payroll_runs.period_end), 'd MMM yyyy')}`}
                </p>
                <p className="text-xs text-slate-400">
                  Gross ₹{p.gross_pay.toLocaleString('en-IN')} · Deductions ₹{p.deductions.toLocaleString('en-IN')} · Net ₹{p.net_pay.toLocaleString('en-IN')}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
