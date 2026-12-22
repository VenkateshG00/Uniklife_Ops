import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { taskTimeEntryService } from '../services/taskTimeEntries'
import { useAuthStore } from '../stores/authStore'

export function useTaskTimeEntries(taskId: string | null) {
  return useQuery({
    queryKey: ['task-time-entries', taskId],
    queryFn: () => taskTimeEntryService.listForTask(taskId!),
    enabled: !!taskId,
  })
}

export function useRunningTimer() {
  const userId = useAuthStore(s => s.user?.id)
  return useQuery({
    queryKey: ['running-timer', userId],
    queryFn: () => taskTimeEntryService.getRunning(userId!),
    enabled: !!userId,
    refetchInterval: 60_000,
  })
}

export function useStartTimer() {
  const qc = useQueryClient()
  const userId = useAuthStore(s => s.user?.id)
  const orgId = useAuthStore(s => s.profile?.organization_id)

  return useMutation({
    mutationFn: (taskId: string) =>
      taskTimeEntryService.start({
        task_id: taskId,
        organization_id: orgId!,
        user_id: userId!,
      }),
    onSuccess: (_, taskId) => {
      qc.invalidateQueries({ queryKey: ['task-time-entries', taskId] })
      qc.invalidateQueries({ queryKey: ['running-timer'] })
    },
  })
}

export function useStopTimer() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (entryId: string) => taskTimeEntryService.stop(entryId),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ['task-time-entries', data.task_id] })
      qc.invalidateQueries({ queryKey: ['running-timer'] })
    },
  })
}

export function useAddManualTime() {
  const qc = useQueryClient()
  const userId = useAuthStore(s => s.user?.id)
  const orgId = useAuthStore(s => s.profile?.organization_id)

  return useMutation({
    mutationFn: (entry: {
      task_id: string
      duration_minutes: number
      description: string
      started_at: string
    }) =>
      taskTimeEntryService.addManual({
        ...entry,
        organization_id: orgId!,
        user_id: userId!,
      }),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ['task-time-entries', vars.task_id] })
    },
  })
}

export function useRemoveTimeEntry() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (entry: { id: string; task_id: string }) =>
      taskTimeEntryService.remove(entry.id),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ['task-time-entries', vars.task_id] })
    },
  })
}
