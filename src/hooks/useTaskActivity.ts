import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { taskActivityService, type TaskActivityRow } from '../services/taskActivity'
import { useAuthStore } from '../stores/authStore'

export function useTaskActivity(taskId: string | null) {
  return useQuery<TaskActivityRow[]>({
    queryKey: ['task-activity', taskId],
    queryFn: () => taskActivityService.list(taskId!),
    enabled: !!taskId,
  })
}

export function useLogTaskActivity() {
  const qc = useQueryClient()
  const user = useAuthStore(s => s.user)
  const profile = useAuthStore(s => s.profile)

  return useMutation({
    mutationFn: (entry: {
      task_id: string
      organization_id: string
      action: string
      field_changed?: string | null
      old_value?: string | null
      new_value?: string | null
      metadata?: Record<string, unknown>
    }) =>
      taskActivityService.log({
        ...entry,
        actor_id: user?.id ?? null,
        actor_name: profile?.full_name ?? user?.email ?? 'Unknown',
      }),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ['task-activity', vars.task_id] })
    },
  })
}
