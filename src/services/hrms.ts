import { supabase } from '../lib/supabase'
import type {
  LeaveRequest, Shift, OrgHoliday, AttendanceRecord, SalaryStructure,
  PayrollRun, Payslip, JobOpening, Candidate, CandidateStage, PerformanceReview,
} from '../types'

export const orgHolidaysService = {
  async listByOrg(organizationId: string) {
    const { data, error } = await supabase
      .from('org_holidays')
      .select('*')
      .eq('organization_id', organizationId)
      .order('date', { ascending: true })
    if (error) throw error
    return data as OrgHoliday[]
  },

  async create(payload: Pick<OrgHoliday, 'organization_id' | 'date' | 'name' | 'created_by'>) {
    const { data, error } = await supabase
      .from('org_holidays')
      .insert(payload)
      .select()
      .single()
    if (error) throw error
    return data as OrgHoliday
  },

  async remove(id: string) {
    const { error } = await supabase.from('org_holidays').delete().eq('id', id)
    if (error) throw error
  },
}

export const leaveRequestsService = {
  /** RLS already scopes this to "my own rows" for non-admins and "every row
   * in the org" for admins — no separate "listMine" query needed. */
  async listByOrg(organizationId: string) {
    const { data, error } = await supabase
      .from('leave_requests')
      .select('*, profiles!user_id(full_name)')
      .eq('organization_id', organizationId)
      .order('start_date', { ascending: false })
    if (error) throw error
    return data as (LeaveRequest & { profiles?: { full_name: string } | null })[]
  },

  async create(payload: Pick<LeaveRequest, 'organization_id' | 'user_id' | 'start_date' | 'end_date' | 'reason'>) {
    const { data, error } = await supabase
      .from('leave_requests')
      .insert(payload)
      .select()
      .single()
    if (error) throw error
    return data as LeaveRequest
  },

  async review(id: string, status: 'approved' | 'rejected', reviewerId: string) {
    const { data, error } = await supabase
      .from('leave_requests')
      .update({ status, reviewed_by: reviewerId, reviewed_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data as LeaveRequest
  },

  async cancel(id: string) {
    const { error } = await supabase.from('leave_requests').delete().eq('id', id)
    if (error) throw error
  },
}

export const shiftsService = {
  async listByOrg(organizationId: string) {
    const { data, error } = await supabase
      .from('shifts')
      .select('*, profiles!user_id(full_name)')
      .eq('organization_id', organizationId)
      .order('shift_date', { ascending: true })
    if (error) throw error
    return data as (Shift & { profiles?: { full_name: string } | null })[]
  },

  async create(payload: Pick<Shift, 'organization_id' | 'user_id' | 'shift_date' | 'start_time' | 'end_time' | 'label' | 'created_by'>) {
    const { data, error } = await supabase
      .from('shifts')
      .insert(payload)
      .select()
      .single()
    if (error) throw error
    return data as Shift
  },

  async remove(id: string) {
    const { error } = await supabase.from('shifts').delete().eq('id', id)
    if (error) throw error
  },
}

export const attendanceService = {
  /** RLS scopes this to "my own rows" for non-admins, "every row" for
   * admins — same pattern as leaveRequestsService.listByOrg. */
  async listByOrg(organizationId: string) {
    const { data, error } = await supabase
      .from('attendance_records')
      .select('*, profiles!user_id(full_name)')
      .eq('organization_id', organizationId)
      .order('work_date', { ascending: false })
    if (error) throw error
    return data as (AttendanceRecord & { profiles?: { full_name: string } | null })[]
  },

  async clockIn(payload: Pick<AttendanceRecord, 'organization_id' | 'user_id' | 'work_date' | 'clock_in'>) {
    const { data, error } = await supabase
      .from('attendance_records')
      .insert(payload)
      .select()
      .single()
    if (error) throw error
    return data as AttendanceRecord
  },

  async clockOut(id: string, clockOut: string) {
    const { data, error } = await supabase
      .from('attendance_records')
      .update({ clock_out: clockOut })
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data as AttendanceRecord
  },
}

export const salaryService = {
  async listByOrg(organizationId: string) {
    const { data, error } = await supabase
      .from('salary_structures')
      .select('*, profiles!user_id(full_name)')
      .eq('organization_id', organizationId)
      .order('effective_from', { ascending: false })
    if (error) throw error
    return data as (SalaryStructure & { profiles?: { full_name: string } | null })[]
  },

  async create(payload: Pick<SalaryStructure, 'organization_id' | 'user_id' | 'basic_pay' | 'effective_from' | 'created_by'>) {
    const { data, error } = await supabase
      .from('salary_structures')
      .insert(payload)
      .select()
      .single()
    if (error) throw error
    return data as SalaryStructure
  },
}

export const payrollService = {
  async listRuns(organizationId: string) {
    const { data, error } = await supabase
      .from('payroll_runs')
      .select('*')
      .eq('organization_id', organizationId)
      .order('period_start', { ascending: false })
    if (error) throw error
    return data as PayrollRun[]
  },

  async listPayslips(organizationId: string) {
    const { data, error } = await supabase
      .from('payslips')
      .select('*, profiles!user_id(full_name), payroll_runs!payroll_run_id(period_start, period_end)')
      .eq('organization_id', organizationId)
      .order('created_at', { ascending: false })
    if (error) throw error
    return data as (Payslip & {
      profiles?: { full_name: string } | null
      payroll_runs?: { period_start: string; period_end: string } | null
    })[]
  },

  /** Creates a run plus one payslip per listed staff member in a single
   * pass — a "run" with no payslips isn't a meaningful intermediate state
   * worth exposing in the UI. */
  async runPayroll(
    organizationId: string,
    createdBy: string,
    periodStart: string,
    periodEnd: string,
    lines: { user_id: string; gross_pay: number; deductions: number }[],
  ) {
    const { data: run, error: runError } = await supabase
      .from('payroll_runs')
      .insert({ organization_id: organizationId, period_start: periodStart, period_end: periodEnd, created_by: createdBy })
      .select()
      .single()
    if (runError) throw runError

    const payslipRows = lines.map(l => ({
      organization_id: organizationId,
      payroll_run_id: (run as PayrollRun).id,
      user_id: l.user_id,
      gross_pay: l.gross_pay,
      deductions: l.deductions,
      net_pay: l.gross_pay - l.deductions,
    }))
    const { error: payslipError } = await supabase.from('payslips').insert(payslipRows)
    if (payslipError) throw payslipError

    return run as PayrollRun
  },
}

export const recruitmentService = {
  async listOpenings(organizationId: string) {
    const { data, error } = await supabase
      .from('job_openings')
      .select('*')
      .eq('organization_id', organizationId)
      .order('created_at', { ascending: false })
    if (error) throw error
    return data as JobOpening[]
  },

  async createOpening(payload: Pick<JobOpening, 'organization_id' | 'title' | 'department' | 'description' | 'created_by'>) {
    const { data, error } = await supabase
      .from('job_openings')
      .insert(payload)
      .select()
      .single()
    if (error) throw error
    return data as JobOpening
  },

  async closeOpening(id: string) {
    const { error } = await supabase.from('job_openings').update({ status: 'closed' }).eq('id', id)
    if (error) throw error
  },

  async listCandidates(organizationId: string) {
    const { data, error } = await supabase
      .from('candidates')
      .select('*, job_openings!opening_id(title)')
      .eq('organization_id', organizationId)
      .order('created_at', { ascending: false })
    if (error) throw error
    return data as (Candidate & { job_openings?: { title: string } | null })[]
  },

  async addCandidate(payload: Pick<Candidate, 'organization_id' | 'opening_id' | 'full_name' | 'email' | 'phone' | 'created_by'>) {
    const { data, error } = await supabase
      .from('candidates')
      .insert(payload)
      .select()
      .single()
    if (error) throw error
    return data as Candidate
  },

  async moveCandidateStage(id: string, stage: CandidateStage) {
    const { data, error } = await supabase
      .from('candidates')
      .update({ stage })
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data as Candidate
  },
}

export const performanceReviewsService = {
  async listByOrg(organizationId: string) {
    const { data, error } = await supabase
      .from('performance_reviews')
      .select('*, profiles!user_id(full_name)')
      .eq('organization_id', organizationId)
      .order('created_at', { ascending: false })
    if (error) throw error
    return data as (PerformanceReview & { profiles?: { full_name: string } | null })[]
  },

  async create(payload: Pick<PerformanceReview, 'organization_id' | 'user_id' | 'reviewer_id' | 'period_label' | 'rating' | 'strengths' | 'improvements'> & { status?: 'draft' | 'submitted' }) {
    const { data, error } = await supabase
      .from('performance_reviews')
      .insert(payload)
      .select()
      .single()
    if (error) throw error
    return data as PerformanceReview
  },

  async acknowledge(id: string) {
    const { data, error } = await supabase
      .from('performance_reviews')
      .update({ status: 'acknowledged' })
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data as PerformanceReview
  },
}
