// TODO: regenerate database.types.ts after 032 is applied.
// Until then the projects tables are absent from the generated schema, so the
// table names and payloads below are cast. Casts are confined to the supabase
// call sites; everything returned is typed against src/types.
import { supabase } from '../lib/supabase'
import { stepColors } from '../lib/tokens'
import type {
  Project, ProjectMember, ProjectStep, ProjectStepApprover,
  ProjectCustomField, ProjectValidation, ProjectStepValidation,
  ProjectTemplate, ProjectTemplateStep, ChatChannel,
  ProjectChannelReport, ProjectMemberRole, ChannelReportType,
} from '../types'

/* ─── Shared helpers ──────────────────────────────────────────────────────── */

const CREATOR = 'creator:profiles!created_by(id, full_name, avatar_url)'
const CHANNEL = 'chat_channel:chat_channels!chat_channel_id(id, name, visibility)'

/** Narrow alias so the per-call casts stay readable. */
const from = (table: string) => supabase.from(table as never)

/** The owning event, plus its operation plan so the UI can link to the control centre. */
const EVENT = 'event:events!event_id(id, title, event_operation_plans(id))'

export interface ProjectEventRef {
  id: string
  title: string
  event_operation_plans?: { id: string }[] | null
}

/** Counts derived for a project card, so the caller does not re-query per row. */
export interface ProjectProgress {
  members: { profile: { id: string; full_name: string } | null }[]
  member_count: number
  step_total: number
  step_done: number
  task_total: number
  task_open: number
}

export type ProjectWithProgress = Project & ProjectProgress

/** Applies sort_order = index + 1 across the given ids, in parallel. */
async function applyOrder(table: string, orderedIds: string[]) {
  const results = await Promise.all(
    orderedIds.map((id, i) =>
      from(table).update({ sort_order: i + 1 } as never).eq('id', id)
    )
  )
  const failed = results.find(r => r.error)
  if (failed?.error) throw failed.error
}

/* ─── Projects ────────────────────────────────────────────────────────────── */

export const projectService = {
  async listByOrg(orgId: string, opts?: { includeArchived?: boolean }) {
    let q = from('projects')
      .select(`*, ${CREATOR}, ${CHANNEL}, ${EVENT}, project_members(count)`)
      .eq('organization_id', orgId)
    if (!opts?.includeArchived) q = q.is('archived_at', null)
    const { data, error } = await q.order('created_at', { ascending: false })
    if (error) throw error
    return (data ?? []) as unknown as Project[]
  },

  /**
   * Active projects attached to one event, with the counts their cards show.
   *
   * Two queries, not one per project: the projects with their steps and
   * members, then every task across those projects in a single `in`.
   */
  async listByEvent(eventId: string): Promise<ProjectWithProgress[]> {
    const { data, error } = await from('projects')
      .select(
        `*, ${CREATOR}, project_steps(id), ` +
        'project_members(profile:profiles!profile_id(id, full_name))',
      )
      .eq('event_id', eventId)
      .is('archived_at', null)
      .order('created_at', { ascending: false })
    if (error) throw error

    const rows = (data ?? []) as unknown as (Project & {
      project_steps?: { id: string }[] | null
      project_members?: { profile: { id: string; full_name: string } | null }[] | null
    })[]
    if (!rows.length) return []

    const { data: taskData, error: taskErr } = await from('event_tasks')
      .select('id, project_id, project_step_id, status')
      .in('project_id', rows.map(r => r.id))
      .is('deleted_at', null)
    if (taskErr) throw taskErr

    const tasks = (taskData ?? []) as unknown as {
      project_id: string
      project_step_id: string | null
      status: string
    }[]

    return rows.map(row => {
      const mine = tasks.filter(t => t.project_id === row.id)
      const steps = row.project_steps ?? []
      const members = row.project_members ?? []

      // No step carries a completion flag, so a step counts as done when it
      // holds tasks and every one of them is closed. An empty step is not done.
      const stepDone = steps.filter(s => {
        const inStep = mine.filter(t => t.project_step_id === s.id)
        return inStep.length > 0 && inStep.every(t => t.status === 'completed')
      }).length

      return {
        ...row,
        members,
        member_count: members.length,
        step_total: steps.length,
        step_done: stepDone,
        task_total: mine.length,
        task_open: mine.filter(t => !['completed', 'cancelled'].includes(t.status)).length,
      } as ProjectWithProgress
    })
  },

  async get(id: string) {
    const { data, error } = await from('projects')
      .select(`*, ${CREATOR}, ${CHANNEL}`)
      .eq('id', id)
      .maybeSingle()
    if (error) throw error
    return data as unknown as Project | null
  },

  async create(payload: Partial<Project>) {
    const { data, error } = await from('projects')
      .insert(payload as never)
      .select()
      .single()
    if (error) throw error
    return data as unknown as Project
  },

  async update(id: string, payload: Partial<Project>) {
    const { data, error } = await from('projects')
      .update(payload as never)
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data as unknown as Project
  },

  async remove(id: string) {
    const { error } = await from('projects').delete().eq('id', id)
    if (error) throw error
  },

  async setArchived(id: string, archived: boolean) {
    const { data, error } = await from('projects')
      .update({
        archived_at: archived ? new Date().toISOString() : null,
        status: archived ? 'archived' : 'active',
      } as never)
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data as unknown as Project
  },

  /**
   * Initials of each word, uppercased — "website redesign" becomes "WR".
   * A single word falls back to its first three letters.
   *
   * `(organization_id, code)` is UNIQUE, so an existing code gets a numeric
   * suffix rather than failing the insert.
   */
  async generateCode(orgId: string, name: string) {
    const words = name.trim().split(/\s+/).filter(Boolean)
    const base = (
      words.length > 1
        ? words.map(w => w[0]).join('')
        : (words[0] ?? 'P').slice(0, 3)
    ).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10) || 'P'

    const { data, error } = await from('projects')
      .select('code')
      .eq('organization_id', orgId)
    if (error) throw error

    const taken = new Set(((data ?? []) as { code: string }[]).map(r => r.code))
    if (!taken.has(base)) return base

    for (let n = 2; n < 1000; n++) {
      // Keep the whole thing inside the 30-char column limit.
      const candidate = `${base.slice(0, 10 - String(n).length)}${n}`
      if (!taken.has(candidate)) return candidate
    }
    throw new Error('Could not generate a unique project code')
  },
}

/* ─── Members ─────────────────────────────────────────────────────────────── */

export const projectMemberService = {
  async listByProject(projectId: string) {
    const { data, error } = await from('project_members')
      // 033 adds profiles.email, shown as the member's secondary line.
      .select('*, profile:profiles!profile_id(id, full_name, avatar_url, job_title, email)')
      .eq('project_id', projectId)
      .order('added_at', { ascending: true })
    if (error) throw error
    return (data ?? []) as unknown as ProjectMember[]
  },

  async add(projectId: string, orgId: string, profileId: string, role: ProjectMemberRole = 'member') {
    const { data, error } = await from('project_members')
      .insert({
        project_id: projectId,
        organization_id: orgId,
        profile_id: profileId,
        role,
      } as never)
      .select()
      .single()
    if (error) throw error
    return data as unknown as ProjectMember
  },

  async updateRole(id: string, role: ProjectMemberRole) {
    const { data, error } = await from('project_members')
      .update({ role } as never)
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data as unknown as ProjectMember
  },

  async remove(id: string) {
    const { error } = await from('project_members').delete().eq('id', id)
    if (error) throw error
  },
}

/* ─── Steps ───────────────────────────────────────────────────────────────── */

export const projectStepService = {
  async listByProject(projectId: string) {
    const { data, error } = await from('project_steps')
      .select('*, owner:profiles!owner_id(id, full_name, avatar_url)')
      .eq('project_id', projectId)
      .order('sort_order')
    if (error) throw error
    return (data ?? []) as unknown as ProjectStep[]
  },

  async create(payload: Partial<ProjectStep>) {
    const { data, error } = await from('project_steps')
      .insert(payload as never)
      .select()
      .single()
    if (error) throw error
    return data as unknown as ProjectStep
  },

  async update(id: string, payload: Partial<ProjectStep>) {
    const { data, error } = await from('project_steps')
      .update(payload as never)
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data as unknown as ProjectStep
  },

  async remove(id: string) {
    const { error } = await from('project_steps').delete().eq('id', id)
    if (error) throw error
  },

  reorder(orderedIds: string[]) {
    return applyOrder('project_steps', orderedIds)
  },

  async listApprovers(stepId: string) {
    const { data, error } = await from('project_step_approvers')
      .select('*, approver:profiles!approver_id(id, full_name, avatar_url)')
      .eq('step_id', stepId)
    if (error) throw error
    return (data ?? []) as unknown as ProjectStepApprover[]
  },

  async addApprover(payload: { organization_id: string; step_id: string; approver_id: string }) {
    const { data, error } = await from('project_step_approvers')
      .insert(payload as never)
      .select()
      .single()
    if (error) throw error
    return data as unknown as ProjectStepApprover
  },

  async removeApprover(id: string) {
    const { error } = await from('project_step_approvers').delete().eq('id', id)
    if (error) throw error
  },

  async getValidation(stepId: string) {
    const { data, error } = await from('project_step_validation')
      .select('*')
      .eq('step_id', stepId)
      .maybeSingle()
    if (error) throw error
    return data as unknown as ProjectStepValidation | null
  },

  /** Upsert so a step with no override row yet self-heals on first save. */
  async upsertValidation(stepId: string, orgId: string, payload: Partial<ProjectStepValidation>) {
    const { data, error } = await from('project_step_validation')
      .upsert(
        { ...payload, step_id: stepId, organization_id: orgId } as never,
        { onConflict: 'step_id' },
      )
      .select()
      .single()
    if (error) throw error
    return data as unknown as ProjectStepValidation
  },
}

/* ─── Custom fields ───────────────────────────────────────────────────────── */

export const projectFieldService = {
  async listByProject(projectId: string) {
    const { data, error } = await from('project_custom_fields')
      .select('*')
      .eq('project_id', projectId)
      .order('sort_order')
      .order('label')
    if (error) throw error
    return (data ?? []) as unknown as ProjectCustomField[]
  },

  async create(payload: Partial<ProjectCustomField>) {
    const { data, error } = await from('project_custom_fields')
      .insert(payload as never)
      .select()
      .single()
    if (error) throw error
    return data as unknown as ProjectCustomField
  },

  async update(id: string, payload: Partial<ProjectCustomField>) {
    const { data, error } = await from('project_custom_fields')
      .update(payload as never)
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data as unknown as ProjectCustomField
  },

  async remove(id: string) {
    const { error } = await from('project_custom_fields').delete().eq('id', id)
    if (error) throw error
  },

  reorder(orderedIds: string[]) {
    return applyOrder('project_custom_fields', orderedIds)
  },
}

/* ─── Project-level close requirements ────────────────────────────────────── */

export const projectValidationService = {
  async get(projectId: string) {
    const { data, error } = await from('project_validation')
      .select('*')
      .eq('project_id', projectId)
      .maybeSingle()
    if (error) throw error
    return data as unknown as ProjectValidation | null
  },

  async upsert(projectId: string, orgId: string, payload: Partial<ProjectValidation>) {
    const { data, error } = await from('project_validation')
      .upsert(
        { ...payload, project_id: projectId, organization_id: orgId } as never,
        { onConflict: 'project_id' },
      )
      .select()
      .single()
    if (error) throw error
    return data as unknown as ProjectValidation
  },
}

/* ─── Templates ───────────────────────────────────────────────────────────── */

export const projectTemplateService = {
  /** System templates (organization_id IS NULL) plus the org's own. */
  async list(orgId: string) {
    const { data, error } = await from('project_templates')
      .select('*')
      .or(`organization_id.is.null,organization_id.eq.${orgId}`)
      .order('sort_order')
      .order('name')
    if (error) throw error
    return (data ?? []) as unknown as ProjectTemplate[]
  },
}

/* ─── Chat channels and connections ───────────────────────────────────────── */

export const projectChannelService = {
  async listChannels(orgId: string) {
    const { data, error } = await from('chat_channels')
      .select('*')
      .eq('organization_id', orgId)
      .is('archived_at', null)
      .order('name')
    if (error) throw error
    return (data ?? []) as unknown as ChatChannel[]
  },

  /** Creates the channel and seeds its creator as the first member. */
  async createChannel(payload: Partial<ChatChannel>) {
    const { data, error } = await from('chat_channels')
      .insert(payload as never)
      .select()
      .single()
    if (error) throw error
    const channel = data as unknown as ChatChannel

    const { error: memberErr } = await from('chat_channel_members')
      .insert({
        organization_id: channel.organization_id,
        channel_id: channel.id,
        profile_id: channel.created_by,
      } as never)
    // A duplicate member is harmless; anything else is worth surfacing.
    if (memberErr && memberErr.code !== '23505') throw memberErr

    return channel
  },

  /**
   * Links a channel and merges membership, which is what the Connections tab
   * promises: "Project and channel members are merged when linked."
   */
  async linkToProject(projectId: string, channelId: string) {
    const { data, error } = await from('projects')
      .update({ chat_channel_id: channelId, chat_enabled: true } as never)
      .eq('id', projectId)
      .select()
      .single()
    if (error) throw error
    const project = data as unknown as Project

    const { data: members, error: memberErr } = await from('project_members')
      .select('profile_id, organization_id')
      .eq('project_id', projectId)
    if (memberErr) throw memberErr

    const rows = ((members ?? []) as { profile_id: string; organization_id: string }[])
      .map(m => ({
        organization_id: m.organization_id,
        channel_id: channelId,
        profile_id: m.profile_id,
      }))

    if (rows.length) {
      const { error: insertErr } = await from('chat_channel_members')
        .upsert(rows as never, { onConflict: 'channel_id,profile_id', ignoreDuplicates: true })
      if (insertErr) throw insertErr
    }

    return project
  },

  /** Unlinks without deleting the channel — the conversation outlives the link. */
  async unlink(projectId: string) {
    const { data, error } = await from('projects')
      .update({ chat_channel_id: null, chat_enabled: false } as never)
      .eq('id', projectId)
      .select()
      .single()
    if (error) throw error
    return data as unknown as Project
  },

  async listReports(projectId: string) {
    const { data, error } = await from('project_channel_reports')
      .select('*')
      .eq('project_id', projectId)
      .order('report_type')
    if (error) throw error
    return (data ?? []) as unknown as ProjectChannelReport[]
  },

  async upsertReport(
    projectId: string,
    orgId: string,
    reportType: ChannelReportType,
    payload: Partial<ProjectChannelReport>,
  ) {
    const { data, error } = await from('project_channel_reports')
      .upsert(
        {
          ...payload,
          project_id: projectId,
          organization_id: orgId,
          report_type: reportType,
        } as never,
        { onConflict: 'project_id,report_type' },
      )
      .select()
      .single()
    if (error) throw error
    return data as unknown as ProjectChannelReport
  },
}

/* ─── Template application ────────────────────────────────────────────────── */

/**
 * Builds a project's workflow from a template: inserts each step in order,
 * chains `next_step_id` so the last one ends the flow, then creates the
 * template's starter tasks against their step.
 *
 * Partially-applied templates are the realistic failure here, so errors name
 * the step that failed rather than surfacing a bare Postgres message.
 */
export async function applyTemplateToProject(
  projectId: string,
  orgId: string,
  template: ProjectTemplate,
  userId: string,
) {
  const steps: ProjectTemplateStep[] = Array.isArray(template.steps) ? template.steps : []
  if (!steps.length) return { steps: [], tasks: 0 }

  const created: ProjectStep[] = []

  for (const [i, step] of steps.entries()) {
    try {
      created.push(await projectStepService.create({
        project_id: projectId,
        organization_id: orgId,
        name: step.name,
        color: step.color ?? stepColors[2],
        sort_order: i + 1,
      }))
    } catch (err) {
      throw new Error(
        `Project created, but the template stopped at step "${step.name}" ` +
        `(${i + 1} of ${steps.length}): ${(err as Error).message}`,
      )
    }
  }

  // Chain forward; the final step keeps next_step_id null, meaning "last step".
  for (let i = 0; i < created.length - 1; i++) {
    try {
      await projectStepService.update(created[i].id, { next_step_id: created[i + 1].id })
    } catch (err) {
      throw new Error(
        `Steps were created but could not be chained after "${created[i].name}": ` +
        `${(err as Error).message}`,
      )
    }
  }

  let taskCount = 0
  for (const [i, step] of steps.entries()) {
    for (const task of step.tasks ?? []) {
      try {
        const { error } = await from('event_tasks').insert({
          organization_id: orgId,
          project_id: projectId,
          project_step_id: created[i].id,
          event_id: null,
          title: task.title,
          priority: task.priority ?? 'medium',
          status: 'pending',
          category: 'general',
          created_by: userId,
        } as never)
        if (error) throw error
        taskCount++
      } catch (err) {
        throw new Error(
          `Steps were created, but the task "${task.title}" could not be added: ` +
          `${(err as Error).message}`,
        )
      }
    }
  }

  return { steps: created, tasks: taskCount }
}
