import { supabase } from '../../../lib/supabase'
import { tasksService } from '../../../services/tasks'
import { taskChecklistService, taskFollowerService, taskTagLinkService } from '../../../services/taskContent'
import { taskActivityService } from '../../../services/taskActivity'
import { taskDraftSchema } from './taskDraftSchema'
import type { EventTask } from '../../../types'
import type { SubmitFailure, TaskDraft } from './types'

export interface SubmitContext {
  orgId: string
  userId: string
  actorName?: string
}

export interface SubmitResult {
  task: EventTask | null
  /** Empty when everything landed. */
  failures: SubmitFailure[]
}

/**
 * Persists a draft.
 *
 * The task row is written first, then its satellites. Each satellite is
 * attempted independently and its failure recorded rather than thrown, so one
 * bad tag link cannot discard a task the user spent a minute composing. The
 * caller surfaces `failures` verbatim — this never reports success for a
 * half-written task.
 *
 * Only the task row itself is fatal: without an id nothing else can attach.
 */
export async function submitDraft(
  draft: TaskDraft,
  ctx: SubmitContext,
  parentTaskId?: string,
): Promise<SubmitResult> {
  const failures: SubmitFailure[] = []

  const validation = taskDraftSchema.safeParse(draft)
  if (!validation.success) {
    return {
      task: null,
      failures: validation.error.issues.map(i => ({ step: 'Validation', message: i.message })),
    }
  }

  const payload: Partial<EventTask> = {
    title: draft.title.trim(),
    description: draft.description.trim() || undefined,
    // `category` is the legacy free-text column and is NOT NULL; `category_id`
    // is the real FK. Keep the former satisfied without inventing a value.
    category: 'general',
    category_id: draft.categoryId,
    assigned_to_id: draft.assigneeId ?? undefined,
    deadline: draft.deadline ?? undefined,
    priority: draft.priority ?? 'medium',
    project_id: draft.projectId,
    status: draft.status,
    escalation_state: 'none',
    proof_urls: [],
    parent_task_id: parentTaskId ?? null,
    // Required by event_tasks' own RLS INSERT policy (organization_id must
    // match the caller's org; nothing defaults or triggers this server-side)
    // — omitting these made every task creation through this composer fail
    // with a bare RLS violation, verified live against production.
    organization_id: ctx.orgId,
    created_by: ctx.userId,
  }

  // A project's workflow uses project_step_id; otherwise it is a workspace stage.
  if (draft.projectId) payload.project_step_id = draft.stageId
  else payload.stage_id = draft.stageId

  // 034: `close_requirements` may not exist yet. Sending it to a database
  // without the column fails the WHOLE insert, so attempt it, and on an
  // "undefined column" error retry without it and report just that part as
  // unsaved. Self-healing: once 034 lands the first attempt simply succeeds.
  const withClose: Partial<EventTask> = { ...payload }
  if (draft.closeRequirements) {
    (withClose as Record<string, unknown>).close_requirements = draft.closeRequirements
  }

  let task: EventTask
  try {
    task = await tasksService.create(withClose)
  } catch (err) {
    const msg = (err as Error).message
    const columnMissing = draft.closeRequirements && /close_requirements|42703|PGRST204/i.test(msg)
    if (!columnMissing) {
      return { task: null, failures: [{ step: 'Task', message: msg }] }
    }
    try {
      task = await tasksService.create(payload)
      failures.push({
        step: 'Close requirements',
        message: 'Needs migration 034; the rest of the task was saved.',
      })
    } catch (retryErr) {
      return { task: null, failures: [{ step: 'Task', message: (retryErr as Error).message }] }
    }
  }

  taskActivityService.log({
    task_id: task.id,
    organization_id: ctx.orgId,
    actor_id: ctx.userId,
    actor_name: ctx.actorName ?? 'Unknown',
    action: 'created task',
    new_value: draft.title,
  }).catch(() => {})

  if (draft.tagIds.length) {
    try {
      await taskTagLinkService.setTags(task.id, ctx.orgId, draft.tagIds)
    } catch (err) {
      failures.push({ step: 'Tags', message: (err as Error).message })
    }
  }

  for (const followerId of draft.followerIds) {
    try {
      await taskFollowerService.follow(task.id, ctx.orgId, followerId)
    } catch (err) {
      failures.push({ step: 'Followers', message: (err as Error).message })
      break   // one failure here means they all will; don't spam the panel
    }
  }

  // Sequential, because sort_order must match the order the user typed.
  for (let i = 0; i < draft.checklist.length; i++) {
    try {
      await taskChecklistService.create({
        organization_id: ctx.orgId,
        task_id: task.id,
        title: draft.checklist[i].title,
        sort_order: i + 1,
      })
    } catch (err) {
      failures.push({ step: 'Checklist', message: (err as Error).message })
      break
    }
  }

  if (draft.reminders.length) {
    try {
      // 034: `task_reminders` may not exist yet. Typed loosely for the same
      // reason as close_requirements above.
      const rows = draft.reminders.map(r => ({
        organization_id: ctx.orgId,
        task_id: task.id,
        kind: r.kind,
        offset_minutes: r.offsetMinutes,
        remind_at: r.remindAt,
        channel: 'in_app',
        created_by: ctx.userId,
      }))
      const { error } = await supabase
        .from('task_reminders' as never)
        .insert(rows as never)
      if (error) throw error
    } catch (err) {
      const msg = (err as Error).message
      // PGRST205 = table absent. Say what to do rather than echoing PostgREST.
      failures.push({
        step: 'Reminders',
        message: /PGRST205|task_reminders/i.test(msg)
          ? 'Needs migration 034; the rest of the task was saved.'
          : msg,
      })
    }
  }

  for (const sub of draft.subtasks) {
    if (!sub.title.trim()) continue
    const res = await submitDraft(sub, ctx, task.id)
    failures.push(...res.failures.map(f => ({
      step: `Sub-task “${sub.title.trim()}” · ${f.step}`,
      message: f.message,
    })))
  }

  return { task, failures }
}
