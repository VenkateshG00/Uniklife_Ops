import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { taskIoLogService } from '../services/taskIoLogs'
import { useAuthStore } from '../stores/authStore'
import type { TaskIoLog, TaskIoDirection } from '../types'
import toast from 'react-hot-toast'

export function useTaskIoLogs(direction?: TaskIoDirection) {
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useQuery({
    queryKey: ['task-io-logs', orgId, direction],
    queryFn: () => taskIoLogService.listByOrg(orgId!, direction),
    enabled: !!orgId,
    staleTime: 30_000,
  })
}

export function useLogTaskIo() {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  const userId = useAuthStore(s => s.user?.id)
  return useMutation({
    mutationFn: (payload: Partial<TaskIoLog> & { direction: TaskIoDirection }) => {
      if (!orgId || !userId) throw new Error('Not authenticated')
      return taskIoLogService.create({
        status: 'completed',
        ...payload,
        organization_id: orgId,
        performed_by: userId,
      })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['task-io-logs'] })
    },
    onError: (err: Error) => toast.error(`Failed to write log: ${err.message}`),
  })
}
