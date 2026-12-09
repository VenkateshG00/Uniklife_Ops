import { supabase } from '../lib/supabase'
import type { RepeatedTaskTemplate, RepeatedTaskRun, ProfileRef } from '../types'

const TEMPLATE_SELECT = `
  *,
  events(title),
  creator:profiles!created_by(id, full_name, avatar_url),
  assignee:profiles!assigned_to_id(id, full_name, avatar_url)
`

type TemplateRow = RepeatedTaskTemplate & {
  events: { title: string } | null
  creator: ProfileRef | null
  assignee: ProfileRef | null
}

export interface RepeatedTaskFilters {
  archived?: boolean
  createdBy?: string
  assignedTo?: string
}

export const repeatedTaskService = {
  async listByOrg(orgId: string, opts: RepeatedTaskFilters = {}) {
    let q = supabase
      .from('repeated_task_templates')
      .select(TEMPLATE_SELECT)
      .eq('organization_id', orgId)
      .order('created_at', { ascending: false })

    if (opts.archived !== undefined) q = q.eq('is_archived', opts.archived)
    if (opts.createdBy) q = q.eq('created_by', opts.createdBy)
    if (opts.assignedTo) q = q.eq('assigned_to_id', opts.assignedTo)

    const { data, error } = await q
    if (error) throw error
    return (data ?? []) as unknown as TemplateRow[]
  },

  async get(id: string) {
    const { data, error } = await supabase
      .from('repeated_task_templates')
      .select(TEMPLATE_SELECT)
      .eq('id', id)
      .single()
    if (error) throw error
    return data as unknown as TemplateRow
  },

  async create(payload: Partial<RepeatedTaskTemplate>) {
    const { data, error } = await supabase
      .from('repeated_task_templates')
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .insert(payload as any)
      .select()
      .single()
    if (error) throw error
    return data as RepeatedTaskTemplate
  },

  async update(id: string, payload: Partial<RepeatedTaskTemplate>) {
    const { data, error } = await supabase
      .from('repeated_task_templates')
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .update(payload as any)
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data as RepeatedTaskTemplate
  },

  async remove(id: string) {
    const { error } = await supabase.from('repeated_task_templates').delete().eq('id', id)
    if (error) throw error
  },

  async setArchived(id: string, archived: boolean) {
    const { data, error } = await supabase
      .from('repeated_task_templates')
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .update({ is_archived: archived } as any)
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data as RepeatedTaskTemplate
  },

  async listRuns(templateId: string) {
    const { data, error } = await supabase
      .from('repeated_task_runs')
      .select('*, event_tasks:generated_task_id(title, status)')
      .eq('template_id', templateId)
      .order('scheduled_for', { ascending: false })
    if (error) throw error
    return data as (RepeatedTaskRun & {
      event_tasks: { title: string; status: string } | null
    })[]
  },
}
