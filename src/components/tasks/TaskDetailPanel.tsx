import { useState, useEffect, useMemo } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { X, Loader2, AlignLeft, Users, Bell, BellOff, CornerLeftUp } from 'lucide-react'
import { useTask, useUpdateTaskFromOrg } from '../../hooks/useTasks'
import { useProject } from '../../hooks/useProjects'
import {
  useTaskFollowers, useToggleFollowTask, useSetTaskFollowers,
  useTaskTagLinks, useSetTaskTags,
} from '../../hooks/useTaskContent'
import { useAuthStore } from '../../stores/authStore'
import { cn } from '../../lib/utils'
import { DetailSection } from './detail/DetailSection'
import { PropertyChips } from './composer/PropertyChips'
import { draftFromTask, taskColumnsFromPatch, type TaskDraft } from './composer/types'
import { TaskChecklistSection } from './detail/TaskChecklistSection'
import { TaskSubtasksSection } from './detail/TaskSubtasksSection'
import { TaskAttachmentsSection } from './detail/TaskAttachmentsSection'
import { TaskCommentsSection } from './detail/TaskCommentsSection'
import { TaskActivitySection } from './detail/TaskActivitySection'
import { TaskDependenciesSection } from './detail/TaskDependenciesSection'
import { TaskTimeTrackingSection } from './detail/TaskTimeTrackingSection'
import { useLogTaskActivity } from '../../hooks/useTaskActivity'
import { useTaskReminders, useSetTaskReminders } from '../../hooks/useTaskReminders'

function initials(name?: string | null) {
  if (!name) return '?'
  const parts = name.trim().split(/\s+/)
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()
}

export interface TaskDetailPanelProps {
  /** null closes the panel. */
  taskId: string | null
  onClose: () => void
  /** Swaps the panel to another task — used by sub-task rows and the parent link. */
  onOpenTask?: (id: string) => void
}

export function TaskDetailPanel({ taskId, onClose, onOpenTask }: TaskDetailPanelProps) {
  const { data: task, isLoading } = useTask(taskId)
  const update = useUpdateTaskFromOrg()

  useEffect(() => {
    if (!taskId) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [taskId, onClose])

  if (!taskId) return null

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/*
        Click-to-close backdrop, deliberately not focusable. Making it a tab
        stop would add a stop that announces nothing and does nothing useful,
        pushing the real controls further away. The keyboard paths are Escape
        (handler above) and the labelled X in the header.
      */}
      {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */}
      <div
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-[1px]"
        onClick={onClose}
      />
      <div className="relative w-full sm:max-w-xl lg:max-w-2xl h-full bg-white dark:bg-slate-800 shadow-2xl sm:rounded-l-2xl overflow-y-auto animate-slide-in-right">
        {isLoading && (
          <div className="flex items-center justify-center h-full text-slate-400 gap-2">
            <Loader2 className="w-5 h-5 animate-spin" /> Loading task…
          </div>
        )}

        {!isLoading && !task && (
          <div className="flex flex-col items-center justify-center h-full gap-3 px-6 text-center">
            <p className="font-semibold text-slate-700 dark:text-slate-200">Task not found</p>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              It may have been deleted or moved to trash.
            </p>
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 text-sm font-semibold hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600"
            >
              Close
            </button>
          </div>
        )}

        {!isLoading && task && (
          <TaskDetailBody
            task={task}
            taskId={taskId}
            onClose={onClose}
            onOpenTask={onOpenTask}
            onRename={title => update.mutate({ id: taskId, title })}
          />
        )}
      </div>
    </div>
  )
}

interface BodyProps {
  task: any
  taskId: string
  onClose: () => void
  onOpenTask?: (id: string) => void
  onRename: (title: string) => void
}

function TaskDetailBody({ task, taskId, onClose, onOpenTask, onRename }: BodyProps) {
  const currentUserId = useAuthStore(s => s.user?.id)
  const qc = useQueryClient()
  const update = useUpdateTaskFromOrg()
  const { data: followers = [] } = useTaskFollowers(taskId)
  const toggleFollow = useToggleFollowTask()
  const { data: tagLinks = [] } = useTaskTagLinks(taskId)
  const setTags = useSetTaskTags(taskId)
  const setFollowers = useSetTaskFollowers(taskId)

  const logActivity = useLogTaskActivity()
  const { data: reminders = [] } = useTaskReminders(taskId)
  const setReminders = useSetTaskReminders(taskId)

  const tagIds = useMemo(() => tagLinks.map(l => l.tag_id), [tagLinks])
  const followerIds = useMemo(
    () => (followers as { follower_id: string }[]).map(f => f.follower_id),
    [followers],
  )

  /**
   * The same draft the composer builds, so both hosts drive one `PropertyChips`.
   * Derived straight from the query cache — no local mirror to fall out of sync.
   */
  const reminderDrafts = useMemo(
    () => reminders.map((r: any) => ({
      tempId: r.id,
      kind: r.kind ?? 'relative',
      offsetMinutes: r.offset_minutes ?? null,
      remindAt: r.remind_at ?? null,
    })),
    [reminders],
  )

  const draft = useMemo(
    () => ({ ...draftFromTask(task, { tagIds, followerIds }), reminders: reminderDrafts }),
    [task, tagIds, followerIds, reminderDrafts],
  )

  /**
   * Writes a chip change straight through to its mutation.
   *
   * The optimistic cache write is what stops the chip flickering back to the
   * old value: the mutation invalidates `['tasks']`, and without seeding the
   * cache first the refetch would briefly re-render the stale row. Patching
   * the cache means the new value is already there, and the refetch confirms
   * rather than replaces it. On failure we invalidate to pull back server
   * truth — the hooks already toast, so there is nothing to add here.
   */
  const applyPatch = (patch: Partial<TaskDraft>) => {
    if ('tagIds' in patch && patch.tagIds) {
      const next = patch.tagIds
      qc.setQueryData(['task-tag-links', taskId], (old: unknown) =>
        Array.isArray(old) ? old.filter(l => next.includes(l.tag_id)) : old)
      setTags.mutate(next, {
        onError: () => qc.invalidateQueries({ queryKey: ['task-tag-links', taskId] }),
      })
      return
    }

    if ('reminders' in patch && patch.reminders) {
      setReminders.mutate(
        patch.reminders.map(r => ({
          kind: r.kind,
          channel: 'in_app',
          offset_minutes: r.offsetMinutes ?? null,
          remind_at: r.remindAt ?? null,
        })),
        { onError: () => qc.invalidateQueries({ queryKey: ['task-reminders', taskId] }) },
      )
      return
    }

    if ('followerIds' in patch && patch.followerIds) {
      setFollowers.mutate(
        { next: patch.followerIds, current: followerIds },
        { onError: () => qc.invalidateQueries({ queryKey: ['task-followers', taskId] }) },
      )
      return
    }

    const columns = taskColumnsFromPatch(patch, task.project_id ?? null)
    if (!Object.keys(columns).length) return

    for (const [field, newVal] of Object.entries(columns)) {
      const oldVal = (task as Record<string, unknown>)[field]
      if (oldVal !== newVal) {
        logActivity.mutate({
          task_id: taskId,
          organization_id: task.organization_id,
          action: 'updated',
          field_changed: field,
          old_value: oldVal != null ? String(oldVal) : null,
          new_value: newVal != null ? String(newVal) : null,
        })
      }
    }

    qc.setQueryData(['tasks', 'one', taskId], (old: unknown) =>
      old && typeof old === 'object' ? { ...old, ...columns } : old)

    update.mutate({ id: taskId, ...columns } as never, {
      onError: () => qc.invalidateQueries({ queryKey: ['tasks', 'one', taskId] }),
    })
  }

  const writing = update.isPending || setTags.isPending || setFollowers.isPending

  const [editingTitle, setEditingTitle] = useState(false)
  const [titleDraft, setTitleDraft] = useState(task.title ?? '')
  const [editingDesc, setEditingDesc] = useState(false)
  const [descDraft, setDescDraft] = useState(task.description ?? '')

  const iFollow = (followers as any[]).some(f => f.follower_id === currentUserId)
  // Nesting is one level deep, so a sub-task shows no Sub-tasks section.
  const isSubtask = Boolean(task.parent_task_id)

  // 033: only project tasks carry a code; event tasks have none.
  const { data: project } = useProject(task.project_id ?? null)
  const taskCode = project?.code && task.project_seq != null
    ? `${project.code}-${task.project_seq}`
    : null

  const commitTitle = () => {
    const t = titleDraft.trim()
    if (t && t !== task.title) {
      logActivity.mutate({
        task_id: taskId,
        organization_id: task.organization_id,
        action: 'renamed',
        field_changed: 'title',
        old_value: task.title,
        new_value: t,
      })
      onRename(t)
    } else {
      setTitleDraft(task.title ?? '')
    }
    setEditingTitle(false)
  }

  const commitDesc = () => {
    const d = descDraft.trim()
    if (d !== (task.description ?? '')) {
      logActivity.mutate({
        task_id: taskId,
        organization_id: task.organization_id,
        action: 'updated',
        field_changed: 'description',
        old_value: task.description ? task.description.slice(0, 100) : null,
        new_value: d ? d.slice(0, 100) : null,
      })
      update.mutate({ id: taskId, description: d || null } as any)
    }
    setEditingDesc(false)
  }

  return (
    <div className="flex flex-col gap-4 p-5 sm:p-6">

      {/* Header */}
      <div className="flex items-start gap-3">
        <div className="flex-1 min-w-0">
          {isSubtask && onOpenTask && (
            <button
              onClick={() => onOpenTask(task.parent_task_id)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline mb-1 dark:text-brand-400"
            >
              <CornerLeftUp className="w-3 h-3" /> Parent task
            </button>
          )}
          {/* 033: the quotable task id, e.g. WR-12. Cached, so free when opened from the project. */}
          {taskCode && (
            <span className="block text-xs font-mono text-slate-400 dark:text-slate-500 mb-0.5">
              {taskCode}
            </span>
          )}
          {editingTitle ? (
            <input
              ref={el => el?.focus()}
              value={titleDraft}
              onChange={e => setTitleDraft(e.target.value)}
              onBlur={commitTitle}
              onKeyDown={e => {
                if (e.key === 'Enter') commitTitle()
                if (e.key === 'Escape') { setTitleDraft(task.title ?? ''); setEditingTitle(false) }
              }}
              className="w-full text-xl font-bold bg-transparent outline-none border-b-2 border-brand-500 text-slate-900 dark:text-slate-100"
            />
          ) : (
            <button
              onClick={() => { setTitleDraft(task.title ?? ''); setEditingTitle(true) }}
              className="text-left text-xl font-bold text-slate-900 dark:text-slate-100 hover:text-brand-700 dark:hover:text-brand-300 transition-colors"
            >
              {task.title}
            </button>
          )}
        </div>
        <button
          onClick={onClose}
          className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 shrink-0"
          aria-label="Close task details"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/*
        The same component the composer uses. `reminders` is hidden because no
        hook writes `task_reminders` yet — showing a chip that silently drops
        its value would be worse than not showing it.
      */}
      <PropertyChips
        draft={draft}
        onChange={applyPatch}
        hide={[]}
        disabled={writing}
      />

      {task.events?.title && (
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Event:{' '}
          <span className="font-semibold text-slate-700 dark:text-slate-300">
            {task.events.title}
          </span>
        </p>
      )}

      {/* Description */}
      <DetailSection title="Description" icon={AlignLeft}>
        {editingDesc ? (
          <textarea
            ref={el => el?.focus()}
            value={descDraft}
            onChange={e => setDescDraft(e.target.value)}
            onBlur={commitDesc}
            rows={4}
            placeholder="Add more detail…"
            className="input resize-none text-sm"
          />
        ) : (
          <button
            onClick={() => { setDescDraft(task.description ?? ''); setEditingDesc(true) }}
            className={cn(
              'w-full text-left text-sm rounded-lg px-3 py-2 transition-colors whitespace-pre-wrap break-words',
              'hover:bg-slate-50 dark:hover:bg-slate-700/40',
              task.description
                ? 'text-slate-700 dark:text-slate-300'
                : 'text-slate-400 italic',
            )}
          >
            {task.description || 'Add more detail…'}
          </button>
        )}
      </DetailSection>

      <TaskChecklistSection taskId={taskId} />

      {!isSubtask && <TaskSubtasksSection taskId={taskId} onOpenTask={onOpenTask} />}

      <TaskDependenciesSection taskId={taskId} onOpenTask={onOpenTask} />

      <TaskTimeTrackingSection taskId={taskId} />

      <TaskAttachmentsSection taskId={taskId} />

      {/* Followers */}
      <DetailSection title="Followers" icon={Users} count={followers.length}>
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center -space-x-2">
            {(followers as any[]).slice(0, 6).map(f => (
              <span
                key={f.id}
                title={f.follower?.full_name ?? 'Someone'}
                className="w-7 h-7 rounded-full bg-slate-500 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white dark:ring-slate-800"
              >
                {initials(f.follower?.full_name)}
              </span>
            ))}
            {followers.length > 6 && (
              <span className="w-7 h-7 rounded-full bg-slate-200 text-slate-600 text-[10px] font-bold flex items-center justify-center ring-2 ring-white dark:bg-slate-600 dark:text-slate-200 dark:ring-slate-800">
                +{followers.length - 6}
              </span>
            )}
            {followers.length === 0 && (
              <span className="text-sm text-slate-400">No followers yet</span>
            )}
          </div>

          <button
            onClick={() => toggleFollow.mutate({ taskId, following: !iFollow })}
            className={cn(
              'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors',
              iFollow
                ? 'bg-brand-50 text-brand-700 hover:bg-brand-100 dark:bg-brand-950/40 dark:text-brand-300'
                : 'border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700',
            )}
          >
            {iFollow ? <Bell className="w-3.5 h-3.5 fill-current" /> : <BellOff className="w-3.5 h-3.5" />}
            {iFollow ? 'Following' : 'Follow'}
          </button>
        </div>
      </DetailSection>

      <TaskCommentsSection taskId={taskId} />

      <TaskActivitySection taskId={taskId} />
    </div>
  )
}
