import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  taskStageService, taskCategoryService, taskTagService,
  taskPriorityService, taskCustomFieldService, taskWorkspaceSettingsService,
} from '../services/taskAdmin'
import { useAuthStore } from '../stores/authStore'
import type {
  TaskStage, TaskCategory, TaskTag, TaskPriority,
  TaskCustomField, TaskWorkspaceSettings, CustomFieldScope,
} from '../types'
import toast from 'react-hot-toast'

// Workspace configuration changes rarely, so it can sit in cache for a while.
const CONFIG_STALE_TIME = 60_000

const fail = (err: Error) => toast.error(`Failed: ${err.message}`)

/* ─── Stages ──────────────────────────────────────────────────────────────── */

export function useTaskStages() {
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useQuery({
    queryKey: ['task-stages', orgId],
    queryFn: () => taskStageService.listByOrg(orgId!),
    enabled: !!orgId,
    staleTime: CONFIG_STALE_TIME,
  })
}

export function useCreateTaskStage() {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useMutation({
    mutationFn: (payload: Partial<TaskStage>) => {
      if (!orgId) throw new Error('Not authenticated')
      return taskStageService.create({ ...payload, organization_id: orgId })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['task-stages', orgId] })
      toast.success('Stage added')
    },
    onError: fail,
  })
}

export function useUpdateTaskStage() {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<TaskStage> }) =>
      taskStageService.update(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['task-stages', orgId] })
      toast.success('Stage updated')
    },
    onError: fail,
  })
}

export function useDeleteTaskStage() {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useMutation({
    mutationFn: (id: string) => taskStageService.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['task-stages', orgId] })
      toast.success('Stage removed')
    },
    onError: fail,
  })
}

export function useReorderTaskStages() {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useMutation({
    mutationFn: (orderedIds: string[]) => taskStageService.reorder(orderedIds),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['task-stages', orgId] })
      toast.success('Stages reordered')
    },
    onError: fail,
  })
}

/* ─── Stage approvers ─────────────────────────────────────────────────────── */

export function useStageApprovers(stageId: string) {
  return useQuery({
    queryKey: ['stage-approvers', stageId],
    queryFn: () => taskStageService.listApprovers(stageId),
    enabled: !!stageId,
    staleTime: CONFIG_STALE_TIME,
  })
}

export function useAddStageApprover() {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useMutation({
    mutationFn: ({ stageId, approverId }: { stageId: string; approverId: string }) => {
      if (!orgId) throw new Error('Not authenticated')
      return taskStageService.addApprover({
        organization_id: orgId,
        stage_id: stageId,
        approver_id: approverId,
      })
    },
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ['stage-approvers', vars.stageId] })
      toast.success('Approver added')
    },
    onError: fail,
  })
}

export function useRemoveStageApprover() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id }: { id: string; stageId: string }) =>
      taskStageService.removeApprover(id),
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ['stage-approvers', vars.stageId] })
      toast.success('Approver removed')
    },
    onError: fail,
  })
}

/* ─── Categories ──────────────────────────────────────────────────────────── */

export function useTaskCategories() {
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useQuery({
    queryKey: ['task-categories', orgId],
    queryFn: () => taskCategoryService.listByOrg(orgId!),
    enabled: !!orgId,
    staleTime: CONFIG_STALE_TIME,
  })
}

export function useCreateTaskCategory() {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  const userId = useAuthStore(s => s.user?.id)
  return useMutation({
    mutationFn: (payload: Partial<TaskCategory>) => {
      if (!orgId || !userId) throw new Error('Not authenticated')
      return taskCategoryService.create({
        ...payload,
        organization_id: orgId,
        created_by: userId,
      })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['task-categories', orgId] })
      toast.success('Category added')
    },
    onError: fail,
  })
}

export function useUpdateTaskCategory() {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<TaskCategory> }) =>
      taskCategoryService.update(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['task-categories', orgId] })
      toast.success('Category updated')
    },
    onError: fail,
  })
}

export function useDeleteTaskCategory() {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useMutation({
    mutationFn: (id: string) => taskCategoryService.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['task-categories', orgId] })
      toast.success('Category deleted')
    },
    onError: fail,
  })
}

export function useReorderTaskCategories() {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useMutation({
    mutationFn: (orderedIds: string[]) => taskCategoryService.reorder(orderedIds),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['task-categories', orgId] })
      toast.success('Categories reordered')
    },
    onError: fail,
  })
}

/* ─── Tags ────────────────────────────────────────────────────────────────── */

export function useTaskTags() {
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useQuery({
    queryKey: ['task-tags', orgId],
    queryFn: () => taskTagService.listByOrg(orgId!),
    enabled: !!orgId,
    staleTime: CONFIG_STALE_TIME,
  })
}

export function useCreateTaskTag() {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  const userId = useAuthStore(s => s.user?.id)
  return useMutation({
    mutationFn: (payload: Partial<TaskTag>) => {
      if (!orgId || !userId) throw new Error('Not authenticated')
      return taskTagService.create({
        ...payload,
        organization_id: orgId,
        created_by: userId,
      })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['task-tags', orgId] })
      toast.success('Tag added')
    },
    onError: fail,
  })
}

export function useUpdateTaskTag() {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<TaskTag> }) =>
      taskTagService.update(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['task-tags', orgId] })
      toast.success('Tag updated')
    },
    onError: fail,
  })
}

export function useDeleteTaskTag() {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useMutation({
    mutationFn: (id: string) => taskTagService.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['task-tags', orgId] })
      toast.success('Tag deleted')
    },
    onError: fail,
  })
}

export function useReorderTaskTags() {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useMutation({
    mutationFn: (orderedIds: string[]) => taskTagService.reorder(orderedIds),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['task-tags', orgId] })
      toast.success('Tags reordered')
    },
    onError: fail,
  })
}

/* ─── Priorities ──────────────────────────────────────────────────────────── */

export function useTaskPriorities() {
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useQuery({
    queryKey: ['task-priorities', orgId],
    queryFn: () => taskPriorityService.listByOrg(orgId!),
    enabled: !!orgId,
    staleTime: CONFIG_STALE_TIME,
  })
}

export function useCreateTaskPriority() {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useMutation({
    mutationFn: (payload: Partial<TaskPriority>) => {
      if (!orgId) throw new Error('Not authenticated')
      return taskPriorityService.create({ ...payload, organization_id: orgId })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['task-priorities', orgId] })
      toast.success('Priority added')
    },
    onError: fail,
  })
}

export function useUpdateTaskPriority() {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<TaskPriority> }) =>
      taskPriorityService.update(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['task-priorities', orgId] })
      toast.success('Priority updated')
    },
    onError: fail,
  })
}

export function useDeleteTaskPriority() {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useMutation({
    mutationFn: (id: string) => taskPriorityService.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['task-priorities', orgId] })
      toast.success('Priority deleted')
    },
    onError: fail,
  })
}

export function useReorderTaskPriorities() {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useMutation({
    mutationFn: (orderedIds: string[]) => taskPriorityService.reorder(orderedIds),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['task-priorities', orgId] })
      toast.success('Priorities reordered')
    },
    onError: fail,
  })
}

/* ─── Custom fields ───────────────────────────────────────────────────────── */

export function useTaskCustomFields(scope?: CustomFieldScope) {
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useQuery({
    queryKey: ['task-custom-fields', orgId, scope],
    queryFn: () => taskCustomFieldService.listByOrg(orgId!, scope),
    enabled: !!orgId,
    staleTime: CONFIG_STALE_TIME,
  })
}

export function useCreateTaskCustomField() {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useMutation({
    mutationFn: (payload: Partial<TaskCustomField>) => {
      if (!orgId) throw new Error('Not authenticated')
      return taskCustomFieldService.create({ ...payload, organization_id: orgId })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['task-custom-fields', orgId] })
      toast.success('Custom field added')
    },
    onError: fail,
  })
}

export function useUpdateTaskCustomField() {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<TaskCustomField> }) =>
      taskCustomFieldService.update(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['task-custom-fields', orgId] })
      toast.success('Custom field updated')
    },
    onError: fail,
  })
}

export function useDeleteTaskCustomField() {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useMutation({
    mutationFn: (id: string) => taskCustomFieldService.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['task-custom-fields', orgId] })
      toast.success('Custom field deleted')
    },
    onError: fail,
  })
}

/* ─── Workspace settings ──────────────────────────────────────────────────── */

export function useTaskWorkspaceSettings() {
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useQuery({
    queryKey: ['task-workspace-settings', orgId],
    queryFn: () => taskWorkspaceSettingsService.get(orgId!),
    enabled: !!orgId,
    staleTime: CONFIG_STALE_TIME,
  })
}

export function useUpdateTaskWorkspaceSettings() {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useMutation({
    mutationFn: (payload: Partial<TaskWorkspaceSettings>) => {
      if (!orgId) throw new Error('Not authenticated')
      return taskWorkspaceSettingsService.update(orgId, payload)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['task-workspace-settings', orgId] })
      toast.success('Settings saved')
    },
    onError: fail,
  })
}
