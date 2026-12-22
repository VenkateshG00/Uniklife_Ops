import { supabase } from '../lib/supabase'
import { tasksService } from './tasks'
import type { RepeatedTaskTemplate } from '../types'
import {
  addDays, addWeeks, addMonths, addYears,
  startOfDay, isBefore, isAfter, setDate, setMonth,
  getDay, parseISO,
} from 'date-fns'

function computeNextRun(tpl: RepeatedTaskTemplate, after: Date): Date {
  const n = tpl.interval_count > 0 ? tpl.interval_count : 1
  let cursor = startOfDay(after)

  switch (tpl.frequency) {
    case 'daily':
      return addDays(cursor, n)

    case 'weekly': {
      const days = (tpl.weekdays ?? []).sort((a, b) => a - b)
      if (days.length === 0) return addWeeks(cursor, n)
      for (let w = 0; w <= n; w++) {
        for (const d of days) {
          const candidate = addWeeks(addDays(cursor, d - getDay(cursor)), w === 0 ? 0 : n)
          if (isAfter(startOfDay(candidate), startOfDay(after))) {
            return startOfDay(candidate)
          }
        }
        if (w === 0) cursor = addWeeks(cursor, n)
      }
      return addWeeks(after, n)
    }

    case 'monthly': {
      let next = addMonths(cursor, n)
      if (tpl.day_of_month) next = setDate(next, Math.min(tpl.day_of_month, 28))
      return startOfDay(next)
    }

    case 'yearly': {
      let next = addYears(cursor, n)
      if (tpl.month_of_year) next = setMonth(next, tpl.month_of_year - 1)
      if (tpl.day_of_month) next = setDate(next, Math.min(tpl.day_of_month, 28))
      return startOfDay(next)
    }

    case 'custom':
    default:
      return addDays(cursor, n)
  }
}

export async function executeDueRecurringTasks(orgId: string, userId: string): Promise<number> {
  const now = new Date()
  const { data: due, error } = await (supabase as any)
    .from('repeated_task_templates')
    .select('*')
    .eq('organization_id', orgId)
    .eq('is_archived', false)
    .lte('next_run_at', now.toISOString())
    .not('next_run_at', 'is', null)

  if (error) throw error
  if (!due || due.length === 0) return 0

  let generated = 0

  for (const tpl of due as RepeatedTaskTemplate[]) {
    if (tpl.ends_on && isAfter(now, parseISO(tpl.ends_on))) {
      await (supabase as any)
        .from('repeated_task_templates')
        .update({ is_archived: true, updated_at: now.toISOString() })
        .eq('id', tpl.id)
      continue
    }

    try {
      const dueDate = tpl.due_offset_hours
        ? new Date(now.getTime() + tpl.due_offset_hours * 3600_000)
        : addDays(now, 1)

      const task = await tasksService.create({
        organization_id: orgId,
        title: tpl.name,
        description: tpl.description || undefined,
        status: 'pending',
        priority: tpl.priority || 'medium',
        category_id: tpl.category_id || undefined,
        assigned_to_id: tpl.assigned_to_id || undefined,
        event_id: tpl.event_id || undefined,
        deadline: dueDate.toISOString(),
        created_by: userId,
      })

      const nextRun = computeNextRun(tpl, now)
      const shouldEnd = tpl.ends_on && isBefore(nextRun, parseISO(tpl.ends_on)) === false

      await (supabase as any)
        .from('repeated_task_runs')
        .insert({
          organization_id: orgId,
          template_id: tpl.id,
          generated_task_id: task.id,
          scheduled_for: tpl.next_run_at,
          generated_at: now.toISOString(),
        })

      await (supabase as any)
        .from('repeated_task_templates')
        .update({
          last_generated_at: now.toISOString(),
          next_run_at: shouldEnd ? null : nextRun.toISOString(),
          is_archived: shouldEnd || false,
          updated_at: now.toISOString(),
        })
        .eq('id', tpl.id)

      generated++
    } catch (err) {
      console.error(`[recurrence] Failed to generate task for template ${tpl.id}:`, err)
    }
  }

  return generated
}
