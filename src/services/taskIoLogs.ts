import { supabase } from '../lib/supabase'
import type { TaskIoLog, TaskIoDirection, ProfileRef } from '../types'

export const taskIoLogService = {
  async listByOrg(orgId: string, direction?: TaskIoDirection, limit = 100) {
    let q = supabase
      .from('task_io_logs')
      .select('*, performer:profiles!performed_by(id, full_name, avatar_url)')
      .eq('organization_id', orgId)
      .order('created_at', { ascending: false })
      .limit(limit)

    if (direction) q = q.eq('direction', direction)

    const { data, error } = await q
    if (error) throw error
    return (data ?? []) as unknown as (TaskIoLog & { performer: ProfileRef | null })[]
  },

  async create(payload: Partial<TaskIoLog>) {
    const { data, error } = await supabase
      .from('task_io_logs')
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .insert(payload as any)
      .select()
      .single()
    if (error) throw error
    return data as TaskIoLog
  },
}
