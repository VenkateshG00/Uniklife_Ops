import { supabase } from '../lib/supabase'
import type { EventTask, TaskStatus } from '../types'

// `email` on the profile comes from migration 033; `projects(name)` labels a
// task's container so Insights can group by project without a second lookup.
// `subtask_count` is a computed aggregate the list view needs for inline progress.
const ORG_SELECT =
  '*, profiles!assigned_to_id(full_name, job_title, email), events(title, start_datetime), projects(name), subtasks:event_tasks!parent_task_id(count)'

export const tasksService = {
  /** Top-level tasks only — sub-tasks are shown nested in the detail panel. */
  async listByPlan(planId: string) {
    const { data, error } = await supabase
      .from('event_tasks')
      .select('*, profiles!assigned_to_id(full_name, avatar_url, job_title)')
      .eq('operation_plan_id', planId)
      .is('deleted_at', null)
      .is('parent_task_id', null)
      .order('priority', { ascending: false })
      .order('created_at', { ascending: true })
    if (error) throw error
    return data as (EventTask & { profiles: { full_name: string; avatar_url: string | null } | null })[]
  },

  /**
   * Task lists exclude sub-tasks so they appear only nested under their parent.
   * Analytics needs the opposite — a sub-task is real work and must be counted —
   * so Insights passes `includeSubtasks: true`. The two results are cached
   * separately; see the query key in `useTasksByOrg`.
   */
  async listByOrg(orgId: string, opts?: { includeSubtasks?: boolean }) {
    let q = supabase
      .from('event_tasks')
      .select(ORG_SELECT)
      .eq('organization_id', orgId)
      .is('deleted_at', null)
    if (!opts?.includeSubtasks) q = q.is('parent_task_id', null)
    const { data, error } = await q.order('deadline', { ascending: true, nullsFirst: false })
    if (error) throw error
    return data
  },

  /**
   * Tasks belonging to one project.
   *
   * Note `listByOrg` returns event AND project tasks together — the org-level
   * lists and Insights are deliberately cross-cutting. This is the scoped view
   * the project workspace uses.
   */
  async listByProject(projectId: string, opts?: { includeSubtasks?: boolean }) {
    let q = supabase
      .from('event_tasks')
      .select(ORG_SELECT)
      .eq('project_id', projectId)
      .is('deleted_at', null)
    if (!opts?.includeSubtasks) q = q.is('parent_task_id', null)
    const { data, error } = await q.order('deadline', { ascending: true, nullsFirst: false })
    if (error) throw error
    return data
  },

  /** A task on a project carries no event; the DB CHECK forbids having both. */
  async createProjectTask(projectId: string, payload: Partial<EventTask>) {
    const { data, error } = await supabase
      .from('event_tasks')
      .insert({
        ...payload,
        project_id: projectId,
        event_id: null,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } as any)
      .select()
      .single()
    if (error) throw error
    return data as EventTask
  },

  /** Children of one task, for the detail panel. */
  async listSubtasks(parentId: string) {
    const { data, error } = await supabase
      .from('event_tasks')
      .select(ORG_SELECT)
      .eq('parent_task_id', parentId)
      .is('deleted_at', null)
      .order('created_at', { ascending: true })
    if (error) throw error
    return data
  },

  /**
   * Creates a child task, inheriting the parent's org/event/plan because
   * `event_id` and `organization_id` are NOT NULL.
   *
   * Nesting is one level deep. Rejecting a parent that is itself a sub-task
   * here (rather than only in the UI) keeps the invariant even if some other
   * caller appears later.
   */
  async createSubtask(parentId: string, payload: Partial<EventTask>, userId: string) {
    const { data: parent, error: parentErr } = await supabase
      .from('event_tasks')
      .select('id, parent_task_id, organization_id, event_id, operation_plan_id, category')
      .eq('id', parentId)
      .maybeSingle()
    if (parentErr) throw parentErr
    if (!parent) throw new Error('Parent task not found')
    if (parent.parent_task_id) {
      throw new Error('A sub-task cannot have sub-tasks of its own')
    }

    const { data, error } = await supabase
      .from('event_tasks')
      .insert({
        ...payload,
        parent_task_id: parentId,
        organization_id: parent.organization_id,
        event_id: parent.event_id,
        operation_plan_id: parent.operation_plan_id,
        category: payload.category ?? parent.category,
        created_by: userId,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } as any)
      .select()
      .single()
    if (error) throw error
    return data as EventTask
  },

  /**
   * Soft-deleted tasks, newest first — backs the Trash page.
   *
   * Deliberately includes sub-tasks: deleting one does not delete its parent,
   * so it would otherwise be unrecoverable.
   */
  async listDeletedByOrg(orgId: string) {
    const { data, error } = await supabase
      .from('event_tasks')
      .select(ORG_SELECT)
      .eq('organization_id', orgId)
      .not('deleted_at', 'is', null)
      .order('deleted_at', { ascending: false })
    if (error) throw error
    return data
  },

  /** One task with the same joins the list queries use. */
  async getById(id: string) {
    const { data, error } = await supabase
      .from('event_tasks')
      .select('*, profiles!assigned_to_id(full_name, job_title), events(title, start_datetime)')
      .eq('id', id)
      .maybeSingle()
    if (error) throw error
    return data
  },

  async create(payload: Partial<EventTask>) {
    const { data, error } = await supabase
      .from('event_tasks')
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .insert(payload as any)
      .select()
      .single()
    if (error) throw error
    return data as EventTask
  },

  async updateStatus(id: string, status: TaskStatus) {
    const patch: { status: TaskStatus; updated_at: string; completed_at?: string } = {
      status,
      updated_at: new Date().toISOString(),
    }
    if (status === 'completed') patch.completed_at = new Date().toISOString()
    const { data, error } = await supabase
      .from('event_tasks')
      .update(patch)
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data as EventTask
  },

  async update(id: string, payload: Partial<EventTask>) {
    const { data, error } = await supabase
      .from('event_tasks')
      .update({ ...payload, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data as EventTask
  },

  /** Moves a task to the trash. Reversible via `restore`. */
  async softDelete(id: string, userId: string) {
    const { error } = await supabase
      .from('event_tasks')
      .update({
        deleted_at: new Date().toISOString(),
        deleted_by: userId,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
    if (error) throw error
  },

  async restore(id: string) {
    const { error } = await supabase
      .from('event_tasks')
      .update({
        deleted_at: null,
        deleted_by: null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
    if (error) throw error
  },

  /** Irreversible. Only reachable from the Trash page. */
  async hardDelete(id: string) {
    const { error } = await supabase.from('event_tasks').delete().eq('id', id)
    if (error) throw error
  },
}
