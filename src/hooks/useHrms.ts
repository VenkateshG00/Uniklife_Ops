import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { orgHolidaysService, leaveRequestsService, shiftsService } from '../services/hrms'
import { useAuthStore } from '../stores/authStore'
import type { OrgHoliday } from '../types'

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
