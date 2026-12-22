import { supabase } from '../lib/supabase'

export interface TaskActivityRow {
  id: string
  task_id: string
  organization_id: string
  actor_id: string | null
  actor_name: string
  action: string
  field_changed: string | null
  old_value: string | null
  new_value: string | null
  metadata: Record<string, unknown>
  created_at: string
}

const TABLE = 'task_activity_log'

export const taskActivityService = {
  async list(taskId: string, limit = 50): Promise<TaskActivityRow[]> {
    const { data, error } = await (supabase as any)
      .from(TABLE)
      .select('*')
      .eq('task_id', taskId)
      .order('created_at', { ascending: false })
      .limit(limit)
    if (error) throw error
    return data as TaskActivityRow[]
  },

  async log(entry: {
    task_id: string
    organization_id: string
    actor_id: string | null
    actor_name: string
    action: string
    field_changed?: string | null
    old_value?: string | null
    new_value?: string | null
    metadata?: Record<string, unknown>
  }): Promise<TaskActivityRow> {
    const { data, error } = await (supabase as any)
      .from(TABLE)
      .insert(entry)
      .select()
      .single()
    if (error) throw error
    return data as TaskActivityRow
  },
}
