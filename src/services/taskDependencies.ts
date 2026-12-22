import { supabase } from '../lib/supabase'

export interface TaskDependencyRow {
  id: string
  task_id: string
  depends_on_id: string
  organization_id: string
  dependency_type: 'blocks' | 'related'
  created_by: string | null
  created_at: string
  task?: { id: string; title: string; status: string; priority: string }
  depends_on?: { id: string; title: string; status: string; priority: string }
}

const TABLE = 'task_dependencies'
const TASK_FIELDS = 'id, title, status, priority'

export const taskDependencyService = {
  async listForTask(taskId: string): Promise<{
    blocks: TaskDependencyRow[]
    blockedBy: TaskDependencyRow[]
    related: TaskDependencyRow[]
  }> {
    const [outgoing, incoming] = await Promise.all([
      (supabase as any)
        .from(TABLE)
        .select(`*, depends_on:event_tasks!depends_on_id(${TASK_FIELDS})`)
        .eq('task_id', taskId)
        .order('created_at', { ascending: false }),
      (supabase as any)
        .from(TABLE)
        .select(`*, task:event_tasks!task_id(${TASK_FIELDS})`)
        .eq('depends_on_id', taskId)
        .order('created_at', { ascending: false }),
    ])

    if (outgoing.error) throw outgoing.error
    if (incoming.error) throw incoming.error

    const blocks: TaskDependencyRow[] = []
    const blockedBy: TaskDependencyRow[] = []
    const related: TaskDependencyRow[] = []

    for (const row of outgoing.data as TaskDependencyRow[]) {
      if (row.dependency_type === 'blocks') blocks.push(row)
      else related.push(row)
    }
    for (const row of incoming.data as TaskDependencyRow[]) {
      if (row.dependency_type === 'blocks') blockedBy.push(row)
      else if (!related.some(r => r.id === row.id)) related.push(row)
    }

    return { blocks, blockedBy, related }
  },

  async add(entry: {
    task_id: string
    depends_on_id: string
    organization_id: string
    dependency_type: 'blocks' | 'related'
    created_by: string | null
  }): Promise<TaskDependencyRow> {
    const { data, error } = await (supabase as any)
      .from(TABLE)
      .insert(entry)
      .select()
      .single()
    if (error) throw error
    return data as TaskDependencyRow
  },

  async remove(id: string): Promise<void> {
    const { error } = await (supabase as any)
      .from(TABLE)
      .delete()
      .eq('id', id)
    if (error) throw error
  },
}
