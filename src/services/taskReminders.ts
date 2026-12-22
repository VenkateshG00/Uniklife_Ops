import { supabase } from '../lib/supabase'

export interface TaskReminderRow {
  id: string
  task_id: string
  organization_id: string
  created_by: string
  recipient_id: string | null
  kind: string
  channel: string
  offset_minutes: number | null
  remind_at: string | null
  sent_at: string | null
  created_at: string
}

export const taskReminderService = {
  async listForTask(taskId: string): Promise<TaskReminderRow[]> {
    const { data, error } = await supabase
      .from('task_reminders')
      .select('*')
      .eq('task_id', taskId)
      .order('remind_at', { ascending: true })
    if (error) throw error
    return data as TaskReminderRow[]
  },

  async upsert(entries: {
    task_id: string
    organization_id: string
    created_by: string
    kind: string
    channel: string
    offset_minutes: number | null
    remind_at: string | null
    recipient_id: string | null
  }[]): Promise<void> {
    if (entries.length === 0) return
    const { error } = await supabase
      .from('task_reminders')
      .insert(entries as any)
    if (error) throw error
  },

  async remove(id: string): Promise<void> {
    const { error } = await supabase
      .from('task_reminders')
      .delete()
      .eq('id', id)
    if (error) throw error
  },

  async removeAllForTask(taskId: string): Promise<void> {
    const { error } = await supabase
      .from('task_reminders')
      .delete()
      .eq('task_id', taskId)
    if (error) throw error
  },
}
