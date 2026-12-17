import { useId, useMemo, useState } from 'react'
import { format } from 'date-fns'
import { Loader2, Plus, PlayCircle, Pencil, Check, X as XIcon, Trash2 } from 'lucide-react'
import { useStaff } from '../../hooks/useStaff'
import {
  useSalaryStructures, useSetSalary, usePayslips, useRunPayroll, useUpdatePayslipDeductions,
  usePayrollSettings, useSetPayrollSettings, useTaxSlabs, useAddTaxSlab, useRemoveTaxSlab,
} from '../../hooks/useHrms'

/** Payroll's write actions (salary, payroll runs, tax settings) are gated
 * to ADMIN_ROLES — the same standard as the rest of HRMS. Everyone can
 * still see their own payslips. */
export function PayrollTab({ admin }: { admin: boolean }) {
  const uid = useId()
  const { data: staff = [] } = useStaff()
  const { data: salaries = [] } = useSalaryStructures()
  const { data: payslips = [], isLoading } = usePayslips()
  const setSalary = useSetSalary()
  const runPayroll = useRunPayroll()
  const updateDeductions = useUpdatePayslipDeductions()

  const [salaryStaffId, setSalaryStaffId] = useState('')
  const [basicPay, setBasicPay] = useState('')
  const [effectiveFrom, setEffectiveFrom] = useState('')

  const [periodStart, setPeriodStart] = useState('')
  const [periodEnd, setPeriodEnd] = useState('')

  const [editingPayslipId, setEditingPayslipId] = useState<string | null>(null)
  const [editDeductions, setEditDeductions] = useState('')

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
    const lines = Array.from(latestSalaryByUser.entries()).map(([user_id, gross_pay]) => ({ user_id, gross_pay }))
    if (lines.length === 0) return
    runPayroll.mutate(
      { period_start: periodStart, period_end: periodEnd, lines },
      { onSuccess: () => { setPeriodStart(''); setPeriodEnd('') } }
    )
  }

  const startEditPayslip = (id: string, currentDeductions: number) => {
    setEditingPayslipId(id)
    setEditDeductions(String(currentDeductions))
  }

  const saveEditPayslip = (id: string, grossPay: number) => {
    updateDeductions.mutate(
      { id, grossPay, deductions: Number(editDeductions) || 0 },
      { onSuccess: () => setEditingPayslipId(null) }
    )
  }

  return (
    <div className="flex flex-col gap-5">
      {admin && <TaxSettingsPanel />}

      {admin && (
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
              Generates one payslip per staff member with a salary on file. Gross pay is their current basic pay; deductions are computed from the tax slabs configured above (0 if none are set) — edit an individual payslip afterward if it needs correcting.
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
          {admin ? 'All payslips' : 'My payslips'}
        </h3>
        {isLoading && <div className="flex justify-center py-10 text-slate-400"><Loader2 className="w-5 h-5 animate-spin" /></div>}
        {!isLoading && payslips.length === 0 && <p className="text-sm text-slate-400 py-4">No payslips generated yet.</p>}
        <ul className="flex flex-col gap-2">
          {payslips.map(p => (
            <li key={p.id} className="flex items-center gap-3 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate">
                  {admin ? p.profiles?.full_name ?? 'Unknown' : 'You'}
                  {p.payroll_runs && ` · ${format(new Date(p.payroll_runs.period_start), 'd MMM')} – ${format(new Date(p.payroll_runs.period_end), 'd MMM yyyy')}`}
                </p>
                {editingPayslipId === p.id ? (
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs text-slate-400">Gross ₹{p.gross_pay.toLocaleString('en-IN')} · Deductions</span>
                    <input
                      type="number" min="0" step="0.01" value={editDeductions} onChange={e => setEditDeductions(e.target.value)}
                      aria-label="Edit deductions" className="input w-24 text-xs py-0.5"
                    />
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">
                    Gross ₹{p.gross_pay.toLocaleString('en-IN')} · Deductions ₹{p.deductions.toLocaleString('en-IN')} · Net ₹{p.net_pay.toLocaleString('en-IN')}
                  </p>
                )}
              </div>
              {admin && editingPayslipId === p.id && (
                <div className="flex gap-1 shrink-0">
                  <button type="button" onClick={() => saveEditPayslip(p.id, p.gross_pay)} aria-label="Save deductions" className="btn-icon text-green-600"><Check className="w-4 h-4" /></button>
                  <button type="button" onClick={() => setEditingPayslipId(null)} aria-label="Cancel editing deductions" className="btn-icon text-slate-400"><XIcon className="w-4 h-4" /></button>
                </div>
              )}
              {admin && editingPayslipId !== p.id && (
                <button type="button" onClick={() => startEditPayslip(p.id, p.deductions)} aria-label="Edit payslip deductions" className="btn-icon text-slate-400 shrink-0">
                  <Pencil className="w-4 h-4" />
                </button>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

/**
 * Deliberately ships with no pre-filled slabs or standard deduction — tax
 * law changes yearly and by jurisdiction, so asserting a specific figure
 * here would risk presenting stale or wrong rules as fact. An admin enters
 * their own organization's current financial-year figures; an org with
 * nothing configured here gets 0 tax deductions on payroll runs, not a
 * guessed default (see lib/payrollTax.ts).
 */
function TaxSettingsPanel() {
  const uid = useId()
  const { data: settings } = usePayrollSettings()
  const setSettings = useSetPayrollSettings()
  const { data: slabs = [] } = useTaxSlabs()
  const addSlab = useAddTaxSlab()
  const removeSlab = useRemoveTaxSlab()

  const [standardDeduction, setStandardDeduction] = useState('')
  const [minIncome, setMinIncome] = useState('')
  const [maxIncome, setMaxIncome] = useState('')
  const [ratePercent, setRatePercent] = useState('')

  const effectiveStandardDeduction = standardDeduction || String(settings?.standard_deduction ?? 0)

  const saveStandardDeduction = (e: React.FormEvent) => {
    e.preventDefault()
    setSettings.mutate(Number(standardDeduction) || 0, { onSuccess: () => setStandardDeduction('') })
  }

  const submitSlab = (e: React.FormEvent) => {
    e.preventDefault()
    if (!minIncome || !ratePercent) return
    addSlab.mutate(
      { min_income: Number(minIncome), max_income: maxIncome ? Number(maxIncome) : null, rate_percent: Number(ratePercent), sort_order: slabs.length },
      { onSuccess: () => { setMinIncome(''); setMaxIncome(''); setRatePercent('') } }
    )
  }

  return (
    <div className="card p-4">
      <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-1">Tax settings</h3>
      <p className="text-xs text-slate-400 mb-3">
        No rates are pre-filled — tax law changes yearly, so enter your organization's current financial-year slabs and standard deduction below. Payroll runs compute deductions from exactly what's configured here.
      </p>

      <form onSubmit={saveStandardDeduction} className="flex items-end gap-2 mb-4">
        <div>
          <label htmlFor={`${uid}-std`} className="block text-xs font-medium text-slate-500 mb-1">Standard deduction (annual)</label>
          <input
            id={`${uid}-std`} type="number" min="0" step="0.01"
            value={standardDeduction} onChange={e => setStandardDeduction(e.target.value)}
            placeholder={String(settings?.standard_deduction ?? 0)} className="input w-48"
          />
        </div>
        <button type="submit" disabled={setSettings.isPending} className="btn btn-secondary">Save</button>
      </form>

      <form onSubmit={submitSlab} className="flex items-end gap-2 mb-4 flex-wrap">
        <div>
          <label htmlFor={`${uid}-min`} className="block text-xs font-medium text-slate-500 mb-1">From (annual)</label>
          <input id={`${uid}-min`} type="number" min="0" step="0.01" required value={minIncome} onChange={e => setMinIncome(e.target.value)} className="input w-32" />
        </div>
        <div>
          <label htmlFor={`${uid}-max`} className="block text-xs font-medium text-slate-500 mb-1">To (blank = no limit)</label>
          <input id={`${uid}-max`} type="number" min="0" step="0.01" value={maxIncome} onChange={e => setMaxIncome(e.target.value)} className="input w-32" />
        </div>
        <div>
          <label htmlFor={`${uid}-rate`} className="block text-xs font-medium text-slate-500 mb-1">Rate %</label>
          <input id={`${uid}-rate`} type="number" min="0" max="100" step="0.1" required value={ratePercent} onChange={e => setRatePercent(e.target.value)} className="input w-24" />
        </div>
        <button type="submit" disabled={addSlab.isPending} className="btn btn-secondary">
          {addSlab.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
          Add slab
        </button>
      </form>

      {slabs.length === 0 ? (
        <p className="text-sm text-slate-400">
          No slabs configured — payroll runs will deduct ₹0 tax until at least one is added. (Standard deduction currently: ₹{Number(effectiveStandardDeduction).toLocaleString('en-IN')})
        </p>
      ) : (
        <ul className="flex flex-col gap-1">
          {slabs.map(s => (
            <li key={s.id} className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-300">
              <span className="flex-1">
                ₹{s.min_income.toLocaleString('en-IN')} – {s.max_income != null ? `₹${s.max_income.toLocaleString('en-IN')}` : 'and above'} : {s.rate_percent}%
              </span>
              <button type="button" onClick={() => removeSlab.mutate(s.id)} aria-label="Remove tax slab" className="btn-icon text-slate-400">
                <Trash2 className="w-4 h-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
