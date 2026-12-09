import { supabase } from '../lib/supabase'
import type {
  TaskStage, TaskStageApprover, TaskCategory, TaskTag,
  TaskPriority, TaskCustomField, TaskWorkspaceSettings, CustomFieldScope,
} from '../types'

/** Applies sort_order = index + 1 across the given ids, in parallel. */
async function applyOrder(table: string, orderedIds: string[]) {
  const results = await Promise.all(
    orderedIds.map((id, i) =>
      supabase.from(table as never).update({ sort_order: i + 1 } as never).eq('id', id)
    )
  )
  const failed = results.find(r => r.error)
  if (failed?.error) throw failed.error
}

export const taskStageService = {
  async listByOrg(orgId: string) {
    const { data, error } = await supabase
      .from('task_stages')
      .select('*')
      .eq('organization_id', orgId)
      .order('sort_order')
      .order('name')
    if (error) throw error
    return (data ?? []) as TaskStage[]
  },

  async create(payload: Partial<TaskStage>) {
    const { data, error } = await supabase
      .from('task_stages')
      .insert(payload as never)
      .select()
      .single()
    if (error) throw error
    return data as TaskStage
  },

  async update(id: string, payload: Partial<TaskStage>) {
    const { data, error } = await supabase
      .from('task_stages')
      .update(payload as never)
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data as TaskStage
  },

  async remove(id: string) {
    const { error } = await supabase.from('task_stages').delete().eq('id', id)
    if (error) throw error
  },

  reorder(orderedIds: string[]) {
    return applyOrder('task_stages', orderedIds)
  },

  // approver_id references auth.users, which PostgREST cannot embed against
  // public.profiles, so this returns ids only — resolve names from the staff
  // list the caller already has (useAssignableStaff).
  async listApprovers(stageId: string) {
    const { data, error } = await supabase
      .from('task_stage_approvers')
      .select('*')
      .eq('stage_id', stageId)
    if (error) throw error
    return (data ?? []) as TaskStageApprover[]
  },

  async addApprover(payload: { organization_id: string; stage_id: string; approver_id: string }) {
    const { data, error } = await supabase
      .from('task_stage_approvers')
      .insert(payload as never)
      .select()
      .single()
    if (error) throw error
    return data as TaskStageApprover
  },

  async removeApprover(id: string) {
    const { error } = await supabase.from('task_stage_approvers').delete().eq('id', id)
    if (error) throw error
  },
}

export const taskCategoryService = {
  async listByOrg(orgId: string) {
    const { data, error } = await supabase
      .from('task_categories')
      .select('*')
      .eq('organization_id', orgId)
      .order('sort_order')
      .order('name')
    if (error) throw error
    return (data ?? []) as TaskCategory[]
  },

  async create(payload: Partial<TaskCategory>) {
    const { data, error } = await supabase
      .from('task_categories')
      .insert(payload as never)
      .select()
      .single()
    if (error) throw error
    return data as TaskCategory
  },

  async update(id: string, payload: Partial<TaskCategory>) {
    const { data, error } = await supabase
      .from('task_categories')
      .update(payload as never)
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data as TaskCategory
  },

  async remove(id: string) {
    const { error } = await supabase.from('task_categories').delete().eq('id', id)
    if (error) throw error
  },

  reorder(orderedIds: string[]) {
    return applyOrder('task_categories', orderedIds)
  },
}

export const taskTagService = {
  async listByOrg(orgId: string) {
    const { data, error } = await supabase
      .from('task_tags')
      .select('*')
      .eq('organization_id', orgId)
      .order('sort_order')
      .order('name')
    if (error) throw error
    return (data ?? []) as TaskTag[]
  },

  async create(payload: Partial<TaskTag>) {
    const { data, error } = await supabase
      .from('task_tags')
      .insert(payload as never)
      .select()
      .single()
    if (error) throw error
    return data as TaskTag
  },

  async update(id: string, payload: Partial<TaskTag>) {
    const { data, error } = await supabase
      .from('task_tags')
      .update(payload as never)
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data as TaskTag
  },

  async remove(id: string) {
    const { error } = await supabase.from('task_tags').delete().eq('id', id)
    if (error) throw error
  },

  reorder(orderedIds: string[]) {
    return applyOrder('task_tags', orderedIds)
  },
}

export const taskPriorityService = {
  async listByOrg(orgId: string) {
    const { data, error } = await supabase
      .from('task_priorities')
      .select('*')
      .eq('organization_id', orgId)
      .order('sort_order')
      .order('name')
    if (error) throw error
    return (data ?? []) as TaskPriority[]
  },

  async create(payload: Partial<TaskPriority>) {
    const { data, error } = await supabase
      .from('task_priorities')
      .insert(payload as never)
      .select()
      .single()
    if (error) throw error
    return data as TaskPriority
  },

  async update(id: string, payload: Partial<TaskPriority>) {
    const { data, error } = await supabase
      .from('task_priorities')
      .update(payload as never)
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data as TaskPriority
  },

  async remove(id: string) {
    const { error } = await supabase.from('task_priorities').delete().eq('id', id)
    if (error) throw error
  },

  reorder(orderedIds: string[]) {
    return applyOrder('task_priorities', orderedIds)
  },
}

export const taskCustomFieldService = {
  async listByOrg(orgId: string, scope?: CustomFieldScope) {
    let q = supabase
      .from('task_custom_fields')
      .select('*')
      .eq('organization_id', orgId)
    if (scope) q = q.eq('scope', scope)
    const { data, error } = await q.order('sort_order').order('label')
    if (error) throw error
    return (data ?? []) as TaskCustomField[]
  },

  async create(payload: Partial<TaskCustomField>) {
    const { data, error } = await supabase
      .from('task_custom_fields')
      .insert(payload as never)
      .select()
      .single()
    if (error) throw error
    return data as TaskCustomField
  },

  async update(id: string, payload: Partial<TaskCustomField>) {
    const { data, error } = await supabase
      .from('task_custom_fields')
      .update(payload as never)
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data as TaskCustomField
  },

  async remove(id: string) {
    const { error } = await supabase.from('task_custom_fields').delete().eq('id', id)
    if (error) throw error
  },

  reorder(orderedIds: string[]) {
    return applyOrder('task_custom_fields', orderedIds)
  },
}

export const taskWorkspaceSettingsService = {
  /** Migration 029 seeds one row per org, so this normally returns a row. */
  async get(orgId: string) {
    const { data, error } = await supabase
      .from('task_workspace_settings')
      .select('*')
      .eq('organization_id', orgId)
      .maybeSingle()
    if (error) throw error
    return data as TaskWorkspaceSettings | null
  },

  /** Upsert so a missing settings row self-heals rather than failing the save. */
  async update(orgId: string, payload: Partial<TaskWorkspaceSettings>) {
    const { data, error } = await supabase
      .from('task_workspace_settings')
      .upsert({ ...payload, organization_id: orgId } as never, { onConflict: 'organization_id' })
      .select()
      .single()
    if (error) throw error
    return data as TaskWorkspaceSettings
  },
}
