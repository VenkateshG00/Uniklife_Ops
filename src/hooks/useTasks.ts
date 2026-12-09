import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { tasksService } from '../services/tasks'
import { useAuthStore } from '../stores/authStore'
import type { EventTask, TaskStatus } from '../types'
import toast from 'react-hot-toast'

export function useTasksByPlan(planId: string) {
  return useQuery({
    queryKey: ['tasks', 'plan', planId],
    queryFn: () => tasksService.listByPlan(planId),
    enabled: !!planId,
    staleTime: 10_000,
  })
}

/**
 * Org tasks. Excludes sub-tasks by default so lists show only top-level work.
 * Pass `{ includeSubtasks: true }` for analytics, which must count everything.
 * The flag is part of the query key, so the two never share a cache entry.
 */
export function useTasksByOrg(opts?: { includeSubtasks?: boolean }) {
  const orgId = useAuthStore(s => s.profile?.organization_id)
  const includeSubtasks = opts?.includeSubtasks ?? false
  return useQuery({
    queryKey: ['tasks', 'org', orgId, { includeSubtasks }],
    queryFn: () => tasksService.listByOrg(orgId!, { includeSubtasks }),
    enabled: !!orgId,
    staleTime: 15_000,
  })
}

/** Tasks scoped to one project. Excludes sub-tasks by default, as elsewhere. */
export function useProjectTasks(projectId: string | null, opts?: { includeSubtasks?: boolean }) {
  const includeSubtasks = opts?.includeSubtasks ?? false
  return useQuery({
    queryKey: ['tasks', 'project', projectId, { includeSubtasks }],
    queryFn: () => tasksService.listByProject(projectId!, { includeSubtasks }),
    enabled: !!projectId,
    staleTime: 15_000,
  })
}

export function useCreateProjectTask(projectId: string) {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  const userId = useAuthStore(s => s.user?.id)
  return useMutation({
    mutationFn: (payload: Partial<EventTask>) => {
      if (!orgId || !userId) throw new Error('Not authenticated')
      return tasksService.createProjectTask(projectId, {
        ...payload,
        organization_id: orgId,
        created_by: userId,
      })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tasks'] })
      toast.success('Task created')
    },
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}

/** Children of one task, for the detail panel. */
export function useSubtasks(parentId: string | null) {
  return useQuery({
    queryKey: ['tasks', 'subtasks', parentId],
    queryFn: () => tasksService.listSubtasks(parentId!),
    enabled: !!parentId,
    staleTime: 10_000,
  })
}

export function useCreateSubtask(parentId: string) {
  const qc = useQueryClient()
  const userId = useAuthStore(s => s.user?.id)
  return useMutation({
    mutationFn: (payload: Partial<EventTask>) => {
      if (!userId) throw new Error('Not authenticated')
      return tasksService.createSubtask(parentId, payload, userId)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tasks'] })
      toast.success('Sub-task added')
    },
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}

/** Single task, for the detail panel. Keyed under 'tasks' so existing
 *  mutation invalidations reach it. */
export function useTask(taskId: string | null) {
  return useQuery({
    queryKey: ['tasks', 'one', taskId],
    queryFn: () => tasksService.getById(taskId!),
    enabled: !!taskId,
  })
}

export function useCreateTask(planId: string) {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  const userId = useAuthStore(s => s.user?.id)
  return useMutation({
    mutationFn: (payload: Partial<EventTask>) => {
      if (!orgId || !userId) throw new Error('Not authenticated')
      return tasksService.create({
        ...payload,
        operation_plan_id: planId,
        organization_id: orgId,
        created_by: userId,
      })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tasks', 'plan', planId] })
      qc.invalidateQueries({ queryKey: ['tasks', 'org'] })
      toast.success('Task created')
    },
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}

// Create a task from the org-level Tasks page (no pre-set planId)
export function useCreateTaskFromOrg() {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  const userId = useAuthStore(s => s.user?.id)
  return useMutation({
    mutationFn: (payload: Partial<EventTask>) => {
      if (!orgId || !userId) throw new Error('Not authenticated')
      return tasksService.create({
        ...payload,
        organization_id: orgId,
        created_by: userId,
      })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tasks', 'org'] })
      toast.success('Task created')
    },
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}

export function useUpdateTaskStatus(planId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: TaskStatus }) =>
      tasksService.updateStatus(id, status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tasks', 'plan', planId] })
      qc.invalidateQueries({ queryKey: ['tasks', 'org'] })
      qc.invalidateQueries({ queryKey: ['tasks', 'subtasks'] })
    },
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}

export function useClaimTask() {
  const qc = useQueryClient()
  const userId = useAuthStore(s => s.user?.id)
  return useMutation({
    mutationFn: (taskId: string) =>
      tasksService.update(taskId, { assigned_to_id: userId!, status: 'in_progress' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tasks'] })
      toast.success("Task claimed — it's yours now!")
    },
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}

export function useUpdateTaskFromOrg() {
  const qc = useQueryClient()
  return useMutation({
    // `event_tasks` has no `last_updated_by` column — sending one made every
    // update fail with 42703, which broke the detail panel, board moves and
    // subtask edits. `updated_at` is set by the service.
    mutationFn: ({ id, ...payload }: Partial<EventTask> & { id: string }) =>
      tasksService.update(id, payload as Partial<EventTask>),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tasks'] })
      toast.success('Task updated')
    },
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}

export function useReleaseTask() {
  const qc = useQueryClient()
  const profile = useAuthStore(s => s.profile)
  return useMutation({
    mutationFn: ({ taskId, currentDesc }: { taskId: string; currentDesc?: string }) => {
      const releaseNote = `[Released by ${profile?.full_name ?? 'staff'} on ${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}]`
      const newDesc = currentDesc
        ? `${releaseNote}\n${currentDesc.replace(/^\[Released by[^\]]+\]\n?/, '')}`
        : releaseNote
      return tasksService.update(taskId, {
        assigned_to_id: null as unknown as string,
        status: 'pending',
        description: newDesc,
      })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tasks'] })
      toast('Task returned to open pool. Manager has been notified.', { icon: '↩️' })
    },
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}

export function useDeleteTask(planId: string) {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  const userId = useAuthStore(s => s.user?.id)
  return useMutation({
    mutationFn: (id: string) => {
      if (!userId) throw new Error('Not authenticated')
      return tasksService.softDelete(id, userId)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tasks', 'plan', planId] })
      qc.invalidateQueries({ queryKey: ['tasks', 'org'] })
      qc.invalidateQueries({ queryKey: ['tasks', 'subtasks'] })
      qc.invalidateQueries({ queryKey: ['tasks', 'deleted', orgId] })
      toast.success('Task moved to trash')
    },
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}

export function useDeletedTasks() {
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useQuery({
    queryKey: ['tasks', 'deleted', orgId],
    queryFn: () => tasksService.listDeletedByOrg(orgId!),
    enabled: !!orgId,
    staleTime: 15_000,
  })
}

export function useRestoreTask() {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useMutation({
    mutationFn: (id: string) => tasksService.restore(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tasks'] })
      qc.invalidateQueries({ queryKey: ['tasks', 'deleted', orgId] })
      toast.success('Task restored')
    },
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}

export function usePermanentlyDeleteTask() {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useMutation({
    mutationFn: (id: string) => tasksService.hardDelete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tasks'] })
      qc.invalidateQueries({ queryKey: ['tasks', 'deleted', orgId] })
      toast.success('Task permanently deleted')
    },
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}
