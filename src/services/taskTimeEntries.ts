import { supabase } from '../lib/supabase'

export interface TimeEntryRow {
  id: string
  task_id: string
  organization_id: string
  user_id: string
  started_at: string
  ended_at: string | null
  duration_minutes: number
  description: string
  is_running: boolean
  created_at: string
  profiles?: { full_name: string }
}

const TABLE = 'task_time_entries'

export const taskTimeEntryService = {
  async listForTask(taskId: string): Promise<TimeEntryRow[]> {
    const { data, error } = await (supabase as any)
      .from(TABLE)
      .select('*, profiles!user_id(full_name)')
      .eq('task_id', taskId)
      .order('created_at', { ascending: false })
      .limit(100)
    if (error) throw error
    return data as TimeEntryRow[]
  },

  async getRunning(userId: string): Promise<TimeEntryRow | null> {
    const { data, error } = await (supabase as any)
      .from(TABLE)
      .select('*, profiles!user_id(full_name)')
      .eq('user_id', userId)
      .eq('is_running', true)
      .maybeSingle()
    if (error) throw error
    return data as TimeEntryRow | null
  },

  async start(entry: {
    task_id: string
    organization_id: string
    user_id: string
  }): Promise<TimeEntryRow> {
    // Stop any currently running timer first
    await (supabase as any)
      .from(TABLE)
      .update({
        is_running: false,
        ended_at: new Date().toISOString(),
        duration_minutes: supabase.rpc ? 0 : 0,
      })
      .eq('user_id', entry.user_id)
      .eq('is_running', true)

    const now = new Date().toISOString()
    const { data, error } = await (supabase as any)
      .from(TABLE)
      .insert({
        ...entry,
        started_at: now,
        is_running: true,
        duration_minutes: 0,
      })
      .select('*, profiles!user_id(full_name)')
      .single()
    if (error) throw error
    return data as TimeEntryRow
  },

  async stop(entryId: string): Promise<TimeEntryRow> {
    const now = new Date()
    const { data: entry } = await (supabase as any)
      .from(TABLE)
      .select('started_at')
      .eq('id', entryId)
      .single()

    const started = entry ? new Date(entry.started_at) : now
    const minutes = Math.max(1, Math.round((now.getTime() - started.getTime()) / 60000))

    const { data, error } = await (supabase as any)
      .from(TABLE)
      .update({
        is_running: false,
        ended_at: now.toISOString(),
        duration_minutes: minutes,
      })
      .eq('id', entryId)
      .select('*, profiles!user_id(full_name)')
      .single()
    if (error) throw error
    return data as TimeEntryRow
  },

  async addManual(entry: {
    task_id: string
    organization_id: string
    user_id: string
    duration_minutes: number
    description: string
    started_at: string
  }): Promise<TimeEntryRow> {
    const started = new Date(entry.started_at)
    const ended = new Date(started.getTime() + entry.duration_minutes * 60000)
    const { data, error } = await (supabase as any)
      .from(TABLE)
      .insert({
        ...entry,
        ended_at: ended.toISOString(),
        is_running: false,
      })
      .select('*, profiles!user_id(full_name)')
      .single()
    if (error) throw error
    return data as TimeEntryRow
  },

  async remove(id: string): Promise<void> {
    const { error } = await (supabase as any)
      .from(TABLE)
      .delete()
      .eq('id', id)
    if (error) throw error
  },
}
