import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  taskChecklistService, taskCommentService, taskAttachmentService,
  taskFollowerService, taskTagLinkService,
} from '../services/taskContent'
import { useAuthStore } from '../stores/authStore'
import { useProjectTasks } from './useTasks'
import type { TaskChecklistItem, TaskComment } from '../types'
import toast from 'react-hot-toast'

/* ── Checklist ──────────────────────────────────────────────────────────── */

export function useTaskChecklist(taskId: string) {
  return useQuery({
    queryKey: ['task-checklist', taskId],
    queryFn: () => taskChecklistService.listByTask(taskId),
    enabled: !!taskId,
  })
}

export function useAddChecklistItem(taskId: string) {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useMutation({
    mutationFn: (payload: Partial<TaskChecklistItem>) => {
      if (!orgId) throw new Error('Not authenticated')
      return taskChecklistService.create({ ...payload, task_id: taskId, organization_id: orgId })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['task-checklist', taskId] })
    },
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}

export function useToggleChecklistItem(taskId: string) {
  const qc = useQueryClient()
  const userId = useAuthStore(s => s.user?.id)
  return useMutation({
    mutationFn: ({ id, isDone }: { id: string; isDone: boolean }) => {
      if (!userId) throw new Error('Not authenticated')
      return taskChecklistService.toggle(id, isDone, userId)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['task-checklist', taskId] })
    },
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}

export function useUpdateChecklistItem(taskId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<TaskChecklistItem> }) =>
      taskChecklistService.update(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['task-checklist', taskId] })
    },
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}

export function useDeleteChecklistItem(taskId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => taskChecklistService.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['task-checklist', taskId] })
      toast.success('Step removed')
    },
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}

/* ── Comments ───────────────────────────────────────────────────────────── */

export function useTaskComments(taskId: string) {
  return useQuery({
    queryKey: ['task-comments', taskId],
    queryFn: () => taskCommentService.listByTask(taskId),
    enabled: !!taskId,
  })
}

export function useAddTaskComment(taskId: string) {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  const userId = useAuthStore(s => s.user?.id)
  return useMutation({
    mutationFn: async ({ body, isInternal, mentionIds }: {
      body: string
      isInternal?: boolean
      mentionIds?: string[]
    }) => {
      if (!orgId || !userId) throw new Error('Not authenticated')
      const comment = await taskCommentService.create({
        task_id: taskId,
        organization_id: orgId,
        author_id: userId,
        body,
        is_internal: isInternal ?? false,
      })
      if (mentionIds?.length) {
        await taskCommentService.addMentions(comment.id, orgId, mentionIds)
      }
      return comment
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['task-comments', taskId] })
    },
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}

export function useUpdateTaskComment(taskId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<TaskComment> }) =>
      taskCommentService.update(id, payload.body ?? ''),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['task-comments', taskId] })
    },
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}

export function useDeleteTaskComment(taskId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => taskCommentService.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['task-comments', taskId] })
      toast.success('Comment deleted')
    },
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}

/* ── Attachments ────────────────────────────────────────────────────────── */

export function useTaskAttachments(taskId: string) {
  return useQuery({
    queryKey: ['task-attachments', taskId],
    queryFn: () => taskAttachmentService.listByTask(taskId),
    enabled: !!taskId,
  })
}

/**
 * Every attachment on a project's tasks. Attachments hang off tasks, not
 * projects, so this resolves the project's task ids first and then fetches
 * their files in a single `in` query rather than one request per task.
 */
export function useProjectAttachments(projectId: string) {
  const { data: tasks = [], isLoading: tasksLoading } = useProjectTasks(projectId, { includeSubtasks: true })

  const taskIds = (tasks as { id: string }[]).map(t => t.id)
  const titleById = new Map((tasks as { id: string; title: string }[]).map(t => [t.id, t.title]))

  const query = useQuery({
    queryKey: ['project-attachments', projectId, taskIds],
    queryFn: async () => {
      const rows = await taskAttachmentService.listByTaskIds(taskIds)
      // Carry the owning task's title so the Files tab can show provenance.
      return rows.map(r => ({ ...r, task_title: titleById.get(r.task_id) ?? null }))
    },
    enabled: !!projectId && !tasksLoading,
  })

  return { ...query, isLoading: tasksLoading || query.isLoading }
}

export function useUploadTaskAttachment(taskId: string) {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  const userId = useAuthStore(s => s.user?.id)
  return useMutation({
    mutationFn: ({ file, capturedOnClose }: { file: File; capturedOnClose?: boolean }) => {
      if (!orgId || !userId) throw new Error('Not authenticated')
      return taskAttachmentService.upload(file, taskId, orgId, userId, capturedOnClose ?? false)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['task-attachments', taskId] })
      toast.success('File uploaded')
    },
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}

export function useDeleteTaskAttachment(taskId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, fileUrl }: { id: string; fileUrl: string }) =>
      taskAttachmentService.remove(id, fileUrl),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['task-attachments', taskId] })
      toast.success('File removed')
    },
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}

/* ── Followers ──────────────────────────────────────────────────────────── */

export function useTaskFollowers(taskId: string) {
  return useQuery({
    queryKey: ['task-followers', taskId],
    queryFn: () => taskFollowerService.listByTask(taskId),
    enabled: !!taskId,
  })
}

export function useToggleFollowTask() {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  const userId = useAuthStore(s => s.user?.id)
  return useMutation({
    mutationFn: ({ taskId, following }: { taskId: string; following: boolean }) => {
      if (!orgId || !userId) throw new Error('Not authenticated')
      return following
        ? taskFollowerService.follow(taskId, orgId, userId)
        : taskFollowerService.unfollow(taskId, userId)
    },
    onSuccess: (_data, { taskId, following }) => {
      qc.invalidateQueries({ queryKey: ['task-followers', taskId] })
      qc.invalidateQueries({ queryKey: ['followed-tasks', orgId, userId] })
      toast.success(following ? 'Following this task' : 'Unfollowed')
    },
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}

/**
 * Replaces a task's whole follower set.
 *
 * `useToggleFollowTask` only ever acts on the signed-in user — the service
 * hardcodes nothing, but the hook supplies `userId` itself. The followers chip
 * lets you add anyone, so it needs a hook that takes the ids.
 *
 * Diffs rather than delete-all-then-insert, so re-saving an unchanged set is
 * free and a partial failure cannot drop existing followers.
 */
export function useSetTaskFollowers(taskId: string) {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useMutation({
    mutationFn: async ({ next, current }: { next: string[]; current: string[] }) => {
      if (!orgId) throw new Error('Not authenticated')
      const added = next.filter(id => !current.includes(id))
      const removed = current.filter(id => !next.includes(id))
      await Promise.all([
        ...added.map(id => taskFollowerService.follow(taskId, orgId, id)),
        ...removed.map(id => taskFollowerService.unfollow(taskId, id)),
      ])
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['task-followers', taskId] })
      qc.invalidateQueries({ queryKey: ['followed-tasks'] })
    },
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}

export function useMyFollowedTasks() {
  const orgId = useAuthStore(s => s.profile?.organization_id)
  const userId = useAuthStore(s => s.user?.id)
  return useQuery({
    queryKey: ['followed-tasks', orgId, userId],
    queryFn: () => taskFollowerService.listFollowedTasks(orgId!, userId!),
    enabled: !!orgId && !!userId,
  })
}

/* ── Tag links ──────────────────────────────────────────────────────────── */

export function useTaskTagLinks(taskId: string) {
  return useQuery({
    queryKey: ['task-tag-links', taskId],
    queryFn: () => taskTagLinkService.listByTask(taskId),
    enabled: !!taskId,
  })
}

/** Every tag link in the org — for analytics that needs all tasks' tags at once. */
export function useOrgTaskTagLinks() {
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useQuery({
    queryKey: ['task-tag-links', 'org', orgId],
    queryFn: () => taskTagLinkService.listByOrg(orgId!),
    enabled: !!orgId,
    staleTime: 60_000,
  })
}

export function useSetTaskTags(taskId: string) {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useMutation({
    mutationFn: (tagIds: string[]) => {
      if (!orgId) throw new Error('Not authenticated')
      return taskTagLinkService.setTags(taskId, orgId, tagIds)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['task-tag-links', taskId] })
    },
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}
