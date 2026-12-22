import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { taskReminderService, type TaskReminderRow } from '../services/taskReminders'
import { useAuthStore } from '../stores/authStore'

export function useTaskReminders(taskId: string | null) {
  return useQuery<TaskReminderRow[]>({
    queryKey: ['task-reminders', taskId],
    queryFn: () => taskReminderService.listForTask(taskId!),
    enabled: !!taskId,
  })
}

export function useSetTaskReminders(taskId: string) {
  const qc = useQueryClient()
  const userId = useAuthStore(s => s.user?.id)
  const orgId = useAuthStore(s => s.profile?.organization_id)

  return useMutation({
    mutationFn: async (reminders: {
      kind: string
      channel: string
      offset_minutes: number | null
      remind_at: string | null
    }[]) => {
      if (!orgId || !userId) throw new Error('Not authenticated')
      await taskReminderService.removeAllForTask(taskId)
      if (reminders.length > 0) {
        await taskReminderService.upsert(
          reminders.map(r => ({
            ...r,
            task_id: taskId,
            organization_id: orgId,
            created_by: userId,
            recipient_id: userId,
          })),
        )
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['task-reminders', taskId] })
    },
  })
}

export function useRemoveTaskReminder() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (entry: { id: string; task_id: string }) =>
      taskReminderService.remove(entry.id),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ['task-reminders', vars.task_id] })
    },
  })
}
