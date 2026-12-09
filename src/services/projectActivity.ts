import { supabase } from '../lib/supabase'

/**
 * Project activity is DERIVED, not an append-only audit log.
 *
 * `event_activity_log` is keyed by `event_id`, so it never sees project work.
 * Rather than write to a second log from the client — which would drift the
 * moment anything changed the rows directly — this reconstructs a timeline
 * from the timestamps already on the task and its children.
 *
 * The consequence: only creations and completions appear. Edits, renames,
 * status changes that are not completion, and deletions leave no trace,
 * because nothing records them. A real `project_activity_log` written by
 * database triggers is the follow-up that would close that gap.
 */

export type ProjectActivityKind =
  | 'task_created'
  | 'task_completed'
  | 'comment_added'
  | 'attachment_added'
  | 'checklist_completed'

export interface ProjectActivityItem {
  id: string
  kind: ProjectActivityKind
  /** Display name of whoever did it, or null when the row does not record one. */
  actor: string | null
  /** The task the activity happened on. */
  title: string
  /** Secondary line: the comment snippet, file name, or checklist item. */
  detail: string | null
  at: string
  taskId: string
}

interface ProfileLite { full_name: string | null }

function nameOf(p: ProfileLite | ProfileLite[] | null | undefined): string | null {
  if (!p) return null
  const one = Array.isArray(p) ? p[0] : p
  return one?.full_name ?? null
}

export const projectActivityService = {
  /**
   * One query for the project's tasks, then one batched `in` query per child
   * table — never a query per task.
   */
  async listByProject(projectId: string, limit = 100): Promise<ProjectActivityItem[]> {
    const { data: taskRows, error: taskErr } = await supabase
      .from('event_tasks')
      .select(`
        id, title, status, created_at, completed_at,
        creator:profiles!created_by(full_name),
        assignee:profiles!assigned_to_id(full_name)
      `)
      .eq('project_id', projectId)
      .is('deleted_at', null)
    if (taskErr) throw taskErr

    const tasks = (taskRows ?? []) as unknown as {
      id: string; title: string; status: string
      created_at: string; completed_at: string | null
      creator: ProfileLite | ProfileLite[] | null
      assignee: ProfileLite | ProfileLite[] | null
    }[]

    if (!tasks.length) return []

    const taskIds = tasks.map(t => t.id)
    const titleById = new Map(tasks.map(t => [t.id, t.title]))

    const [comments, attachments, checklist] = await Promise.all([
      supabase
        .from('task_comments')
        .select('id, task_id, body, created_at, author:profiles!author_id(full_name)')
        .in('task_id', taskIds)
        .order('created_at', { ascending: false })
        .limit(limit),
      supabase
        .from('task_attachments')
        .select('id, task_id, file_name, created_at, uploader:profiles!uploaded_by(full_name)')
        .in('task_id', taskIds)
        .order('created_at', { ascending: false })
        .limit(limit),
      supabase
        .from('task_checklist_items')
        .select('id, task_id, title, completed_at, completer:profiles!completed_by(full_name)')
        .in('task_id', taskIds)
        .not('completed_at', 'is', null)
        .order('completed_at', { ascending: false })
        .limit(limit),
    ])

    if (comments.error) throw comments.error
    if (attachments.error) throw attachments.error
    if (checklist.error) throw checklist.error

    const items: ProjectActivityItem[] = []

    for (const t of tasks) {
      items.push({
        id: `created-${t.id}`,
        kind: 'task_created',
        actor: nameOf(t.creator),
        title: t.title,
        detail: null,
        at: t.created_at,
        taskId: t.id,
      })
      if (t.completed_at) {
        items.push({
          id: `completed-${t.id}`,
          kind: 'task_completed',
          // Nothing records who closed a task, so the assignee is the best
          // available attribution rather than a certain one.
          actor: nameOf(t.assignee),
          title: t.title,
          detail: null,
          at: t.completed_at,
          taskId: t.id,
        })
      }
    }

    for (const c of (comments.data ?? []) as any[]) {
      items.push({
        id: `comment-${c.id}`,
        kind: 'comment_added',
        actor: nameOf(c.author),
        title: titleById.get(c.task_id) ?? 'a task',
        detail: typeof c.body === 'string' && c.body.length > 90
          ? `${c.body.slice(0, 90)}…`
          : c.body ?? null,
        at: c.created_at,
        taskId: c.task_id,
      })
    }

    for (const a of (attachments.data ?? []) as any[]) {
      items.push({
        id: `attachment-${a.id}`,
        kind: 'attachment_added',
        actor: nameOf(a.uploader),
        title: titleById.get(a.task_id) ?? 'a task',
        detail: a.file_name ?? null,
        at: a.created_at,
        taskId: a.task_id,
      })
    }

    for (const k of (checklist.data ?? []) as any[]) {
      items.push({
        id: `checklist-${k.id}`,
        kind: 'checklist_completed',
        actor: nameOf(k.completer),
        title: titleById.get(k.task_id) ?? 'a task',
        detail: k.title ?? null,
        at: k.completed_at,
        taskId: k.task_id,
      })
    }

    return items
      .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
      .slice(0, limit)
  },
}
