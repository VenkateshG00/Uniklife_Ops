import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import {
  orgHolidaysService, leaveRequestsService, shiftsService,
  attendanceService, salaryService, payrollService, payrollSettingsService, taxSlabsService,
  recruitmentService, performanceReviewsService,
} from '../services/hrms'
import { useAuthStore } from '../stores/authStore'
import type { OrgHoliday, CandidateStage, PerformanceReview } from '../types'

export function useOrgHolidays() {
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useQuery({
    queryKey: ['org-holidays', orgId],
    queryFn: () => orgHolidaysService.listByOrg(orgId!),
    enabled: !!orgId,
  })
}

export function useCreateOrgHoliday() {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  const userId = useAuthStore(s => s.user?.id)
  return useMutation({
    mutationFn: (payload: Pick<OrgHoliday, 'date' | 'name'>) => {
      if (!orgId || !userId) throw new Error('Not authenticated')
      return orgHolidaysService.create({ ...payload, organization_id: orgId, created_by: userId })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['org-holidays'] })
      toast.success('Holiday added')
    },
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}

export function useRemoveOrgHoliday() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => orgHolidaysService.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['org-holidays'] })
      toast.success('Holiday removed')
    },
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}

export function useLeaveRequests() {
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useQuery({
    queryKey: ['leave-requests', orgId],
    queryFn: () => leaveRequestsService.listByOrg(orgId!),
    enabled: !!orgId,
  })
}

export function useCreateLeaveRequest() {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  const userId = useAuthStore(s => s.user?.id)
  return useMutation({
    mutationFn: (payload: { start_date: string; end_date: string; reason?: string }) => {
      if (!orgId || !userId) throw new Error('Not authenticated')
      return leaveRequestsService.create({ ...payload, organization_id: orgId, user_id: userId })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['leave-requests'] })
      toast.success('Leave request submitted')
    },
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}

export function useReviewLeaveRequest() {
  const qc = useQueryClient()
  const userId = useAuthStore(s => s.user?.id)
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'approved' | 'rejected' }) => {
      if (!userId) throw new Error('Not authenticated')
      return leaveRequestsService.review(id, status, userId)
    },
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: ['leave-requests'] })
      toast.success(variables.status === 'approved' ? 'Leave approved' : 'Leave rejected')
    },
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}

export function useCancelLeaveRequest() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => leaveRequestsService.cancel(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['leave-requests'] })
      toast.success('Leave request cancelled')
    },
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}

export function useShifts() {
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useQuery({
    queryKey: ['shifts', orgId],
    queryFn: () => shiftsService.listByOrg(orgId!),
    enabled: !!orgId,
  })
}

export function useCreateShift() {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  const userId = useAuthStore(s => s.user?.id)
  return useMutation({
    mutationFn: (payload: { user_id: string; shift_date: string; start_time: string; end_time: string; label?: string }) => {
      if (!orgId || !userId) throw new Error('Not authenticated')
      return shiftsService.create({ ...payload, organization_id: orgId, created_by: userId })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['shifts'] })
      toast.success('Shift assigned')
    },
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}

export function useRemoveShift() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => shiftsService.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['shifts'] })
      toast.success('Shift removed')
    },
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}

// ─── Attendance ─────────────────────────────────────────────────────────────

export function useAttendance() {
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useQuery({
    queryKey: ['attendance', orgId],
    queryFn: () => attendanceService.listByOrg(orgId!),
    enabled: !!orgId,
  })
}

export function useClockIn() {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  const userId = useAuthStore(s => s.user?.id)
  return useMutation({
    mutationFn: (workDate: string) => {
      if (!orgId || !userId) throw new Error('Not authenticated')
      return attendanceService.clockIn({ organization_id: orgId, user_id: userId, work_date: workDate, clock_in: new Date().toISOString() })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['attendance'] })
      toast.success('Clocked in')
    },
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}

export function useClockOut() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => attendanceService.clockOut(id, new Date().toISOString()),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['attendance'] })
      toast.success('Clocked out')
    },
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}

// ─── Payroll ────────────────────────────────────────────────────────────────

export function useSalaryStructures() {
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useQuery({
    queryKey: ['salary-structures', orgId],
    queryFn: () => salaryService.listByOrg(orgId!),
    enabled: !!orgId,
  })
}

export function useSetSalary() {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  const userId = useAuthStore(s => s.user?.id)
  return useMutation({
    mutationFn: (payload: { user_id: string; basic_pay: number; effective_from: string }) => {
      if (!orgId || !userId) throw new Error('Not authenticated')
      return salaryService.create({ ...payload, organization_id: orgId, created_by: userId })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['salary-structures'] })
      toast.success('Salary set')
    },
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}

export function usePayrollRuns() {
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useQuery({
    queryKey: ['payroll-runs', orgId],
    queryFn: () => payrollService.listRuns(orgId!),
    enabled: !!orgId,
  })
}

export function usePayslips() {
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useQuery({
    queryKey: ['payslips', orgId],
    queryFn: () => payrollService.listPayslips(orgId!),
    enabled: !!orgId,
  })
}

export function useRunPayroll() {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  const userId = useAuthStore(s => s.user?.id)
  return useMutation({
    mutationFn: (payload: { period_start: string; period_end: string; lines: { user_id: string; gross_pay: number }[] }) => {
      if (!orgId || !userId) throw new Error('Not authenticated')
      return payrollService.runPayroll(orgId, userId, payload.period_start, payload.period_end, payload.lines)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['payroll-runs'] })
      qc.invalidateQueries({ queryKey: ['payslips'] })
      toast.success('Payroll run complete')
    },
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}

export function useUpdatePayslipDeductions() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, grossPay, deductions }: { id: string; grossPay: number; deductions: number }) =>
      payrollService.updatePayslipDeductions(id, grossPay, deductions),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['payslips'] })
      toast.success('Payslip updated')
    },
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}

// ─── Payroll tax settings ───────────────────────────────────────────────────

export function usePayrollSettings() {
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useQuery({
    queryKey: ['payroll-settings', orgId],
    queryFn: () => payrollSettingsService.get(orgId!),
    enabled: !!orgId,
  })
}

export function useSetPayrollSettings() {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useMutation({
    mutationFn: (standardDeduction: number) => {
      if (!orgId) throw new Error('Not authenticated')
      return payrollSettingsService.upsert(orgId, standardDeduction)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['payroll-settings'] })
      toast.success('Payroll settings saved')
    },
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}

export function useTaxSlabs() {
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useQuery({
    queryKey: ['tax-slabs', orgId],
    queryFn: () => taxSlabsService.listByOrg(orgId!),
    enabled: !!orgId,
  })
}

export function useAddTaxSlab() {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useMutation({
    mutationFn: (payload: { min_income: number; max_income: number | null; rate_percent: number; sort_order: number }) => {
      if (!orgId) throw new Error('Not authenticated')
      return taxSlabsService.create({ ...payload, organization_id: orgId })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tax-slabs'] })
      toast.success('Tax slab added')
    },
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}

export function useRemoveTaxSlab() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => taxSlabsService.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tax-slabs'] })
      toast.success('Tax slab removed')
    },
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}

// ─── Recruitment / onboarding ───────────────────────────────────────────────

export function useJobOpenings() {
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useQuery({
    queryKey: ['job-openings', orgId],
    queryFn: () => recruitmentService.listOpenings(orgId!),
    enabled: !!orgId,
  })
}

export function useCreateJobOpening() {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  const userId = useAuthStore(s => s.user?.id)
  return useMutation({
    mutationFn: (payload: { title: string; department?: string; description?: string }) => {
      if (!orgId || !userId) throw new Error('Not authenticated')
      return recruitmentService.createOpening({
        ...payload,
        department: payload.department ?? null,
        description: payload.description ?? null,
        organization_id: orgId,
        created_by: userId,
      })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['job-openings'] })
      toast.success('Opening created')
    },
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}

export function useCloseJobOpening() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => recruitmentService.closeOpening(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['job-openings'] })
      toast.success('Opening closed')
    },
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}

export function useCandidates() {
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useQuery({
    queryKey: ['candidates', orgId],
    queryFn: () => recruitmentService.listCandidates(orgId!),
    enabled: !!orgId,
  })
}

export function useAddCandidate() {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  const userId = useAuthStore(s => s.user?.id)
  return useMutation({
    mutationFn: (payload: { opening_id: string; full_name: string; email?: string; phone?: string }) => {
      if (!orgId || !userId) throw new Error('Not authenticated')
      return recruitmentService.addCandidate({
        ...payload,
        email: payload.email ?? null,
        phone: payload.phone ?? null,
        organization_id: orgId,
        created_by: userId,
      })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['candidates'] })
      toast.success('Candidate added')
    },
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}

export function useMoveCandidateStage() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, stage }: { id: string; stage: CandidateStage }) => recruitmentService.moveCandidateStage(id, stage),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['candidates'] }),
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}

// ─── Performance reviews ────────────────────────────────────────────────────

export function usePerformanceReviews() {
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useQuery({
    queryKey: ['performance-reviews', orgId],
    queryFn: () => performanceReviewsService.listByOrg(orgId!),
    enabled: !!orgId,
  })
}

export function useCreatePerformanceReview() {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  const userId = useAuthStore(s => s.user?.id)
  return useMutation({
    mutationFn: (payload: Pick<PerformanceReview, 'user_id' | 'period_label' | 'rating' | 'strengths' | 'improvements'> & { status?: 'draft' | 'submitted' }) => {
      if (!orgId || !userId) throw new Error('Not authenticated')
      return performanceReviewsService.create({ ...payload, organization_id: orgId, reviewer_id: userId })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['performance-reviews'] })
      toast.success('Review saved')
    },
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}

export function useAcknowledgeReview() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => performanceReviewsService.acknowledge(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['performance-reviews'] })
      toast.success('Review acknowledged')
    },
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}
