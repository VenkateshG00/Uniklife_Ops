import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { taskDependencyService } from '../services/taskDependencies'
import { useAuthStore } from '../stores/authStore'

export function useTaskDependencies(taskId: string | null) {
  return useQuery({
    queryKey: ['task-dependencies', taskId],
    queryFn: () => taskDependencyService.listForTask(taskId!),
    enabled: !!taskId,
  })
}

export function useAddTaskDependency() {
  const qc = useQueryClient()
  const userId = useAuthStore(s => s.user?.id)
  const orgId = useAuthStore(s => s.profile?.organization_id)

  return useMutation({
    mutationFn: (entry: {
      task_id: string
      depends_on_id: string
      dependency_type: 'blocks' | 'related'
    }) =>
      taskDependencyService.add({
        ...entry,
        organization_id: orgId!,
        created_by: userId ?? null,
      }),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ['task-dependencies', vars.task_id] })
      qc.invalidateQueries({ queryKey: ['task-dependencies', vars.depends_on_id] })
    },
  })
}

export function useRemoveTaskDependency() {
  const qc = useQueryClient()

  return useMutation({
    mutationFn: (entry: { id: string; task_id: string; other_task_id: string }) =>
      taskDependencyService.remove(entry.id),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ['task-dependencies', vars.task_id] })
      qc.invalidateQueries({ queryKey: ['task-dependencies', vars.other_task_id] })
    },
  })
}
